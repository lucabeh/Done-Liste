// Fokus-Modus: eine Aufgabe, sonst nichts.
// Unter-To-dos (links) und Notizen (rechts) fahren nur beim Hovern an den Rand heraus.
import * as api from './api.js';
import { zustand, $, $$, el, aufgabe, typName, fehler, sessionDauer, aktivePause } from './zustand.js';
import { dauerUhr, dauerKurz } from './datum.js';
import { faelligLang, istBald } from './faellig.js';
import {
  laeuftFuer, starte, fertig, wiederOeffnen, pauseMachen, pauseBeenden, weiterNachPause, bannerPauseGenommen,
  pausenAnzeige,
} from './timer.js';
import { oeffneAufgabe } from './dialoge.js';
import { ladePostits, leerePostits, postitTaste, postitNeuBeiDoppelklick, platzierenAktiv } from './postits.js';
import { speicher } from './zustand.js';

const fokus = $('#fokus');
let fokusId = null;
let pauseAnsicht = false;     // Pausen-Bildschirm statt Timer
let alleSessions = [];        // alle Sessions dieser Aufgabe (nicht nur diese Woche)
let unter = [];
let unterGeladen = false;
let zeigeErledigte = false;

export const fokusOffen = () => !fokus.hidden;
export const fokusAufgabe = () => fokusId;

export async function oeffneFokus(id, { pause = false } = {}) {
  const a = aufgabe(id);
  if (!a) return;
  if (fokusId !== id) {
    alleSessions = [];
    unter = [];
    unterGeladen = false;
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
    unterGeladen = true;
    if (fokusId === id) renderFokus();
    await ladePostits(id);
  } catch (e) { fehler(e, 'Laden fehlgeschlagen'); }
}

/** Pausen-Bildschirm ohne (oder mit) zugehöriger Aufgabe – z. B. Mittagspause */
export function oeffnePause() {
  const p = aktivePause();
  if (p?.aufgabe_id && aufgabe(p.aufgabe_id)) { oeffneFokus(p.aufgabe_id, { pause: true }); return; }
  fokusId = null;
  pauseAnsicht = true;
  leerePostits();
  fokus.hidden = false;
  document.body.classList.add('fokus-aktiv');
  renderFokus();
}

export async function schliesseFokus() {
  await speichereNotizenJetzt();
  fokus.hidden = true;
  fokusId = null;
  pauseAnsicht = false;
  leerePostits();
  $$('.f-seite').forEach((x) => x.classList.remove('offen'));
  document.body.classList.remove('fokus-aktiv');
}

export function renderFokus() {
  if (fokus.hidden) return;
  const a = fokusId ? aufgabe(fokusId) : null;
  if (!a && !pauseAnsicht) { schliesseFokus(); return; }
  fokus.classList.toggle('ohne-aufgabe', !a);
  if (!a) { renderPause(null); return; }
  const laeuft = laeuftFuer(a.id);
  const uhr = $('#f-uhr');
  uhr.removeAttribute('data-laufzeit');
  uhr.removeAttribute('data-countdown');
  fokus.classList.toggle('pause-modus', pauseAnsicht);
  $('#f-knoepfe-arbeit').hidden = pauseAnsicht;
  $('#f-knoepfe-pause').hidden = !pauseAnsicht;

  if (pauseAnsicht) {
    renderPause(a);
  } else {
    const sessions = new Map(alleSessions.map((s) => [s.id, s]));
    zustand.sessions.filter((s) => s.aufgabe_id === a.id).forEach((s) => sessions.set(s.id, s));
    const gesamt = [...sessions.values()].reduce((sum, s) => sum + sessionDauer(s), 0);

    const typ = typName(a.typ_id);
    $('#f-meta').replaceChildren(...[
      typ ? el('span', { class: `chip bereich-${a.bereich}` }, el('i', { class: 'punkt' }), typ) : null,
      a.zieldatum && a.status !== 'fertig'
        ? el('span', { class: `chip faellig-chip${istBald(a) ? ' bald' : ''}`, title: 'Zieldatum' }, faelligLang(a.zieldatum)) : null,
    ].filter(Boolean));
    $('#f-titel').textContent = a.titel;
    renderFortschritt(a, gesamt);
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
    $('#f-fertig').textContent = a.status === 'fertig' ? '↺ Wieder öffnen' : '✓ Fertig';
  }

  $('#f-notiz-punkt').hidden = !$('#f-notizen').value.trim();
  renderUnter();
}

/** Fortschritt der Aufgabe ("Projekt"): Unter-To-dos + investierte Zeit */
function renderFortschritt(a, gesamtMs) {
  const box = $('#f-fortschritt');
  const u = unterGeladen ? { gesamt: unter.length, erledigt: unter.filter((x) => x.erledigt).length } : a._unter;
  const teile = [];
  if (u?.gesamt) teile.push(`${u.erledigt}/${u.gesamt} Unter-To-dos`);
  if (gesamtMs >= 60000) teile.push(`${dauerKurz(gesamtMs)} investiert`);
  box.hidden = !teile.length;
  if (!teile.length) return;
  box.replaceChildren(
    u?.gesamt ? el('div', { class: 'f-balken' }, el('i', { style: `width:${(u.erledigt / u.gesamt) * 100}%` })) : '',
    el('span', {}, teile.join(' · ')),
  );
}

