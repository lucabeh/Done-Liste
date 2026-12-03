// Gemeinsamer Zustand + kleine Helfer, die alle Ansichten brauchen.
import { iso, ausIso, heute, plusTage, wochentagNr, montagDerWoche } from './datum.js';

export function speicher(schluessel, wert) {
  try {
    if (wert === undefined) return localStorage.getItem('dl.' + schluessel);
    localStorage.setItem('dl.' + schluessel, wert);
  } catch { /* privates Fenster o. ä. */ }
  return null;
}

export const zustand = {
  tag: iso(heute()),                          // gewählter Tag (YYYY-MM-DD)
  ansicht: speicher('ansicht') || 'heute',    // 'heute' | 'woche'
  filter: speicher('filter') || 'alle',
  geladeneWoche: null,                        // ISO des Montags, dessen Daten im Speicher sind
  typen: [],
  termine: [],
  aufgaben: [],
  sessions: [],
  laufend: null,                              // laufende Session oder null
  pausen: [],
  tage: [],                                   // Feierabend je Datum
  ziele: [],
  zielEintraege: [],
  arbeitZeigen: false,                        // nach Feierabend bewusst Arbeit einblenden
  wocheModus: speicher('wochemodus') || 'planen', // 'planen' | 'kalender'
  einstellungen: null,
  wochenEintrag: null,                        // Zeile aus "wochen" für die angezeigte Woche
};

// ---------- Rendern (wird von app.js gesetzt, vermeidet Import-Kreise) ----------
let renderFn = () => {};
export const setzeRender = (f) => { renderFn = f; };
export const render = () => renderFn();

// ---------- DOM ----------
export const $ = (sel) => document.querySelector(sel);
export const $$ = (sel) => [...document.querySelectorAll(sel)];
export const istHandy = () => window.matchMedia('(max-width: 760px)').matches;
export const dndAktiv = () => window.matchMedia('(min-width: 761px) and (pointer: fine)').matches;

/** el('li', {class: 'x', onclick: f}, 'Text', kind) */
export function el(tag, attrs = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kinder.flat()) if (k !== null && k !== undefined && k !== false) e.append(k);
  return e;
}

let toastTimer;
export function toast(text, fehler = false, aktion = null) {
  const t = $('#toast');
  t.textContent = text;
  if (aktion) {
    t.append(el('button', { type: 'button', class: 'toast-aktion', onclick: () => { t.hidden = true; aktion.fn(); } }, aktion.text));
  }
  t.classList.toggle('fehler', fehler);
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), fehler || aktion ? 6000 : 3500);
}

export function fehler(e, kontext = 'Fehler') {
  console.error(kontext, e);
  toast(`${kontext}: ${e?.message || e}`, true);
}

// ---------- Abfragen ----------
export const montag = () => montagDerWoche(ausIso(zustand.tag));
/** Feierabend ist heute gedrückt und Arbeit nicht bewusst eingeblendet -> Privatmodus */
export const feierabendHeute = () => zustand.tage.find((t) => t.datum === iso(heute()))?.feierabend_am ?? null;
export const privatModus = () => !!feierabendHeute() && !zustand.arbeitZeigen;
export const passtFilter = (x) => (privatModus()
  ? x.bereich === 'privat'
  : zustand.filter === 'alle' || x.bereich === zustand.filter);

/** Pause, die gerade läuft (Start <= jetzt < geplantes Ende) */
export const aktivePause = () => {
  const jetzt = Date.now();
  return zustand.pausen.find((p) => Date.parse(p.start) <= jetzt && (!p.ende || jetzt < Date.parse(p.ende))) ?? null;
};
/** Ende einer Pause in ms (offene Pause: jetzt) */
export const pausenEnde = (p) => (p.ende ? Date.parse(p.ende) : Date.now());
/** Zeile aus "tage" für heute (Feierabend, Morgen-Briefing, Tagesfokus) */
export const tagHeute = () => zustand.tage.find((t) => t.datum === iso(heute())) ?? null;
/** Top-Prio-Aufgabe eines Tages (nur wenn sie noch existiert und nicht gestrichen ist) */
export const topAufgabe = (tagIso) => {
  const id = zustand.tage.find((t) => t.datum === tagIso)?.top_aufgabe_id;
  const a = id ? zustand.aufgaben.find((x) => x.id === id) : null;
  return a && a.status !== 'gestrichen' ? a : null;
};
export const typName = (id) => zustand.typen.find((t) => t.id === id)?.name;
export const aufgabe = (id) => zustand.aufgaben.find((a) => a.id === id);
export const istHeute = (tagIso) => tagIso === iso(heute());

