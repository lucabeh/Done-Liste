// Persönliche Ziele (Hobbys, Sport …): Fortschritt, Einträge, Verwaltung.
import * as api from './api.js';
import { zustand, $, el, render, toast, fehler, montag, zielFortschritt, privatModus } from './zustand.js';
import { iso, ausIso, plusTage } from './datum.js';
import {
  istGewohnheit, FAEHIGKEITEN, BEREICH_FARBEN, STANDARD_BEREICHE, symbol, faehigkeit, zielSymbol, ZIEL_SYMBOLE,
  punkteFuerEintrag, punkteText, farbeFuer,
} from './journey.js';

const gewohnheiten = () => zustand.ziele.filter(istGewohnheit);
const bereiche = () => zustand.ziele.filter((z) => z.art === 'thema');
const html = (markup) => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstChild; };
const zielOeffnen = (id) => document.dispatchEvent(new CustomEvent('dl:ziel-oeffnen', { detail: id }));
const zahl = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const farbe = (z) => farbeFuer(z, zustand.journey?.ziele ?? zustand.ziele);
const levelt = (z) => (z.faehigkeiten?.length
  ? `Levelt: ${z.faehigkeiten.map((k) => faehigkeit(k)?.name ?? k).join(', ')}`
  : 'Noch keine Fähigkeiten zugeordnet');

export function zielBeschreibung(z) {
  const wert = z.art === 'zeit'
    ? (z.zielwert >= 60 ? `${zahl(z.zielwert / 60)} h` : `${z.zielwert} min`)
    : `${z.zielwert}×`;
  return `${wert} pro ${z.zeitraum === 'tag' ? 'Tag' : 'Woche'}`;
}

// ---------------------------------------------------------------------
// Karte mit Fortschrittsbalken
// ---------------------------------------------------------------------
export function zieleKarte() {
  const alle = gewohnheiten();
  const kopf = el('div', { class: 'ziele-kopf' },
    el('h2', { class: 'abschnitt' }, privatModus() ? 'Zeit für dich' : 'Ziele diese Woche'),
    el('button', {
      type: 'button', class: 'reise-link', title: 'Zu Meine Reise (Z)', 'aria-label': 'Zu Meine Reise',
      onclick: () => document.dispatchEvent(new Event('dl:journey')),
    }, html(symbol('kompass')), el('span', {}, 'Meine Reise')));

  if (!alle.length) {
    return el('section', { class: 'ziele-karte' }, kopf,
      el('p', { class: 'leise klein-text' }, 'Lege Ziele an, z. B. „Laufen 3× pro Woche“ – damit neben der Arbeit Zeit für dich bleibt.'));
  }
  // Geschaffte Ziele verschwinden für diese Woche (bzw. diesen Tag)
  const offen = alle.filter((z) => { const f = zielFortschritt(z); return f.ist < f.soll; });
  if (!offen.length) {
    return el('section', { class: 'ziele-karte alle-erreicht' }, kopf,
      el('p', { class: 'ziele-lob' }, html(symbol('funke')), 'Super, alle Ziele erreicht!'),
      el('p', { class: 'leise klein-text' }, `${alle.length === 1 ? 'Dein Ziel ist' : `Alle ${alle.length} Ziele sind`} für diese Woche geschafft.`));
  }

  return el('section', { class: 'ziele-karte' }, kopf,
    el('ul', { class: 'ziele-liste' }, offen.map((z) => {
      const f = zielFortschritt(z);
      const anteil = Math.min(100, (f.ist / f.soll) * 100);
      const erreicht = f.ist >= f.soll;
      const punkte = z.art === 'anzahl' && f.soll > 1 && f.soll <= 7
        ? el('span', { class: 'ziel-punkte', title: f.text, 'aria-label': f.text },
          Array.from({ length: f.soll }, (_, i) => el('i', { class: i < f.ist ? 'voll' : '' })))
        : null;
      const level = zustand.journey?.status.get(z.id)?.level;
      return el('li', { class: `ziel${erreicht ? ' erreicht' : ''}`, style: `--ziel:${farbe(z)}` },
        el('div', { class: 'ziel-zeile' },
          el('span', { class: 'ziel-icon', 'aria-hidden': 'true' }, html(symbol(zielSymbol(z)))),
          el('button', { type: 'button', class: 'ziel-name', title: `${levelt(z)} · Klick öffnet das Ziel`, onclick: () => zielOeffnen(z.id) },
            z.name, z.zeitraum === 'tag' ? el('small', {}, ' · heute') : null,
            level ? el('small', { class: 'ziel-lv' }, `Lv ${level}`) : null),
          el('span', { class: 'ziel-wert' },
            punkte ?? '', punkte ? '' : (erreicht ? '✓ ' : ''), punkte ? '' : f.text,
            z.einheit && f.wert ? ` · ${zahl(f.wert)} ${z.einheit}` : ''),
          el('button', {
            class: 'ziel-plus',
            title: einKlick(z) ? `${z.name}: heute erledigt (1 Klick)` : `${z.name}: eintragen`,
            'aria-label': `${z.name} eintragen`,
            onclick: () => (einKlick(z) ? schnellEintrag(z) : umschaltenSchnell(z.id)),
          }, z.art === 'anzahl' ? '✓' : '+')),
        el('div', { class: 'balken' }, el('i', { style: `width:${anteil}%` })),
        offenesZiel === z.id ? el('div', { class: 'ziel-schnell' },
          z.art === 'anzahl'
            ? el('button', { type: 'button', onclick: () => schnellEintrag(z) }, '✓ erledigt')
            : [15, 30, 45, 60].map((m) => el('button', { type: 'button', onclick: () => schnellEintrag(z, m) }, `${m} min`)),
          el('button', { type: 'button', class: 'leise-btn', onclick: () => { offenesZiel = null; render(); oeffneZielEintrag(z.id); } },
            z.einheit ? `Mit ${z.einheit} …` : 'Details …')) : null);
    })));
}

