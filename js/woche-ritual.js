// Wochenrituale: Briefing zum Wochenstart, Rückblick zum Wochenende, Einstellungen dazu.
// Ton: wertschätzend. Offenes ist "noch nicht dran", nicht "nicht geschafft".
import * as api from './api.js';
import { zustand, $, el, fehler, toast, termineAm, reihenfolgeAmEnde, tagHeute, aufgabenAm, speicher, render } from './zustand.js';
import {
  WOCHENTAGE_KURZ, WOCHENTAGE_LANG, iso, ausIso, heute, plusTage, montagDerWoche, wochentagNr,
  kalenderwoche, kurzDatum, minutenAusZeit, uhrzeit, dauerKurz, tagTitel,
} from './datum.js';
import { zielBeschreibung, oeffneZieleVerwalten } from './ziele.js';
import { renderDesignAuswahl } from './design.js';
import { baldFaellig, faelligKurz, tageBis } from './faellig.js';
import { istGewohnheit, symbol, zielSymbol, farbeFuer, eintragPunkte } from './journey.js';

const html = (markup) => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstChild; };

const ritual = $('#ritual');
const zahl = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
let modus = null;           // 'briefing' | 'feedback' | 'morgen'
let schritte = [];
let schritt = 0;
let daten = {};
let offenAuswahl = new Map();   // aufgabe_id -> Ziel ('YYYY-MM-DD' | '' | 'x')
let zielWerte = new Map();      // ziel_id -> neuer Zielwert

export const ritualOffen = () => !ritual.hidden;

// ---------------------------------------------------------------------
// Wann ist was fällig?
// ---------------------------------------------------------------------
function zeitpunkt(montag, tag, zeit) {
  const d = plusTage(montag, tag - 1);
  const m = minutenAusZeit(zeit);
  d.setHours(Math.floor(m / 60), m % 60, 0, 0);
  return d;
}

function faellig() {
  const e = zustand.einstellungen;
  if (!e) return null;
  const mo = montagDerWoche(heute());
  const jetzt = new Date();
  const w = zustand.wocheAktuell;
  const start = zeitpunkt(mo, e.woche_start_tag, e.woche_start_zeit);
  const ende = zeitpunkt(mo, e.woche_ende_tag, e.woche_ende_zeit);
  if (jetzt >= ende && !w?.feedback_am) return 'feedback';
  if (jetzt >= start && jetzt < ende && !w?.briefing_am) return 'briefing';
  // Good Morning: einmal am Tag, ab 4 Uhr, nicht nach dem Feierabend
  const t = tagHeute();
  if (jetzt.getHours() >= 4 && !t?.morgen_am && !t?.feierabend_am) return 'morgen';
  return null;
}

const spaeterSchluessel = (m) => `dl.spaeter.${m}.${iso(montagDerWoche(heute()))}`;
function spaeterGesetzt(m) { try { return sessionStorage.getItem(spaeterSchluessel(m)) === '1'; } catch { return false; } }
function spaeterSetzen(m) { try { sessionStorage.setItem(spaeterSchluessel(m), '1'); } catch { /* egal */ } }

/** Beim Start, beim Zurückkehren und minütlich: Ritual zeigen, wenn fällig und gerade passend */
export async function pruefeRituale({ neuLaden = false } = {}) {
  try {
    if (!zustand.einstellungen) zustand.einstellungen = await api.ladeEinstellungen();
    if (neuLaden || zustand.wocheAktuell === undefined) {
      zustand.wocheAktuell = await api.ladeWochenEintrag(montagDerWoche(heute()));
    }
  } catch (e) { console.warn('Rituale nicht geladen', e); return; }
  const m = faellig();
  if (!m || spaeterGesetzt(m) || ritualOffen()) return;
  // nie mitten in die Arbeit platzen
  if (zustand.laufend || !$('#fokus').hidden || !$('#meeting').hidden || document.querySelector('dialog[open]')) return;
  await oeffneRitual(m);
}

