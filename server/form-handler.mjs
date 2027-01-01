/* =====================================================================
   Gestore dei moduli → email via AWS SES (v2).
   Unico pezzo di logica, usato da due "porte":
   · server/index.mjs        — il server Node dell'immagine Docker (POST /api/form)
   · netlify/functions/…     — se un giorno il sito va su Netlify Functions
   Riceve lo stesso payload application/x-www-form-urlencoded che i form
   mandano oggi (campo `form-name` incluso) e manda a Irene un'email
   leggibile, con Reply-To già pronto per rispondere.

   Senza numero WhatsApp (src/config.ts) questa email è il canale del modulo
   "Scrivimi"; con il numero diventa la rete di sicurezza del flusso WhatsApp.

   Variabili d'ambiente (vedi .env.example):
     AWS_REGION              regione SES, es. eu-south-1 / eu-west-1
     AWS_ACCESS_KEY_ID       credenziali IAM con il solo permesso ses:SendEmail
     AWS_SECRET_ACCESS_KEY   (oppure un ruolo, se gira su AWS)
     SES_FROM                mittente VERIFICATO in SES, es. "Sito Ire & Luna <sito@ireandlunaslife.it>"
     SES_TO                  destinatari, separati da virgola
     SES_CONFIGURATION_SET   facoltativo (metriche/bounce in SES)
     SES_DRY_RUN=true        non invia: stampa l'email nei log (test/staging)
   Valgono anche SES_FROM_EMAIL e SES_TO_EMAIL, i nomi usati in altri
   progetti dello studio. Se l'invio fallisce, i log dicono il perché; per una
   prova completa: node server/check-ses.mjs --invia
   ===================================================================== */
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';

/* I due moduli del sito: campi ammessi (con etichetta) e obbligatori. */
const FORMS = {
  scrivimi: {
    subject: (d) => `Contatto dal sito: ${d.nome || 'nuovo contatto'}${d.servizio ? ` (${d.servizio})` : ''}`,
    title: 'Nuovo messaggio dal sito',
    fields: {
      nome: 'Nome',
      cane: 'Il suo cane',
      servizio: 'Le serve',
      carattere: 'Carattere',
      orecchie: 'Orecchie',
      manto: 'Manto',
      animale: 'Messaggio',
      email: 'Email',
      telefono: 'Telefono',
    },
    required: ['nome', 'email'],
    foto: 'foto',
    replyTo: 'email',
  },
};

const MAX_FIELD = 4000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* La foto del cane arriva già rimpicciolita dal browser (data URL JPEG). */
const MAX_FOTO = 450 * 1024;
const FOTO_PREFIX = 'data:image/jpeg;base64,';

let client = null;
const ses = () => (client ??= new SESv2Client({ region: process.env.AWS_REGION }));

/** Mittente, destinatari e regione, letti dall'ambiente. */
export function sesConfig() {
  const env = process.env;
  return {
    region: (env.AWS_REGION || '').trim(),
    from: (env.SES_FROM || env.SES_FROM_EMAIL || '').trim(),
    to: (env.SES_TO || env.SES_TO_EMAIL || '').split(/[,;]/).map((s) => s.trim()).filter(Boolean),
    dryRun: env.SES_DRY_RUN === 'true',
  };
}

