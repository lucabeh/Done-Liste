// Timer: Start / Pause / Fertig, "Wie lief's?", "Noch dran?" nach 90 Minuten.
// Der laufende Timer ist eine Session ohne Ende in der Datenbank – daher
// überlebt er Neuladen, Tab schließen und Gerätewechsel.
import * as api from './api.js';
import { zustand, render, aufgabe, $, toast, fehler, el, sessionDauer, aktivePause } from './zustand.js';
import { logoErledigt } from './logo.js';
import { hhmm, dauerUhr, dauerKurz } from './datum.js';

const LIMIT_MS = 90 * 60 * 1000;   // nach 90 Min. nachfragen
const KULANZ_MS = 10 * 60 * 1000;  // ohne Antwort nach 10 Min. rückwirkend beenden
const PAUSE_NACH_MS = 60 * 60 * 1000;   // nach 60 Min. am Stück an Pause erinnern
const LUECKE_MS = 5 * 60 * 1000;        // kürzere Lücken zählen nicht als Pause

let beschaeftigt = false;
async function exklusiv(f) {
  if (beschaeftigt) return;
  beschaeftigt = true;
  try { await f(); } finally { beschaeftigt = false; }
}

async function setzeStatus(id, status) {
  const a = aufgabe(id);
  if (!a || a.status === status) return;
  const felder = { status, erledigt_am: status === 'fertig' ? new Date().toISOString() : null };
  Object.assign(a, felder);
  if (status === 'fertig') logoErledigt();
  Object.assign(a, await api.aendereAufgabe(id, felder));
}

/** Laufende Session beenden. */
async function beendeLaufende(neuerStatus, { ende = new Date(), bewerten = true, automatisch = false } = {}) {
  const s = zustand.laufend;
  if (!s) return;
  zustand.laufend = null;
  const felder = { ende: ende.toISOString(), automatisch_beendet: automatisch };
  const lokal = zustand.sessions.find((x) => x.id === s.id);
  if (lokal) Object.assign(lokal, felder);
  render();
  try {
    const neu = await api.aendereSession(s.id, felder);
    if (lokal) Object.assign(lokal, neu);
    await setzeStatus(s.aufgabe_id, neuerStatus);
    render();
    if (bewerten) frageWieLiefs(neu);
  } catch (e) {
    zustand.laufend = s;
    if (lokal) Object.assign(lokal, { ende: null });
    render();
    throw e;
  }
}

export const laeuftFuer = (id) => zustand.laufend?.aufgabe_id === id;

export const starte = (id) => exklusiv(async () => {
  if (laeuftFuer(id)) return;
  try {
    if (zustand.laufend) await beendeLaufende('pausiert');
    if (aktivePause()) await pauseBeenden();
    benachrichtigungenAnfragen();
    const s = await api.neueSession({ aufgabe_id: id, start: new Date().toISOString() });
    zustand.laufend = s;
    zustand.sessions.push(s);
    const a = aufgabe(id);
    if (a && a.status !== 'offen') await setzeStatus(id, 'offen');
    render();
  } catch (e) {
    if (e?.code === '23505') {
      toast('Auf einem anderen Gerät läuft schon ein Timer. Ich lade neu …', true);
      document.dispatchEvent(new Event('dl:neu-laden'));
    } else fehler(e, 'Timer starten fehlgeschlagen');
  }
});

export const pausiere = () => exklusiv(async () => {
  try { await beendeLaufende('pausiert'); } catch (e) { fehler(e, 'Pausieren fehlgeschlagen'); }
});

export const umschalten = (id) => (laeuftFuer(id) ? pausiere() : starte(id));

export const fertig = (id) => exklusiv(async () => {
  try {
    if (laeuftFuer(id)) await beendeLaufende('fertig');
    else { await setzeStatus(id, 'fertig'); render(); }
  } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); }
});

export const wiederOeffnen = (id) => exklusiv(async () => {
  try { await setzeStatus(id, 'offen'); render(); } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); }
});

