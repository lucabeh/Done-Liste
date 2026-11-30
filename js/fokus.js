// Fokus-Modus: eine Aufgabe, sonst nichts.
// Unter-To-dos (links) und Notizen (rechts) fahren nur beim Hovern an den Rand heraus.
import * as api from './api.js';
import { zustand, $, $$, el, aufgabe, typName, fehler, sessionDauer, aktivePause } from './zustand.js';
import { dauerUhr } from './datum.js';
import {
  laeuftFuer, starte, pausiere, fertig, wiederOeffnen, pauseMachen, pauseBeenden, weiterNachPause, bannerPauseGenommen,
} from './timer.js';
import { oeffneAufgabe } from './dialoge.js';

const fokus = $('#fokus');
let fokusId = null;
let pauseAnsicht = false;     // Pausen-Bildschirm statt Timer
let alleSessions = [];        // alle Sessions dieser Aufgabe (nicht nur diese Woche)
let unter = [];
let zeigeErledigte = false;

export const fokusOffen = () => !fokus.hidden;
export const fokusAufgabe = () => fokusId;

export async function oeffneFokus(id, { pause = false } = {}) {
  const a = aufgabe(id);
  if (!a) return;
  if (fokusId !== id) {
    alleSessions = [];
    unter = [];
    zeigeErledigte = false;
    $('#f-notizen').value = a.notizen ?? '';
    $('#f-notiz-status').textContent = '';
  }
  fokusId = id;
  pauseAnsicht = pause;
  fokus.hidden = false;
  document.body.classList.add('fokus-aktiv');
  renderFokus();
  try {
    [alleSessions, unter] = await Promise.all([api.sessionsVonAufgabe(id), api.unteraufgabenVon(id)]);
    if (fokusId === id) renderFokus();
  } catch (e) { fehler(e, 'Laden fehlgeschlagen'); }
}

export async function schliesseFokus() {
  await speichereNotizenJetzt();
  fokus.hidden = true;
  fokusId = null;
  pauseAnsicht = false;
  $('#f-pause-menue').hidden = true;
  $$('.f-seite').forEach((x) => x.classList.remove('offen'));
  document.body.classList.remove('fokus-aktiv');
}

export function renderFokus() {
  if (!fokusId) return;
  const a = aufgabe(fokusId);
  if (!a) { schliesseFokus(); return; }
  const laeuft = laeuftFuer(a.id);
  const uhr = $('#f-uhr');
  uhr.removeAttribute('data-laufzeit');
  uhr.removeAttribute('data-countdown');
  fokus.classList.toggle('pause-modus', pauseAnsicht);
  $('#f-knoepfe-arbeit').hidden = pauseAnsicht;
  $('#f-knoepfe-pause').hidden = !pauseAnsicht;

  if (pauseAnsicht) {
    const p = aktivePause();
    $('#f-meta').replaceChildren(el('span', { class: 'chip chip-pause' }, el('i', { class: 'punkt' }), 'Pause'));
    $('#f-titel').textContent = a.titel;
    if (p) {
      uhr.setAttribute('data-countdown', '');
      uhr.textContent = dauerUhr(Date.parse(p.ende) - Date.now());
    } else uhr.textContent = '00:00';
    uhr.classList.toggle('laeuft', !!p);
    $('#f-status').textContent = p ? 'Durchatmen' : 'Pause vorbei';
    $('#f-pause-ende').hidden = !p;
    $('#f-weiter').hidden = a.status === 'fertig';
  } else {
    const sessions = new Map(alleSessions.map((s) => [s.id, s]));
    zustand.sessions.filter((s) => s.aufgabe_id === a.id).forEach((s) => sessions.set(s.id, s));
    const gesamt = [...sessions.values()].reduce((sum, s) => sum + sessionDauer(s), 0);

    const typ = typName(a.typ_id);
    $('#f-meta').replaceChildren(typ
      ? el('span', { class: `chip bereich-${a.bereich}` }, el('i', { class: 'punkt' }), typ) : '');
    $('#f-titel').textContent = a.titel;
    if (laeuft) {
      uhr.setAttribute('data-laufzeit', '');
      uhr.textContent = dauerUhr(Date.now() - Date.parse(zustand.laufend.start));
    } else uhr.textContent = dauerUhr(gesamt);
    uhr.classList.toggle('laeuft', laeuft);
    $('#f-status').textContent = laeuft ? 'Läuft' : a.status === 'fertig' ? 'Erledigt' : gesamt ? 'Gesamt' : '';

    const play = $('#f-play');
    play.hidden = a.status === 'fertig';
    play.textContent = laeuft ? '❚❚ Pause' : (gesamt ? '▶ Weiter' : '▶ Start');
    play.classList.toggle('primaer', !laeuft);
    if (!laeuft) $('#f-pause-menue').hidden = true;
    $('#f-fertig').textContent = a.status === 'fertig' ? '↺ Wieder öffnen' : '✓ Fertig';
  }

  $('#f-notiz-punkt').hidden = !$('#f-notizen').value.trim();
  renderUnter();
}

