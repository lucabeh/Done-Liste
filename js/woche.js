// Planungsansicht "Woche": Montag bis Freitag + "Ohne Tag".
import { zustand, $, el, aufgabenAm, termineAm, montag, zeitAmTag } from './zustand.js';
import { WOCHENTAGE_KURZ, iso, heute, plusTage, kalenderwoche, kurzDatum, langDatum, uhrzeit, dauerKurz } from './datum.js';
import { aufgabenKarte } from './karte.js';
import { oeffneAufgabe, oeffneTermin } from './dialoge.js';

let zuTagFn = () => {};
export const beimTagKlick = (f) => { zuTagFn = f; };

export function renderWoche() {
  const mo = montag();
  const tage = Array.from({ length: 5 }, (_, i) => plusTage(mo, i));
  const heuteIso = iso(heute());

  $('#w-titel').replaceChildren(
    `KW ${kalenderwoche(mo)}`,
    el('span', { class: 'leise' }, ` · ${kurzDatum(tage[0])}–${langDatum(tage[4])}`),
  );

  $('#w-spalten').replaceChildren(...tage.map((d, i) => {
    const t = iso(d);
    const termine = termineAm(t);
    const aufgaben = aufgabenAm(t);
    const fertig = aufgaben.filter((a) => a.status === 'fertig').length;
    const zeit = zeitAmTag(t);
    return el('div', {
      class: ['w-tag', t === heuteIso && 'heute', t < heuteIso && 'vergangen'].filter(Boolean).join(' '),
      'data-dropbereich': '',
    },
      el('button', { class: 'w-kopf', title: 'Tag öffnen', onclick: () => zuTagFn(t) },
        el('span', { class: 'wt' }, WOCHENTAGE_KURZ[i]),
        el('span', { class: 'dat' }, kurzDatum(d)),
        el('span', { class: 'w-info' },
          zeit > 0 ? dauerKurz(zeit) : '',
          aufgaben.length ? ` · ${fertig}/${aufgaben.length}` : '')),
      termine.length ? el('ul', { class: 'w-termine' }, termine.map((tm) => el('li', {
        class: `w-termin bereich-${tm.bereich}`, tabindex: 0, onclick: () => oeffneTermin(tm.id),
      }, el('span', { class: 'zeit' }, `${uhrzeit(tm.start)}–${uhrzeit(tm.ende)}`), el('span', {}, tm.titel),
      tm.wiederkehrend_woechentlich ? el('span', { class: 'serie', title: 'wöchentlich' }, '↻') : null))) : null,
      el('ul', { class: 'aufgabenliste', 'data-tag': t }, aufgaben.map((a) => aufgabenKarte(a, { kompakt: true }))),
      el('button', { class: 'w-plus', onclick: () => oeffneAufgabe(null, t) }, '+ Aufgabe'),
    );
  }));

  const ohne = aufgabenAm(null);
  $('#w-ohne').replaceChildren(...ohne.map((a) => aufgabenKarte(a, { kompakt: true })));
  $('#w-ohne-zahl').textContent = ohne.length || '';
}