// ---------------------------------------------------------------------
// Pausen: Timer stoppen + Pause mit Dauer (wird im Tag als Pause gespeichert)
// ---------------------------------------------------------------------
/** Pause läuft immer, bis man auf "Weiter" klickt. minuten = geplante Länge (optional, nur Erinnerung). */
export const pauseMachen = (minuten = null, { titel = null, aufgabeId: vorgabe = null } = {}) => exklusiv(async () => {
  const aufgabeId = zustand.laufend?.aufgabe_id ?? vorgabe;
  try {
    if (zustand.laufend) await beendeLaufende('pausiert');
    if (aktivePause()) await pauseBeenden();
    const start = new Date();
    const p = await api.neuePause({
      aufgabe_id: aufgabeId,
      start: start.toISOString(),
      ende: null,
      geplant_min: minuten ? Math.min(240, minuten) : null,
      titel,
    });
    zustand.pausen.push(p);
    benachrichtigungenAnfragen();
    render();
  } catch (e) { fehler(e, 'Pause starten fehlgeschlagen'); }
});

/** Laufende Pause vorzeitig beenden */
export async function pauseBeenden() {
  const p = aktivePause();
  if (!p) return;
  const ende = new Date().toISOString();
  p.ende = ende;
  render();
  try { Object.assign(p, await api.aenderePause(p.id, { ende })); } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); }
}

/** "+5 min": geplante Pause verlängern – ab jetzt bzw. ab bisherigem geplantem Ende */
export async function pauseVerlaengern(minuten) {
  const p = aktivePause();
  if (!p) return;
  const start = Date.parse(p.start);
  const bisher = p.geplant_min ? start + p.geplant_min * 60000 : 0;
  const neuesEnde = Math.max(Date.now(), bisher) + minuten * 60000;
  p.geplant_min = Math.min(240, Math.max(1, Math.round((neuesEnde - start) / 60000)));
  render();
  try { Object.assign(p, await api.aenderePause(p.id, { geplant_min: p.geplant_min })); } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); }
}

/** "Weiter": Pause beenden und Aufgabe wieder starten */
export async function weiterNachPause(aufgabeId) {
  await pauseBeenden();
  if (aufgabeId && aufgabe(aufgabeId)?.status !== 'fertig') await starte(aufgabeId);
}

/** Beginn des aktuellen Arbeitsblocks (Sessions mit < 5 Min. Lücke, ohne Pause dazwischen) */
function arbeitsblockStart() {
  const s = zustand.laufend;
  if (!s) return null;
  let start = Date.parse(s.start);
  const fertige = zustand.sessions.filter((x) => x.ende);
  let weiter = true;
  while (weiter) {
    weiter = false;
    for (const x of fertige) {
      const a = Date.parse(x.start);
      if (a < start && Date.parse(x.ende) >= start - LUECKE_MS) { start = a; weiter = true; }
    }
  }
  for (const p of zustand.pausen) {
    if (!p.ende) continue;
    const e = Date.parse(p.ende);
    if (e > start && e <= Date.now()) start = e;
  }
  return start;
}

let erinnertFuer = null;
let spaeterBis = 0;
const pausenBanner = $('#pausen-banner');

export function pruefePausenErinnerung() {
  const blockStart = arbeitsblockStart();
  if (blockStart === null || aktivePause()) { pausenBanner.hidden = true; return; }
  const jetzt = Date.now();
  if (jetzt - blockStart < PAUSE_NACH_MS || jetzt < spaeterBis || erinnertFuer === blockStart) return;
  erinnertFuer = blockStart;
  $('#pb-text').textContent = `Seit ${Math.round((jetzt - blockStart) / 60000)} Min. am Stück dran. Kurz 5 Min. durchatmen?`;
  pausenBanner.hidden = false;
  benachrichtige('Zeit für eine kurze Pause', '60 Minuten am Stück gearbeitet.');
}

