/* =====================================================================
   Controllo di SES, da lanciare nel container:
     docker compose exec web node server/check-ses.mjs           solo controlli
     docker compose exec web node server/check-ses.mjs --invia   + email di prova a SES_TO
   Non stampa mai le chiavi.
   ===================================================================== */
import { SESv2Client, GetAccountCommand, GetEmailIdentityCommand, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { sesConfig, spiegaErrore } from './form-handler.mjs';

const { region, from, to, dryRun } = sesConfig();
const key = process.env.AWS_ACCESS_KEY_ID || '';
console.log(`Regione       ${region || 'MANCA (AWS_REGION)'}`);
console.log(`Mittente      ${from || 'MANCA (SES_FROM)'}`);
console.log(`Destinatari   ${to.join(', ') || 'MANCA (SES_TO)'}`);
console.log(`Chiave        ${key ? `presente, finisce con ${key.slice(-4)}` : 'MANCA (AWS_ACCESS_KEY_ID)'}`);
console.log(`Secret        ${process.env.AWS_SECRET_ACCESS_KEY ? 'presente' : 'MANCA (AWS_SECRET_ACCESS_KEY)'}`);
if (dryRun) console.log('ATTENZIONE    SES_DRY_RUN=true: il sito non invia davvero');
if (!region || !from || !to.length) process.exit(1);

const ses = new SESv2Client({ region });
const vietato = (e) => /AccessDenied/i.test(e?.name || '') || /not authorized/i.test(e?.message || '');

try {
  const a = await ses.send(new GetAccountCommand({}));
  console.log(`Account       ${a.ProductionAccessEnabled ? 'in produzione' : 'IN SANDBOX: invia solo a indirizzi verificati'}`);
} catch (e) {
  console.log(`Account       ${vietato(e) ? 'non leggibile con questa chiave (normale se può solo inviare)' : `${e.name}: ${e.message}\n  → ${spiegaErrore(e)}`}`);
}

const email = from.match(/<([^>]+)>/)?.[1] ?? from;
for (const id of [email.split('@')[1], email]) {
  try {
    const r = await ses.send(new GetEmailIdentityCommand({ EmailIdentity: id }));
    console.log(`Identità      ${id}: ${r.VerifiedForSendingStatus ? 'verificata' : 'NON verificata'} (DKIM ${r.DkimAttributes?.Status ?? '?'})`);
  } catch (e) {
    console.log(`Identità      ${id}: ${e.name === 'NotFoundException' ? `non esiste in ${region}` : vietato(e) ? 'non leggibile con questa chiave' : e.name}`);
  }
}

if (process.argv.includes('--invia')) {
  try {
    await ses.send(
      new SendEmailCommand({
        FromEmailAddress: from,
        Destination: { ToAddresses: to },
        ConfigurationSetName: process.env.SES_CONFIGURATION_SET || undefined,
        Content: { Simple: { Subject: { Data: 'Prova dal sito' }, Body: { Text: { Data: 'Se leggi questa email, il modulo del sito può inviare.' } } } },
      })
    );
    console.log('Invio         RIUSCITO');
  } catch (e) {
    console.log(`Invio         FALLITO\n  ${e.name}: ${e.message}\n  → ${spiegaErrore(e)}`);
    process.exitCode = 1;
  }
} else console.log('\nPer spedire una email di prova aggiungi --invia');
