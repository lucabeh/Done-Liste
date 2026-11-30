// Aufgabenkarte – wird in "Heute" und "Woche" verwendet.
import { zustand, el, typName, dndAktiv, zeitDerAufgabe } from './zustand.js';
import { dauerUhr, ausIso, kurzDatum } from './datum.js';
import { laeuftFuer, umschalten, fertig, wiederOeffnen } from './timer.js';
import { oeffneFokus } from './fokus.js';

export function aufgabenKarte(a, { kompakt = false } = {}) {
  const laeuft = laeuftFuer(a.id);
  const zeit = zeitDerAufgabe(a.id);
  const typ = typName(a.typ_id);
  const istFertig = a.status === 'fertig';

  return el('li', {
    class: ['aufgabe', `bereich-${a.bereich}`, `status-${a.status}`, laeuft && 'laeuft', kompakt && 'kompakt']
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
      (typ || zeit > 0 || laeuft || a.status === 'pausiert' || a.uebernommen_aus) ? el('span', { class: 'a-meta' },
        typ ? el('span', { class: 'chip' }, el('i', { class: 'punkt' }), typ) : null,
        laeuft
          ? el('span', { class: 'zeit live', 'data-laufzeit': '' }, dauerUhr(Date.now() - Date.parse(zustand.laufend.start)))
          : zeit > 0 ? el('span', { class: 'zeit', title: 'Getrackt diese Woche' }, dauerUhr(zeit)) : null,
        a.status === 'pausiert' && !laeuft ? el('span', { class: 'status' }, 'pausiert') : null,
        a.uebernommen_aus && !istFertig ? el('span', { class: 'uebernommen', title: `Aus der Vorwoche übernommen (geplant für ${kurzDatum(ausIso(a.uebernommen_aus))})` }, '↻ übernommen') : null,
      ) : null,
    ),
    istFertig ? null : el('button', {
      class: 'play',
      title: laeuft ? 'Pause' : 'Timer starten',
      'aria-label': laeuft ? 'Pause' : 'Timer starten',
      onclick: () => umschalten(a.id),
    }, laeuft ? '❚❚' : '▶'),
  );
}