$('#pb-spaeter').addEventListener('click', () => {
  pausenBanner.hidden = true;
  spaeterBis = Date.now() + 20 * 60000;
  erinnertFuer = null; // nach 20 Min. erneut erinnern
});
export function bannerPauseGenommen() { pausenBanner.hidden = true; }

const gemeldetePausen = new Set();
function pruefePausenEnde() {
  const jetzt = Date.now();
  for (const p of zustand.pausen) {
    if (p.ende || !p.geplant_min) continue;
    const e = Date.parse(p.start) + p.geplant_min * 60000;
    const schluessel = `${p.id}:${p.geplant_min}`;
    if (e <= jetzt && !gemeldetePausen.has(schluessel)) {
      gemeldetePausen.add(schluessel);
      if (jetzt - e < 60000) benachrichtige('Geplante Pause vorbei', 'Die Pause läuft weiter, bis du auf „Weiter“ klickst.');
      render();
    }
  }
}

// ---------------------------------------------------------------------
// "Wie lief's?" – ein Klick auf eine Zahl speichert und schließt
// ---------------------------------------------------------------------
const dlgWie = $('#dlg-wie');
const warteschlange = [];
let bewertet = null;

const STUFEN = [
  [1, 'zäh'], [2, 'holprig'], [3, 'okay'], [4, 'gut'], [5, 'Flow'],
];
$('#wie-stufen').replaceChildren(...STUFEN.map(([n, text]) => el('button', {
  type: 'button', class: 'stufe', 'data-stufe': n,
  onclick: () => speichereBewertung(n),
}, el('b', {}, String(n)), el('span', {}, text))));

function frageWieLiefs(s) {
  warteschlange.push(s);
  if (!dlgWie.open) naechsteBewertung();
}

function naechsteBewertung() {
  bewertet = warteschlange.shift() ?? null;
  if (!bewertet) return;
  const a = aufgabe(bewertet.aufgabe_id);
  $('#wie-aufgabe').textContent = a?.titel ?? '';
  $('#wie-dauer').textContent =
    `${hhmm(new Date(bewertet.start))}–${hhmm(new Date(bewertet.ende))} · ${dauerKurz(sessionDauer(bewertet))}`;
  $('#wie-kommentar').value = '';
  dlgWie.showModal();
  dlgWie.querySelector('.stufe[data-stufe="3"]').focus();
}

async function speichereBewertung(n) {
  const s = bewertet;
  const kommentar = $('#wie-kommentar').value.trim() || null;
  dlgWie.close();
  if (!s) return;
  try {
    const neu = await api.aendereSession(s.id, { konzentration: n, kommentar });
    const lokal = zustand.sessions.find((x) => x.id === s.id);
    if (lokal) Object.assign(lokal, neu);
  } catch (e) { fehler(e, 'Bewertung speichern fehlgeschlagen'); }
}

dlgWie.addEventListener('close', () => setTimeout(naechsteBewertung, 0));
$('#wie-kommentar').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') e.preventDefault(); // Enter allein speichert nichts – Zahl wählen
  if (/^[1-5]$/.test(e.key) && e.altKey) speichereBewertung(Number(e.key));
});
dlgWie.addEventListener('keydown', (e) => {
  if (e.target.id !== 'wie-kommentar' && /^[1-5]$/.test(e.key)) speichereBewertung(Number(e.key));
});

// ---------------------------------------------------------------------
// "Noch dran?" nach 90 Minuten
// ---------------------------------------------------------------------
const dlgDran = $('#dlg-noch-dran');
dlgDran.addEventListener('cancel', (e) => e.preventDefault()); // Esc zählt nicht als Antwort
const faelligAm = (s) => Date.parse(s.noch_dran_am || s.start) + LIMIT_MS;