// ---------------------------------------------------------------------
// Öffnen + Navigation
// ---------------------------------------------------------------------
export async function oeffneRitual(m) {
  modus = m;
  schritt = 0;
  offenAuswahl = new Map();
  zielWerte = new Map();
  const mo = montagDerWoche(heute());
  try {
    if (m === 'briefing') {
      const [rueck, offene] = await Promise.all([api.ladeRueckblick(plusTage(mo, -7)), api.ladeOffeneVor(mo)]);
      daten = { mo, rueck, offene, bilanz: bilanz(rueck) };
      schritte = ['rueckblick', ...(offene.length ? ['offen'] : []), 'ziele', 'woche'];
    } else if (m === 'morgen') {
      const offene = (await api.ladeOffeneVor(heute())).filter((a) => a.geplanter_tag >= iso(plusTage(mo, -7)));
      const faellig = baldFaellig().filter((a) => tageBis(a.zieldatum) <= 0 && !offene.some((o) => o.id === a.id));
      daten = {
        mo, offene, morgenWahl: new Map(offene.map((a) => [a.id, true])), prioWahl: new Map(),
        faellig, faelligWahl: new Map(faellig.map((a) => [a.id, a.geplanter_tag !== iso(heute())])),
      };
      schritte = ['morgen'];
    } else {
      const rueck = await api.ladeRueckblick(mo);
      daten = { mo, rueck, bilanz: bilanz(rueck) };
      // erst die berufliche Woche, danach „Zeit für dich“ (Ziele)
      schritte = ['feedback', ...(zustand.ziele.some(istGewohnheit) ? ['privat'] : [])];
    }
  } catch (e) { fehler(e, 'Laden fehlgeschlagen'); return; }
  ritual.hidden = false;
  document.body.classList.add('fokus-aktiv');
  zeigeSchritt();
}

function schliesseRitual() {
  ritual.hidden = true;
  document.body.classList.remove('fokus-aktiv');
}

function zeigeSchritt() {
  const name = schritte[schritt];
  ritual.dataset.modus = modus;
  $('#ritual-schritt').replaceChildren(...schritte.map((_, i) => el('i', { class: i === schritt ? 'aktiv' : (i < schritt ? 'fertig' : '') })));
  $('#ritual-schritt').hidden = schritte.length < 2;
  $('#ritual-zurueck').hidden = schritt === 0;
  const letzter = schritt === schritte.length - 1;
  $('#ritual-weiter').textContent = !letzter ? 'Weiter' : modus === 'feedback' ? 'Schönes Wochenende' : 'Los geht’s';
  $('#ritual-inhalt').replaceChildren(...{
    rueckblick: schrittRueckblick, offen: schrittOffen, ziele: schrittZiele, woche: schrittWoche, feedback: schrittFeedback, privat: schrittPrivat,
    morgen: schrittMorgen,
  }[name]().filter(Boolean));
  $('#ritual-inhalt').scrollTop = 0;
  ritual.querySelector('.ritual-karte').scrollTop = 0;
}

$('#ritual-zurueck').addEventListener('click', () => { if (schritt > 0) { schritt--; zeigeSchritt(); } });
$('#ritual-spaeter').addEventListener('click', () => { spaeterSetzen(modus); schliesseRitual(); });
$('#ritual-weiter').addEventListener('click', async () => {
  const knopf = $('#ritual-weiter');
  knopf.disabled = true;
  try {
    await uebernimmSchritt(schritte[schritt]);
    if (schritt < schritte.length - 1) { schritt++; zeigeSchritt(); }
    else await abschliessen();
  } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); } finally { knopf.disabled = false; }
});

// ---------------------------------------------------------------------
// Wochenbilanz
// ---------------------------------------------------------------------
function bilanz(r) {
  const dauer = (s) => Date.parse(s.ende) - Date.parse(s.start);
  const fokus = r.sessions.reduce((x, s) => x + dauer(s), 0);
  const proTag = Array(7).fill(0);
  const konzTag = Array.from({ length: 7 }, () => []);
  for (const s of r.sessions) {
    const i = wochentagNr(new Date(s.start)) - 1;
    proTag[i] += dauer(s);
    if (s.konzentration) konzTag[i].push(s.konzentration);
  }
  const alle = r.sessions.filter((s) => s.konzentration).map((s) => s.konzentration);
  const schnitt = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
  let besterTag = null;
  konzTag.forEach((xs, i) => {
    if (xs.length >= 2 && (!besterTag || schnitt(xs) > besterTag.wert)) besterTag = { i, wert: schnitt(xs) };
  });
  const zielZeit = r.eintraege.reduce((x, e) => x + (e.dauer_min || 0), 0);
  return {
    fokus, proTag, sessions: r.sessions.length,
    konz: alle.length ? schnitt(alle) : null,
    besterTag: alle.length >= 5 ? besterTag : null,
    fertig: r.fertig.length, unter: r.unter.length,
    pausen: r.pausen.length,
    zielEintraege: r.eintraege.length, zielZeit,
  };
}

