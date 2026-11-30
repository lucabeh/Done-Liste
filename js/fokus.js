// Fokus-Modus: eine Aufgabe, sonst nichts. Timer, Unter-To-dos, Notizen.
import * as api from './api.js';
import { zustand, $, el, aufgabe, typName, fehler, sessionDauer } from './zustand.js';
import { dauerUhr, dauerKurz } from './datum.js';
import { laeuftFuer, umschalten, fertig, wiederOeffnen } from './timer.js';
import { oeffneAufgabe } from './dialoge.js';

const fokus = $('#fokus');
let fokusId = null;
let alleSessions = [];        // alle Sessions dieser Aufgabe (nicht nur diese Woche)
let unter = [];
let zeigeErledigte = false;

export const fokusOffen = () => !fokus.hidden;
export const fokusAufgabe = () => fokusId;

export async function oeffneFokus(id) {
  const a = aufgabe(id);
  if (!a) return;
  fokusId = id;
  alleSessions = [];
  unter = [];
  zeigeErledigte = false;
  $('#f-notizen').value = a.notizen ?? '';
  $('#f-notiz-status').textContent = '';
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
  document.body.classList.remove('fokus-aktiv');
}

export function renderFokus() {
  if (!fokusId) return;
  const a = aufgabe(fokusId);
  if (!a) { schliesseFokus(); return; }
  const laeuft = laeuftFuer(a.id);

  // Sessions aus der Woche (inkl. gerade laufender) mit den geladenen zusammenführen
  const sessions = new Map(alleSessions.map((s) => [s.id, s]));
  zustand.sessions.filter((s) => s.aufgabe_id === a.id).forEach((s) => sessions.set(s.id, s));
  const gesamt = [...sessions.values()].reduce((sum, s) => sum + sessionDauer(s), 0);
  const anzahl = sessions.size;

  const typ = typName(a.typ_id);
  $('#f-meta').replaceChildren(
    el('span', { class: `chip bereich-${a.bereich}` }, el('i', { class: 'punkt' }), typ ?? (a.bereich === 'privat' ? 'Privat' : 'Beruflich')),
  );
  $('#f-titel').textContent = a.titel;

  const uhr = $('#f-uhr');
  if (laeuft) {
    uhr.setAttribute('data-laufzeit', '');
    uhr.textContent = dauerUhr(Date.now() - Date.parse(zustand.laufend.start));
  } else {
    uhr.removeAttribute('data-laufzeit');
    uhr.textContent = dauerUhr(gesamt);
  }
  uhr.classList.toggle('laeuft', laeuft);

  $('#f-status').textContent = laeuft ? 'Läuft'
    : a.status === 'fertig' ? 'Erledigt'
      : a.status === 'pausiert' ? 'Pausiert · gesamt'
        : gesamt ? 'Gesamt' : 'Bereit';

  const play = $('#f-play');
  play.hidden = a.status === 'fertig';
  play.innerHTML = laeuft ? '❚❚ Pause' : (gesamt ? '▶ Weiter' : '▶ Start');
  play.classList.toggle('primaer', !laeuft);
  $('#f-fertig').textContent = a.status === 'fertig' ? '↺ Wieder öffnen' : '✓ Fertig';

  const andere = zustand.laufend && !laeuft ? aufgabe(zustand.laufend.aufgabe_id) : null;
  $('#f-hinweis').textContent = andere ? `Läuft gerade: „${andere.titel}“. Start pausiert diesen Timer.` : '';
  $('#f-summe').textContent = anzahl
    ? `${anzahl} Session${anzahl === 1 ? '' : 's'} · ${dauerKurz(gesamt)} insgesamt` : '';

  renderUnter();
}

// ---------- Unter-To-dos ----------
function renderUnter() {
  const offen = unter.filter((u) => !u.erledigt);
  const erledigt = unter.filter((u) => u.erledigt);
  const sichtbar = zeigeErledigte ? [...offen, ...erledigt] : offen;
  $('#f-ut-zaehler').textContent = unter.length ? `${erledigt.length}/${unter.length}` : '';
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
  // kurz sichtbar abgehakt lassen, dann verschwinden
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
  clearTimeout(notizTimer);
  notizTimer = setTimeout(speichereNotizenJetzt, 800);
});
$('#f-notizen').addEventListener('blur', speichereNotizenJetzt);
window.addEventListener('beforeunload', (e) => { if (notizTimer) { speichereNotizenJetzt(); e.preventDefault(); } });

// ---------- Knöpfe ----------
$('#f-zurueck').addEventListener('click', schliesseFokus);
$('#f-play').addEventListener('click', () => fokusId && umschalten(fokusId));
$('#f-fertig').addEventListener('click', async () => {
  const a = aufgabe(fokusId);
  if (!a) return;
  if (a.status === 'fertig') wiederOeffnen(a.id);
  else await fertig(a.id);
});
$('#f-bearbeiten').addEventListener('click', () => fokusId && oeffneAufgabe(fokusId));