// ---------------------------------------------------------------------
// Schnell eintragen direkt in Heute: "Mal"-Ziele mit einem Klick, Zeit-Ziele mit 15/30/45/60 min
// ---------------------------------------------------------------------
let offenesZiel = null;
// "Mal"-Ziele ohne Messwert: ein Klick genügt. Mit Messwert (z. B. km) oder Zeit: kurze Auswahl.
const einKlick = (z) => z.art === 'anzahl' && !z.einheit;
function umschaltenSchnell(id) {
  offenesZiel = offenesZiel === id ? null : id;
  render();
}

async function schnellEintrag(z, minuten = null) {
  offenesZiel = null;
  try {
    const roh = { ziel_id: z.id, datum: zustand.tag, dauer_min: minuten };
    const e = await api.neuerZielEintrag({ ...roh, punkte: punkteFuerEintrag(z, roh) });
    zustand.zielEintraege.push(e);
    render();
    document.dispatchEvent(new Event('dl:ziel-eintrag'));
    const gewinn = punkteText(e.punkte);
    toast(`${z.name}: ${minuten ? `${minuten} min` : '1×'} eingetragen${gewinn ? ` · ${gewinn}` : ''}`, false, {
      text: 'Rückgängig',
      fn: async () => {
        try {
          await api.loescheZielEintrag(e.id);
          zustand.zielEintraege = zustand.zielEintraege.filter((x) => x.id !== e.id);
          render();
          document.dispatchEvent(new Event('dl:ziel-eintrag'));
        } catch (err) { fehler(err, 'Rückgängig fehlgeschlagen'); }
      },
    });
  } catch (err) { fehler(err, 'Eintragen fehlgeschlagen'); }
}

// ---------------------------------------------------------------------
// Eintrag erfassen ("Heute 35 min gelaufen, 6 km")
// ---------------------------------------------------------------------
const dlgEintrag = $('#dlg-ziel-eintrag');