function zielStand(z, eintraege) {
  const eigene = eintraege.filter((e) => e.ziel_id === z.id);
  if (z.zeitraum === 'tag') {
    const proTag = new Map();
    for (const e of eigene) proTag.set(e.datum, (proTag.get(e.datum) || 0) + (z.art === 'zeit' ? (e.dauer_min || 0) : 1));
    const tage = [...proTag.values()].filter((v) => v >= z.zielwert).length;
    return { erreicht: tage >= 5, text: `an ${tage} ${tage === 1 ? 'Tag' : 'Tagen'} erreicht` };
  }
  const ist = z.art === 'zeit' ? eigene.reduce((x, e) => x + (e.dauer_min || 0), 0) : eigene.length;
  const text = z.art === 'zeit' ? `${dauerKurz(ist * 60000)} von ${dauerKurz(z.zielwert * 60000)}` : `${ist} von ${z.zielwert}×`;
  return { erreicht: ist >= z.zielwert, text };
}

const kachel = (wert, text) => el('div', { class: 'kachel' }, el('b', {}, wert), el('span', {}, text));

function begruessung() {
  const h = new Date().getHours();
  return h < 11 ? 'Guten Morgen.' : h < 17 ? 'Hallo.' : 'Guten Abend.';
}

// ---------------------------------------------------------------------
// Schritte Briefing
// ---------------------------------------------------------------------
function schrittRueckblick() {
  const b = daten.bilanz;
  const kwVor = kalenderwoche(plusTage(daten.mo, -7));
  const leer = !b.sessions && !b.fertig && !b.zielEintraege;
  const reflexion = daten.rueck.woche?.reflexion;
  return [
    el('h1', {}, begruessung(), el('br'), el('span', { class: 'leise' }, `Willkommen in KW ${kalenderwoche(daten.mo)}.`)),
    leer
      ? el('p', { class: 'r-text' }, 'Aus der letzten Woche gibt es noch keine Daten – perfekt, dann starten wir frisch.')
      : el('p', { class: 'r-text' }, `Kurzer Blick zurück auf KW ${kwVor}:`),
    leer ? null : el('div', { class: 'kacheln' },
      kachel(dauerKurz(b.fokus), 'Fokuszeit'),
      kachel(String(b.fertig), b.fertig === 1 ? 'Aufgabe geschafft' : 'Aufgaben geschafft'),
      kachel(b.zielZeit ? dauerKurz(b.zielZeit * 60000) : String(b.zielEintraege), b.zielZeit ? 'Zeit für dich' : 'Ziel-Einträge'),
      kachel(b.konz ? zahl(b.konz) : '–', 'Ø Konzentration')),
    reflexion ? el('blockquote', { class: 'r-zitat' }, el('span', { class: 'leise' }, 'Das wolltest du mitnehmen: '), `„${reflexion}“`) : null,
  ];
}

function standardZiel(a) {
  const wt = wochentagNr(ausIso(a.geplanter_tag));
  const ziel = plusTage(daten.mo, Math.min(wt, 5) - 1);
  return iso(ziel < heute() ? heute() : ziel);
}

function schrittOffen() {
  const tage = Array.from({ length: 5 }, (_, i) => plusTage(daten.mo, i)).filter((d) => d >= heute());
  return [
    el('h2', {}, 'Was noch offen ist'),
    el('p', { class: 'r-text' }, 'Das ist nicht liegen geblieben – es war einfach mehr da als Zeit. Wohin damit?'),
    el('div', { class: 'r-alle' },
      el('button', { type: 'button', class: 'klein', onclick: () => alleSetzen('standard') }, 'Alle übernehmen'),
      el('button', { type: 'button', class: 'klein leise-btn', onclick: () => alleSetzen('') }, 'Alle nach „Ohne Tag“')),
    el('ul', { class: 'r-offen' }, daten.offene.map((a) => {
      if (!offenAuswahl.has(a.id)) offenAuswahl.set(a.id, standardZiel(a));
      const wahl = offenAuswahl.get(a.id);
      const d = ausIso(a.geplanter_tag);
      return el('li', { class: wahl === 'x' ? 'gestrichen' : '' },
        el('div', { class: 'r-offen-titel' },
          el('span', {}, a.titel),
          el('small', { class: 'leise' }, `${a.status === 'pausiert' ? 'angefangen · ' : ''}war für ${WOCHENTAGE_KURZ[wochentagNr(d) - 1]} ${kurzDatum(d)} geplant`)),
        el('select', {
          'aria-label': `Ziel für ${a.titel}`,
          onchange: (e) => { offenAuswahl.set(a.id, e.target.value); e.target.closest('li').classList.toggle('gestrichen', e.target.value === 'x'); },
        },
        ...tage.map((t) => el('option', { value: iso(t), selected: wahl === iso(t) }, `→ ${WOCHENTAGE_KURZ[wochentagNr(t) - 1]} ${kurzDatum(t)}`)),
        el('option', { value: '', selected: wahl === '' }, '→ Ohne Tag'),
        el('option', { value: 'x', selected: wahl === 'x' }, 'Streichen')));
    })),
  ];
}

