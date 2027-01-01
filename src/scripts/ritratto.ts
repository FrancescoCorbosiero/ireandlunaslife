/* =====================================================================
   Contatti: la polaroid che si sviluppa.
   Ogni risposta del modulo cambia il ritratto (components/RitrattoCane.astro):
   nome → didascalia e medaglietta; orecchie e manto → il muso; servizio → la
   scena; carattere → l'espressione. Oppure una foto vera, rimpicciolita qui
   nel browser e allegata al messaggio.
   L'invio resta di site.ts, che avvisa con due eventi sul form: 'passo' e
   'inviato'. Senza JavaScript il modulo funziona lo stesso.
   ===================================================================== */
import { gsap } from 'gsap';
import { scrollToTarget } from './motion';

/** Inclinazione di riposo della polaroid (come in ritratto.css). */
const POSA = -3;
const fermo = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Manti: base, scuro, chiaro + come si distribuiscono. */
const MANTI: Record<string, { c: [string, string, string]; macchia: boolean; focato?: boolean }> = {
  Grigio: { c: ['#8d9aa6', '#3c434c', '#f3ece2'], macchia: true },
  Miele: { c: ['#e3a04f', '#b87430', '#fbe6c4'], macchia: false },
  Cioccolato: { c: ['#7a4a2e', '#55301c', '#b98662'], macchia: false },
  'Bianco e nero': { c: ['#fdf8f1', '#2b2629', '#ffffff'], macchia: true },
  'Nero focato': { c: ['#37302f', '#1f1a1b', '#c98546'], macchia: false, focato: true },
  Crema: { c: ['#f6e4c8', '#dcbf94', '#fffaf1'], macchia: false },
};

/* Inizio del valore del servizio → scena. */
const SCENE: [string, string][] = [
  ['Ritratto', 'ritratto'],
  ['In azione', 'azione'],
  ['A sei zampe', 'sei-zampe'],
  ['Passeggiata', 'passeggiata'],
  ['Educazione', 'educazione'],
  ['Alimentazione', 'alimentazione'],
  ['Dog-sitting', 'dog-sitting'],
];

/* Quello che Irene "risponde" mentre scrivi. */
const NOTE_TRATTI: Record<string, string> = {
  Cucciolo: 'scatto veloce, allora',
  Anziano: 'con tutte le pause che vuole',
  Timido: 'nessuna fretta, promesso',
  Vulcano: 'mi scaldo le gambe',
  Coccolone: 'questo muso…',
  Goloso: 'ci capiremo benissimo',
};
const NOTE_SCENE: Record<string, string> = {
  base: 'lo decidiamo insieme',
  ritratto: 'luci pronte',
  azione: 'al mio via… via!',
  'sei-zampe': 'stringetevi un po’',
  passeggiata: 'guinzaglio e si va',
  educazione: 'un passo alla volta',
  alimentazione: 'che profumino',
  'dog-sitting': 'il divano è suo',
};