// ---------- Pause-Auswahl ----------
function zeigePausenMenue(an = $('#f-pause-menue').hidden) {
  $('#f-pause-menue').hidden = !an;
  if (an) $('#f-pause-menue button').focus();
}

$('#f-play').addEventListener('click', () => {
  if (!fokusId) return;
  if (laeuftFuer(fokusId)) zeigePausenMenue();
  else starte(fokusId);
});

$('#f-pause-menue').addEventListener('click', async (e) => {
  const b = e.target.closest('[data-pause]');
  if (!b) return;
  $('#f-pause-menue').hidden = true;
  const min = Number(b.dataset.pause);
  if (!min) { await pausiere(); return; }
  await starteFokusPause(min);
});

/** Pause mit Dauer starten und Pausen-Bildschirm zeigen (auch vom 60-Min.-Hinweis aus) */
export async function starteFokusPause(min) {
  const id = zustand.laufend?.aufgabe_id ?? fokusId;
  bannerPauseGenommen();
  await pauseMachen(min);
  if (id) await oeffneFokus(id, { pause: true });
}

$('#f-weiter').addEventListener('click', async () => {
  pauseAnsicht = false;
  await weiterNachPause(fokusId);
  renderFokus();
});
$('#f-pause-ende').addEventListener('click', async () => {
  pauseAnsicht = false;
  await pauseBeenden();
  renderFokus();
});

// ---------- Seitenleisten (Hover am Rand, Tippen am Handy) ----------
$$('.f-griff').forEach((g) => g.addEventListener('click', () => g.closest('.f-seite').classList.toggle('offen')));

function seiteUmschalten(seite, feld) {
  const s = $(seite);
  const offen = s.classList.toggle('offen');
  if (offen) setTimeout(() => $(feld).focus(), 150);
  else document.activeElement?.blur();
}

/** Tastenkürzel im Fokus. Gibt true zurück, wenn behandelt. */
export function fokusTaste(e, inFeld) {
  if (e.key === 'Escape') {
    e.preventDefault();
    if (!$('#f-pause-menue').hidden) { $('#f-pause-menue').hidden = true; return true; }
    if (inFeld) { e.target.blur(); }
    const offen = $$('.f-seite.offen');
    if (offen.length) { offen.forEach((x) => x.classList.remove('offen')); return true; }
    if (!inFeld) schliesseFokus();
    return true;
  }
  if (inFeld) return false;
  const k = e.key.toLowerCase();
  if (e.key === ' ') {
    e.preventDefault();
    if (pauseAnsicht) $('#f-weiter').click();
    else $('#f-play').click();
    return true;
  }
  if (!$('#f-pause-menue').hidden && /^[1-4]$/.test(k)) {
    e.preventDefault();
    $(`#f-pause-menue [data-pause="${[5, 10, 15, 30][Number(k) - 1]}"]`).click();
    return true;
  }
  if (k === 'u') { e.preventDefault(); seiteUmschalten('#f-links', '#f-ut-neu'); return true; }
  if (k === 'n') { e.preventDefault(); seiteUmschalten('#f-rechts', '#f-notizen'); return true; }
  return false;
}