function alleSetzen(wie) {
  for (const a of daten.offene) offenAuswahl.set(a.id, wie === 'standard' ? standardZiel(a) : wie);
  zeigeSchritt();
}

function schrittZiele() {
  const eintraegeVor = daten.rueck.eintraege;
  return [
    el('h2', {}, 'Zeit für dich'),
    el('p', { class: 'r-text' }, 'Wie viel Zeit nimmst du dir diese Woche für deine Ziele? Lieber realistisch als ehrgeizig.'),
    zustand.ziele.some(istGewohnheit)
      ? el('ul', { class: 'r-ziele' }, zustand.ziele.filter(istGewohnheit).map((z) => {
        const stand = zielStand(z, eintraegeVor);
        const wert = zielWerte.get(z.id) ?? z.zielwert;
        return el('li', { style: `--ziel:${z.farbe}` },
          el('i', { class: 'ziel-punkt' }),
          el('div', { class: 'r-ziel-text' }, el('b', {}, z.name), el('small', { class: 'leise' }, `Letzte Woche: ${stand.text}`)),
          el('label', { class: 'r-ziel-wert' },
            el('input', {
              type: 'number', min: 1, value: wert, inputmode: 'numeric', 'aria-label': `Ziel für ${z.name}`,
              oninput: (e) => zielWerte.set(z.id, Number(e.target.value)),
            }),
            el('span', { class: 'leise' }, `${z.art === 'zeit' ? 'min' : '×'} pro ${z.zeitraum === 'tag' ? 'Tag' : 'Woche'}`)));
      }))
      : el('p', { class: 'leise' }, 'Noch keine Ziele angelegt.'),
    el('button', { type: 'button', class: 'leise-btn klein', onclick: () => {
      oeffneZieleVerwalten();
      $('#dlg-ziele').addEventListener('close', () => zeigeSchritt(), { once: true });
    } }, '+ Ziel anlegen'),
  ];
}

function schrittWoche() {
  const tage = Array.from({ length: 5 }, (_, i) => plusTage(daten.mo, i));
  const mitTerminen = tage.map((d) => ({ d, termine: termineAm(iso(d)) })).filter((x) => x.termine.length);
  return [
    el('h2', {}, 'Deine Woche'),
    mitTerminen.length
      ? el('ul', { class: 'r-termine' }, mitTerminen.map(({ d, termine }) => el('li', {},
        el('b', {}, `${WOCHENTAGE_KURZ[wochentagNr(d) - 1]} ${kurzDatum(d)}`),
        el('span', {}, termine.map((t) => `${uhrzeit(t.start)} ${t.titel}`).join(' · ')))))
      : el('p', { class: 'leise' }, 'Keine festen Termine diese Woche.'),
    el('label', { class: 'r-fokus' },
      el('span', {}, 'Was ist diese Woche wirklich wichtig?'),
      el('input', { id: 'r-fokus', placeholder: 'Ein Satz reicht', value: daten.fokus ?? zustand.wocheAktuell?.fokus ?? '', autocomplete: 'off',
        oninput: (e) => { daten.fokus = e.target.value; } })),
  ];
}

