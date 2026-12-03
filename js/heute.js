// Hauptansicht "Heute": Aufgaben des Tages, Ziele, Tageskalender, Feierabend.
import * as api from './api.js';
import {
  zustand, $, el, render, fehler, speicher, aufgabe, aufgabenAm, istHeute, montag, istHandy,
  reihenfolgeAmEnde, reihenfolgeAmAnfang, zeitAmTag, zeitImZeitraum, feierabendHeute, privatModus, termineAm,
  passtFilter,
} from './zustand.js';
import { ausIso, plusTage, tagTitel, hhmm, dauerKurz, minutenAusZeit } from './datum.js';
import { aufgabenKarte } from './karte.js';
import { oeffneFokus } from './fokus.js';
import { fuelleTypAuswahl } from './dialoge.js';
import { bloeckeAm, spanne, stundenLinien, tagesSpuren, macheKlickbar } from './kalender.js';
import { zieleKarte } from './ziele.js';
import { baldFaellig, faelligKurz, tageBis } from './faellig.js';
import { oeffneAufgabe } from './dialoge.js';

let zuletztGescrollt = null;

export function renderHeute() {
  const tag = zustand.tag;
  const d = ausIso(tag);
  const feierabend = feierabendHeute();

  // ---------- Kopf ----------
  $('#h-datum').textContent = tagTitel(d);
  $('#h-heute').hidden = istHeute(tag);
  $('#h-std-tag').textContent = dauerKurz(zeitAmTag(tag));
  $('#h-std-tag-label').textContent = istHeute(tag) ? 'Fokus heute' : 'Fokus an dem Tag';
  // Meetings zählen bewusst nicht zur Fokuszeit, werden aber daneben gezeigt
  const meetingMin = termineAm(tag).reduce((x, t) => x + minutenAusZeit(t.ende) - minutenAusZeit(t.start), 0);
  $('#h-std-meetings').textContent = dauerKurz(meetingMin * 60000);
  const mo = montag();
  $('#h-std-woche').textContent = dauerKurz(zeitImZeitraum(mo.getTime(), plusTage(mo, 7).getTime()));
  const wochenfokus = zustand.wochenEintrag?.fokus;
  $('#h-wochenfokus').hidden = !wochenfokus;
  $('#h-wochenfokus').textContent = wochenfokus ? `Woche: ${wochenfokus}` : '';

  const banner = $('#h-privat-banner');
  banner.hidden = !feierabend;
  if (feierabend) {
    $('#h-privat-text').textContent = `Feierabend seit ${hhmm(new Date(feierabend))}`;
    $('#h-arbeit-zeigen').textContent = zustand.arbeitZeigen ? 'Arbeit ausblenden' : 'Arbeit zeigen';
  }
  document.body.classList.toggle('privat', privatModus());

  // ---------- Aufgaben ----------
  const alle = aufgabenAm(tag);
  const offen = alle.filter((a) => a.status !== 'fertig');
  const geschafft = alle.filter((a) => a.status === 'fertig')
    .sort((a, b) => (a.erledigt_am ?? '').localeCompare(b.erledigt_am ?? ''));

  renderFaellig(tag);

  // ★ Prio oben, darunter alle weiteren – zwischen beiden per Drag & Drop verschiebbar
  const prio = offen.filter((a) => a.prio);
  const weitere = offen.filter((a) => !a.prio);
  $('#h-prio-liste').dataset.tag = tag;
  $('#h-prio-liste').replaceChildren(...prio.map((a) => aufgabenKarte(a)));
  $('#h-prio-block').classList.toggle('leer', !prio.length);
  const liste = $('#h-liste');
  liste.dataset.tag = tag;
  liste.replaceChildren(...weitere.map((a) => aufgabenKarte(a)));
  $('#h-leer').hidden = offen.length > 0;
  $('#h-leer').textContent = privatModus()
    ? 'Keine privaten Aufgaben. Genieß den Abend.'
    : geschafft.length ? 'Alles erledigt. Stark.' : 'Noch nichts geplant. Tippe oben eine Aufgabe ein.';

  $('#h-geschafft').hidden = !geschafft.length;
  $('#h-geschafft-zahl').textContent = geschafft.length;
  $('#h-geschafft-liste').replaceChildren(...geschafft.map((a) => aufgabenKarte(a)));

  const ohne = aufgabenAm(null);
  $('#h-ohne').hidden = !ohne.length;
  $('#h-ohne-zahl').textContent = ohne.length;
  $('#h-ohne-liste').replaceChildren(...ohne.map((a) => el('li', {},
    el('span', { class: 'ohne-titel', onclick: () => oeffneFokus(a.id) }, a.titel),
    el('button', { type: 'button', onclick: () => holeAufTag(a.id) }, istHeute(tag) ? '→ Heute' : '→ Diesen Tag'),
  )));

  // ---------- Ziele: abends oben, tagsüber rechts, am Handy unten ----------
  const ziel = privatModus() ? '#h-ziele-oben' : istHandy() ? '#h-ziele-unten' : '#h-ziele-rechts';
  for (const slot of ['#h-ziele-oben', '#h-ziele-unten', '#h-ziele-rechts']) {
    $(slot).replaceChildren(...(slot === ziel ? [zieleKarte()] : []));
  }

  renderKalender();
}