/** Traduce l'errore di AWS in "che cosa devo correggere". Solo per i log. */
export function spiegaErrore(err, { region, from } = sesConfig()) {
  const name = err?.name || '';
  const msg = err?.message || '';
  if (/not verified/i.test(msg))
    return `In ${region} SES non riconosce un indirizzo o dominio (di solito quello di SES_FROM: ${from}). Verificalo in SES in quella regione, oppure correggi AWS_REGION. Se l'indirizzo citato è il destinatario, l'account è ancora in sandbox.`;
  if (/MailFromDomainNotVerified/i.test(name)) return 'Il dominio MAIL FROM personalizzato non è verificato in SES.';
  if (/AccessDenied/i.test(name) || /not authorized/i.test(msg))
    return `Le chiavi sono valide, ma l'utente IAM non può inviare come ${from} in ${region}: la policy è limitata a un altro dominio o a un'altra regione. Aggiungi ses:SendEmail per questa identità.`;
  if (/UnrecognizedClient|InvalidClientTokenId|InvalidAccessKey/i.test(name) || /security token.*invalid/i.test(msg))
    return 'AWS non riconosce AWS_ACCESS_KEY_ID: è sbagliata, disattivata o copiata a metà.';
  if (/Signature/i.test(name) || /signature/i.test(msg))
    return 'AWS_SECRET_ACCESS_KEY non corrisponde alla chiave (attenzione: la password SMTP di SES è un’altra cosa).';
  if (/Credentials/i.test(name)) return 'Nel container non ci sono credenziali AWS: dopo aver modificato .env serve "docker compose up -d", un restart non basta.';
  if (/ENOTFOUND|EAI_AGAIN|ECONN|Timeout/i.test(`${name} ${err?.code ?? ''} ${msg}`))
    return `Il container non raggiunge SES in "${region}": controlla AWS_REGION e la rete in uscita.`;
  if (/NotFound/i.test(name)) return 'SES_CONFIGURATION_SET non esiste in questa regione: lascialo vuoto.';
  return 'Errore non previsto: vedi il messaggio di AWS qui sopra.';
}

