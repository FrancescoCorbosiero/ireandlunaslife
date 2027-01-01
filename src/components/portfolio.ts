/* =====================================================================
   Gallerie del portfolio: cartelle di foto che diventano pagine da sole.
   Ogni cartella in src/assets/portfolio/ è una categoria: carichi un file e
   al build successivo la foto compare in /portfolio (quelle della cartella
   birdwatching/ in /birdwatching). Una cartella vuota non lascia traccia.

   Il nome del file fa da descrizione: "birba-corre-nel-prato.jpg" diventa
   «Birba corre nel prato» (didascalia e testo alternativo). Un numero
   davanti ("01-birba-…") serve solo a decidere l'ordine.
   Gira solo lato server (frontmatter .astro), come lib/images.ts.
   ===================================================================== */
const PHOTOS = import.meta.glob<{ default: ImageMetadata }>(
  '../assets/portfolio/*/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}',
  { eager: true }
);

/** Etichette delle categorie, nell'ordine dei filtri. Una cartella nuova va
    in coda e prende l'etichetta dal proprio nome. */
const LABELS: Record<string, string> = {
  ritratti: 'Ritratti',
  'in-azione': 'In azione',
  'a-sei-zampe': 'A sei zampe',
  passeggiate: 'Passeggiate',
  feste: 'Feste',
  birdwatching: 'Birdwatching',
};
const ORDER = Object.keys(LABELS);

/** La cartella degli uccelli: ha la sua pagina, non entra in /portfolio. */
export const BIRDS = 'birdwatching';

export interface GalleryPhoto {
  img: ImageMetadata;
  folder: string;
  /** Etichetta della categoria (es. "In azione"). */
  category: string;
  alt: string;
  /** Assente se il file ha ancora il nome della macchina fotografica. */
  caption?: string;
}

/** "in-azione" → "In azione" (trattini e underscore diventano spazi). */
function humanize(slug: string): string {
  const text = slug.replace(/[-_\s]+/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Posizione nei filtri; le cartelle sconosciute finiscono in fondo. */
const rank = (folder: string): number => {
  const i = ORDER.indexOf(folder);
  return i === -1 ? ORDER.length : i;
};

const ALL: GalleryPhoto[] = Object.entries(PHOTOS)
  .map(([file, mod]) => {
    const [folder, name] = file.split('/').slice(-2);
    const category = LABELS[folder] ?? humanize(folder);
    const stem = name.replace(/\.[^.]+$/, '').replace(/^\d+[-_\s]+(?=\D)/, '');
    // IMG_1234, DSC00042, P1010203…: nomi da macchina, non descrizioni.
    const caption = /^[a-z_]{0,5}[-_\s]?\d+$/i.test(stem) ? undefined : humanize(stem);
    return { file, photo: { img: mod.default, folder, category, caption, alt: caption ?? `${category}: foto di Irene Bellapianta` } };
  })
  .sort((a, b) => rank(a.photo.folder) - rank(b.photo.folder) || a.file.localeCompare(b.file, 'it', { numeric: true }))
  .map(({ photo }) => photo);

/** Le foto dei cani (tutte le cartelle tranne gli uccelli). */
export const dogPhotos = (): GalleryPhoto[] => ALL.filter((p) => p.folder !== BIRDS);

/** Le foto degli uccelli. */
export const birdPhotos = (): GalleryPhoto[] => ALL.filter((p) => p.folder === BIRDS);
