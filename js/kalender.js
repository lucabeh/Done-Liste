// Zeitraster: gemeinsam genutzt vom Tageskalender (Heute) und Wochenkalender (Mo–Fr).
// Pro Tag zwei Spuren: links "Geplant" (Termine), rechts "Getrackt" (Sessions, Pausen, Ziele).
import { zustand, el, aufgabe, termineAm, istHeute, sessionEnde, passtFilter } from './zustand.js';
import { ausIso, plusTage, hhmm, minutenAusZeit, uhrzeit } from './datum.js';
import { oeffneFokus } from './fokus.js';
import { oeffneTermin } from './dialoge.js';

export const PX_PRO_MIN = 1.1;

/** Alle Blöcke eines Tages in Minuten seit Mitternacht */
export function bloeckeAm(tag) {
  const t0 = ausIso(tag).getTime();
  const t1 = plusTage(ausIso(tag), 1).getTime();
  const imTag = (start, ende) => start < t1 && ende > t0;
  const minuten = (ms) => (Math.min(Math.max(ms, t0), t1) - t0) / 60000;

  const termine = termineAm(tag).map((t) => ({ von: minutenAusZeit(t.start), bis: minutenAusZeit(t.ende), art: 'termin', t }));

  const getrackt = [];
  for (const s of zustand.sessions) {
    const a = aufgabe(s.aufgabe_id);
    if (a && !passtFilter(a)) continue;
    const start = Date.parse(s.start);
    const ende = sessionEnde(s);
    if (imTag(start, ende)) getrackt.push({ von: minuten(start), bis: minuten(ende), art: 'session', s, a });
  }
  for (const p of zustand.pausen) {
    const start = Date.parse(p.start);
    const ende = Math.min(Date.parse(p.ende), Math.max(Date.now(), start));
    if (imTag(start, Date.parse(p.ende))) getrackt.push({ von: minuten(start), bis: minuten(Math.max(ende, start + 60000)), art: 'pause', p });
  }
  for (const e of zustand.zielEintraege) {
    if (e.datum !== tag || !e.start) continue;
    const z = zustand.ziele.find((x) => x.id === e.ziel_id);
    const von = minutenAusZeit(e.start);
    getrackt.push({ von, bis: Math.min(24 * 60, von + (e.dauer_min || 30)), art: 'ziel', e, z });
  }
  return { termine, getrackt, jetzt: istHeute(tag) ? (Date.now() - t0) / 60000 : null };
}

/** Sichtbarer Bereich (mind. 07–20 Uhr, erweitert um alle Blöcke) */
export function spanne(tageBloecke) {
  let min = 7 * 60;
  let max = 20 * 60;
  for (const b of tageBloecke) {
    for (const x of [...b.termine, ...b.getrackt]) {
      min = Math.min(min, Math.floor(x.von / 60) * 60);
      max = Math.max(max, Math.ceil(x.bis / 60) * 60);
    }
    if (b.jetzt !== null) {
      min = Math.min(min, Math.floor(b.jetzt / 60) * 60);
      max = Math.max(max, Math.min(24 * 60, Math.ceil(b.jetzt / 60) * 60 + 60));
    }
  }
  return { min, max, y: (m) => (m - min) * PX_PRO_MIN };
}

export function stundenLinien({ min, max, y }, mitText = true) {
  const linien = [];
  for (let m = min; m <= max; m += 60) {
    linien.push(el('div', { class: 'tk-linie', style: `top:${y(m)}px` },
      mitText ? el('span', {}, `${String(m / 60).padStart(2, '0')}:00`) : null));
  }
  return linien;
}

const hoehe = (von, bis) => Math.max(16, (bis - von) * PX_PRO_MIN - 2);
const klein = (von, bis) => (bis - von < 35 ? ' klein' : '');

function block(b, y) {
  const style = `top:${y(b.von)}px;height:${hoehe(b.von, b.bis)}px`;
  if (b.art === 'termin') {
    const { t } = b;
    return el('div', {
      class: `tk-block tk-termin bereich-${t.bereich}${klein(b.von, b.bis)}`, style,
      title: `${uhrzeit(t.start)}–${uhrzeit(t.ende)} ${t.titel}`,
      onclick: () => oeffneTermin(t.id),
    }, el('b', {}, t.titel), el('span', {}, `${uhrzeit(t.start)}–${uhrzeit(t.ende)}`));
  }
  if (b.art === 'session') {
    const { s, a } = b;
    const laeuft = !s.ende;
    const zeit = `${hhmm(new Date(s.start))}–${laeuft ? 'jetzt' : hhmm(new Date(s.ende))}`;
    return el('div', {
      class: `tk-block tk-session bereich-${a?.bereich ?? 'beruflich'}${laeuft ? ' laeuft' : ''}${klein(b.von, b.bis)}`, style,
      title: `${zeit} · ${a?.titel ?? ''}${s.konzentration ? ` · Konzentration ${s.konzentration}/5` : ''}${s.kommentar ? `\n„${s.kommentar}“` : ''}`,
      onclick: () => a && oeffneFokus(a.id),
    }, el('b', {}, a?.titel ?? 'Gelöschte Aufgabe'), el('span', {}, zeit));
  }
  if (b.art === 'pause') {
    const { p } = b;
    const laeuft = Date.now() < Date.parse(p.ende);
    return el('div', {
      class: `tk-block tk-pause${laeuft ? ' laeuft' : ''}${klein(b.von, b.bis)}`, style,
      title: `Pause ${hhmm(new Date(p.start))}–${hhmm(new Date(p.ende))}`,
    }, el('b', {}, 'Pause'), el('span', {}, `${hhmm(new Date(p.start))}–${hhmm(new Date(p.ende))}`));
  }
  const { e, z } = b;
  return el('div', {
    class: `tk-block tk-ziel${klein(b.von, b.bis)}`, style: `${style};--ziel:${z?.farbe ?? 'var(--privat)'}`,
    title: `${z?.name ?? 'Ziel'}${e.wert ? ` · ${e.wert} ${z?.einheit ?? ''}` : ''}${e.notiz ? `\n${e.notiz}` : ''}`,
  }, el('b', {}, z?.name ?? 'Ziel'), el('span', {}, `${uhrzeit(e.start)} · ${e.dauer_min ?? '–'} min`));
}

/** Zwei Spuren eines Tages + Jetzt-Linie */
export function tagesSpuren(b, sp) {
  return [
    el('div', { class: 'tk-spur tk-spur-termine' }, b.termine.map((x) => block(x, sp.y))),
    el('div', { class: 'tk-spur tk-spur-getrackt' }, b.getrackt.map((x) => block(x, sp.y))),
    b.jetzt !== null ? el('div', { class: 'tk-jetzt', style: `top:${sp.y(b.jetzt)}px` }) : null,
  ].filter(Boolean);
}
