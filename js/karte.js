// Aufgabenkarte – wird in "Heute" und "Woche" verwendet.
import * as api from './api.js';
import { zustand, el, typName, dndAktiv, zeitDerAufgabe, render, fehler } from './zustand.js';
import { dauerUhr, ausIso, kurzDatum } from './datum.js';
import { laeuftFuer, umschalten, fertig, wiederOeffnen } from './timer.js';
import { faelligKurz, istBald } from './faellig.js';
import { oeffneFokus } from './fokus.js';

export async function setzePrio(a, prio) {
  const alt = a.prio;
  a.prio = prio;
  render();
  try { await api.aendereAufgabe(a.id, { prio }); } catch (e) { a.prio = alt; render(); fehler(e, 'Speichern fehlgeschlagen'); }
}

export function aufgabenKarte(a, { kompakt = false } = {}) {
  const laeuft = laeuftFuer(a.id);
  const zeit = zeitDerAufgabe(a.id);
  const typ = typName(a.typ_id);
  const istFertig = a.status === 'fertig';

  return el('li', {
    class: ['aufgabe', `bereich-${a.bereich}`, `status-${a.status}`, laeuft && 'laeuft', kompakt && 'kompakt', a.prio && 'prio']
      .filter(Boolean).join(' '),
    'data-id': a.id,
    draggable: dndAktiv() && !istFertig ? 'true' : 'false',
    tabindex: 0,
    onclick: (e) => { if (!e.target.closest('button')) oeffneFokus(a.id); },
    onkeydown: (e) => { if (e.key === 'Enter' && e.target === e.currentTarget) oeffneFokus(a.id); },
  },
    el('button', {
      class: 'check',
      title: istFertig ? 'Wieder öffnen' : 'Als erledigt markieren',
      'aria-label': istFertig ? 'Wieder öffnen' : 'Erledigt',
      onclick: () => (istFertig ? wiederOeffnen(a.id) : fertig(a.id)),
    }, '✓'),
    el('div', { class: 'a-inhalt' },
      el('span', { class: 'a-titel' }, a.titel),
      (typ || zeit > 0 || laeuft || a.status === 'pausiert' || a.uebernommen_aus || a.zieldatum || a._unter?.gesamt) ? el('span', { class: 'a-meta' },
        typ ? el('span', { class: 'chip' }, el('i', { class: 'punkt' }), typ) : null,
        a.zieldatum && !istFertig ? el('span', { class: `faellig-chip${istBald(a) ? ' bald' : ''}`, title: 'Zieldatum' }, faelligKurz(a.zieldatum)) : null,
        a._unter?.gesamt ? el('span', { class: 'unter-zahl', title: 'Unter-To-dos erledigt' }, `☑ ${a._unter.erledigt}/${a._unter.gesamt}`) : null,
        laeuft
          ? el('span', { class: 'zeit live', 'data-laufzeit': '' }, dauerUhr(Date.now() - Date.parse(zustand.laufend.start)))
          : zeit > 0 ? el('span', { class: 'zeit', title: 'Getrackt diese Woche' }, dauerUhr(zeit)) : null,
        a.status === 'pausiert' && !laeuft ? el('span', { class: 'status' }, 'pausiert') : null,
        a.uebernommen_aus && !istFertig ? el('span', { class: 'uebernommen', title: `Aus der Vorwoche übernommen (geplant für ${kurzDatum(ausIso(a.uebernommen_aus))})` }, '↻ übernommen') : null,
      ) : null,
    ),
    istFertig ? null : el('button', {
      class: 'stern',
      title: a.prio ? 'Prio entfernen' : 'Als Prio markieren',
      'aria-label': a.prio ? 'Prio entfernen' : 'Als Prio markieren',
      'aria-pressed': String(!!a.prio),
      onclick: () => setzePrio(a, !a.prio),
    }, a.prio ? '★' : '☆'),
    istFertig ? null : el('button', {
      class: 'play',
      title: laeuft ? 'Pause' : 'Timer starten',
      'aria-label': laeuft ? 'Pause' : 'Timer starten',
      onclick: () => umschalten(a.id),
    }, laeuft ? '❚❚' : '▶'),
  );
}
