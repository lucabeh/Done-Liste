// Planungsansicht "Woche": Montag bis Freitag + "Ohne Tag".
import { zustand, $, el, aufgabenAm, termineAm, montag, zeitAmTag } from './zustand.js';
import { bloeckeAm, spanne, stundenLinien, tagesSpuren, macheKlickbar } from './kalender.js';
import { WOCHENTAGE_KURZ, iso, heute, plusTage, kalenderwoche, kurzDatum, langDatum, uhrzeit, dauerKurz } from './datum.js';
import { aufgabenKarte } from './karte.js';
import { oeffneAufgabe } from './dialoge.js';
import { oeffneMeeting } from './meeting.js';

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

  const kalender = zustand.wocheModus === 'kalender';
  document.querySelectorAll('[data-wochemodus]').forEach((b) => b.classList.toggle('aktiv', b.dataset.wochemodus === zustand.wocheModus));
  $('#w-planen').hidden = kalender;
  $('#w-kalender').hidden = !kalender;
  if (kalender) { renderWochenKalender(tage, heuteIso); return; }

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
        class: `w-termin bereich-${tm.bereich}`, tabindex: 0, title: 'Klicken für Notizen', onclick: () => oeffneMeeting(tm.id, t),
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

// ---------- Wochenkalender mit Stundenraster ----------
let gescrolltFuer = null;

function renderWochenKalender(tage, heuteIso) {
  const bloecke = tage.map((d) => bloeckeAm(iso(d)));
  const sp = spanne(bloecke);
  $('#wk-kopf').replaceChildren(el('span'), ...tage.map((d, i) => el('button', {
    class: `wk-tag-kopf${iso(d) === heuteIso ? ' heute' : ''}`, onclick: () => zuTagFn(iso(d)),
  }, el('b', {}, WOCHENTAGE_KURZ[i]), ' ', kurzDatum(d), el('span', { class: 'leise' }, zeitAmTag(iso(d)) ? ` · ${dauerKurz(zeitAmTag(iso(d)))}` : ''))));
  const koerper = $('#wk-koerper');
  koerper.style.height = `${sp.y(sp.max) + 8}px`;
  koerper.replaceChildren(
    el('div', { class: 'wk-achse' }, stundenLinien(sp)),
    ...bloecke.map((b, i) => {
      const spalte = el('div', { class: `wk-spalte${iso(tage[i]) === heuteIso ? ' heute' : ''}` },
        stundenLinien(sp, false), tagesSpuren(b, sp));
      macheKlickbar(spalte, iso(tage[i]), sp);
      return spalte;
    }),
  );
  const schluessel = iso(tage[0]);
  if (gescrolltFuer !== schluessel) {
    gescrolltFuer = schluessel;
    $('#wk-scroll').scrollTop = Math.max(0, sp.y(8 * 60) - 20);
  }
}