export function oeffneZielEintrag(zielId) {
  if (!gewohnheiten().length) { oeffneZieleVerwalten(); return; }
  $('#ze-ziel').replaceChildren(...gewohnheiten().map((z) => el('option', { value: z.id }, z.name)));
  $('#ze-ziel').value = zielId && gewohnheiten().some((z) => z.id === zielId) ? zielId : gewohnheiten()[0].id;
  $('#ze-datum').value = zustand.tag;
  $('#ze-start').value = '';
  $('#ze-dauer').value = '';
  $('#ze-wert').value = '';
  $('#ze-notiz').value = '';
  passeEintragAn();
  dlgEintrag.showModal();
  $('#ze-dauer').focus();
}

function passeEintragAn() {
  const z = zustand.ziele.find((x) => x.id === $('#ze-ziel').value);
  $('#ze-wert-feld').hidden = !z?.einheit;
  $('#ze-wert-label').textContent = z?.einheit ? `Wert (${z.einheit})` : 'Wert';
  $('#ze-dauer').required = z?.art === 'zeit';
}
$('#ze-ziel').addEventListener('change', passeEintragAn);

$('#form-ziel-eintrag').addEventListener('submit', async (e) => {
  e.preventDefault();
  const dauer = Number($('#ze-dauer').value) || null;
  const felder = {
    ziel_id: $('#ze-ziel').value,
    datum: $('#ze-datum').value,
    start: $('#ze-start').value || null,
    dauer_min: dauer,
    wert: $('#ze-wert').value ? Number($('#ze-wert').value.replace(',', '.')) : null,
    notiz: $('#ze-notiz').value.trim() || null,
  };
  if (!felder.datum) return;
  felder.punkte = punkteFuerEintrag(zustand.ziele.find((x) => x.id === felder.ziel_id), felder);
  try {
    const neu = await api.neuerZielEintrag(felder);
    const mo = montag();
    const d = ausIso(neu.datum);
    if (d >= mo && d <= plusTage(mo, 6)) zustand.zielEintraege.push(neu);
    const gewinn = punkteText(neu.punkte);
    toast(`Eingetragen${d >= mo && d <= plusTage(mo, 6) ? '' : ' (andere Woche)'}${gewinn ? ` · ${gewinn}` : ''}`);
    dlgEintrag.close();
    render();
    document.dispatchEvent(new Event('dl:ziel-eintrag'));
  } catch (err) { fehler(err, 'Eintragen fehlgeschlagen'); }
});

// ---------------------------------------------------------------------
// Ziele verwalten
// ---------------------------------------------------------------------
const dlgZiele = $('#dlg-ziele');
let bearbeiteZielId = null;

export function oeffneZieleVerwalten() {
  leereZielForm();
  renderZielListe();
  dlgZiele.showModal();
  $('#zv-name').focus();
}

function renderZielListe() {
  $('#zv-liste').replaceChildren(...gewohnheiten().map((z) => el('li', { style: `--ziel:${farbe(z)}` },
    el('span', { class: 'ziel-icon' }, html(symbol(zielSymbol(z)))),
    el('button', { type: 'button', class: 'leise-btn zv-name', onclick: () => fuelleZielForm(z) },
      el('b', {}, z.name), el('span', { class: 'leise' },
        ` · ${zielBeschreibung(z)}${z.einheit ? ` · ${z.einheit}` : ''}${bereiche().find((b) => b.id === z.eltern_id) ? ` · ${bereiche().find((b) => b.id === z.eltern_id).name}` : ''}`)),
    el('button', {
      type: 'button', class: 'leise-btn klein', title: 'Ziel beenden (Einträge bleiben erhalten)',
      onclick: async () => {
        if (!confirm(`Ziel „${z.name}“ beenden? Bisherige Einträge bleiben erhalten.`)) return;
        try {
          await api.aendereZiel(z.id, { aktiv: false });
          zustand.ziele = zustand.ziele.filter((x) => x.id !== z.id);
          renderZielListe();
          render();
        } catch (err) { fehler(err, 'Speichern fehlgeschlagen'); }
      },
    }, 'Beenden'))));
  $('#zv-leer').hidden = gewohnheiten().length > 0;
}

