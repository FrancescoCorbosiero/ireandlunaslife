# Foto del sito: carica il file col nome giusto e via

Ci sono due cartelle di foto:

- **`src/assets/`**: le foto delle pagine. Astro le ottimizza al build (webp
  responsive). Ogni foto ha un nome che dice cosa raffigura; per cambiarla basta
  caricare un file con lo **stesso nome** (jpg consigliato). Le foto degli shooting
  e degli uccelli vanno in `src/assets/portfolio/<cartella>/`, con il nome che vuoi.
- **`public/assets/`** (qui): favicon, anteprime social e foto degli articoli,
  servite così come sono. Dopo un cambio: `npm run assets` (comprime le foto e,
  se hai cambiato `logo.jpg`, rigenera favicon e icone).

## `public/assets/`

| File | A cosa serve |
|---|---|
| `logo.jpg` | Avatar tondo in header e footer, sorgente delle favicon (quadrato, ≥ 512px) |
| `og-home.jpg` | Anteprima social di home e contatti (**1200×630**) |
| `og-portfolio.jpg`, `og-shooting.jpg`, `og-birdwatching.jpg` | Anteprime social delle pagine omonime (**1200×630**) |
| `hero.jpg`, `chi-sono.jpg` | Anteprime social di Consulenze e Chi sono, dati strutturati |
| `articolo-<slug>.jpg` | Copertina dell'articolo `src/content/articoli/<slug>.md` (si collega da sola) |
| `blog/*.jpg` | Foto dentro gli articoli |

## `src/assets/`

| File | Dove compare |
|---|---|
| `luna-sguardo.jpg` | Home (disco dell'hero e bacheca), Portfolio (il ritratto da vicino), Shooting (Ritratto) |
| `hero.jpg` | Chi sono, la polaroid "felici e insieme" |
| `chi-sono.jpg` | Home, la foto ad arco di "Chi siamo" |
| `irene-luna-selfie.jpg` | Chi sono, il ritratto dell'hero (lo sostituisce `ritratto.jpg`, se lo carichi) |
| `irene-lago.jpg` | Home (polaroid dell'approccio), Shooting (Passeggiata fotografica), Consulenze (Educazione), Chi sono |
| `luna-ciotola.jpg` | Home (polaroid "la pappa!"), Portfolio (striscia), Consulenze (Alimentazione) |
| `dog-sitting.jpg` | Consulenze (Dog-sitting) |
| `certificato.jpg` | Chi sono, il diploma |
| `luna-campo.jpg`, `luna-natale.jpg` | Home (bacheca), Portfolio (striscia e "dietro lo scatto"), Chi sono (riquadro Instagram); `luna-campo.jpg` anche in Shooting (In azione) |
| `luna-panchina.jpg`, `luna-ritratto.jpg`, `luna-erba.jpg` | Home (bacheca), Portfolio (striscia) |
| `luna-prato.jpg` | Portfolio (striscia e "dietro lo scatto") |
| `luna-bacio.jpg` | Shooting (A sei zampe), Chi sono (polaroid "un bacio") |
| `birdwatching.jpg` | Non c'è ancora: se la carichi, sostituisce il disegno nell'hero di Birdwatching |
| `portfolio/ritratti/`, `in-azione/`, `a-sei-zampe/`, `passeggiate/`, `feste/` | Portfolio, la galleria dei clienti (il nome del file è la didascalia) |
| `portfolio/birdwatching/` | Birdwatching, la galleria degli uccelli |
| `team-branco.png` | Card Team Branco (home e contatti) |

## Sticker e disegni

Le foto scontornate con il bordo bianco stanno in `src/assets/stickers/` e si
rigenerano con `python scripts/make-stickers.py` partendo dagli originali ad alta
risoluzione in `legacy/media/library/` (vedi l'intestazione dello script).

Il martin pescatore (`stickers/martin-pescatore.svg`) e il canneto
(`src/assets/illustrazioni/canneto.svg`) sono invece disegni vettoriali: tengono il posto
delle foto di uccelli finché non ci sono.

Se dalla bacheca della home o dalla striscia del portfolio manca una foto, quella
polaroid non compare e il resto della pagina non cambia.
