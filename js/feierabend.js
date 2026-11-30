// Feierabend: kurzes Tagesfeedback, danach Privatmodus (Arbeit ausgeblendet).
// Grundsatz: wertschätzen, was war – nicht aufrechnen, was offen ist.
import * as api from './api.js';
import { zustand, $, el, render, fehler, zeitAmTag, feierabendHeute } from './zustand.js';
import { iso, heute, ausIso, plusTage, dauerKurz } from './datum.js';
import { pausiere } from './timer.js';
import { offeneZiele, oeffneZielEintrag } from './ziele.js';

const dlg = $('#dlg-feierabend');
const zahl = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

function satzZumTag(ms) {
  const h = ms / 3600000;
  if (h >= 6) return 'Ein langer, konzentrierter Tag. Jetzt ist Ruhe dran.';
  if (h >= 3) return 'Solide Arbeit heute. Den Rest darf der Abend haben.';
  if (h > 0) return 'Jede fokussierte Minute zählt.';
  return 'Heute nichts getrackt – auch solche Tage gehören dazu.';
}

export async function feierabendMachen() {
  if (zustand.laufend) {
    await pausiere();
    // erst "Wie lief's?" beantworten lassen, dann das Tagesfeedback zeigen
    const wie = $('#dlg-wie');
    if (wie.open) await new Promise((ok) => wie.addEventListener('close', ok, { once: true }));
  }
  const tag = iso(heute());
  const t0 = ausIso(tag).getTime();
  const t1 = plusTage(ausIso(tag), 1).getTime();

  const fokusZeit = zeitAmTag(tag);
  const sessions = zustand.sessions.filter((s) => s.ende && Date.parse(s.start) >= t0 && Date.parse(s.start) < t1);
  const bewertet = sessions.filter((s) => s.konzentration);
  const konz = bewertet.length ? bewertet.reduce((x, s) => x + s.konzentration, 0) / bewertet.length : null;
  const pausen = zustand.pausen.filter((p) => Date.parse(p.start) >= t0 && Date.parse(p.start) < t1);
  const pausenMin = pausen.reduce((x, p) => x + (Date.parse(p.ende) - Date.parse(p.start)) / 60000, 0);
  const geschafft = zustand.aufgaben.filter((a) => a.status === 'fertig' && a.erledigt_am
    && Date.parse(a.erledigt_am) >= t0 && Date.parse(a.erledigt_am) < t1);
  const offen = zustand.aufgaben.filter((a) => a.geplanter_tag === tag && a.status !== 'fertig' && a.status !== 'gestrichen' && a.bereich === 'beruflich');
  const ziele = offeneZiele();

  const kachel = (wert, text) => el('div', { class: 'kachel' }, el('b', {}, wert), el('span', {}, text));

  $('#fa-inhalt').replaceChildren(...[
    el('p', { class: 'fa-satz' }, satzZumTag(fokusZeit)),
    el('div', { class: 'kacheln' },
      kachel(dauerKurz(fokusZeit), 'Fokuszeit'),
      kachel(String(sessions.length), sessions.length === 1 ? 'Session' : 'Sessions'),
      kachel(konz ? zahl(konz) : '–', 'Ø Konzentration'),
      kachel(pausen.length ? `${Math.round(pausenMin)} min` : '–', pausen.length === 1 ? '1 Pause' : `${pausen.length} Pausen`)),
    geschafft.length ? el('div', { class: 'fa-block' },
      el('h3', { class: 'abschnitt' }, `Geschafft · ${geschafft.length}`),
      el('ul', { class: 'fa-liste' }, geschafft.map((a) => el('li', {}, '✓ ', a.titel)))) : null,
    offen.length ? el('p', { class: 'leise' },
      `${offen.length} ${offen.length === 1 ? 'Aufgabe wartet' : 'Aufgaben warten'} auf einen anderen Tag – manches braucht einfach länger.`) : null,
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
  try {
    const neu = await api.setzeFeierabend(tag, new Date().toISOString());
    zustand.tage = [...zustand.tage.filter((t) => t.datum !== tag), neu];
    zustand.arbeitZeigen = false;
    if (zustand.filter === 'beruflich') zustand.filter = 'alle';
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
