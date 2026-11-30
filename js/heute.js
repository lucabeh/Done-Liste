// Hauptansicht "Heute": Aufgaben des Tages + Tageskalender mit Terminen und getrackter Zeit.
import * as api from './api.js';
import {
  zustand, $, el, render, fehler, speicher, aufgabe, aufgabenAm, termineAm, istHeute, montag,
  reihenfolgeAmEnde, reihenfolgeAmAnfang, sessionEnde, zeitAmTag, zeitImZeitraum,
} from './zustand.js';
import { ausIso, plusTage, tagTitel, hhmm, minutenAusZeit, uhrzeit, dauerKurz } from './datum.js';
import { aufgabenKarte } from './karte.js';
import { oeffneFokus } from './fokus.js';
import { oeffneTermin, fuelleTypAuswahl } from './dialoge.js';

const PX_PRO_MIN = 1.1;
let zuletztGescrollt = null;

export function renderHeute() {
  const tag = zustand.tag;
  const d = ausIso(tag);

  // ---------- Kopf ----------
  $('#h-datum').textContent = tagTitel(d);
  $('#h-heute').hidden = istHeute(tag);
  $('#h-std-tag').textContent = dauerKurz(zeitAmTag(tag));
  $('#h-std-tag-label').textContent = istHeute(tag) ? 'heute' : 'an dem Tag';
  const mo = montag();
  $('#h-std-woche').textContent = dauerKurz(zeitImZeitraum(mo.getTime(), plusTage(mo, 7).getTime()));

  // ---------- Aufgaben ----------
  const alle = aufgabenAm(tag);
  const offen = alle.filter((a) => a.status !== 'fertig');
  const geschafft = alle.filter((a) => a.status === 'fertig')
    .sort((a, b) => (a.erledigt_am ?? '').localeCompare(b.erledigt_am ?? ''));

  const liste = $('#h-liste');
  liste.dataset.tag = tag;
  liste.replaceChildren(...offen.map((a) => aufgabenKarte(a)));
  $('#h-leer').hidden = offen.length > 0;
  $('#h-leer').textContent = geschafft.length
    ? 'Alles erledigt. Stark.'
    : 'Noch nichts geplant. Tippe oben eine Aufgabe ein.';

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

  renderKalender();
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
const neuForm = $('#h-neu-form');
export function fokussiereSchnelleingabe() {
  $('#h-neu').focus();
}
export function fuelleSchnellTyp() {
  fuelleTypAuswahl($('#h-neu-typ'), speicher('typ'), 'Typ');
}
$('#h-neu-typ').addEventListener('change', (e) => speicher('typ', e.target.value));

neuForm.addEventListener('submit', (e) => e.preventDefault());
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
    bereich: speicher('bereich') || 'beruflich',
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
  const t0 = ausIso(tag).getTime();
  const t1 = plusTage(ausIso(tag), 1).getTime();

  const termine = termineAm(tag).map((t) => ({ von: minutenAusZeit(t.start), bis: minutenAusZeit(t.ende), t }));
  const sessions = zustand.sessions
    .filter((s) => Date.parse(s.start) < t1 && sessionEnde(s) > t0)
    .map((s) => ({
      von: (Math.max(Date.parse(s.start), t0) - t0) / 60000,
      bis: (Math.min(sessionEnde(s), t1) - t0) / 60000,
      s,
    }));
  const jetzt = istHeute(tag) ? (Date.now() - t0) / 60000 : null;

  let min = 7 * 60;
  let max = 20 * 60;
  for (const x of [...termine, ...sessions]) {
    min = Math.min(min, Math.floor(x.von / 60) * 60);
    max = Math.max(max, Math.ceil(x.bis / 60) * 60);
  }
  if (jetzt !== null) {
    min = Math.min(min, Math.floor(jetzt / 60) * 60);
    max = Math.max(max, Math.min(24 * 60, Math.ceil(jetzt / 60) * 60 + 60));
  }
  const y = (m) => (m - min) * PX_PRO_MIN;
  const h = (von, bis) => Math.max(18, (bis - von) * PX_PRO_MIN - 2);

  const linien = [];
  for (let m = min; m <= max; m += 60) {
    linien.push(el('div', { class: 'tk-linie', style: `top:${y(m)}px` },
      el('span', {}, `${String(m / 60).padStart(2, '0')}:00`)));
  }

  const terminBloecke = termine.map(({ von, bis, t }) => el('div', {
    class: `tk-block tk-termin bereich-${t.bereich}${bis - von < 35 ? ' klein' : ''}`,
    style: `top:${y(von)}px;height:${h(von, bis)}px`,
    title: `${uhrzeit(t.start)}–${uhrzeit(t.ende)} ${t.titel}`,
    onclick: () => oeffneTermin(t.id),
  }, el('b', {}, t.titel), el('span', {}, `${uhrzeit(t.start)}–${uhrzeit(t.ende)}`)));

  const sessionBloecke = sessions.map(({ von, bis, s }) => {
    const a = aufgabe(s.aufgabe_id);
    const laeuft = !s.ende;
    const zeit = `${hhmm(new Date(s.start))}–${laeuft ? 'jetzt' : hhmm(new Date(s.ende))}`;
    return el('div', {
      class: `tk-block tk-session bereich-${a?.bereich ?? 'beruflich'}${laeuft ? ' laeuft' : ''}${bis - von < 35 ? ' klein' : ''}`,
      style: `top:${y(von)}px;height:${h(von, bis)}px`,
      title: `${zeit} · ${a?.titel ?? ''}${s.konzentration ? ` · Konzentration ${s.konzentration}/5` : ''}${s.kommentar ? `\n„${s.kommentar}“` : ''}`,
      onclick: () => a && oeffneFokus(a.id),
    },
      el('b', {}, a?.titel ?? 'Gelöschte Aufgabe'),
      el('span', {}, zeit, s.konzentration ? ` · ${'●'.repeat(s.konzentration)}${'○'.repeat(5 - s.konzentration)}` : ''),
    );
  });

  const koerper = $('#h-kalender-koerper');
  koerper.style.height = `${y(max) + 8}px`;
  koerper.replaceChildren(
    ...linien,
    el('div', { class: 'tk-spur tk-spur-termine' }, ...terminBloecke),
    el('div', { class: 'tk-spur tk-spur-sessions' }, ...sessionBloecke),
    jetzt !== null ? el('div', { class: 'tk-jetzt', style: `top:${y(jetzt)}px` }) : null,
  );

  if (zuletztGescrollt !== tag) {
    zuletztGescrollt = tag;
    const ziel = jetzt ?? Math.min(...[...termine, ...sessions].map((x) => x.von), 8 * 60);
    $('#h-kalender-scroll').scrollTop = Math.max(0, y(ziel) - 120);
  }
}