async function uebernimmSchritt(name) {
  if (name === 'offen') {
    for (const a of daten.offene) {
      const wahl = offenAuswahl.get(a.id);
      const felder = wahl === 'x'
        ? { status: 'gestrichen' }
        : { geplanter_tag: wahl || null, reihenfolge: reihenfolgeAmEnde(wahl || null), uebernommen_aus: a.uebernommen_aus ?? a.geplanter_tag };
      const neu = await api.aendereAufgabe(a.id, felder);
      zustand.aufgaben = zustand.aufgaben.filter((x) => x.id !== a.id);
      if (neu.status !== 'gestrichen') zustand.aufgaben.push(neu);
    }
    daten.offene = [];
  }
  if (name === 'ziele') {
    for (const [id, wert] of zielWerte) {
      const z = zustand.ziele.find((x) => x.id === id);
      if (z && wert > 0 && wert !== Number(z.zielwert)) Object.assign(z, await api.aendereZiel(id, { zielwert: wert }));
    }
  }
}

// ---------------------------------------------------------------------
// Good Morning: kurz den Tag aufstellen
// ---------------------------------------------------------------------
function schrittMorgen() {
  const tag = iso(heute());
  const termine = termineAm(tag);
  const heuteListe = aufgabenAm(tag).filter((a) => a.status !== 'fertig');
  const ohne = aufgabenAm(null).filter((a) => !daten.faellig.some((f) => f.id === a.id)).slice(0, 6);
  const wochenfokus = zustand.wocheAktuell?.fokus;

  return [
    el('h1', {}, begruessung(), el('br'), el('span', { class: 'leise' }, `${tagTitel(heute())}.`)),
    wochenfokus ? el('blockquote', { class: 'r-zitat' }, el('span', { class: 'leise' }, 'Diese Woche: '), `„${wochenfokus}“`) : null,

    daten.faellig.length ? el('div', { class: 'r-block r-faellig' },
      el('h3', { class: 'abschnitt' }, 'Fällig'),
      el('ul', { class: 'r-haken' }, daten.faellig.map((a) => el('li', {},
        el('label', {},
          el('input', {
            type: 'checkbox', checked: daten.faelligWahl.get(a.id), disabled: a.geplanter_tag === iso(heute()),
            onchange: (e) => daten.faelligWahl.set(a.id, e.target.checked),
          }),
          el('span', {}, a.titel),
          el('span', { class: 'faellig-chip bald' }, faelligKurz(a.zieldatum)))))),
      el('p', { class: 'leise klein-text' }, 'Angehakt kommt auf heute.')) : null,

    daten.offene.length ? el('div', { class: 'r-block' },
      el('h3', { class: 'abschnitt' }, 'Noch von vorher'),
      el('ul', { class: 'r-haken' }, daten.offene.map((a) => el('li', {},
        el('label', {},
          el('input', { type: 'checkbox', checked: daten.morgenWahl.get(a.id), onchange: (e) => daten.morgenWahl.set(a.id, e.target.checked) }),
          el('span', {}, a.titel))))),
      el('p', { class: 'leise klein-text' }, 'Angehakt kommt auf heute, der Rest nach „Ohne Tag“.')) : null,

    el('div', { class: 'r-block' },
      el('h3', { class: 'abschnitt' }, 'Heute im Kalender'),
      termine.length
        ? el('ul', { class: 'r-termine' }, termine.map((t) => el('li', {}, el('b', {}, `${uhrzeit(t.start)}–${uhrzeit(t.ende)}`), el('span', {}, t.titel))))
        : el('p', { class: 'leise' }, 'Keine Termine – freie Bahn.')),

    el('div', { class: 'r-block' },
      el('h3', { class: 'abschnitt' }, 'Heute vornehmen'),
      heuteListe.length
        ? el('ul', { class: 'r-heute' }, heuteListe.map((a) => el('li', {}, el('i', { class: `punkt bereich-${a.bereich}` }), a.titel,
          a.uebernommen_aus ? el('small', { class: 'leise' }, ' · übernommen') : null)))
        : null,
      el('input', {
        id: 'r-morgen-neu', placeholder: 'Aufgabe für heute … (Enter)', autocomplete: 'off',
        onkeydown: async (e) => {
          if (e.key !== 'Enter' || !e.target.value.trim()) return;
          e.preventDefault();
          const titel = e.target.value.trim();
          e.target.value = '';
          try {
            zustand.aufgaben.push(await api.neueAufgabe({
              titel, geplanter_tag: tag, reihenfolge: reihenfolgeAmEnde(tag),
              bereich: speicher('bereich') || 'beruflich', typ_id: speicher('typ') || null,
            }));
            zeigeSchritt();
            $('#r-morgen-neu').focus();
          } catch (err) { e.target.value = titel; fehler(err, 'Anlegen fehlgeschlagen'); }
        },
      }),
      ohne.length ? el('div', { class: 'r-chips' },
        el('span', { class: 'leise klein-text' }, 'Aus „Ohne Tag“:'),
        ohne.map((a) => el('button', {
          type: 'button', class: 'chip-knopf ohne-chip',
          onclick: async () => {
            try {
              Object.assign(a, await api.aendereAufgabe(a.id, { geplanter_tag: tag, reihenfolge: reihenfolgeAmEnde(tag) }));
              zeigeSchritt();
            } catch (err) { fehler(err, 'Verschieben fehlgeschlagen'); }
          },
        }, `+ ${a.titel}`))) : null),

    (() => {
      // alles, was heute ansteht (inkl. angehakter Übernahmen) – antippen setzt bzw. entfernt den Stern
      const kandidaten = [...heuteListe, ...daten.offene.filter((a) => daten.morgenWahl.get(a.id) && !heuteListe.some((h) => h.id === a.id))];
      if (!kandidaten.length) return null;
      const istPrio = (a) => (daten.prioWahl.has(a.id) ? daten.prioWahl.get(a.id) : !!a.prio);
      return el('div', { class: 'r-block r-prio' },
        el('h3', { class: 'abschnitt' }, 'Was ist heute Prio?'),
        el('p', { class: 'leise klein-text' }, 'Antippen setzt den Stern – Prio-Aufgaben stehen in Heute oben.'),
        el('div', { class: 'r-chips' }, kandidaten.map((a) => el('button', {
          type: 'button', class: `chip-knopf${istPrio(a) ? ' gewaehlt' : ''}`, 'aria-pressed': String(istPrio(a)),
          onclick: () => { daten.prioWahl.set(a.id, !istPrio(a)); zeigeSchritt(); },
        }, istPrio(a) ? `★ ${a.titel}` : `☆ ${a.titel}`))));
    })(),
  ];
}

