// Post-its auf der Fokus-Seite: frei verschiebbar, einzeln einklappbar, alle ein-/ausblendbar (Auge).
// Neues Post-it: "+ Post-it" und dann an die gewünschte Stelle klicken (oder Doppelklick auf freie Fläche).
import * as api from './api.js';
import { $, el, fehler, speicher } from './zustand.js';

const FARBEN = [
  ['sand', 'Sand'], ['salbei', 'Salbei'], ['mauve', 'Mauve'], ['himmel', 'Himmel'], ['koralle', 'Koralle'], ['nebel', 'Nebel'],
];
const fokus = $('#fokus');
const ebene = $('#f-postits');
const knopf = $('#f-postits-knopf');
let postits = [];
let aufgabeId = null;
let sichtbar = speicher('postits') !== '0';
const speicherTimer = new Map();

const begrenzen = (v) => Math.min(0.92, Math.max(0, v));
const AUGE_AUF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const AUGE_ZU = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 0 0 4.4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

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
  platzierenAbbrechen();
}

function render() {
  knopf.hidden = !aufgabeId || !postits.length;
  knopf.innerHTML = `${sichtbar ? AUGE_AUF : AUGE_ZU}<span>${postits.length}</span>`;
  knopf.title = sichtbar ? 'Post-its ausblenden (P)' : 'Post-its einblenden (P)';
  knopf.setAttribute('aria-label', knopf.title);
  knopf.classList.toggle('aus', !sichtbar);
  ebene.hidden = !sichtbar;
  ebene.replaceChildren(...postits.map(postitEl));
}

function umschalten(an = !sichtbar) {
  sichtbar = an;
  speicher('postits', sichtbar ? '1' : '0');
  render();
}
knopf.addEventListener('click', () => umschalten());

// ---------- Platzieren-Modus ----------
export const platzierenAktiv = () => fokus.classList.contains('platzieren');

function platzierenStarten() {
  if (!aufgabeId) return;
  fokus.classList.add('platzieren');
  $('#f-platzier-hinweis').hidden = false;
}

export function platzierenAbbrechen() {
  fokus.classList.remove('platzieren');
  $('#f-platzier-hinweis').hidden = true;
}

$('#f-postit-neu').addEventListener('click', (e) => {
  e.stopPropagation();
  if (platzierenAktiv()) platzierenAbbrechen(); else platzierenStarten();
});

const freieStelle = (ziel) => !ziel.closest('button, input, textarea, select, .f-seite, .postit, .fokus-kopf, h1, .f-uhr, .chip');

// Klick im Platzieren-Modus setzt das Post-it genau dorthin
fokus.addEventListener('click', (e) => {
  if (!platzierenAktiv()) return;
  if (e.target.closest('#f-postit-neu')) return;
  e.preventDefault();
  e.stopPropagation();
  if (e.target.closest('.f-seite, .fokus-kopf')) { platzierenAbbrechen(); return; }
  const f = ebene.getBoundingClientRect();
  platzierenAbbrechen();
  neu((e.clientX - f.left) / f.width, (e.clientY - f.top) / f.height);
}, true);

/** Tasten im Fokus: P blendet ein/aus, Esc beendet den Platzieren-Modus */
export function postitTaste(e) {
  if (e.key === 'Escape' && platzierenAktiv()) { e.preventDefault(); platzierenAbbrechen(); return true; }
  if (e.key.toLowerCase() !== 'p' || !aufgabeId) return false;
  e.preventDefault();
  umschalten();
  return true;
}

/** Doppelklick auf eine freie Stelle der Fokus-Seite (Abkürzung) */
export function postitNeuBeiDoppelklick(e) {
  if (!freieStelle(e.target)) return;
  const f = ebene.getBoundingClientRect();
  window.getSelection()?.removeAllRanges();
  neu((e.clientX - f.left) / f.width, (e.clientY - f.top) / f.height);
}

// ---------- Ein Post-it ----------
const ueberschrift = (p) => (p.text.split('\n')[0].trim() || 'Notiz');

function postitEl(p) {
  const text = el('textarea', {
    'aria-label': 'Post-it', placeholder: 'Notiz … (erste Zeile = Überschrift)',
    oninput: (e) => { p.text = e.target.value; titel.textContent = ueberschrift(p); speichereSpaeter(p, { text: p.text }); },
    onblur: () => { if (!p.text.trim()) loesche(p); },
  });
  text.value = p.text;
  const titel = el('span', { class: 'postit-titel' }, ueberschrift(p));
  const farbLeiste = el('div', { class: 'postit-farben', hidden: true },
    FARBEN.map(([f, name]) => el('button', {
      type: 'button', class: `farbe-${f}${p.farbe === f ? ' aktiv' : ''}`, title: name, 'aria-label': name,
      onclick: () => {
        p.farbe = f;
        karte.className = `postit farbe-${f}${p.eingeklappt ? ' zu' : ''}`;
        farbLeiste.querySelectorAll('button').forEach((b) => b.classList.toggle('aktiv', b.classList.contains(`farbe-${f}`)));
        farbLeiste.hidden = true;
        speichereSpaeter(p, { farbe: f }, 0);
      },
    })));
  const karte = el('div', {
    class: `postit farbe-${p.farbe}${p.eingeklappt ? ' zu' : ''}`, 'data-id': p.id,
    style: `left:${p.x * 100}%;top:${p.y * 100}%`,
  },
    el('div', { class: 'postit-kopf', title: 'Zum Verschieben ziehen' },
      el('button', {
        type: 'button', class: 'postit-farbe', title: 'Farbe wählen', 'aria-label': 'Farbe wählen',
        onclick: () => { farbLeiste.hidden = !farbLeiste.hidden; },
      }),
      titel,
      el('button', {
        type: 'button', class: 'postit-klappe', title: p.eingeklappt ? 'Aufklappen' : 'Einklappen', 'aria-label': 'Ein-/Aufklappen',
        onclick: (e) => {
          p.eingeklappt = !p.eingeklappt;
          karte.classList.toggle('zu', p.eingeklappt);
          e.currentTarget.title = p.eingeklappt ? 'Aufklappen' : 'Einklappen';
          speichereSpaeter(p, { eingeklappt: p.eingeklappt }, 0);
        },
      }, '▾'),
      el('button', { type: 'button', class: 'postit-weg', 'aria-label': 'Post-it löschen', title: 'Löschen', onclick: () => loesche(p) }, '×')),
    farbLeiste,
    text);
  ziehbar(karte, karte.querySelector('.postit-kopf'), p);
  return karte;
}

// Zuletzt berührtes Post-it liegt immer im Vordergrund
let ebeneZ = 10;
function nachVorne(karte) {
  ebeneZ += 1;
  karte.style.zIndex = String(ebeneZ);
}

function ziehbar(karte, griff, p) {
  karte.addEventListener('pointerdown', () => nachVorne(karte));
  karte.addEventListener('focusin', () => nachVorne(karte));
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
      aufgabe_id: id, text: '', x: begrenzen(x), y: begrenzen(y), farbe: FARBEN[postits.length % FARBEN.length][0],
    });
    if (aufgabeId !== id) return;
    p.eingeklappt = p.eingeklappt ?? false;
    postits.push(p);
    umschalten(true);
    ebene.querySelector(`[data-id="${p.id}"] textarea`)?.focus();
  } catch (e) { fehler(e, 'Post-it anlegen fehlgeschlagen'); }
}
