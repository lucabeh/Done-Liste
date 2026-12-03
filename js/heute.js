// Hauptansicht "Heute": Aufgaben des Tages, Ziele, Tageskalender, Feierabend.
import * as api from './api.js';
import {
  zustand, $, el, render, fehler, speicher, aufgabe, aufgabenAm, istHeute, montag, istHandy,
  reihenfolgeAmEnde, reihenfolgeAmAnfang, zeitAmTag, zeitImZeitraum, feierabendHeute, privatModus, termineAm,
  topAufgabe, passtFilter,
} from './zustand.js';
import { ausIso, plusTage, tagTitel, hhmm, dauerKurz, minutenAusZeit } from './datum.js';
import { aufgabenKarte } from './karte.js';
import { oeffneFokus } from './fokus.js';
import { fuelleTypAuswahl } from './dialoge.js';
import { bloeckeAm, spanne, stundenLinien, tagesSpuren, macheKlickbar } from './kalender.js';
import { zieleKarte } from './ziele.js';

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
  const top = topAufgabe(tag);
  const zeigeTop = top && passtFilter(top);
  const offen = alle.filter((a) => a.status !== 'fertig' && !(zeigeTop && a.id === top.id));
  const geschafft = alle.filter((a) => a.status === 'fertig' && !(zeigeTop && a.id === top.id))
    .sort((a, b) => (a.erledigt_am ?? '').localeCompare(b.erledigt_am ?? ''));

  renderTop(tag, zeigeTop ? top : null);

  // ★ Prio oben, darunter alle weiteren – zwischen beiden per Drag & Drop verschiebbar
  const prio = offen.filter((a) => a.prio);
  const weitere = offen.filter((a) => !a.prio);
  $('#h-prio-liste').dataset.tag = tag;
  $('#h-prio-liste').replaceChildren(...prio.map((a) => aufgabenKarte(a)));
  $('#h-prio-block').classList.toggle('leer', !prio.length);
  const liste = $('#h-liste');
  liste.dataset.tag = tag;
  liste.replaceChildren(...weitere.map((a) => aufgabenKarte(a)));
  $('#h-leer').hidden = offen.length > 0 || !!zeigeTop;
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

// ---------- Top-Prio ----------
function renderTop(tag, top) {
  const box = $('#h-top');
  box.hidden = privatModus();
  if (box.hidden) return;
  // nicht neu zeichnen, während man gerade eine Top-Prio eintippt
  if (document.activeElement?.id === 'h-top-neu') return;
  const kopf = el('div', { class: 'top-kopf' },
    el('h2', { class: 'abschnitt' }, 'Top-Prio'),
    el('span', { class: 'platz' }),
    top ? el('button', { type: 'button', class: 'leise-btn klein', onclick: () => setzeTop(tag, null) }, 'Entfernen') : null);
  if (top) {
    box.replaceChildren(kopf, el('ul', { class: 'aufgabenliste top-liste', 'data-tag': tag, 'data-top': '1' }, aufgabenKarte(top)));
    return;
  }
  const kandidaten = aufgabenAm(tag).filter((a) => a.status !== 'fertig').slice(0, 6);
  box.replaceChildren(kopf, el('div', { class: 'top-leer', 'data-dropbereich': '' },
    el('p', {}, istHeute(tag) ? 'Was muss heute auf jeden Fall passieren?' : 'Was muss an diesem Tag auf jeden Fall passieren?'),
    el('input', {
      id: 'h-top-neu', placeholder: 'Top-Prio eintippen … (Enter)', autocomplete: 'off',
      onkeydown: async (e) => {
        if (e.key === 'Escape') { e.target.blur(); return; }
        if (e.key !== 'Enter' || !e.target.value.trim()) return;
        e.preventDefault();
        const titel = e.target.value.trim();
        e.target.value = '';
        e.target.blur();
        try {
          const a = await api.neueAufgabe({
            titel, geplanter_tag: tag, reihenfolge: reihenfolgeAmAnfang(tag),
            bereich: speicher('bereich') || 'beruflich', typ_id: speicher('typ') || null,
          });
          zustand.aufgaben.push(a);
          await setzeTop(tag, a.id);
        } catch (err) { fehler(err, 'Anlegen fehlgeschlagen'); }
      },
    }),
    kandidaten.length ? el('div', { class: 'top-chips' },
      el('span', { class: 'leise klein-text' }, 'oder auswählen:'),
      kandidaten.map((a) => el('button', { type: 'button', class: 'chip-knopf', onclick: () => setzeTop(tag, a.id) }, `↑ ${a.titel}`))) : null,
    el('ul', { class: 'aufgabenliste', 'data-tag': tag, 'data-top': '1' })));
}

export async function setzeTop(tag, id) {
  try {
    const a = id ? aufgabe(id) : null;
    if (a && a.geplanter_tag !== tag) {
      Object.assign(a, await api.aendereAufgabe(a.id, { geplanter_tag: tag, reihenfolge: reihenfolgeAmAnfang(tag) }));
    }
    const neu = await api.aendereTag(tag, { top_aufgabe_id: id });
    zustand.tage = [...zustand.tage.filter((t) => t.datum !== tag), neu];
    render();
  } catch (e) { fehler(e, 'Top-Prio speichern fehlgeschlagen'); }
}
document.addEventListener('dl:top', (e) => setzeTop(e.detail.tag || zustand.tag, e.detail.id));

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
