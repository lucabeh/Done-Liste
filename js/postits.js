// Post-its auf der Fokus-Seite: frei verschiebbar, ein-/ausblendbar,
// Doppelklick auf eine freie Stelle legt ein neues an.
import * as api from './api.js';
import { $, el, fehler, speicher } from './zustand.js';

const FARBEN = ['sand', 'salbei', 'mauve', 'himmel'];
const ebene = $('#f-postits');
const knopf = $('#f-postits-knopf');
let postits = [];
let aufgabeId = null;
let sichtbar = speicher('postits') !== '0';
const speicherTimer = new Map();

const begrenzen = (v) => Math.min(0.92, Math.max(0, v));

export async function ladePostits(id) {
  aufgabeId = id;
  try { postits = await api.postitsVon(id); } catch (e) { postits = []; fehler(e, 'Post-its laden fehlgeschlagen'); }
  if (aufgabeId === id) render();
}

export function leerePostits() {
  aufgabeId = null;
  postits = [];
  ebene.replaceChildren();
  knopf.hidden = true;
}

function render() {
  knopf.hidden = !aufgabeId;
  knopf.textContent = `Post-its${postits.length ? ` · ${postits.length}` : ''}`;
  knopf.classList.toggle('aktiv', sichtbar);
  knopf.setAttribute('aria-pressed', String(sichtbar));
  ebene.hidden = !sichtbar;
  ebene.replaceChildren(...postits.map(postitEl));
}

function umschalten(an = !sichtbar) {
  sichtbar = an;
  speicher('postits', sichtbar ? '1' : '0');
  render();
}
knopf.addEventListener('click', () => umschalten());

/** Taste P im Fokus blendet Post-its ein/aus */
export function postitTaste(e) {
  if (e.key.toLowerCase() !== 'p' || !aufgabeId) return false;
  e.preventDefault();
  umschalten();
  return true;
}

function postitEl(p) {
  const text = el('textarea', {
    'aria-label': 'Post-it', placeholder: 'Notiz …',
    oninput: (e) => { p.text = e.target.value; speichereSpaeter(p, { text: p.text }); },
    onblur: () => { if (!p.text.trim()) loesche(p); },
  });
  text.value = p.text;
  const karte = el('div', {
    class: `postit farbe-${p.farbe}`, 'data-id': p.id,
    style: `left:${p.x * 100}%;top:${p.y * 100}%`,
  },
    el('div', { class: 'postit-kopf', title: 'Zum Verschieben ziehen' },
      el('button', {
        type: 'button', class: 'postit-farbe', title: 'Farbe wechseln', 'aria-label': 'Farbe wechseln',
        onclick: () => {
          p.farbe = FARBEN[(FARBEN.indexOf(p.farbe) + 1) % FARBEN.length];
          karte.className = `postit farbe-${p.farbe}`;
          speichereSpaeter(p, { farbe: p.farbe });
        },
      }),
      el('span', { class: 'platz' }),
      el('button', { type: 'button', class: 'postit-weg', 'aria-label': 'Post-it löschen', onclick: () => loesche(p) }, '×')),
    text);
  ziehbar(karte, karte.querySelector('.postit-kopf'), p);
  return karte;
}

function ziehbar(karte, griff, p) {
  let start = null;
  griff.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button') || window.matchMedia('(max-width: 760px)').matches) return;
    const r = karte.getBoundingClientRect();
    start = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    griff.setPointerCapture(e.pointerId);
    karte.classList.add('zieht');
  });
  griff.addEventListener('pointermove', (e) => {
    if (!start) return;
    const f = ebene.getBoundingClientRect();
    p.x = begrenzen((e.clientX - start.dx - f.left) / f.width);
    p.y = begrenzen((e.clientY - start.dy - f.top) / f.height);
    karte.style.left = `${p.x * 100}%`;
    karte.style.top = `${p.y * 100}%`;
  });
  griff.addEventListener('pointerup', () => {
    if (!start) return;
    start = null;
    karte.classList.remove('zieht');
    speichereSpaeter(p, { x: p.x, y: p.y }, 0);
  });
}

function speichereSpaeter(p, felder, ms = 600) {
  const alt = speicherTimer.get(p.id);
  clearTimeout(alt?.timer);
  const gesammelt = { ...(alt?.felder ?? {}), ...felder };
  speicherTimer.set(p.id, {
    felder: gesammelt,
    timer: setTimeout(async () => {
      speicherTimer.delete(p.id);
      try { await api.aenderePostit(p.id, gesammelt); } catch (e) { fehler(e, 'Post-it speichern fehlgeschlagen'); }
    }, ms),
  });
}

async function loesche(p) {
  clearTimeout(speicherTimer.get(p.id)?.timer);
  speicherTimer.delete(p.id);
  postits = postits.filter((x) => x.id !== p.id);
  render();
  try { await api.loeschePostit(p.id); } catch (e) { fehler(e, 'Löschen fehlgeschlagen'); }
}

async function neu(x, y) {
  if (!aufgabeId) return;
  const id = aufgabeId;
  try {
    const p = await api.neuesPostit({
      aufgabe_id: id, text: '', x: begrenzen(x), y: begrenzen(y), farbe: FARBEN[postits.length % FARBEN.length],
    });
    if (aufgabeId !== id) return;
    postits.push(p);
    umschalten(true);
    ebene.querySelector(`[data-id="${p.id}"] textarea`)?.focus();
  } catch (e) { fehler(e, 'Post-it anlegen fehlgeschlagen'); }
}

/** Doppelklick auf eine freie Stelle der Fokus-Seite */
export function postitNeuBeiDoppelklick(e) {
  if (e.target.closest('button, input, textarea, select, .f-seite, .postit, .pause-menue, .fokus-kopf, h1, .f-uhr, .chip')) return;
  const f = ebene.getBoundingClientRect();
  window.getSelection()?.removeAllRanges();
  neu((e.clientX - f.left) / f.width, (e.clientY - f.top) / f.height);
}

$('#f-postit-neu').addEventListener('click', () => neu(0.06 + (postits.length % 5) * 0.03, 0.14 + (postits.length % 5) * 0.05));