let gewaehlteSkills = [];
function renderSkillWahl() {
  $('#zv-skills').replaceChildren(...FAEHIGKEITEN.map((f) => {
    const pos = gewaehlteSkills.indexOf(f.key);
    return el('button', {
      type: 'button', class: `skill-wahl${pos >= 0 ? ' aktiv' : ''}`, title: f.beispiele, 'aria-pressed': String(pos >= 0),
      onclick: () => {
        if (pos >= 0) gewaehlteSkills.splice(pos, 1);
        else if (gewaehlteSkills.length < 3) gewaehlteSkills.push(f.key);
        renderSkillWahl();
      },
    }, el('span', { class: 'hex mini' }, html(symbol(f.key))), el('span', { class: 'skill-wahl-name' }, f.name),
    pos === 0 ? el('small', {}, 'Haupt') : pos > 0 ? el('small', {}, 'Neben') : null);
  }));
  $('#zv-skills-hinweis').textContent = gewaehlteSkills.length
    ? `${gewaehlteSkills.length}/3 – pro Aktivität bekommt die Haupt-Fähigkeit 1 Punkt je 10 Minuten, die anderen die Hälfte.`
    : 'Bis zu 3 wählen – die erste ist deine Haupt-Fähigkeit. Punkte gibt es nur für Aktivitäten, die du einträgst.';
}

let gewaehltesSymbol = null;
function renderSymbolWahl() {
  const aktiv = gewaehltesSymbol || gewaehlteSkills[0] || 'funke';
  $('#zv-symbole').replaceChildren(...ZIEL_SYMBOLE.map(([key, name]) => el('button', {
    type: 'button', class: `symbol-wahl${key === aktiv ? ' aktiv' : ''}`, title: name, 'aria-label': name, 'aria-pressed': String(key === aktiv),
    onclick: () => { gewaehltesSymbol = key; renderSymbolWahl(); },
  }, html(symbol(key)))));
}

function fuelleBereichWahl(gewaehlt) {
  $('#zv-bereich').replaceChildren(
    el('option', { value: '' }, '– ohne Lebensbereich –'),
    ...bereiche().map((b) => el('option', { value: b.id }, b.name)),
    el('option', { value: '__neu' }, '+ Neuer Lebensbereich …'),
  );
  $('#zv-bereich').value = gewaehlt && bereiche().some((b) => b.id === gewaehlt) ? gewaehlt : '';
}
$('#zv-bereich').addEventListener('change', (e) => {
  if (e.target.value !== '__neu') return;
  e.target.value = '';
  oeffneBereichNeu((b) => fuelleBereichWahl(b.id));
});

function leereZielForm() {
  bearbeiteZielId = null;
  $('#zv-name').value = '';
  $('#zv-art').value = 'anzahl-woche';
  $('#zv-wert').value = '';
  $('#zv-einheit').value = '';
  $('#zv-warum').value = '';
  gewaehlteSkills = [];
  gewaehltesSymbol = null;
  renderSkillWahl();
  renderSymbolWahl();
  fuelleBereichWahl(null);
  $('#zv-speichern').textContent = 'Ziel anlegen';
  passeZielFormAn();
}

function fuelleZielForm(z) {
  bearbeiteZielId = z.id;
  $('#zv-name').value = z.name;
  $('#zv-art').value = `${z.art}-${z.zeitraum}`;
  $('#zv-wert').value = z.zielwert;
  $('#zv-einheit').value = z.einheit ?? '';
  $('#zv-warum').value = z.beschreibung ?? '';
  gewaehlteSkills = [...(z.faehigkeiten || [])];
  gewaehltesSymbol = z.symbol ?? null;
  renderSkillWahl();
  renderSymbolWahl();
  fuelleBereichWahl(z.eltern_id);
  $('#zv-speichern').textContent = 'Änderung speichern';
  passeZielFormAn();
  $('#zv-name').focus();
}

