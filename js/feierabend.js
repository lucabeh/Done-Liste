// Feierabend: kurzer Überblick über den Tag, offene Arbeit wandert automatisch
// auf den nächsten Arbeitstag, danach Freizeit-Modus (Arbeit komplett ausgeblendet).
// Grundsatz: wertschätzen, was war – nicht aufrechnen, was offen ist.
import * as api from './api.js';
import {
  zustand, $, el, render, fehler, zeitAmTag, feierabendHeute, pausenEnde, aktivePause, reihenfolgeAmEnde,
} from './zustand.js';
import { WOCHENTAGE_LANG, iso, heute, ausIso, plusTage, wochentagNr, kurzDatum, dauerKurz } from './datum.js';
import { pausiere, pauseBeenden } from './timer.js';

const dlg = $('#dlg-feierabend');
const zahl = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
let wandern = [];          // offene Arbeitsaufgaben, die auf den nächsten Arbeitstag ziehen

function satzZumTag(ms) {
  const h = ms / 3600000;
  if (h >= 6) return 'Ein langer, konzentrierter Tag. Jetzt ist Ruhe dran.';
  if (h >= 3) return 'Solide Arbeit heute. Den Rest darf der Abend haben.';
  if (h > 0) return 'Jede fokussierte Minute zählt.';
  return 'Heute nichts getrackt – auch solche Tage gehören dazu.';
}

/** Nächster Arbeitstag (Mo–Fr) nach `datum` */
export function naechsterArbeitstag(datum) {
  let d = plusTage(datum, 1);
  while (wochentagNr(d) > 5) d = plusTage(d, 1);
  return d;
}

export async function feierabendMachen() {
  if (zustand.laufend) {
    await pausiere();
    // erst "Wie lief's?" beantworten lassen, dann den Überblick zeigen
    const wie = $('#dlg-wie');
    if (wie.open) await new Promise((ok) => wie.addEventListener('close', ok, { once: true }));
  }
  if (aktivePause()) await pauseBeenden();

  const tag = iso(heute());
  const t0 = ausIso(tag).getTime();
  const t1 = plusTage(ausIso(tag), 1).getTime();
  const morgen = naechsterArbeitstag(heute());

  const fokusZeit = zeitAmTag(tag);
  // Fokuszeit je Aufgabe ("Projekt") heute
  const proAufgabe = new Map();
  for (const s of zustand.sessions) {
    const von = Math.max(Date.parse(s.start), t0);
    const bis = Math.min(s.ende ? Date.parse(s.ende) : Date.now(), t1);
    if (bis > von) proAufgabe.set(s.aufgabe_id, (proAufgabe.get(s.aufgabe_id) || 0) + (bis - von));
  }
  const projekte = [...proAufgabe.entries()]
    .map(([id, ms]) => ({ a: zustand.aufgaben.find((x) => x.id === id), ms }))
    .filter((x) => x.a && x.ms >= 60000)
    .sort((x, y) => y.ms - x.ms);
  wandern = zustand.aufgaben.filter((a) => a.geplanter_tag && a.geplanter_tag <= tag
    && (a.status === 'offen' || a.status === 'pausiert') && a.bereich === 'beruflich');
  const morgenText = `${WOCHENTAGE_LANG[wochentagNr(morgen) - 1]}`;

  $('#fa-inhalt').replaceChildren(...[
    el('p', { class: 'fa-gruss' }, 'Schönen Feierabend!'),
    el('p', { class: 'fa-satz' }, satzZumTag(fokusZeit)),
    fokusZeit > 0 ? el('div', { class: 'fa-fokus' },
      el('b', {}, dauerKurz(fokusZeit)), el('span', {}, 'Fokuszeit heute')) : null,
    projekte.length ? el('ul', { class: 'fa-projekte' }, projekte.map(({ a, ms }) => el('li', {},
      el('span', { class: `punkt bereich-${a.bereich}` }), el('span', { class: 'fa-projekt-name' }, a.titel),
      el('span', { class: 'fa-projekt-zeit' }, dauerKurz(ms))))) : null,
    wandern.length ? el('p', { class: 'leise klein-text fa-wandern' },
      `${wandern.length} offene ${wandern.length === 1 ? 'Aufgabe wartet' : 'Aufgaben warten'} auf ${morgenText}.`) : null,
  ].filter(Boolean));
  dlg.showModal();
}

$('#fa-bestaetigen').addEventListener('click', async () => {
  const tag = iso(heute());
  const morgen = iso(naechsterArbeitstag(heute()));
  try {
    // offene Arbeit automatisch auf den nächsten Arbeitstag
    for (const a of wandern) {
      const felder = { geplanter_tag: morgen, reihenfolge: reihenfolgeAmEnde(morgen), uebernommen_aus: a.uebernommen_aus ?? a.geplanter_tag };
      Object.assign(a, await api.aendereAufgabe(a.id, felder));
    }
    wandern = [];
    const neu = await api.setzeFeierabend(tag, new Date().toISOString());
    zustand.tage = [...zustand.tage.filter((t) => t.datum !== tag), neu];
    zustand.arbeitZeigen = false;
    zustand.filter = 'alle';
    dlg.close();
    render();
  } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); }
});

export async function feierabendAufheben() {
  const tag = iso(heute());
  if (!feierabendHeute()) return;
  try {
    const neu = await api.setzeFeierabend(tag, null);
    zustand.tage = [...zustand.tage.filter((t) => t.datum !== tag), neu];
    zustand.arbeitZeigen = false;
    render();
  } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); }
}