async function morgenAbschliessen() {
  const tag = iso(heute());
  for (const a of daten.offene) {
    const aufHeute = daten.morgenWahl.get(a.id);
    const felder = aufHeute
      ? { geplanter_tag: tag, reihenfolge: reihenfolgeAmEnde(tag), uebernommen_aus: a.uebernommen_aus ?? a.geplanter_tag }
      : { geplanter_tag: null, reihenfolge: reihenfolgeAmEnde(null) };
    const neu = await api.aendereAufgabe(a.id, felder);
    zustand.aufgaben = [...zustand.aufgaben.filter((x) => x.id !== a.id), neu];
  }
  for (const a of daten.faellig) {
    if (!daten.faelligWahl.get(a.id) || a.geplanter_tag === tag) continue;
    Object.assign(a, await api.aendereAufgabe(a.id, { geplanter_tag: tag, reihenfolge: reihenfolgeAmEnde(tag) }));
  }
  for (const [id, prio] of daten.prioWahl) {
    const a = zustand.aufgaben.find((x) => x.id === id);
    if (a && !!a.prio !== prio) Object.assign(a, await api.aendereAufgabe(id, { prio }));
  }
  const t = await api.aendereTag(tag, { morgen_am: new Date().toISOString() });
  zustand.tage = [...zustand.tage.filter((x) => x.datum !== tag), t];
  schliesseRitual();
  render();
  toast('Guten Start in den Tag!');
}

async function abschliessen() {
  if (modus === 'morgen') { await morgenAbschliessen(); return; }
  const jetzt = new Date().toISOString();
  const felder = modus === 'briefing'
    ? { briefing_am: jetzt, fokus: (daten.fokus ?? zustand.wocheAktuell?.fokus ?? '').trim() || null }
    : { feedback_am: jetzt, reflexion: ($('#r-reflexion')?.value ?? '').trim() || null };
  const w = await api.speichereWoche(daten.mo, felder);
  zustand.wocheAktuell = w;
  if (modus === 'briefing') {
    const t = await api.aendereTag(iso(heute()), { morgen_am: jetzt });
    zustand.tage = [...zustand.tage.filter((x) => x.datum !== t.datum), t];
  }
  if (iso(montagDerWoche(ausIso(zustand.tag))) === iso(daten.mo)) zustand.wochenEintrag = w;
  schliesseRitual();
  document.dispatchEvent(new Event('dl:neu-laden'));
  toast(modus === 'briefing' ? 'Gute Woche!' : 'Schönes Wochenende!');
}