/** La foto, solo se è davvero un JPEG di dimensioni ragionevoli. */
function leggiFoto(value) {
  if (!value || !value.startsWith(FOTO_PREFIX)) return null;
  const buf = Buffer.from(value.slice(FOTO_PREFIX.length), 'base64');
  const jpeg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  return jpeg && buf.length <= MAX_FOTO ? buf : null;
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Numero italiano → link wa.me (es. "347 678 0938" → https://wa.me/393476780938). */
function waLinkFor(phone) {
  let n = String(phone).replace(/[^\d+]/g, '');
  if (n.startsWith('+')) n = n.slice(1);
  else if (n.startsWith('00')) n = n.slice(2);
  else if (n.length === 10 && n.startsWith('3')) n = '39' + n;
  return n.length >= 8 ? `https://wa.me/${n}` : null;
}

/**
 * @param {string} rawBody  corpo urlencoded della richiesta
 * @param {{ ip?: string, userAgent?: string, referer?: string }} meta
 * @returns {Promise<{ status: number, body: { ok: boolean, error?: string } }>}
 */
export async function handleForm(rawBody, meta = {}) {
  const params = new URLSearchParams(rawBody || '');
  // Honeypot: i bot compilano il campo nascosto. Fingiamo che vada tutto bene.
  if ((params.get('bot-field') || '').trim()) return { status: 200, body: { ok: true } };

  const def = FORMS[params.get('form-name') || ''];
  if (!def) return { status: 400, body: { ok: false, error: 'form-sconosciuto' } };

  const data = {};
  for (const key of Object.keys(def.fields)) {
    // getAll: il carattere è una scelta multipla.
    data[key] = params.getAll(key).map((v) => v.trim()).filter(Boolean).join(', ').slice(0, MAX_FIELD);
  }
  const missing = def.required.filter((k) => !data[k]);
  if (missing.length) return { status: 422, body: { ok: false, error: 'campi-mancanti' } };
  if (data.email && !EMAIL_RE.test(data.email)) return { status: 422, body: { ok: false, error: 'email-non-valida' } };

  const foto = def.foto ? leggiFoto(params.get(def.foto)) : null;
  const rows = Object.entries(def.fields).filter(([k]) => data[k]);
  const wa = data.telefono ? waLinkFor(data.telefono) : null;
  const when = new Date().toLocaleString('it-IT', { timeZone: 'Europe/Rome' });

  const text = [
    def.title,
    '',
    ...rows.map(([k, label]) => `${label}: ${data[k]}`),
    '',
    wa ? `Rispondi su WhatsApp: ${wa}` : '',
    data.email ? `Oppure rispondi a questa email (va a ${data.email}).` : '',
    '',
    `Inviato dal sito il ${when}${meta.referer ? ` — ${meta.referer}` : ''}`,
  ]
    .filter((l, i, a) => l || a[i - 1])
    .join('\n');

  const htmlFor = (conFoto) => `<!doctype html><html lang="it"><body style="margin:0;background:#f1ebdf;font-family:Arial,Helvetica,sans-serif;color:#211a1c">
<div style="max-width:560px;margin:0 auto;padding:28px 20px">
  <p style="margin:0 0 6px;font-size:13px;color:#7a6c70">Ire &amp; Luna’s Life · sito</p>
  <h1 style="margin:0 0 18px;font-size:22px">${esc(def.title)}</h1>
  ${conFoto ? `<div style="display:inline-block;margin:0 0 20px;padding:10px 10px 14px;background:#fff;border:1px solid #e6dac6"><img src="cid:foto-cane" alt="Il cane" width="260" style="display:block;width:260px;height:auto"><p style="margin:10px 0 0;text-align:center;font-size:16px">${esc(data.cane || '')}</p></div>` : ''}
  <table style="width:100%;border-collapse:collapse;background:#fff;border:2px solid #211a1c;border-radius:12px">
    ${rows
      .map(
        ([k, label]) =>
          `<tr><td style="padding:10px 14px;border-bottom:1px solid #e6dac6;font-size:13px;color:#7a6c70;vertical-align:top;width:38%">${esc(label)}</td><td style="padding:10px 14px;border-bottom:1px solid #e6dac6;font-size:15px;white-space:pre-wrap">${esc(data[k])}</td></tr>`
      )
      .join('')}
  </table>
  ${wa ? `<p style="margin:22px 0 0"><a href="${esc(wa)}" style="display:inline-block;background:#ff7d68;color:#211a1c;border:2px solid #211a1c;border-radius:999px;padding:12px 20px;font-weight:bold;text-decoration:none">Rispondi su WhatsApp</a></p>` : ''}
  <p style="margin:22px 0 0;font-size:12px;color:#7a6c70">${foto && !conFoto ? 'Aveva allegato una foto, ma non è stato possibile inoltrarla: chiedigliela. ' : ''}Inviato il ${esc(when)}${meta.referer ? ` da ${esc(meta.referer)}` : ''}.</p>
</div></body></html>`;

  const { region, from, to, dryRun } = sesConfig();
  const subject = def.subject(data);
  const replyTo = def.replyTo && data[def.replyTo] ? [data[def.replyTo]] : undefined;

  if (dryRun) {
    console.log(`[form] DRY RUN → ${to.join(', ') || '(SES_TO vuoto)'} | ${subject}${foto ? ` | foto ${Math.round(foto.length / 1024)} kB` : ''}\n${text}`);
    return { status: 200, body: { ok: true } };
  }
  if (!from || !to.length || !region) {
    console.error('[form] SES non configurato: servono AWS_REGION, SES_FROM e SES_TO');
    return { status: 503, body: { ok: false, error: 'email-non-configurata' } };
  }

  const invia = (conFoto) =>
    ses().send(
      new SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: to },
        ReplyToAddresses: replyTo,
        ConfigurationSetName: process.env.SES_CONFIGURATION_SET || undefined,
        Content: {
          Simple: {
            Subject: { Data: subject, Charset: 'UTF-8' },
            Body: { Text: { Data: foto && !conFoto ? `${text}\n\n(Aveva allegato una foto, ma non è stato possibile inoltrarla: chiedigliela.)` : text, Charset: 'UTF-8' }, Html: { Data: htmlFor(conFoto), Charset: 'UTF-8' } },
            ...(conFoto && {
              Attachments: [
                {
                  RawContent: foto,
                  FileName: 'cane.jpg',
                  ContentType: 'image/jpeg',
                  ContentDisposition: 'INLINE',
                  ContentId: 'foto-cane',
                  ContentTransferEncoding: 'BASE64',
                },
              ],
            }),
          },
        },
      })
    );

  try {
    try {
      await invia(Boolean(foto));
    } catch (err) {
      // SES ha rifiutato la richiesta con la foto: il contatto vale più
      // dell'immagine, si riprova senza. Su timeout no: potrebbe essere partita.
      if (!foto || !(err?.$metadata?.httpStatusCode >= 400 && err.$metadata.httpStatusCode < 500)) throw err;
      console.warn('[form] SES ha rifiutato la foto, riprovo senza:', err?.name, err?.message);
      await invia(false);
    }
    console.log(`[form] inviata (${meta.ip || 'ip ?'})`);
    return { status: 200, body: { ok: true } };
  } catch (err) {
    console.error('[form] errore SES:', err?.name, '-', err?.message);
    console.error('[form] →', spiegaErrore(err));
    return { status: 502, body: { ok: false, error: 'invio-fallito' } };
  }
}