function initRitratto(): void {
  const studio = document.querySelector<HTMLElement>('[data-rt-studio]');
  const form = studio?.querySelector<HTMLFormElement>('[data-stepform]');
  const pol = studio?.querySelector<HTMLElement>('[data-ritratto]');
  const svg = pol?.querySelector<SVGSVGElement>('[data-rt-svg]');
  if (!studio || !form || !pol || !svg) return;

  const $ = <T extends Element>(s: string): T | null => svg.querySelector<T>(s);
  const $$ = <T extends Element>(s: string): T[] => Array.from(svg.querySelectorAll<T>(s));
  const vedi = (el: SVGElement, si: boolean): void => {
    el.style.display = si ? '' : 'none';
  };
  const campo = (n: string): string => (new FormData(form).get(n) ?? '').toString().trim();
  const nomeEl = pol.querySelector<HTMLElement>('[data-rt-nome]');
  const nota = studio.querySelector<HTMLElement>('[data-rt-nota]');
  const iniziale = $<SVGTextElement>('[data-rt-iniziale]');
  const testa = $<SVGGElement>('[data-rt-testa]');
  const occhi = $$<SVGGElement>('[data-rt-occhio]');
  const iridi = $$<SVGGElement>('[data-rt-iride]');
  const perni = $$<SVGGElement>('[data-rt-perno]');
  const fotoInput = studio.querySelector<HTMLInputElement>('[data-rt-foto-input]');
  const fotoCampo = studio.querySelector<HTMLInputElement>('[data-rt-foto-campo]');
  const fotoMsg = studio.querySelector<HTMLElement>('[data-rt-foto-msg]');
  const fotoVia = studio.querySelector<HTMLButtonElement>('[data-rt-foto-via]');
  const disegno = studio.querySelector<HTMLElement>('[data-rt-disegno]');
  const salva = studio.querySelector<HTMLButtonElement>('[data-rt-salva]');
  let scena = 'base';
  let foto = '';
  let inviato = false;
  let nomeInviato = '';

  /* ── Didascalie ─────────────────────────────────────────────── */
  function scrivi(testo: string): void {
    if (!nota || nota.textContent === testo) return;
    nota.textContent = testo;
    if (!fermo()) gsap.fromTo(nota, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out', overwrite: true });
  }
  function nome(): string {
    // Dopo l'invio il modulo si svuota, ma la polaroid resta sua.
    return nomeInviato || campo('cane').replace(/\s+/g, ' ');
  }
  function aggiornaNome(): void {
    const n = nome();
    if (nomeEl) {
      nomeEl.textContent = n || 'chi sarà?';
      nomeEl.classList.toggle('is-vuoto', !n);
      // Un nome lungo si stringe per stare sulla cornice.
      nomeEl.style.scale = '1';
      const largo = (nomeEl.parentElement?.clientWidth ?? 0) - 10;
      if (largo > 0 && nomeEl.offsetWidth > largo) nomeEl.style.scale = String(largo / nomeEl.offsetWidth);
    }
    if (iniziale) iniziale.textContent = n ? (Array.from(n)[0] ?? '?').toUpperCase() : '?';
    studio!.querySelectorAll<HTMLElement>('[data-nome-cane]').forEach((el) => {
      el.textContent = n || el.dataset.nomeCane || '';
    });
    svg!.setAttribute('aria-label', n ? `Il ritratto di ${n}` : 'Il ritratto del tuo cane, in costruzione');
  }

  /* ── Il muso ────────────────────────────────────────────────── */
  function aggiornaMuso(): void {
    const orecchie = campo('orecchie');
    if (orecchie) $$<SVGElement>('[data-orecchie]').forEach((g) => vedi(g, g.dataset.orecchie === orecchie.toLowerCase()));
    const m = MANTI[campo('manto')] ?? MANTI.Grigio;
    m.c.forEach((c, i) => svg!.style.setProperty(`--m${i + 1}`, c));
    $$<SVGElement>('[data-macchia]').forEach((g) => vedi(g, g.dataset.macchia === 'focato' ? !!m.focato : m.macchia));
    const tratti = new FormData(form!).getAll('carattere').map(String);
    $$<SVGElement>('[data-tratto]').forEach((g) => vedi(g, tratti.includes(g.dataset.tratto ?? '')));
    const goloso = tratti.includes('Goloso');
    const aperta = !goloso && !tratti.includes('Timido') && (tratti.includes('Vulcano') || scena === 'azione' || inviato);
    $$<SVGElement>('[data-bocca]').forEach((g) => vedi(g, g.dataset.bocca === (aperta ? 'aperta' : 'chiusa') && !goloso));
    // Cuccioli: occhi grandi. Timidi: testa bassa e orecchie indietro.
    const timido = tratti.includes('Timido');
    const t = { duration: fermo() ? 0 : 0.55, ease: 'back.out(2)' };
    gsap.to(occhi, { scale: tratti.includes('Cucciolo') ? 1.28 : 1, transformOrigin: '50% 50%', ...t });
    gsap.to(perni, { rotation: timido ? -16 : 0, transformOrigin: '70% 95%', ...t, overwrite: 'auto' });
    if (testa) gsap.to(testa, { y: timido ? 12 : 0, rotation: timido ? -6 : 0, svgOrigin: '200 300', ...t, overwrite: 'auto' });
  }
  function aggiornaScena(): boolean {
    const v = campo('servizio');
    const nuova = SCENE.find(([k]) => v.startsWith(k))?.[1] ?? 'base';
    if (nuova === scena) return false;
    scena = nuova;
    $$<SVGElement>('[data-scena]').forEach((g) => vedi(g, g.dataset.scena === scena));
    // "A sei zampe": il cane si sposta per far posto alla persona.
    const cane = $<SVGGElement>('[data-rt-cane]');
    if (cane) gsap.to(cane, { x: scena === 'sei-zampe' ? -52 : 0, y: scena === 'sei-zampe' ? 22 : 0, duration: fermo() ? 0 : 0.6, ease: 'back.out(1.6)' });
    return true;
  }
  function sviluppa(): void {
    const fatti = [nome(), form!.querySelector('[data-toccato]') || foto, campo('servizio'), campo('nome'), campo('email')].filter(Boolean).length;
    svg!.style.setProperty('--sv', inviato ? '1' : String(Math.min(1, 0.12 + fatti * 0.19)));
  }

  /* ── Gesti ──────────────────────────────────────────────────── */
  function guizzo(): void {
    if (fermo() || foto) return;
    gsap.fromTo(perni, { rotation: '+=0' }, { keyframes: { rotation: ['+=11', '-=17', '+=6'] }, duration: 0.45, ease: 'power1.inOut', transformOrigin: '70% 95%' });
  }
  function inclina(gradi: number): void {
    if (fermo() || foto || !testa) return;
    gsap.to(testa, { rotation: gradi, svgOrigin: '200 300', duration: 0.5, ease: 'back.out(2.4)', overwrite: 'auto' });
  }
  function dondola(): void {
    if (!fermo()) gsap.fromTo(pol!, { rotation: POSA }, { keyframes: { rotation: [POSA - 3, POSA + 2.4, POSA - 1.4, POSA + 0.6, POSA] }, duration: 0.85, ease: 'none', overwrite: 'auto' });
  }
  function scatta(forza = 0.85): void {
    const f = pol!.querySelector('[data-rt-flash]');
    if (f && !fermo()) gsap.fromTo(f, { opacity: forza }, { opacity: 0, duration: 0.55, ease: 'power2.out', overwrite: true });
  }
  function guarda(x: number, y: number): void {
    const r = svg!.getBoundingClientRect();
    if (!r.width || foto) return;
    const dx = x - (r.left + r.width / 2);
    const dy = y - (r.top + r.height * 0.46);
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.min(1, d / 160) * 6;
    gsap.to(iridi, { x: (dx / d) * k, y: (dy / d) * k, duration: fermo() ? 0 : 0.35, ease: 'power2.out', overwrite: 'auto' });
  }
  function battito(): void {
    if (!studio!.isConnected) return;
    if (!fermo() && !foto && !document.hidden) {
      gsap.to(occhi, { scaleY: 0.08, transformOrigin: '50% 50%', duration: 0.07, yoyo: true, repeat: 1, overwrite: false });
    }
    gsap.delayedCall(gsap.utils.random(2.6, 5.5), battito);
  }

  /* ── Ascolto del modulo ─────────────────────────────────────── */
  form.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    if (t === fotoInput) return;
    if (t.name === 'cane') {
      aggiornaNome();
      guizzo();
      dondola();
      const n = nome();
      scrivi(n ? `piacere, ${n}!` : 'come si chiama?');
    } else if (t.name === 'orecchie' || t.name === 'manto') {
      t.closest('[data-rt-set]')?.setAttribute('data-toccato', '');
      aggiornaMuso();
      if (t.name === 'orecchie') guizzo();
      scrivi(t.name === 'orecchie' ? 'gli somiglia?' : 'bel manto');
    } else if (t.name === 'servizio') {
      if (aggiornaScena()) {
        scatta(0.6);
        aggiornaMuso();
      }
      scrivi(NOTE_SCENE[scena]);
    } else if (t.name === 'carattere') {
      aggiornaMuso();
      dondola();
      scrivi(t.checked ? NOTE_TRATTI[t.value] : 'meglio così?');
    } else if (t.name === 'animale') {
      inclina(t.value.length % 24 < 12 ? 7 : -7);
      scrivi('ti ascolto');
    }
    sviluppa();
  });
  // Lo sguardo va al campo in cui si scrive, o segue il mouse.
  form.addEventListener('focusin', (e) => {
    const r = (e.target as HTMLElement).getBoundingClientRect();
    guarda(r.left + Math.min(r.width, 240) / 2, r.top + r.height / 2);
  });
  studio.closest('section')?.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') guarda(e.clientX, e.clientY);
  });
  pol.querySelector('.rt-photo')?.addEventListener('click', () => {
    scatta();
    guizzo();
    dondola();
  });
  form.addEventListener('passo', (e) => {
    const { i } = (e as CustomEvent<{ i: number }>).detail;
    const n = nome();
    scrivi([n ? `piacere, ${n}!` : 'come si chiama?', 'e adesso la scena', n ? `${n} è in posa` : 'quasi fatto'][i] ?? '');
  });
  form.addEventListener('inviato', () => {
    nomeInviato = nome();
    inviato = true;
    aggiornaMuso();
    sviluppa();
    studio.classList.add('is-inviato');
    scrivi('eccoci qua!');
    // Su telefono la conferma sta sotto: si torna su, a vedere la polaroid finita.
    const top = studio.getBoundingClientRect().top;
    if (top < 110) scrollToTarget(Math.max(0, window.scrollY + top - 110));
    scatta(1);
    const timbro = pol.querySelector('[data-rt-timbro]');
    if (timbro && !fermo()) gsap.from(timbro, { scale: 2.6, opacity: 0, duration: 0.35, delay: 0.55, ease: 'power3.in' });
    dondola();
    if (fotoCampo) fotoCampo.value = '';
  });

  /* ── La foto vera ───────────────────────────────────────────── */
  function mostraFoto(url: string): void {
    foto = url;
    const im = $<SVGImageElement>('[data-rt-foto]');
    if (im) {
      if (url) im.setAttribute('href', url);
      else im.removeAttribute('href');
      vedi(im, !!url);
    }
    if (fotoCampo) fotoCampo.value = url;
    if (fotoVia) fotoVia.hidden = !url;
    if (disegno) {
      disegno.hidden = !!url;
      // Con la foto, orecchie e manto disegnati non servono: non si inviano.
      disegno.querySelectorAll('input').forEach((inp) => (inp.disabled = !!url));
    }
    sviluppa();
  }
  fotoInput?.addEventListener('change', async () => {
    const file = fotoInput.files?.[0];
    fotoInput.value = '';
    if (!file) return;
    if (fotoMsg) fotoMsg.textContent = 'Un attimo…';
    try {
      const url = await rimpicciolisci(file);
      mostraFoto(url);
      scatta(1);
      dondola();
      scrivi(nome() ? `ma ciao, ${nome()}!` : 'ma ciao!');
      if (fotoMsg) fotoMsg.textContent = 'La foto parte insieme al messaggio, solo verso di me.';
    } catch {
      if (fotoMsg) fotoMsg.textContent = 'Questa foto non riesco ad aprirla. Prova con un jpg o un png, oppure usa il disegno.';
    }
  });
  fotoVia?.addEventListener('click', () => {
    mostraFoto('');
    aggiornaMuso();
    if (fotoMsg) fotoMsg.textContent = '';
    fotoInput?.focus();
  });

  /* ── Il ricordo: la polaroid da salvare ─────────────────────── */
  salva?.addEventListener('click', async () => {
    salva.disabled = true;
    try {
      const blob = await componiPolaroid(svg, nome() || 'il mio cane');
      const file = new File([blob], `polaroid-${slug(nome()) || 'cane'}.png`, { type: 'image/png' });
      const tattile = window.matchMedia('(pointer: coarse)').matches;
      if (tattile && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] }).catch(() => undefined);
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      }
    } catch {
      salva.textContent = 'Non ci riesco: fai uno screenshot!';
    }
    salva.disabled = false;
  });

  /* ── Su telefono: quando la polaroid sta per uscire, diventa piccola e
     resta in cima, così si vede cambiare mentre si sceglie ───────── */
  const soglia = studio.querySelector('[data-rt-soglia]');
  if (soglia && 'IntersectionObserver' in window) {
    new IntersectionObserver(([v]) => studio.classList.toggle('is-mini', !v.isIntersecting && v.boundingClientRect.top < 100), {
      rootMargin: '-76px 0px 0px 0px',
    }).observe(soglia);
  }

  /* ── Avvio ──────────────────────────────────────────────────── */
  aggiornaNome();
  aggiornaScena();
  aggiornaMuso();
  sviluppa();
  gsap.delayedCall(2, battito);
}