// ---------------------------------------------------------------------
// Rückblick zum Wochenende
// ---------------------------------------------------------------------
function satzZurWoche(b) {
  const h = b.fokus / 3600000;
  if (h >= 30) return 'Eine intensive Woche. Das Wochenende hast du dir verdient.';
  if (h >= 15) return 'Eine solide Woche mit echtem Fokus.';
  if (h > 0) return 'Jede fokussierte Stunde zählt – auch in ruhigeren Wochen.';
  return 'Diese Woche wurde nichts getrackt. Auch das ist eine Information, kein Urteil.';
}

function schrittFeedback() {
  const b = daten.bilanz;
  const max = Math.max(...b.proTag.slice(0, 5), 1);
  const fokus = zustand.wocheAktuell?.fokus;
  return [
    el('h1', {}, `Deine Woche`, el('br'), el('span', { class: 'leise' }, `KW ${kalenderwoche(daten.mo)}`)),
    el('p', { class: 'r-text' }, satzZurWoche(b)),
    el('div', { class: 'kacheln' },
      kachel(dauerKurz(b.fokus), 'Fokuszeit'),
      kachel(String(b.fertig), b.fertig === 1 ? 'Aufgabe geschafft' : 'Aufgaben geschafft'),
      kachel(String(b.unter), 'Unter-To-dos'),
      kachel(b.konz ? zahl(b.konz) : '–', 'Ø Konzentration')),
    el('div', { class: 'r-balken' }, b.proTag.slice(0, 5).map((ms, i) => el('div', { class: 'r-balken-tag' },
      el('span', { class: 'leise' }, ms ? dauerKurz(ms) : ''),
      el('i', { style: `height:${Math.max(2, (ms / max) * 100)}%` }),
      el('b', {}, WOCHENTAGE_KURZ[i])))),
    b.besterTag ? el('p', { class: 'r-hinweis' },
      `Am konzentriertesten warst du am ${WOCHENTAGE_LANG[b.besterTag.i]} (Ø ${zahl(b.besterTag.wert)}).`) : null,
    fokus ? el('blockquote', { class: 'r-zitat' }, el('span', { class: 'leise' }, 'Dein Fokus war: '), `„${fokus}“`) : null,
    schritte.length === 1 ? reflexionsFeld() : null,
  ];
}

const reflexionsFeld = () => el('label', { class: 'r-fokus' },
  el('span', {}, 'Was nimmst du mit in die nächste Woche?'),
  el('input', {
    id: 'r-reflexion', placeholder: 'Optional – ein Satz', autocomplete: 'off',
    value: daten.reflexion ?? zustand.wocheAktuell?.reflexion ?? '', oninput: (e) => { daten.reflexion = e.target.value; },
  }));