export function termineAm(tagIso) {
  const wt = wochentagNr(ausIso(tagIso));
  return zustand.termine
    .filter((t) => (t.wiederkehrend_woechentlich
      ? t.wochentag === wt && t.gueltig_ab <= tagIso && (!t.gueltig_bis || t.gueltig_bis >= tagIso)
      : t.datum === tagIso))
    .filter(passtFilter)
    .sort((a, b) => a.start.localeCompare(b.start));
}

export function aufgabenAm(tag /* ISO oder null */) {
  return zustand.aufgaben
    .filter((a) => (a.geplanter_tag || null) === tag && a.status !== 'gestrichen')
    .filter(passtFilter)
    .sort((a, b) => a.reihenfolge - b.reihenfolge || a.erstellt_am.localeCompare(b.erstellt_am));
}

export function reihenfolgeAmEnde(tag) {
  const alle = zustand.aufgaben.filter((a) => (a.geplanter_tag || null) === tag);
  return alle.length ? Math.max(...alle.map((a) => a.reihenfolge)) + 1000 : 1000;
}

export function reihenfolgeAmAnfang(tag) {
  const alle = zustand.aufgaben.filter((a) => (a.geplanter_tag || null) === tag);
  return alle.length ? Math.min(...alle.map((a) => a.reihenfolge)) - 1000 : 1000;
}

// ---------- Zeiten ----------
export const sessionEnde = (s) => (s.ende ? Date.parse(s.ende) : Date.now());
export const sessionDauer = (s) => sessionEnde(s) - Date.parse(s.start);

/** Getrackte Zeit im Zeitraum [von, bis) in ms (Sessions werden abgeschnitten) */
export function zeitImZeitraum(von, bis, filter = () => true) {
  return zustand.sessions.filter(filter).reduce((summe, s) => {
    const a = Math.max(Date.parse(s.start), von);
    const b = Math.min(sessionEnde(s), bis);
    return summe + Math.max(0, b - a);
  }, 0);
}

export function zeitAmTag(tagIso, filter) {
  const von = ausIso(tagIso).getTime();
  return zeitImZeitraum(von, plusTage(ausIso(tagIso), 1).getTime(), filter);
}

/** Getrackte Zeit einer Aufgabe in der geladenen Woche */
export const zeitDerAufgabe = (id) => zustand.sessions
  .filter((s) => s.aufgabe_id === id)
  .reduce((summe, s) => summe + sessionDauer(s), 0);

// ---------- Ziele ----------
/** Fortschritt eines Ziels: { ist, soll, text } – Woche bzw. gewählter Tag */
export function zielFortschritt(z, tagIso = zustand.tag) {
  const eintraege = zustand.zielEintraege.filter((e) => e.ziel_id === z.id
    && (z.zeitraum === 'tag' ? e.datum === tagIso : true));
  const ist = z.art === 'zeit'
    ? eintraege.reduce((s, e) => s + (e.dauer_min || 0), 0)
    : eintraege.length;
  const soll = Number(z.zielwert);
  const fmt = (min) => (min >= 60 ? `${(min / 60).toFixed(1).replace('.', ',').replace(',0', '')} h` : `${min} min`);
  const text = z.art === 'zeit' ? `${fmt(ist)} / ${fmt(soll)}` : `${ist} / ${soll}×`;
  const wert = eintraege.reduce((s, e) => s + (Number(e.wert) || 0), 0);
  return { ist, soll, text, wert, eintraege };
}
