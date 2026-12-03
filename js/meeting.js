// Meeting-Bildschirm: Klick auf einen Termin öffnet eine ruhige Seite für Notizen
// vor, während und nach dem Meeting – plus Aufgaben, die daraus entstehen.
import * as api from './api.js';
import { zustand, $, el, fehler, toast, render, reihenfolgeAmEnde } from './zustand.js';
import { ausIso, uhrzeit, minutenAusZeit, tagTitel } from './datum.js';
import { oeffneTermin } from './dialoge.js';

const seite = $('#meeting');
let termin = null;
let datum = null;
let neueAufgaben = [];
let notizTimer = null;

export const meetingOffen = () => !seite.hidden;

export async function oeffneMeeting(terminId, tag) {
  termin = zustand.termine.find((t) => t.id === terminId);
  if (!termin) return;
  datum = tag;
  neueAufgaben = [];
  $('#m-notizen').value = '';
  $('#m-notiz-status').textContent = '';
  seite.hidden = false;
  document.body.classList.add('fokus-aktiv');
  renderMeeting();
  try {
    const n = await api.ladeTerminNotiz(terminId, tag);
    if (termin?.id === terminId && datum === tag && !notizTimer) $('#m-notizen').value = n?.notizen ?? '';
  } catch (e) { fehler(e, 'Notizen laden fehlgeschlagen'); }
}

export async function schliesseMeeting() {
  await speichereJetzt();
  seite.hidden = true;
  termin = null;
  if ($('#fokus').hidden) document.body.classList.remove('fokus-aktiv');
}

function status() {
  const tag = ausIso(datum);
  const von = new Date(tag); von.setMinutes(minutenAusZeit(termin.start));
  const bis = new Date(tag); bis.setMinutes(minutenAusZeit(termin.ende));
  const jetzt = Date.now();
  const min = (ms) => Math.max(1, Math.round(ms / 60000));
  const dauer = (m) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
  if (jetzt < von) {
    const bisStart = min(von - jetzt);
    return bisStart > 24 * 60 ? 'Bevorstehend · Zeit für Vorbereitung' : `Beginnt in ${dauer(bisStart)} · Zeit für Vorbereitung`;
  }
  if (jetzt < bis) return `Läuft · noch ${dauer(min(bis - jetzt))}`;
  return 'Vorbei · Zeit für die Nachbereitung';
}

export function renderMeeting() {
  if (!termin || seite.hidden) return;
  $('#m-meta').replaceChildren(
    el('span', { class: `chip bereich-${termin.bereich}` }, el('i', { class: 'punkt' }), termin.bereich === 'privat' ? 'Privat' : 'Meeting'),
    termin.wiederkehrend_woechentlich ? el('span', { class: 'chip' }, '↻ wöchentlich') : null,
  );
  $('#m-titel').textContent = termin.titel;
  $('#m-zeit').textContent = `${uhrzeit(termin.start)}–${uhrzeit(termin.ende)}`;
  $('#m-datum').textContent = tagTitel(ausIso(datum));
  $('#m-status').textContent = status();
  $('#m-aufgaben-liste').replaceChildren(...neueAufgaben.map((a) => el('li', {}, el('span', { class: 'fa-haken' }, '→'), a.titel)));
}

// ---------- Notizen (Autosave pro Termin und Datum) ----------
async function speichereJetzt() {
  if (!notizTimer) return;
  clearTimeout(notizTimer);
  notizTimer = null;
  const { id } = termin;
  const tag = datum;
  const text = $('#m-notizen').value;
  $('#m-notiz-status').textContent = 'Speichert …';
  try {
    await api.speichereTerminNotiz(id, tag, text);
    if (termin?.id === id) $('#m-notiz-status').textContent = 'Gespeichert';
  } catch (e) {
    $('#m-notiz-status').textContent = 'Nicht gespeichert!';
    fehler(e, 'Notizen speichern fehlgeschlagen');
  }
}

$('#m-notizen').addEventListener('input', () => {
  $('#m-notiz-status').textContent = '…';
  clearTimeout(notizTimer);
  notizTimer = setTimeout(speichereJetzt, 800);
});
$('#m-notizen').addEventListener('blur', speichereJetzt);

// ---------- Aufgaben aus dem Meeting ----------
$('#m-aufgabe-neu').addEventListener('keydown', async (e) => {
  if (e.key !== 'Enter' || !e.target.value.trim() || !termin) return;
  e.preventDefault();
  const titel = e.target.value.trim();
  e.target.value = '';
  try {
    const a = await api.neueAufgabe({
      titel, bereich: termin.bereich, geplanter_tag: datum, reihenfolge: reihenfolgeAmEnde(datum),
      notizen: `Aus dem Meeting „${termin.titel}“`,
    });
    zustand.aufgaben.push(a);
    neueAufgaben.push(a);
    renderMeeting();
    render();
    toast(`Aufgabe angelegt für ${tagTitel(ausIso(datum))}`);
  } catch (err) { e.target.value = titel; fehler(err, 'Anlegen fehlgeschlagen'); }
});

$('#m-zurueck').addEventListener('click', schliesseMeeting);
$('#m-bearbeiten').addEventListener('click', () => termin && oeffneTermin(termin.id));
window.addEventListener('beforeunload', (e) => { if (notizTimer) { speichereJetzt(); e.preventDefault(); } });