/** Nach der beruflichen Bilanz: Zeit für die persönlichen Ziele */
function schrittPrivat() {
  const ziele = zustand.ziele.filter(istGewohnheit);
  const alle = daten.rueck.eintraege;
  const zeilen = ziele.map((z) => {
    const eigene = alle.filter((e) => e.ziel_id === z.id);
    return {
      z, eigene,
      min: eigene.reduce((x, e) => x + (e.dauer_min || 0), 0),
      punkte: eigene.reduce((x, e) => x + Object.values(eintragPunkte(e, z)).reduce((a, b) => a + b, 0), 0),
      stand: zielStand(z, alle),
    };
  }).sort((a, b) => Number(b.stand.erreicht) - Number(a.stand.erreicht) || b.min - a.min || b.eigene.length - a.eigene.length);
  const geschafft = zeilen.filter((x) => x.stand.erreicht).length;
  const zeit = zeilen.reduce((x, y) => x + y.min, 0);
  const aktiv = zeilen.reduce((x, y) => x + y.eigene.length, 0);
  const satz = geschafft && geschafft === ziele.length ? 'Alle Ziele geschafft. Stark!'
    : geschafft ? `${geschafft} von ${ziele.length} ${ziele.length === 1 ? 'Ziel' : 'Zielen'} geschafft – und jede Aktivität hat dich weitergebracht.`
      : aktiv ? 'Nicht jedes Ziel hat geklappt. Jede Minute für dich zählt trotzdem.'
        : 'Diese Woche blieb wenig Zeit für dich. Auch das ist eine Information, kein Urteil.';
  return [
    el('h1', {}, 'Zeit für dich', el('br'), el('span', { class: 'leise' }, `KW ${kalenderwoche(daten.mo)}`)),
    el('p', { class: 'r-text' }, satz),
    el('div', { class: 'kacheln' },
      kachel(zeit ? dauerKurz(zeit * 60000) : '–', 'Zeit investiert'),
      kachel(String(aktiv), aktiv === 1 ? 'Aktivität' : 'Aktivitäten'),
      kachel(`${geschafft}/${ziele.length}`, 'Ziele geschafft'),
      kachel(`+${zeilen.reduce((x, y) => x + y.punkte, 0)}`, 'Erfahrung (EP)')),
    el('ul', { class: 'r-privat' }, zeilen.map(({ z, eigene, min, stand }) => el('li', {
      class: stand.erreicht ? 'erreicht' : '', style: `--ziel:${farbeFuer(z, zustand.ziele)}`,
    },
      el('span', { class: 'ziel-icon' }, html(symbol(zielSymbol(z)))),
      el('b', { class: 'r-privat-name' }, z.name),
      el('span', { class: 'r-privat-zeit' }, min ? dauerKurz(min * 60000) : eigene.length ? `${eigene.length}×` : '–'),
      el('span', { class: stand.erreicht ? 'r-privat-status erreicht' : 'r-privat-status leise' }, stand.erreicht ? `✓ ${stand.text}` : stand.text)))),
    reflexionsFeld(),
  ];
}

// ---------------------------------------------------------------------
// Einstellungen
// ---------------------------------------------------------------------
const dlgEinst = $('#dlg-einstellungen');
for (const id of ['#es-start-tag', '#es-ende-tag']) {
  $(id).replaceChildren(...WOCHENTAGE_LANG.map((n, i) => el('option', { value: i + 1 }, n)));
}

export async function oeffneEinstellungen() {
  try { if (!zustand.einstellungen) zustand.einstellungen = await api.ladeEinstellungen(); } catch (e) { fehler(e, 'Laden fehlgeschlagen'); return; }
  const e = zustand.einstellungen;
  $('#es-start-tag').value = String(e.woche_start_tag);
  $('#es-start-zeit').value = uhrzeit(e.woche_start_zeit);
  $('#es-ende-tag').value = String(e.woche_ende_tag);
  $('#es-ende-zeit').value = uhrzeit(e.woche_ende_zeit);
  $('#es-wechsel-an').checked = !!e.knopf_wechsel_ab;
  $('#es-wechsel-zeit').value = e.knopf_wechsel_ab ? uhrzeit(e.knopf_wechsel_ab) : '15:00';
  $('#es-name').value = e.anzeigename ?? '';
  renderDesignAuswahl();
  dlgEinst.showModal();
}

$('#form-einstellungen').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = {
    woche_start_tag: Number($('#es-start-tag').value),
    woche_start_zeit: $('#es-start-zeit').value || '08:00',
    woche_ende_tag: Number($('#es-ende-tag').value),
    woche_ende_zeit: $('#es-ende-zeit').value || '15:00',
    knopf_wechsel_ab: $('#es-wechsel-an').checked ? ($('#es-wechsel-zeit').value || '15:00') : null,
  };
  // Name nur mitschicken, wenn die Spalte existiert (SQL 11) oder einer eingetragen wurde
  const name = $('#es-name').value.trim();
  if (name || 'anzeigename' in (zustand.einstellungen ?? {})) f.anzeigename = name || null;
  const pos = (t, z) => t * 1440 + minutenAusZeit(z);
  if (pos(f.woche_ende_tag, f.woche_ende_zeit) <= pos(f.woche_start_tag, f.woche_start_zeit)) {
    toast('Das Wochenende muss nach dem Wochenstart liegen.', true);
    return;
  }
  try {
    zustand.einstellungen = { ...zustand.einstellungen, ...(await api.speichereEinstellungen(f)) };
    dlgEinst.close();
    render();
    toast('Gespeichert.');
  } catch (e) { fehler(e, /anzeigename/.test(String(e?.message)) ? 'Speichern fehlgeschlagen – bitte supabase/11_reise_feinschliff.sql ausführen' : 'Speichern fehlgeschlagen'); }
});
