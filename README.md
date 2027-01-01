# Ire & Luna's Life

Sito di **Irene Bellapianta**, fotografa di cani in Lombardia ed educatrice cinofila certificata
APNEC, e di Luna, la sua Australian Cattle Dog. Al centro ci sono portfolio e shooting; intorno, il
birdwatching e le consulenze cinofile. Sostituisce il vecchio WordPress su
[ireandlunaslife.it](https://ireandlunaslife.it). Costruito con **Astro** (TypeScript),
statico, pensato prima per il telefono.

> **Da dove viene.** La codebase è quella di
> [comunicazionecinofila](https://github.com/FrancescoCorbosiero/comunicazionecinofila)
> (testata in produzione su andreabellettati.it), nella versione del branch
> **`template-bacheca`**: sticker scontornati, nastri inclinati, polaroid con lo scotch,
> timbri ed etichette storte. Da `main` sono stati portati i fix successivi (l'anello del
> bottone "torna su"). Architettura, animazioni (GSAP + Lenis), form e deploy sono gli
> stessi; **design system, foto e testi sono di Irene**:
>
> - palette dal vecchio sito e dal logo: teal/laguna, corallo, giallo sole, prugna e lilla,
>   su un fondo latte caldo (`src/styles/brand.css`);
> - font **Lilita One** (titoli e nastri), **Nunito** (testo), **Pacifico** (il corsivo del
>   logo, per le note a mano), self-hosted;
> - sticker ricavati dalle foto vere di Irene e Luna (`scripts/make-stickers.py`).

Il vecchio sito è archiviato in [`legacy/`](legacy/README.md): testi, media originali,
screenshot e analisi dello stile.

## Comandi

> **Richiede Node ≥ 22.12** (Astro 6). Il repo include `.nvmrc`.

```bash
npm install        # installa le dipendenze
npm run dev        # sviluppo su http://localhost:4321
npm run build      # build statica in dist/
npm run preview    # anteprima della build
npm run check      # type-check (astro check)
npm run assets     # rigenera favicon + comprime le foto di public/assets
```

## Pagine

| URL | Cosa c'è |
|---|---|
| `/` | Hero, la bacheca di foto, gli shooting, chi siamo, i tre mondi (cani, foto, uccelli), come funziona, blog |
| `/portfolio` | La striscia di Luna, il ritratto da vicino, "dietro lo scatto" e le foto dei clienti (quando ci sono) |
| `/shooting` | I quattro shooting, come funziona, le regole sul set, il preventivo, le domande |
| `/birdwatching` | Le stagioni, le regole in natura, cinque posti in Lombardia, le foto (quando ci sono) |
| `/consulenze` | Educazione, Alimentazione (con il Google Form), Dog-sitting |
| `/chi-sono` | La storia di Irene (Rocky → Luna → diploma APNEC → obiettivo), il diploma, Instagram |
| `/blog`, `/blog/<slug>` | Il blog (Markdown in `src/content/articoli/`), con filtri e ricerca |
| `/contatti` | Modulo "Scrivimi" in tre passi + tutti i canali |

Gli URL del vecchio WordPress restano validi: `/chi-sono`, `/consulenze`, `/blog`,
`/contatti` sono gli stessi, e `/ireandlunaslife-blog` (il vecchio articolo) e `/feed`
reindirizzano (`redirects` in `astro.config.mjs`).

## Struttura

```
src/
  config.ts              # ⭐ contatti, link social, WhatsApp (vuoto), stile titoli
  lib/seo.ts             # default SEO + JSON-LD (Person/LocalBusiness/breadcrumb)
  layouts/Base.astro     # <head>: meta/OG, JSON-LD, font, ClientRouter
  components/            # Header, Footer, Sticker, Ticker, ArticleCard, PhotoGrid, icone…
  components/portfolio.ts # ⭐ le cartelle di src/assets/portfolio diventano gallerie
  scripts/site.ts        # nav, modulo "Scrivimi", ricerca blog, sticky CTA…
  scripts/motion.ts      # ⭐ animazioni GSAP + Lenis (API ad attributi: vedi l'intestazione)
  pages/                 # index, portfolio, shooting, birdwatching, consulenze, chi-sono, contatti, blog, 404, rss
  content/articoli/*.md  # articoli del blog
  styles/                # brand.css (design system), site.css, sections.css, motion.css…
  assets/                # foto (ottimizzate al build), portfolio/, sticker, illustrazioni, font
public/assets/           # favicon, anteprime social, foto degli articoli (vedi il README lì)
legacy/                  # archivio del vecchio WordPress
tools/legacy-scrape/     # lo script che ha creato l'archivio
server/, netlify/        # invio dei form via AWS SES (Docker o Netlify Function)
```

## Aggiungere foto al portfolio

Carica i file in `src/assets/portfolio/<cartella>/` e rifai il build: la galleria si compone da sola.

| Cartella | Dove compaiono le foto |
|---|---|
| `ritratti/`, `in-azione/`, `a-sei-zampe/`, `passeggiate/`, `feste/` | `/portfolio`, con un filtro per cartella |
| `birdwatching/` | `/birdwatching` |

- **Il nome del file è la didascalia** e il testo alternativo: `birba-corre-nel-prato.jpg` diventa
  «Birba corre nel prato». Un numero davanti (`01-…`) serve solo all'ordine. Con il nome della
  macchina fotografica (`IMG_1234.jpg`) la didascalia non compare.
- Formati: jpg, png, webp. Le foto **HEIC** dell'iPhone vanno prima convertite in jpg.
- Una cartella vuota non si vede; una cartella nuova diventa una nuova categoria.
- `src/assets/birdwatching.jpg`, se c'è, prende il posto del disegno nell'hero di `/birdwatching`.

## Aggiungere un articolo

Crea `src/content/articoli/mio-articolo.md` (il nome file è lo slug):

```md
---
title: "Titolo dell'articolo"
date: 2026-06-01
category: "Fotografia"   # Fotografia | Birdwatching | Educazione | Alimentazione | Dog-sitting | Racconti
excerpt: "Riassunto breve mostrato nelle card."
coverAlt: "Descrizione della copertina"
featured: false
---

Corpo dell'articolo in **Markdown**.
```

La copertina si collega da sola se carichi `public/assets/articolo-mio-articolo.jpg`. Gli articoli
di categoria Birdwatching compaiono anche in `/birdwatching`. Con `featured: true` (uno solo)
l'articolo apre il blog e la sezione blog della home.

## Contatti e WhatsApp

Tutto sta in [`src/config.ts`](./src/config.ts). Oggi **non c'è un numero di telefono**:
`WA_NUMBER` è vuoto, quindi bottoni WhatsApp, link `tel:` e il modale "scegli uno slot" non
compaiono, e il modulo "Scrivimi" invia un'email. Il codice WhatsApp della codebase originale
è rimasto: **scrivi il numero in `WA_NUMBER`** (es. `'393331234567'`), rifai il build e il
flusso WhatsApp-first si riattiva ovunque (header, footer, contatti, CTA, articoli).

## Form: email via AWS SES

Il modulo passa da un solo punto di uscita (`submitForm()` in `src/scripts/site.ts`); la
destinazione si decide al build con `PUBLIC_FORM_ENDPOINT` (vedi `src/config.ts`):

| `PUBLIC_FORM_ENDPOINT` | Dove finiscono i dati |
|---|---|
| `/api/form` (default nell'immagine Docker) | server Node del container → **email via AWS SES** |
| `/.netlify/functions/invia-form` | Netlify Function → **email via AWS SES** |
| vuota | Netlify Forms (dashboard Netlify) |

L'email arriva a Irene con Reply-To = l'email di chi scrive (e un bottone "Rispondi su
WhatsApp" se ha lasciato il telefono). Se l'invio fallisce, il sito propone un'email già
compilata. La logica è in `server/form-handler.mjs`.

**La polaroid del modulo** (`/contatti`): mentre si risponde, il ritratto del cane prende forma.
Disegno in `src/components/RitrattoCane.astro`, comportamento in `src/scripts/ritratto.ts`, stile
in `src/styles/ritratto.css`. Nessuna libreria in più. Chi vuole carica una foto vera: il browser
la rimpicciolisce (e toglie i dati GPS) e arriva dentro l'email. Con Netlify Forms, cioè senza
`PUBLIC_FORM_ENDPOINT`, il caricamento della foto non compare.

**Se il modulo non invia:** i log dicono che cosa correggere (righe `[form]`).

```bash
docker compose logs web | grep "\[form\]"
docker compose exec web node server/check-ses.mjs --invia   # controlla SES e manda una prova
```

Le chiavi AWS valgono per tutti i siti dell'account, ma SES accetta solo mittenti **verificati in
quella regione**: `AWS_REGION` deve essere la regione in cui è verificato il dominio di `SES_FROM`.
Dopo aver cambiato `.env` serve `docker compose up -d`: un `restart` non lo rilegge.

**Configurare SES (una volta):** verifica il dominio `ireandlunaslife.it` in SES (DKIM, SPF,
DMARC), esci dalla sandbox, crea un utente IAM con il solo permesso `ses:SendEmail`, poi copia
`.env.example` in `.env` e compila regione, chiavi, `SES_FROM` e `SES_TO`. Con
`SES_DRY_RUN=true` le email vengono solo stampate nei log.

## Deploy con Docker + Caddy

```bash
docker network create caddy          # una volta, se Caddy non l'ha già
cp .env.example .env                 # dominio + credenziali SES
docker compose up -d --build
```

L'immagine builda il sito con `PUBLIC_FORM_ENDPOINT=/api/form` e lo serve con
`server/index.mjs`; HTTPS e dominio li gestisce Caddy tramite label. In alternativa la build
statica gira su Netlify / Vercel / Cloudflare Pages (`npm run build`, output `dist/`).

**Dominio:** `https://ireandlunaslife.it`, impostato in `astro.config.mjs`, `src/config.ts`,
`public/robots.txt` e `.env.example`. Al momento del passaggio, punta i record DNS di
`ireandlunaslife.it` e `www` al server dove gira Caddy.

## Sticker

```bash
pip install "rembg[cpu]" scipy
python scripts/make-stickers.py
```

Scontorna gli originali in `legacy/media/library/` (modello BiRefNet, scaricato da GitHub al
primo uso) e salva in `src/assets/stickers/`. Nelle pagine:
`<Sticker src={...} width={240} rotate={-4} />`.

## Da completare

- **Foto**: quelle degli shooting e degli uccelli (vedi "Aggiungere foto al portfolio"). Oggi il
  portfolio mostra solo Luna e `/birdwatching` usa disegni.
- **Prezzi degli shooting**: oggi la pagina promette un preventivo scritto prima di fissare la data.
- **Numero WhatsApp** (se Irene vuole usarlo): `WA_NUMBER` in `src/config.ts`.
- **AWS SES**: dominio, sandbox, utente IAM, `.env`.
- **Rilettura di Irene**: testi di portfolio, shooting e birdwatching.
- **Verifica Search Console**: `GOOGLE_SITE_VERIFICATION` in `src/lib/seo.ts`.
