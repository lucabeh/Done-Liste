// Drag & Drop für Aufgaben (nur Desktop). Jede <ul class="aufgabenliste" data-tag="…">
// ist ein Ziel; data-tag="" bedeutet "Ohne Tag".
import * as api from './api.js';
import { zustand, el, $$, render, fehler } from './zustand.js';

let gezogenId = null;
const platzhalter = el('li', { class: 'platzhalter', 'aria-hidden': 'true' });

function zielListe(ziel) {
  if (!(ziel instanceof Element)) return null;
  return ziel.closest('.aufgabenliste')
    || ziel.closest('[data-dropbereich]')?.querySelector('.aufgabenliste');
}

function nachbar(start, richtung) {
  let n = start?.[richtung];
  while (n && (!n.classList.contains('aufgabe') || n.dataset.id === gezogenId)) n = n[richtung];
  return n ? zustand.aufgaben.find((a) => a.id === n.dataset.id) : null;
}

function aufraeumen() {
  platzhalter.remove();
  $$('.wird-gezogen').forEach((x) => x.classList.remove('wird-gezogen'));
  $$('.drop-ziel').forEach((x) => x.classList.remove('drop-ziel'));
  gezogenId = null;
}

export function initDnd() {
  document.addEventListener('dragstart', (e) => {
    const li = e.target instanceof Element && e.target.closest('.aufgabe');
    if (!li) return;
    gezogenId = li.dataset.id;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', gezogenId);
    requestAnimationFrame(() => li.classList.add('wird-gezogen'));
  });

  document.addEventListener('dragover', (e) => {
    if (!gezogenId) return;
    const liste = zielListe(e.target);
    if (!liste) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    $$('.drop-ziel').forEach((x) => x !== liste && x.classList.remove('drop-ziel'));
    liste.classList.add('drop-ziel');
    const davor = [...liste.querySelectorAll('.aufgabe:not(.wird-gezogen)')]
      .find((k) => { const r = k.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    if (davor) { if (platzhalter.nextSibling !== davor) liste.insertBefore(platzhalter, davor); }
    else if (liste.lastElementChild !== platzhalter) liste.append(platzhalter);
  });

  document.addEventListener('drop', async (e) => {
    if (!gezogenId) return;
    const liste = zielListe(e.target);
    if (!liste || platzhalter.parentElement !== liste) { aufraeumen(); return; }
    e.preventDefault();

    const a = zustand.aufgaben.find((x) => x.id === gezogenId);
    const vorher = nachbar(platzhalter, 'previousElementSibling');
    const nachher = nachbar(platzhalter, 'nextElementSibling');
    const tag = liste.dataset.tag || null;
    aufraeumen();
    if (!a) return;

    let reihenfolge;
    if (vorher && nachher) reihenfolge = (vorher.reihenfolge + nachher.reihenfolge) / 2;
    else if (vorher) reihenfolge = vorher.reihenfolge + 1000;
    else if (nachher) reihenfolge = nachher.reihenfolge - 1000;
    else reihenfolge = 1000;

    // Top-Prio-Feld
    if (liste.dataset.top) {
      document.dispatchEvent(new CustomEvent('dl:top', { detail: { id: a.id, tag } }));
      return;
    }
    const felder = { geplanter_tag: tag, reihenfolge };
    if (liste.dataset.prio !== undefined) felder.prio = liste.dataset.prio === '1';
    const alt = { geplanter_tag: a.geplanter_tag, reihenfolge: a.reihenfolge, prio: a.prio };
    if ((alt.geplanter_tag || null) === tag && alt.reihenfolge === reihenfolge && (felder.prio === undefined || felder.prio === !!a.prio)) return;
    Object.assign(a, felder);
    render();
    try {
      await api.aendereAufgabe(a.id, felder);
    } catch (err) {
      Object.assign(a, alt);
      render();
      fehler(err, 'Verschieben fehlgeschlagen');
    }
  });

  document.addEventListener('dragend', aufraeumen);
}