const slug = (s: string): string =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** JPEG di al massimo 1000px e ~400 kB. Ridisegnandola spariscono anche i dati GPS. */
async function rimpicciolisci(file: File): Promise<string> {
  const src = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    for (const [lato, q] of [[1000, 0.82], [900, 0.7], [700, 0.62]] as const) {
      const k = Math.min(1, lato / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * k));
      c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext('2d');
      if (!g) break;
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      const url = c.toDataURL('image/jpeg', q);
      if (url.startsWith('data:image/jpeg') && url.length < 560_000) return url;
    }
    throw new Error('foto troppo grande');
  } finally {
    URL.revokeObjectURL(src);
  }
}

/** La polaroid come PNG 1000×1200: il ritratto più la scritta a mano. */
async function componiPolaroid(svg: SVGSVGElement, nome: string): Promise<Blob> {
  const copia = svg.cloneNode(true) as SVGSVGElement;
  copia.setAttribute('width', '880');
  copia.setAttribute('height', '924');
  const src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copia)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = src;
    await img.decode();
    const script = getComputedStyle(svg.closest('figure')?.querySelector('figcaption') ?? svg).fontFamily;
    await document.fonts.load(`84px ${script}`).catch(() => undefined);
    const c = document.createElement('canvas');
    c.width = 1000;
    c.height = 1200;
    const g = c.getContext('2d');
    if (!g) throw new Error('canvas');
    g.fillStyle = '#fff';
    g.fillRect(0, 0, 1000, 1200);
    g.drawImage(img, 60, 60, 880, 924);
    g.fillStyle = '#211a1c';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `84px ${script}`;
    g.fillText(nome, 500, 1070, 860);
    g.globalAlpha = 0.5;
    g.font = `26px ${getComputedStyle(document.body).fontFamily}`;
    g.fillText('ireandlunaslife.it', 500, 1156);
    return await new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('png'))), 'image/png'));
  } finally {
    URL.revokeObjectURL(src);
  }
}

document.addEventListener('astro:page-load', initRitratto);
