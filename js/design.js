// Darstellung: Hell/Dunkel, Akzentfarbe (aus dem Logo-Set) und Hintergründe für Fokus & Meetings.
// Die Hintergründe sind hier im Code erzeugte Landschaften (SVG) – keine fremden Bilder, keine Lizenzfragen.
import * as api from './api.js';
import { zustand, $, el, fehler, speicher } from './zustand.js';

export const AKZENTE = [
  ['petrol', '#2E6E6A', 'Petrol'], ['gruen', '#2F8F5B', 'Grün'], ['blau', '#3B5BA9', 'Blau'], ['terrakotta', '#C2643A', 'Terrakotta'],
];

// ---------- Landschaften als SVG ----------
function welle(y, amp, wellen, phase, breite = 1600, hoehe = 1000) {
  const punkte = [];
  for (let x = 0; x <= breite; x += 20) {
    const w = (x / breite) * Math.PI * 2 * wellen + phase;
    punkte.push(`${x},${(y + amp * Math.sin(w) + amp * 0.35 * Math.sin(w * 2.3 + phase)).toFixed(1)}`);
  }
  return `M0,${hoehe} L${punkte.join(' L')} L${breite},${hoehe} Z`;
}

function landschaft({ himmel, sonne, schichten, sterne = false }) {
  const verlauf = himmel.map((f, i) => `<stop offset="${i / (himmel.length - 1)}" stop-color="${f}"/>`).join('');
  const sternpunkte = sterne
    ? Array.from({ length: 70 }, (_, i) => {
      const x = (i * 337) % 1600; const y = (i * 151) % 520; const r = (i % 3) * 0.5 + 0.6;
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${0.25 + (i % 4) * 0.15}"/>`;
    }).join('') : '';
  const sonnenkreis = sonne ? `<circle cx="${sonne.x}" cy="${sonne.y}" r="${sonne.r}" fill="${sonne.farbe}" opacity="${sonne.deckkraft ?? 0.9}"/>` : '';
  const ebenen = schichten.map((s) => `<path d="${welle(s.y, s.amp, s.wellen, s.phase)}" fill="${s.farbe}" opacity="${s.deckkraft ?? 1}"/>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="h" x1="0" y1="0" x2="0" y2="1">${verlauf}</linearGradient></defs><rect width="1600" height="1000" fill="url(#h)"/>${sternpunkte}${sonnenkreis}${ebenen}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export const HINTERGRUENDE = {
  ohne: { name: 'Ohne', bild: null },
  nebel: {
    name: 'Morgennebel',
    bild: landschaft({
      himmel: ['#c9d3d4', '#e4e3dc'], sonne: { x: 1150, y: 330, r: 70, farbe: '#f4efe2', deckkraft: 0.8 },
      schichten: [
        { y: 560, amp: 40, wellen: 1.3, phase: 0.5, farbe: '#a9b8b8', deckkraft: 0.55 },
        { y: 650, amp: 50, wellen: 1.1, phase: 2.1, farbe: '#8a9e9d', deckkraft: 0.7 },
        { y: 760, amp: 45, wellen: 1.6, phase: 4.0, farbe: '#5f7877' },
        { y: 880, amp: 30, wellen: 2.2, phase: 1.2, farbe: '#3f5655' },
      ],
    }),
  },
  wald: {
    name: 'Wald',
    bild: landschaft({
      himmel: ['#2c3b35', '#4f6457'],
      schichten: [
        { y: 520, amp: 60, wellen: 1.8, phase: 1.0, farbe: '#3d5246', deckkraft: 0.8 },
        { y: 640, amp: 55, wellen: 2.4, phase: 3.0, farbe: '#2e4337' },
        { y: 760, amp: 45, wellen: 3.1, phase: 0.3, farbe: '#21342a' },
        { y: 880, amp: 35, wellen: 3.8, phase: 2.2, farbe: '#16241d' },
      ],
    }),
  },
  duenen: {
    name: 'Dünen',
    bild: landschaft({
      himmel: ['#e9d6bd', '#f3e7d6'], sonne: { x: 400, y: 300, r: 90, farbe: '#f7d9a8', deckkraft: 0.75 },
      schichten: [
        { y: 620, amp: 50, wellen: 0.9, phase: 1.5, farbe: '#dcbf96' },
        { y: 720, amp: 60, wellen: 1.2, phase: 3.6, farbe: '#c9a476' },
        { y: 850, amp: 45, wellen: 1.0, phase: 0.4, farbe: '#b38a5c' },
      ],
    }),
  },
  meer: {
    name: 'Meer',
    bild: landschaft({
      himmel: ['#a9c0d1', '#dfe7ea'], sonne: { x: 1250, y: 260, r: 60, farbe: '#fbf6ea', deckkraft: 0.85 },
      schichten: [
        { y: 600, amp: 14, wellen: 4.0, phase: 0.2, farbe: '#7d9fb6' },
        { y: 690, amp: 18, wellen: 5.0, phase: 1.7, farbe: '#5f86a1' },
        { y: 790, amp: 22, wellen: 4.4, phase: 3.1, farbe: '#466f8c' },
        { y: 900, amp: 26, wellen: 3.6, phase: 4.6, farbe: '#33586f' },
      ],
    }),
  },
  abend: {
    name: 'Abend',
    bild: landschaft({
      himmel: ['#3b3150', '#b0727a', '#e5b38d'], sonne: { x: 800, y: 640, r: 120, farbe: '#f4c98f', deckkraft: 0.85 },
      schichten: [
        { y: 660, amp: 45, wellen: 1.4, phase: 2.3, farbe: '#6d4c63', deckkraft: 0.9 },
        { y: 770, amp: 50, wellen: 1.9, phase: 0.6, farbe: '#4b3549' },
        { y: 890, amp: 35, wellen: 2.6, phase: 3.9, farbe: '#2d2130' },
      ],
    }),
  },
  nacht: {
    name: 'Nacht',
    bild: landschaft({
      himmel: ['#10161f', '#24324a'], sterne: true, sonne: { x: 1240, y: 220, r: 46, farbe: '#e9e4d4', deckkraft: 0.9 },
      schichten: [
        { y: 700, amp: 55, wellen: 1.5, phase: 1.1, farbe: '#1c2636' },
        { y: 820, amp: 45, wellen: 2.1, phase: 3.3, farbe: '#141c28' },
        { y: 920, amp: 30, wellen: 2.8, phase: 0.2, farbe: '#0d131c' },
      ],
    }),
  },
};

// ---------- Anwenden ----------
export function wendeDesignAn(e = zustand.einstellungen ?? {}) {
  const design = e.design || 'dunkel';
  const akzent = e.akzent || 'petrol';
  const hintergrund = HINTERGRUENDE[e.hintergrund] ? e.hintergrund : 'ohne';
  const wurzel = document.documentElement;
  wurzel.dataset.design = design;
  wurzel.dataset.akzent = akzent;
  wurzel.dataset.hintergrund = hintergrund;
  const bild = HINTERGRUENDE[hintergrund].bild;
  if (bild) wurzel.style.setProperty('--fokus-bild', bild); else wurzel.style.removeProperty('--fokus-bild');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', design === 'hell' ? '#F6F5F1' : '#1B1F24');
  speicher('design', JSON.stringify({ design, akzent, hintergrund }));
}

async function aendere(felder) {
  zustand.einstellungen = { ...(zustand.einstellungen ?? {}), ...felder };
  wendeDesignAn();
  renderDesignAuswahl();
  try {
    zustand.einstellungen = { ...zustand.einstellungen, ...(await api.speichereEinstellungen(felder)) };
  } catch (err) { fehler(err, 'Darstellung speichern fehlgeschlagen'); }
}

// ---------- Auswahl im Einstellungen-Dialog ----------
export function renderDesignAuswahl() {
  const e = zustand.einstellungen ?? {};
  const design = e.design || 'dunkel';
  const akzent = e.akzent || 'petrol';
  const hg = e.hintergrund || 'ohne';
  $('#es-design').replaceChildren(...[['dunkel', 'Dunkel'], ['hell', 'Hell']].map(([wert, name]) => el('button', {
    type: 'button', class: design === wert ? 'aktiv' : '', 'aria-pressed': String(design === wert),
    onclick: () => aendere({ design: wert }),
  }, name)));
  $('#es-akzent').replaceChildren(...AKZENTE.map(([wert, farbe, name]) => el('button', {
    type: 'button', class: `farbpunkt${akzent === wert ? ' aktiv' : ''}`, title: name, 'aria-label': name,
    'aria-pressed': String(akzent === wert), style: `--punkt:${farbe}`,
    onclick: () => aendere({ akzent: wert }),
  })));
  $('#es-hintergrund').replaceChildren(...Object.entries(HINTERGRUENDE).map(([wert, h]) => el('button', {
    type: 'button', class: `hg-vorschau${hg === wert ? ' aktiv' : ''}`, title: h.name, 'aria-pressed': String(hg === wert),
    style: h.bild ? `background-image:${h.bild}` : '',
    onclick: () => aendere({ hintergrund: wert }),
  }, el('span', {}, h.name))));
}
