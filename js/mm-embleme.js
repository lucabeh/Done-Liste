// Embleme und Hintergründe für die Mindmap „Meine Reise“.
// Ziele und Lebensbereiche sind Sechseck-Embleme in ihrer Farbe. Je weiter du kommst, desto prächtiger werden sie
// (wie bei den Abzeichen): Doppelrahmen → Lorbeer → Orbit → Sternenkranz. Alles reines SVG, keine Bilddateien nötig.
// Gemalte Motive (assets/motive/<symbol>.webp, weiß auf Schwarz) werden – wenn vorhanden – in der Bereichsfarbe eingefärbt.
import { SYMBOL } from './journey.js';

const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}, ...kinder) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  for (const k of kinder.flat()) if (k) e.append(k);
  return e;
};
const f1 = (x) => x.toFixed(1);

/** Punkte eines Sechsecks (Spitze oben), beginnt oben und läuft im Uhrzeigersinn */
export const hexPunkte = (r) => Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI / 3) * i - Math.PI / 2;
  return `${f1(Math.cos(a) * r)},${f1(Math.sin(a) * r)}`;
}).join(' ');

/** gemalte Motive, die schon geliefert wurden (Dateiname = Symbolname) */
export const MOTIV_KUNST = new Set([]);

/** Pracht-Stufe 0–4 eines Ziels: Level 2 Doppelrahmen, 4 Lorbeer, 6 Orbit, 9 Strahlen (früh die erste Belohnung) */
export const prachtZiel = (level) => [2, 4, 6, 9].filter((g) => level >= g).length;
/** Pracht-Stufe eines Lebensbereichs nach der Summe der Level seiner Ziele */
export const prachtBereich = (summe) => [2, 6, 14, 26].filter((g) => summe >= g).length;

function lorbeer(r) {
  const g = svgEl('g', { class: 'mm-lorbeer' });
  for (let i = 0; i < 5; i++) {
    // linke Ranke von unten (115°) nach oben links (203°), rechte gespiegelt; Blätter liegen entlang der Ranke
    const grad = 115 + i * 22;
    const w = (grad * Math.PI) / 180;
    const x = Math.cos(w) * (r + 9);
    const y = Math.sin(w) * (r + 9);
    g.append(
      svgEl('ellipse', { cx: f1(x), cy: f1(y), rx: 2.1, ry: 5.2, transform: `rotate(${grad + 20} ${f1(x)} ${f1(y)})` }),
      svgEl('ellipse', { cx: f1(-x), cy: f1(y), rx: 2.1, ry: 5.2, transform: `rotate(${-grad - 20} ${f1(-x)} ${f1(y)})` }));
  }
  return g;
}

function orbit(r) {
  const R = r + 17;
  return svgEl('g', { class: 'mm-orbit' },
    svgEl('circle', { r: R }),
    [25, 145, 265].map((grad) => {
      const w = (grad * Math.PI) / 180;
      return svgEl('circle', { class: 'mm-orbit-punkt', cx: f1(Math.cos(w) * R), cy: f1(Math.sin(w) * R), r: 2.3 });
    }));
}

function strahlen(r) {
  const g = svgEl('g', { class: 'mm-strahlen' });
  for (let i = 0; i < 12; i++) {
    const w = (Math.PI / 6) * i - Math.PI / 2;
    const a = r + (i % 2 ? 23 : 22);
    const b = r + (i % 2 ? 27 : 32);
    g.append(svgEl('line', { x1: f1(Math.cos(w) * a), y1: f1(Math.sin(w) * a), x2: f1(Math.cos(w) * b), y2: f1(Math.sin(w) * b) }));
  }
  return g;
}

/** weiches Leuchten ohne Filter (zwei breite, transparente Rahmen) – schnell beim Verschieben/Zoomen */
export const glut = (r) => [
  svgEl('polygon', { class: 'mm-glut aussen', points: hexPunkte(r) }),
  svgEl('polygon', { class: 'mm-glut', points: hexPunkte(r) }),
];

/** Schmuck um das Sechseck je nach Pracht-Stufe */
export function pracht(r, stufe) {
  return [
    stufe >= 4 ? strahlen(r) : null,
    stufe >= 3 ? orbit(r) : null,
    stufe >= 2 ? lorbeer(r) : null,
    stufe >= 1 ? svgEl('polygon', { class: 'mm-hex-aussen', points: hexPunkte(r + 5) }) : null,
  ];
}

let motivNr = 0;
/** Motiv in der Mitte: gemaltes Bild (eingefärbt) oder Liniensymbol */
export function motiv(sym, groesse, klasse = '') {
  const h = groesse / 2;
  if (MOTIV_KUNST.has(sym)) {
    const id = `mm-motiv-${++motivNr}`;
    const bild = (k) => svgEl('image', { class: k, href: `assets/motive/${sym}.webp`, x: -h, y: -h, width: groesse, height: groesse });
    // Helligkeit des Bildes = Deckkraft der Bereichsfarbe; darüber das Bild selbst schwach für weiße Lichtkerne
    return svgEl('g', { class: `mm-motiv-kunst ${klasse}` },
      svgEl('mask', { id, maskUnits: 'userSpaceOnUse', x: -h, y: -h, width: groesse, height: groesse }, bild()),
      svgEl('rect', { class: 'mm-motiv-farbe', x: -h, y: -h, width: groesse, height: groesse, mask: `url(#${id})` }),
      bild('mm-motiv-licht'));
  }
  const g = svgEl('g', { class: `mm-sym ${klasse}`, transform: `translate(${f1(-h)},${f1(-h)}) scale(${(groesse / 24).toFixed(3)})` });
  g.innerHTML = SYMBOL[sym] ?? SYMBOL.funke;
  return g;
}

/** Hintergründe der Mindmap: CSS-Varianten sofort, Bilder (assets/hintergruende/<key>.webp) sobald geliefert */
export const MM_HINTERGRUENDE = [
  { key: 'raster', name: 'Punkte' },
  { key: 'sterne', name: 'Sternenhimmel', dunkel: true },
  { key: 'nebel', name: 'Nebel', dunkel: true },
  { key: 'linien', name: 'Höhenlinien' },
  { key: 'schlicht', name: 'Schlicht' },
];
/** gemalte Hintergründe, die schon geliefert wurden */
export const HINTERGRUND_BILDER = [];
for (const [key, name] of HINTERGRUND_BILDER) MM_HINTERGRUENDE.push({ key, name, dunkel: true, bild: `assets/hintergruende/${key}.webp` });
export const hintergrund = (key) => MM_HINTERGRUENDE.find((h) => h.key === key) ?? MM_HINTERGRUENDE[0];
