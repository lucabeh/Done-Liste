// Feierabend: kurzer Überblick über den Tag, offene Arbeit wandert automatisch
// auf den nächsten Arbeitstag, danach Freizeit-Modus (Arbeit komplett ausgeblendet).
// Grundsatz: wertschätzen, was war – nicht aufrechnen, was offen ist.
import * as api from './api.js';
import {
  zustand, $, el, render, fehler, zeitAmTag, feierabendHeute, pausenEnde, aktivePause, reihenfolgeAmEnde,
} from './zustand.js';
import { WOCHENTAGE_LANG, iso, heute, ausIso, plusTage, wochentagNr, kurzDatum, dauerKurz } from './datum.js';
import { pausiere, pauseBeenden } from './timer.js';
import { offeneZiele, oeffneZielEintrag } from './ziele.js';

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
  const sessions = zustand.sessions.filter((s) => s.ende && Date.parse(s.start) >= t0 && Date.parse(s.start) < t1);
  const bewertet = sessions.filter((s) => s.konzentration);
  const konz = bewertet.length ? bewertet.reduce((x, s) => x + s.konzentration, 0) / bewertet.length : null;
  const pausen = zustand.pausen.filter((p) => Date.parse(p.start) >= t0 && Date.parse(p.start) < t1);
  const pausenMin = pausen.reduce((x, p) => x + (pausenEnde(p) - Date.parse(p.start)) / 60000, 0);
  const geschafft = zustand.aufgaben.filter((a) => a.status === 'fertig' && a.erledigt_am
    && Date.parse(a.erledigt_am) >= t0 && Date.parse(a.erledigt_am) < t1);
  wandern = zustand.aufgaben.filter((a) => a.geplanter_tag && a.geplanter_tag <= tag
    && (a.status === 'offen' || a.status === 'pausiert') && a.bereich === 'beruflich');
  const ziele = offeneZiele();
  const morgenText = `${WOCHENTAGE_LANG[wochentagNr(morgen) - 1]}, ${kurzDatum(morgen)}`;

  const kachel = (wert, text) => el('div', { class: 'kachel' }, el('b', {}, wert), el('span', {}, text));

  $('#fa-inhalt').replaceChildren(...[
    el('p', { class: 'fa-satz' }, satzZumTag(fokusZeit)),
    el('div', { class: 'kacheln' },
      kachel(dauerKurz(fokusZeit), 'Fokuszeit'),
      kachel(String(geschafft.length), geschafft.length === 1 ? 'Aufgabe geschafft' : 'Aufgaben geschafft'),
      kachel(konz ? zahl(konz) : '–', 'Ø Konzentration'),
      kachel(pausen.length ? `${Math.round(pausenMin)} min` : '–', pausen.length === 1 ? '1 Pause' : `${pausen.length} Pausen`)),
    geschafft.length ? el('div', { class: 'fa-block' },
      el('h3', { class: 'abschnitt' }, 'Heute geschafft'),
      el('ul', { class: 'fa-liste' }, geschafft.map((a) => el('li', {}, el('span', { class: 'fa-haken' }, '✓'), a.titel)))) : null,
    wandern.length ? el('div', { class: 'fa-block' },
      el('h3', { class: 'abschnitt' }, `Wandert auf ${morgenText}`),
      el('ul', { class: 'fa-liste leise' }, wandern.map((a) => el('li', {}, el('span', { class: 'fa-haken' }, '→'), a.titel))),
      el('p', { class: 'leise klein-text' }, 'Manches braucht einfach länger. Morgen geht es da weiter.')) : null,
    ziele.length ? el('div', { class: 'fa-block' },
      el('h3', { class: 'abschnitt' }, 'Zeit für dich – diese Woche noch offen'),
      el('ul', { class: 'fa-ziele' }, ziele.map(({ z, f }) => el('li', { style: `--ziel:${z.farbe}` },
        el('i', { class: 'ziel-punkt' }), el('span', {}, z.name), el('span', { class: 'leise' }, f.text),
        el('button', { type: 'button', class: 'klein', onclick: () => { dlg.close(); oeffneZielEintrag(z.id); } }, '+ eintragen'))))) : null,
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