// ---------- Bald fällig (1 Tag vorher, am Tag, oder Ziel schon vorbei) ----------
function renderFaellig(tag) {
  const box = $('#h-faellig');
  const liste = istHeute(tag) && !privatModus() ? baldFaellig().filter(passtFilter) : [];
  box.hidden = !liste.length;
  if (!liste.length) return;
  box.replaceChildren(
    el('h2', { class: 'abschnitt' }, 'Bald fällig'),
    el('ul', {}, liste.map((a) => el('li', {},
      el('span', { class: `faellig-chip${tageBis(a.zieldatum) <= 1 ? ' bald' : ''}` }, faelligKurz(a.zieldatum)),
      el('span', { class: 'faellig-titel', onclick: () => oeffneFokus(a.id) }, a.titel),
      tageBis(a.zieldatum) < 0
        ? el('button', { type: 'button', class: 'klein leise-btn', onclick: () => oeffneAufgabe(a.id) }, 'Neues Datum')
        : a.geplanter_tag !== tag
          ? el('button', { type: 'button', class: 'klein', onclick: () => holeAufTag(a.id) }, '→ Heute')
          : el('span', { class: 'leise klein-text' }, 'heute geplant')))));
}

async function holeAufTag(id) {
  const a = aufgabe(id);
  if (!a) return;
  const felder = { geplanter_tag: zustand.tag, reihenfolge: reihenfolgeAmEnde(zustand.tag) };
  Object.assign(a, felder);
  render();
  try { await api.aendereAufgabe(id, felder); } catch (e) { fehler(e, 'Verschieben fehlgeschlagen'); }
}

// ---------- Schnelleingabe ----------
export const fokussiereSchnelleingabe = () => $('#h-neu').focus();
export const fuelleSchnellTyp = () => {
  // nicht neu füllen, während man gerade auswählt
  if (document.activeElement === $('#h-neu-typ')) return;
  fuelleTypAuswahl($('#h-neu-typ'), speicher('typ'), 'Kategorie');
};
$('#h-neu-typ').addEventListener('change', (e) => { if (e.target.value !== '__neu') speicher('typ', e.target.value); });
$('#h-neu-form').addEventListener('submit', (e) => e.preventDefault());

$('#h-neu').addEventListener('keydown', async (e) => {
  if (e.key === 'Escape') { e.target.blur(); return; }
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const titel = e.target.value.trim();
  if (!titel) return;
  const tag = zustand.tag;
  const felder = {
    titel,
    typ_id: $('#h-neu-typ').value || null,
    bereich: privatModus() ? 'privat' : (speicher('bereich') || 'beruflich'),
    geplanter_tag: tag,
    reihenfolge: e.shiftKey ? reihenfolgeAmAnfang(tag) : reihenfolgeAmEnde(tag),
  };
  e.target.value = '';
  try {
    zustand.aufgaben.push(await api.neueAufgabe(felder));
    render();
  } catch (err) {
    e.target.value = titel;
    fehler(err, 'Anlegen fehlgeschlagen');
  }
});

// ---------- Tageskalender ----------
export function renderKalender() {
  const tag = zustand.tag;
  const b = bloeckeAm(tag);
  const sp = spanne([b]);
  const koerper = $('#h-kalender-koerper');
  koerper.style.height = `${sp.y(sp.max) + 8}px`;
  const flaeche = el('div', { class: 'tk-flaeche' }, ...stundenLinien(sp), ...tagesSpuren(b, sp));
  macheKlickbar(flaeche, tag, sp);
  koerper.replaceChildren(flaeche);

  if (zuletztGescrollt !== tag) {
    zuletztGescrollt = tag;
    const ziel = b.jetzt ?? Math.min(...[...b.termine, ...b.getrackt].map((x) => x.von), 8 * 60);
    $('#h-kalender-scroll').scrollTop = Math.max(0, sp.y(ziel) - 120);
  }
}