function renderPause(a) {
  $('#f-fortschritt').hidden = true;
  const p = aktivePause();
  const uhr = $('#f-uhr');
  uhr.removeAttribute('data-laufzeit');
  uhr.toggleAttribute('data-countdown', !!p);
  fokus.classList.add('pause-modus');
  $('#f-knoepfe-arbeit').hidden = true;
  $('#f-knoepfe-pause').hidden = false;
  $('#f-meta').replaceChildren(el('span', { class: 'chip chip-pause' }, el('i', { class: 'punkt' }), p?.titel || 'Pause'));
  $('#f-titel').textContent = a ? a.titel : '';
  uhr.textContent = p ? pausenAnzeige(p) : '00:00';
  uhr.classList.toggle('laeuft', !!p);
  // Die Pausenuhr zählt einfach hoch – keine Planung nötig
  $('#f-status').textContent = p ? 'Genieß die Pause' : 'Pause vorbei';
  // Ein Knopf: mit Aufgabe startet "Weiter" sie wieder, ohne Aufgabe endet nur die Pause
  $('#f-weiter').textContent = a && a.status !== 'fertig' ? `▶ Weiter mit „${a.titel}“` : '▶ Weiter';
}

// ---------- Pause-Auswahl ----------

$('#f-play').addEventListener('click', () => {
  if (!fokusId) return;
  if (laeuftFuer(fokusId)) starteFokusPause(null);
  else starte(fokusId);
});


/** Pause mit Dauer starten und Pausen-Bildschirm zeigen (auch vom 60-Min.-Hinweis aus) */
export async function starteFokusPause(min, titel = null) {
  const id = zustand.laufend?.aufgabe_id ?? fokusId;
  bannerPauseGenommen();
  await pauseMachen(min, { titel, aufgabeId: id });
  if (id) await oeffneFokus(id, { pause: true });
  else oeffnePause();
}

$('#f-weiter').addEventListener('click', async () => {
  pauseAnsicht = false;
  const a = fokusId ? aufgabe(fokusId) : null;
  if (!a || a.status === 'fertig') { await pauseBeenden(); schliesseFokus(); return; }
  await weiterNachPause(fokusId);
  renderFokus();
});

// ---------- Seitenleisten (Hover am Rand, Tippen am Handy) ----------
$$('.f-griff').forEach((g) => g.addEventListener('click', () => g.closest('.f-seite').classList.toggle('offen')));

// Nadel: Leiste bleibt dauerhaft ausgeklappt (wird pro Gerät gemerkt)
function setzePin(seite, an) {
  const s = $(seite);
  s.classList.toggle('angepinnt', an);
  const knopf = s.querySelector('.f-pin');
  knopf.classList.toggle('aktiv', an);
  knopf.title = an ? 'Lösen (klappt wieder ein)' : 'Anpinnen (bleibt offen)';
  knopf.setAttribute('aria-pressed', String(an));
  speicher(`pin${seite}`, an ? '1' : '0');
}
for (const seite of ['#f-links', '#f-rechts']) {
  setzePin(seite, speicher(`pin${seite}`) === '1');
  $(seite).querySelector('.f-pin').addEventListener('click', () => {
    const an = !$(seite).classList.contains('angepinnt');
    setzePin(seite, an);
    if (!an) { $(seite).classList.remove('offen'); document.activeElement?.blur(); }
  });
}

function seiteUmschalten(seite, feld) {
  const s = $(seite);
  const offen = s.classList.toggle('offen');
  if (offen) setTimeout(() => $(feld).focus(), 150);
  else document.activeElement?.blur();
}

/** Tastenkürzel im Fokus. Gibt true zurück, wenn behandelt. */
export function fokusTaste(e, inFeld) {
  if (platzierenAktiv() && postitTaste(e)) return true;
  if (e.key === 'Escape') {
    e.preventDefault();
    if (inFeld) { e.target.blur(); }
    const offen = $$('.f-seite.offen:not(.angepinnt)');
    if (offen.length) { offen.forEach((x) => x.classList.remove('offen')); return true; }
    if (!inFeld) schliesseFokus();
    return true;
  }
  if (inFeld) return false;
  const k = e.key.toLowerCase();
  if (postitTaste(e)) return true;
  if (e.key === ' ') {
    e.preventDefault();
    if (pauseAnsicht) $('#f-weiter').click();
    else $('#f-play').click();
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
  // Fortschritt auch auf der Karte aktuell halten
  const a = fokusId ? aufgabe(fokusId) : null;
  if (a && unterGeladen) a._unter = { gesamt: unter.length, erledigt: erledigt.length };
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
  setTimeout(() => { renderUnter(); renderFokus(); }, erledigt && !zeigeErledigte ? 350 : 0);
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
    renderFokus();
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
// Doppelklick auf freie Fläche: neues Post-it an dieser Stelle
fokus.addEventListener('dblclick', (e) => { if (fokusId && !pauseAnsicht) postitNeuBeiDoppelklick(e, fokusId); });
$('#f-fertig').addEventListener('click', async () => {
  const a = aufgabe(fokusId);
  if (!a) return;
  if (a.status === 'fertig') wiederOeffnen(a.id);
  else await fertig(a.id);
});
$('#f-bearbeiten').addEventListener('click', () => fokusId && oeffneAufgabe(fokusId));