export async function pruefeNochDran() {
  const s = zustand.laufend;
  if (!s) { if (dlgDran.open) dlgDran.close(); return; }
  const faellig = faelligAm(s);
  const jetzt = Date.now();
  if (jetzt >= faellig + KULANZ_MS) {
    if (dlgDran.open) dlgDran.close();
    await exklusiv(async () => {
      try {
        await beendeLaufende('pausiert', { ende: new Date(faellig), bewerten: false, automatisch: true });
        toast(`Keine Antwort auf „Noch dran?“ – Timer rückwirkend um ${hhmm(new Date(faellig))} beendet.`);
      } catch (e) { fehler(e, 'Automatisches Beenden fehlgeschlagen'); }
    });
    return;
  }
  if (jetzt >= faellig && !dlgDran.open) {
    const a = aufgabe(s.aufgabe_id);
    $('#dran-text').textContent = `Du bist seit 90 Minuten an „${a?.titel ?? 'deiner Aufgabe'}“.`;
    $('#dran-hinweis').textContent =
      `Ohne Antwort endet die Session um ${hhmm(new Date(faellig + KULANZ_MS))} – gezählt wird bis ${hhmm(new Date(faellig))}.`;
    $('#dran-nein').textContent = `Nein – bei ${hhmm(new Date(faellig))} beenden`;
    dlgDran.showModal();
    benachrichtige('Noch dran?', `Seit 90 Min. an „${a?.titel ?? ''}“`);
  }
}

$('#dran-ja').addEventListener('click', async () => {
  dlgDran.close();
  const s = zustand.laufend;
  if (!s) return;
  const jetzt = new Date().toISOString();
  s.noch_dran_am = jetzt;
  try { await api.aendereSession(s.id, { noch_dran_am: jetzt }); } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); }
});

$('#dran-nein').addEventListener('click', () => {
  dlgDran.close();
  const s = zustand.laufend;
  if (!s) return;
  exklusiv(async () => {
    try { await beendeLaufende('pausiert', { ende: new Date(faelligAm(s)) }); } catch (e) { fehler(e, 'Beenden fehlgeschlagen'); }
  });
});

// ---------------------------------------------------------------------
// Browser-Benachrichtigungen (nur wenn der Tab im Hintergrund ist)
// ---------------------------------------------------------------------
function benachrichtigungenAnfragen() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }
}

function benachrichtige(titel, text) {
  if (document.visibilityState === 'visible') return;
  if ('Notification' in window && Notification.permission === 'granted') {
    try { new Notification(titel, { body: text, tag: 'done-liste' }); } catch { /* Handy ohne Service Worker */ }
  }
}

// ---------------------------------------------------------------------
// Sekundentakt: Laufzeiten aktualisieren, Tab-Titel, Minuten-Neuzeichnen
// ---------------------------------------------------------------------
/** Countdown bei fester Pause, hochzählend bei offener Pause */
/** Pausen zählen immer hoch – so sieht man, wie lang die Pause wirklich war */
export const pausenAnzeige = (p) => dauerUhr((p.ende ? Math.min(Date.parse(p.ende), Date.now()) : Date.now()) - Date.parse(p.start));

let letzteMinute = -1;
export function starteTakt(minutenRender) {
  setInterval(() => {
    const s = zustand.laufend;
    const lauf = s ? Date.now() - Date.parse(s.start) : 0;
    document.querySelectorAll('[data-laufzeit]').forEach((x) => { x.textContent = dauerUhr(lauf); });
    const p = aktivePause();
    const anzeige = p ? pausenAnzeige(p) : '';
    document.querySelectorAll('[data-countdown]').forEach((x) => { x.textContent = anzeige; });
    document.title = s ? `▶ ${dauerUhr(lauf)} · ${aufgabe(s.aufgabe_id)?.titel ?? ''}`
      : p ? `${p.titel || 'Pause'} ${anzeige}` : 'Planit.';
    pruefePausenEnde();
    const minute = new Date().getMinutes();
    if (minute !== letzteMinute) { letzteMinute = minute; minutenRender(); }
  }, 1000);
  setInterval(() => { pruefeNochDran(); pruefePausenErinnerung(); }, 15000);
}