// ---------- Unter-To-dos ----------
function renderUnter() {
  const offen = unter.filter((u) => !u.erledigt);
  const erledigt = unter.filter((u) => u.erledigt);
  const sichtbar = zeigeErledigte ? [...offen, ...erledigt] : offen;
  $('#f-ut-zaehler').textContent = offen.length ? String(offen.length) : '';
  $('#f-ut-liste').replaceChildren(...sichtbar.map((u) => el('li', { class: u.erledigt ? 'erledigt' : '' },
    el('label', {},
      el('input', { type: 'checkbox', checked: u.erledigt, onchange: (e) => hakeAb(u, e.target.checked) }),
      el('span', {}, u.text)),
    el('button', { type: 'button', class: 'icon leise-btn', 'aria-label': 'Löschen', onclick: () => loescheUnter(u) }, '×'),
  )));
  const knopf = $('#f-ut-erledigte');
  knopf.hidden = !erledigt.length;
  knopf.textContent = zeigeErledigte ? 'Erledigte ausblenden' : `Erledigte anzeigen (${erledigt.length})`;
}

async function hakeAb(u, erledigt) {
  const alt = { ...u };
  Object.assign(u, { erledigt, erledigt_am: erledigt ? new Date().toISOString() : null });
  setTimeout(renderUnter, erledigt && !zeigeErledigte ? 350 : 0);
  try {
    Object.assign(u, await api.aendereUnteraufgabe(u.id, { erledigt: u.erledigt, erledigt_am: u.erledigt_am }));
  } catch (e) { Object.assign(u, alt); renderUnter(); fehler(e, 'Speichern fehlgeschlagen'); }
}

async function loescheUnter(u) {
  try {
    await api.loescheUnteraufgabe(u.id);
    unter = unter.filter((x) => x.id !== u.id);
    renderUnter();
  } catch (e) { fehler(e, 'Löschen fehlgeschlagen'); }
}

$('#f-ut-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = $('#f-ut-neu').value.trim();
  if (!text || !fokusId) return;
  $('#f-ut-neu').value = '';
  const reihenfolge = unter.length ? Math.max(...unter.map((u) => u.reihenfolge)) + 1000 : 1000;
  try {
    unter.push(await api.neueUnteraufgabe({ aufgabe_id: fokusId, text, reihenfolge }));
    renderUnter();
  } catch (err) { $('#f-ut-neu').value = text; fehler(err, 'Anlegen fehlgeschlagen'); }
});

$('#f-ut-erledigte').addEventListener('click', () => { zeigeErledigte = !zeigeErledigte; renderUnter(); });

// ---------- Notizen mit Autosave ----------
let notizTimer = null;
let notizFuer = null;

async function speichereNotizenJetzt() {
  if (!notizTimer) return;
  clearTimeout(notizTimer);
  notizTimer = null;
  const id = notizFuer;
  const notizen = $('#f-notizen').value;
  const a = aufgabe(id);
  if (!a || a.notizen === notizen) { $('#f-notiz-status').textContent = 'Gespeichert'; return; }
  $('#f-notiz-status').textContent = 'Speichert …';
  try {
    await api.aendereAufgabe(id, { notizen });
    a.notizen = notizen;
    if (fokusId === id) $('#f-notiz-status').textContent = 'Gespeichert';
  } catch (e) {
    $('#f-notiz-status').textContent = 'Nicht gespeichert!';
    fehler(e, 'Notizen speichern fehlgeschlagen');
  }
}

$('#f-notizen').addEventListener('input', () => {
  notizFuer = fokusId;
  $('#f-notiz-status').textContent = '…';
  $('#f-notiz-punkt').hidden = !$('#f-notizen').value.trim();
  clearTimeout(notizTimer);
  notizTimer = setTimeout(speichereNotizenJetzt, 800);
});
$('#f-notizen').addEventListener('blur', speichereNotizenJetzt);
window.addEventListener('beforeunload', (e) => { if (notizTimer) { speichereNotizenJetzt(); e.preventDefault(); } });

// ---------- Knöpfe ----------
$('#f-zurueck').addEventListener('click', schliesseFokus);
$('#f-fertig').addEventListener('click', async () => {
  const a = aufgabe(fokusId);
  if (!a) return;
  if (a.status === 'fertig') wiederOeffnen(a.id);
  else await fertig(a.id);
});
$('#f-bearbeiten').addEventListener('click', () => fokusId && oeffneAufgabe(fokusId));
