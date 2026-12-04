// Farbige Embleme aus dem Grafikpaket: kleine „Kern“-Embleme (nur das Sechseck), große Embleme
// (mit Aura, Orbit, Lorbeer; optional animiert) und gemalte Varianten für besondere Momente.
// Leistung: kleine SVG-Dateien (≈ 4 KB), werden vom Browser gecacht und erst beim Sichtbarwerden geladen.
import { el } from './zustand.js';
import { EMBLEM_INFO, KUNST } from './embleme-info.js';

export const designOrdner = () => (document.documentElement.dataset.design === 'hell' ? 'light' : 'dark');
export const emblemPfad = (name, { anim = false, design = designOrdner() } = {}) =>
  `assets/embleme/${design}/${anim ? 'anim/' : ''}${name}.svg`;

export const SELTENHEIT = {
  Standard: { name: 'Gewöhnlich', stufe: 1 },
  Selten: { name: 'Selten', stufe: 2 },
  Episch: { name: 'Episch', stufe: 3 },
  Legendaer: { name: 'Legendär', stufe: 4 },
  Mythisch: { name: 'Mythisch', stufe: 5 },
};
/** Farbe, Seltenheit (1–5), Aufstiegsstufe (0–9) und Animationsdauer eines Emblems */
export function emblemInfo(name) {
  const x = EMBLEM_INFO[name];
  if (!x) return { farbe: null, seltenheit: SELTENHEIT.Standard, stufe: 0, ms: 1000 };
  return { farbe: x[0], seltenheit: SELTENHEIT[x[1]] ?? SELTENHEIT.Standard, stufe: x[2], ms: x[3] };
}

/** Großes Emblem mit Aura (Detailfenster, Charakter); anim = spielt beim Erscheinen einmal ab */
export function emblemBild(name, { anim = false, klasse: k = '', alt = '', design = designOrdner() } = {}) {
  const statisch = emblemPfad(name, { design });
  const img = el('img', { class: `emblem-bild ${k}`, src: anim ? emblemPfad(name, { anim, design }) : statisch, alt, decoding: 'async' });
  if (anim) img.addEventListener('error', () => { img.src = statisch; }, { once: true });
  return img;
}

/** Kleines Emblem: nur das Sechseck (Ornamente ragen dezent heraus); zu = gesperrt (grau) */
export function kernEmblem(name, { h = 44, zu = false, klasse: k = '', titel = null } = {}) {
  return el('span', { class: `emb-kern${zu ? ' zu' : ''} ${k}`, style: `--h:${h}px`, title: titel },
    el('img', { src: emblemPfad(name), alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' }));
}

/**
 * Bühnen-Emblem für besondere Momente: gemalte Variante, wenn vorhanden (nur auf dunklem Grund),
 * sonst das animierte Vektor-Emblem. Dazu Funkeln – je seltener, desto mehr.
 */
export function buehnenEmblem(name, { design = 'dark', alt = '' } = {}) {
  const info = emblemInfo(name);
  const gemalt = design === 'dark' && KUNST.has(name);
  const bild = gemalt
    ? el('img', { class: 'kunst-bild', src: `assets/kunst/${name}.webp`, alt, decoding: 'async' })
    : emblemBild(name, { anim: true, design, alt, klasse: 'buehne-bild' });
  const funken = FUNKEN.slice(0, 2 + info.seltenheit.stufe * 2).map(([x, y, s, d]) =>
    el('i', { class: 'funke', style: `left:${x}%;top:${y}%;--s:${s};animation-delay:${d}s`, 'aria-hidden': 'true' }));
  return el('div', { class: `buehne${gemalt ? ' gemalt' : ''}`, style: `--dauer:${info.ms}ms` }, el('span', { class: 'buehne-glanz' }), bild, funken);
}
// feste Positionen (x %, y %, Größe, Verzögerung) – kein Zufall, damit nichts springt
const FUNKEN = [
  [12, 22, 1, 0.2], [86, 18, 0.8, 0.9], [8, 70, 0.7, 1.4], [91, 64, 1, 0.5], [50, 2, 0.9, 1.1], [24, 90, 0.6, 1.8],
  [76, 92, 0.7, 0.3], [2, 44, 0.6, 2.2], [97, 40, 0.6, 1.6], [36, 8, 0.5, 2.6], [64, 6, 0.6, 0.7], [50, 98, 0.8, 2],
];

/** Seltenheits-Plakette mit Rauten (◆◆◆◇◇) */
export function seltenheitsPlakette(name) {
  const s = emblemInfo(name).seltenheit;
  return el('div', { class: `lu-selten s${s.stufe}` },
    el('span', {}, 'Seltenheit: ', el('b', {}, s.name)),
    el('span', { class: 'lu-rauten', 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map((i) => el('i', { class: i <= s.stufe ? 'an' : '' }))));
}
