// Persönliche Ziele (Hobbys, Sport …): Fortschritt, Einträge, Verwaltung.
import * as api from './api.js';
import { zustand, $, el, render, toast, fehler, montag, zielFortschritt, privatModus } from './zustand.js';
import { iso, ausIso, plusTage } from './datum.js';

const FARBEN = ['#8fbba5', '#c4a5c9', '#d4b483', '#8aa4c8', '#c99a86', '#9fb9c4'];
const zahl = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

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
  const kopf = el('div', { class: 'ziele-kopf' },
    el('h2', { class: 'abschnitt' }, privatModus() ? 'Zeit für dich' : 'Ziele diese Woche'),
    el('button', { class: 'leise-btn klein', onclick: oeffneZieleVerwalten }, zustand.ziele.length ? 'Verwalten' : '+ Ziel'));

  if (!zustand.ziele.length) {
    return el('section', { class: 'ziele-karte' }, kopf,
      el('p', { class: 'leise klein-text' }, 'Lege Ziele an, z. B. „Laufen 3× pro Woche“ – damit neben der Arbeit Zeit für dich bleibt.'));
  }

  return el('section', { class: 'ziele-karte' }, kopf,
    el('ul', { class: 'ziele-liste' }, zustand.ziele.map((z) => {
      const f = zielFortschritt(z);
      const anteil = Math.min(100, (f.ist / f.soll) * 100);
      const erreicht = f.ist >= f.soll;
      return el('li', { class: `ziel${erreicht ? ' erreicht' : ''}`, style: `--ziel:${z.farbe}` },
        el('div', { class: 'ziel-zeile' },
          el('span', { class: 'ziel-name' }, z.name, z.zeitraum === 'tag' ? el('small', {}, ' · heute') : null),
          el('span', { class: 'ziel-wert' },
            erreicht ? '✓ ' : '', f.text,
            z.einheit && f.wert ? ` · ${zahl(f.wert)} ${z.einheit}` : ''),
          el('button', { class: 'ziel-plus', title: `${z.name} eintragen`, 'aria-label': `${z.name} eintragen`, onclick: () => oeffneZielEintrag(z.id) }, '+')),
        el('div', { class: 'balken' }, el('i', { style: `width:${anteil}%` })));
    })));
}

// ---------------------------------------------------------------------
// Eintrag erfassen ("Heute 35 min gelaufen, 6 km")
// ---------------------------------------------------------------------
const dlgEintrag = $('#dlg-ziel-eintrag');

export function oeffneZielEintrag(zielId) {
  if (!zustand.ziele.length) { oeffneZieleVerwalten(); return; }
  $('#ze-ziel').replaceChildren(...zustand.ziele.map((z) => el('option', { value: z.id }, z.name)));
  $('#ze-ziel').value = zielId ?? zustand.ziele[0].id;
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
  try {
    const neu = await api.neuerZielEintrag(felder);
    const mo = montag();
    const d = ausIso(neu.datum);
    if (d >= mo && d <= plusTage(mo, 6)) zustand.zielEintraege.push(neu);
    else toast('Eingetragen (andere Woche).');
    dlgEintrag.close();
    render();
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
  $('#zv-liste').replaceChildren(...zustand.ziele.map((z) => el('li', { style: `--ziel:${z.farbe}` },
    el('i', { class: 'ziel-punkt' }),
    el('button', { type: 'button', class: 'leise-btn zv-name', onclick: () => fuelleZielForm(z) },
      el('b', {}, z.name), el('span', { class: 'leise' }, ` · ${zielBeschreibung(z)}${z.einheit ? ` · ${z.einheit}` : ''}`)),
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
  $('#zv-leer').hidden = zustand.ziele.length > 0;
}

function leereZielForm() {
  bearbeiteZielId = null;
  $('#zv-name').value = '';
  $('#zv-art').value = 'anzahl-woche';
  $('#zv-wert').value = '';
  $('#zv-einheit').value = '';
  $('#zv-speichern').textContent = 'Ziel anlegen';
  passeZielFormAn();
}

function fuelleZielForm(z) {
  bearbeiteZielId = z.id;
  $('#zv-name').value = z.name;
  $('#zv-art').value = `${z.art}-${z.zeitraum}`;
  $('#zv-wert').value = z.zielwert;
  $('#zv-einheit').value = z.einheit ?? '';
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
  };
  if (!felder.name || !(felder.zielwert > 0)) return toast('Bitte Name und Zielwert angeben.', true);
  try {
    if (bearbeiteZielId) {
      const z = zustand.ziele.find((x) => x.id === bearbeiteZielId);
      Object.assign(z, await api.aendereZiel(bearbeiteZielId, felder));
    } else {
      felder.farbe = FARBEN[zustand.ziele.length % FARBEN.length];
      felder.reihenfolge = zustand.ziele.length;
      zustand.ziele.push(await api.neuesZiel(felder));
    }
    leereZielForm();
    renderZielListe();
    render();
  } catch (err) { fehler(err, 'Speichern fehlgeschlagen'); }
});

/** Für das Feierabend-Feedback: was ist diese Woche noch offen? */
export function offeneZiele() {
  return zustand.ziele
    .map((z) => ({ z, f: zielFortschritt(z, iso(new Date())) }))
    .filter(({ f }) => f.ist < f.soll);
}

