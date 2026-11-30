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
export function toast(text, fehler = false) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.toggle('fehler', fehler);
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), fehler ? 6000 : 3500);
}

export function fehler(e, kontext = 'Fehler') {
  console.error(kontext, e);
  toast(`${kontext}: ${e?.message || e}`, true);
}

// ---------- Abfragen ----------
export const montag = () => montagDerWoche(ausIso(zustand.tag));
export const passtFilter = (x) => zustand.filter === 'alle' || x.bereich === zustand.filter;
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
    .filter((a) => (a.geplanter_tag || null) === tag)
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