function passeZielFormAn() {
  const zeit = $('#zv-art').value.startsWith('zeit');
  $('#zv-wert-label').textContent = zeit ? 'Minuten (120 = 2 h)' : 'Wie oft';
}
$('#zv-art').addEventListener('change', passeZielFormAn);

$('#form-ziele').addEventListener('submit', async (e) => {
  e.preventDefault();
  const [art, zeitraum] = $('#zv-art').value.split('-');
  const felder = {
    name: $('#zv-name').value.trim(),
    art,
    zeitraum,
    zielwert: Number($('#zv-wert').value),
    einheit: $('#zv-einheit').value.trim() || null,
    eltern_id: $('#zv-bereich').value || null,
    beschreibung: $('#zv-warum').value.trim() || null,
    faehigkeiten: gewaehlteSkills,
  };
  if (gewaehltesSymbol) felder.symbol = gewaehltesSymbol;
  const bereich = bereiche().find((b) => b.id === felder.eltern_id);
  felder.farbe = bereich?.farbe ?? '#9aa1ab';
  if (!felder.name || !(felder.zielwert > 0)) return toast('Bitte Name und Zielwert angeben.', true);
  try {
    if (bearbeiteZielId) {
      const z = zustand.ziele.find((x) => x.id === bearbeiteZielId);
      Object.assign(z, await api.aendereZiel(bearbeiteZielId, felder));
    } else {
      felder.reihenfolge = zustand.ziele.length;
      zustand.ziele.push(await api.neuesZiel(felder));
    }
    leereZielForm();
    renderZielListe();
    render();
    document.dispatchEvent(new Event('dl:ziel-eintrag'));
  } catch (err) { fehler(err, 'Speichern fehlgeschlagen'); }
});

/** Ziel direkt zum Bearbeiten öffnen (von der Ziel-Seite) */
export function oeffneZielBearbeiten(id) {
  oeffneZieleVerwalten();
  const z = zustand.ziele.find((x) => x.id === id);
  if (z) fuelleZielForm(z);
}

// ---------------------------------------------------------------------
// Lebensbereich anlegen
// ---------------------------------------------------------------------
const dlgBereich = $('#dlg-bereich');
let nachBereich = null;
export function oeffneBereichNeu(danach = null) {
  nachBereich = danach;
  $('#bereich-name').value = '';
  const vorhanden = new Set(bereiche().map((b) => b.name.toLowerCase()));
  $('#bereich-vorschlaege').replaceChildren(...STANDARD_BEREICHE.filter((n) => !vorhanden.has(n.toLowerCase()))
    .map((n) => el('button', { type: 'button', class: 'chip-knopf', onclick: () => { $('#bereich-name').value = n; $('#bereich-name').focus(); } }, n)));
  dlgBereich.showModal();
  $('#bereich-name').focus();
}
$('#form-bereich').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#bereich-name').value.trim();
  if (!name) return;
  const farbe = BEREICH_FARBEN[bereiche().length % BEREICH_FARBEN.length].dunkel;
  try {
    const b = await api.neuesZiel({ name, art: 'thema', zeitraum: 'woche', zielwert: null, farbe, reihenfolge: zustand.ziele.length });
    zustand.ziele.push(b);
    dlgBereich.close();
    if (nachBereich) nachBereich(b);
    nachBereich = null;
    render();
    document.dispatchEvent(new Event('dl:ziel-eintrag'));
  } catch (err) { fehler(err, 'Anlegen fehlgeschlagen'); }
});

/** Für das Feierabend-Feedback: was ist diese Woche noch offen? */
export function offeneZiele() {
  return gewohnheiten()
    .map((z) => ({ z, f: zielFortschritt(z, iso(new Date())) }))
    .filter(({ f }) => f.ist < f.soll);
}

