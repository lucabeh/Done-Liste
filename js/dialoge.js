// Dialoge: Aufgabe anlegen/bearbeiten, Termin, Typen.
import * as api from './api.js';
import {
  zustand, $, $$, el, render, toast, fehler, speicher, montag, reihenfolgeAmEnde, privatModus,
} from './zustand.js';
import { alsLokal, ausLokal } from './faellig.js';
import {
  WOCHENTAGE_KURZ, WOCHENTAGE_LANG, iso, ausIso, heute, plusTage, wochentagNr, langDatum, uhrzeit,
} from './datum.js';

function meldeWennAusserhalb(tag) {
  if (!tag) return;
  const d = ausIso(tag);
  if (d < montag() || d > plusTage(montag(), 6)) {
    toast(`Gespeichert für ${WOCHENTAGE_KURZ[wochentagNr(d) - 1]} ${langDatum(d)}`);
  } else if (zustand.ansicht === 'heute' && tag !== zustand.tag) {
    toast(`Gespeichert für ${WOCHENTAGE_LANG[wochentagNr(d) - 1]}`);
  }
}

// =====================================================================
// Aufgabe
// =====================================================================
const dlgAufgabe = $('#dlg-aufgabe');
const formAufgabe = $('#form-aufgabe');
let aufgabeId = null;

const NEU = '__neu';

export function fuelleTypAuswahl(select, gewaehlt, leerText = '– keine Kategorie –') {
  select.replaceChildren(
    el('option', { value: '' }, leerText),
    ...zustand.typen.map((t) => el('option', { value: t.id }, t.name)),
    el('option', { value: NEU }, '+ Neue Kategorie …'),
  );
  select.value = gewaehlt && zustand.typen.some((t) => t.id === gewaehlt) ? gewaehlt : '';
  select.dataset.vorher = select.value;
  if (!select.dataset.verbunden) {
    select.dataset.verbunden = '1';
    select.addEventListener('change', () => {
      if (select.value !== NEU) { select.dataset.vorher = select.value; return; }
      neueKategorieFuer(select);
    });
  }
}

// "+ Neue Kategorie …" in einer Auswahl: kleiner Dialog, danach ist sie gleich ausgewählt
const dlgKat = $('#dlg-kategorie');
let katZiel = null;
function neueKategorieFuer(select) {
  katZiel = select;
  select.value = select.dataset.vorher || '';
  $('#kat-name').value = '';
  dlgKat.showModal();
  $('#kat-name').focus();
}
$('#form-kategorie').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#kat-name').value.trim();
  if (!name) return;
  try {
    const neu = await api.neuerTyp(name);
    zustand.typen.push(neu);
    zustand.typen.sort((a, b) => a.name.localeCompare(b.name, 'de'));
    dlgKat.close();
    if (katZiel) {
      fuelleTypAuswahl(katZiel, neu.id, katZiel.options[0]?.textContent);
      katZiel.dispatchEvent(new Event('change'));
    }
    toast(`Kategorie „${name}“ angelegt.`);
  } catch (err) {
    fehler(err?.code === '23505' ? 'Diese Kategorie gibt es schon.' : err, 'Anlegen fehlgeschlagen');
  }
});

export function oeffneAufgabe(id = null, vorgabeTag) {
  const a = id ? zustand.aufgaben.find((x) => x.id === id) : null;
  aufgabeId = a?.id ?? null;
  $('#dlg-aufgabe-titel').textContent = a ? 'Aufgabe bearbeiten' : 'Neue Aufgabe';
  $('#a-titel').value = a?.titel ?? '';
  fuelleTypAuswahl($('#a-typ'), a ? a.typ_id : speicher('typ'));
  const bereich = a?.bereich ?? (privatModus() ? 'privat' : speicher('bereich') ?? 'beruflich');
  formAufgabe.querySelector(`input[name=bereich][value=${bereich}]`).checked = true;
  $('#a-tag').value = a ? (a.geplanter_tag ?? '') : (vorgabeTag ?? zustand.tag);
  $('#a-zieldatum').value = a?.zieldatum ?? '';
  $('#a-erinnerung').value = alsLokal(a?.erinnerung_am);
  $('#a-status').value = a?.status ?? 'offen';
  $('#a-status-feld').hidden = !a;
  $('#a-loeschen').hidden = !a;
  dlgAufgabe.showModal();
  $('#a-titel').focus();
  if (a) $('#a-titel').select();
}

formAufgabe.querySelectorAll('[data-schnelltag]').forEach((b) => b.addEventListener('click', () => {
  const w = b.dataset.schnelltag;
  $('#a-tag').value = w === 'heute' ? iso(heute()) : w === 'morgen' ? iso(plusTage(heute(), 1)) : '';
}));

formAufgabe.addEventListener('submit', async (e) => {
  e.preventDefault();
  const titel = $('#a-titel').value.trim();
  if (!titel) return;
  const tag = $('#a-tag').value || null;
  const felder = {
    titel,
    typ_id: $('#a-typ').value || null,
    bereich: formAufgabe.querySelector('input[name=bereich]:checked').value,
    geplanter_tag: tag,
    zieldatum: $('#a-zieldatum').value || null,
    erinnerung_am: ausLokal($('#a-erinnerung').value),
  };
  if (felder.erinnerung_am && 'Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }
  speicher('typ', felder.typ_id ?? '');
  speicher('bereich', felder.bereich);
  try {
    if (aufgabeId) {
      const alt = zustand.aufgaben.find((a) => a.id === aufgabeId);
      const status = $('#a-status').value;
      if ((alt.geplanter_tag || null) !== tag) felder.reihenfolge = reihenfolgeAmEnde(tag);
      if (status !== alt.status) {
        felder.status = status;
        felder.erledigt_am = status === 'fertig' ? new Date().toISOString() : null;
      }
      Object.assign(alt, await api.aendereAufgabe(aufgabeId, felder));
    } else {
      felder.reihenfolge = reihenfolgeAmEnde(tag);
      zustand.aufgaben.push(await api.neueAufgabe(felder));
    }
    dlgAufgabe.close();
    render();
    meldeWennAusserhalb(tag);
  } catch (err) {
    fehler(err, 'Speichern fehlgeschlagen');
  }
});

$('#a-loeschen').addEventListener('click', async () => {
  const a = zustand.aufgaben.find((x) => x.id === aufgabeId);
  if (!a || !confirm(`Aufgabe „${a.titel}“ wirklich löschen?\nGetrackte Zeiten dieser Aufgabe werden mitgelöscht.`)) return;
  try {
    await api.loescheAufgabe(a.id);
    zustand.aufgaben = zustand.aufgaben.filter((x) => x.id !== a.id);
    zustand.sessions = zustand.sessions.filter((s) => s.aufgabe_id !== a.id);
    if (zustand.laufend?.aufgabe_id === a.id) zustand.laufend = null;
    dlgAufgabe.close();
    render();
  } catch (err) {
    fehler(err, 'Löschen fehlgeschlagen');
  }
});

// =====================================================================
// Termin
// =====================================================================
const dlgTermin = $('#dlg-termin');
const formTermin = $('#form-termin');
let terminId = null;

$('#t-wochentag').replaceChildren(...WOCHENTAGE_LANG.map((n, i) => el('option', { value: i + 1 }, n)));

function zeigeSerienFelder() {
  const wk = $('#t-wiederkehrend').checked;
  $('#t-serie').hidden = !wk;
  $('#t-einmalig').hidden = wk;
}
$('#t-wiederkehrend').addEventListener('change', zeigeSerienFelder);

$('#t-start').addEventListener('change', () => {
  const s = $('#t-start').value;
  if (s && $('#t-ende').value <= s) {
    const [h, m] = s.split(':').map(Number);
    const ende = h * 60 + m + 30;
    $('#t-ende').value = ende >= 24 * 60 ? '23:59' : `${String(Math.floor(ende / 60)).padStart(2, '0')}:${String(ende % 60).padStart(2, '0')}`;
  }
});

/** vorgabe: { datum, start, ende } – z. B. aus einem Klick in den Kalender */
export function oeffneTermin(id = null, { datum, start, ende } = {}) {
  const t = id ? zustand.termine.find((x) => x.id === id) : null;
  terminId = t?.id ?? null;
  const vorgabe = datum ?? zustand.tag;
  $('#dlg-termin-titel').textContent = t ? 'Termin bearbeiten' : 'Neuer Termin';
  $('#t-titel').value = t?.titel ?? '';
  formTermin.querySelector(`input[name=t-bereich][value=${t?.bereich ?? (privatModus() ? 'privat' : 'beruflich')}]`).checked = true;
  $('#t-wiederkehrend').checked = t?.wiederkehrend_woechentlich ?? false;
  $('#t-datum').value = t?.datum ?? vorgabe;
  $('#t-wochentag').value = String(t?.wochentag ?? wochentagNr(ausIso(vorgabe)));
  $('#t-ab').value = t?.gueltig_ab ?? iso(montag());
  $('#t-bis').value = t?.gueltig_bis ?? '';
  $('#t-start').value = t ? uhrzeit(t.start) : (start ?? '09:00');
  $('#t-ende').value = t ? uhrzeit(t.ende) : (ende ?? '09:30');
  $('#t-loeschen').hidden = !t;
  $('#t-beenden').hidden = !t?.wiederkehrend_woechentlich;
  zeigeSerienFelder();
  dlgTermin.showModal();
  $('#t-titel').focus();
}

formTermin.addEventListener('submit', async (e) => {
  e.preventDefault();
  const wk = $('#t-wiederkehrend').checked;
  const felder = {
    titel: $('#t-titel').value.trim(),
    bereich: formTermin.querySelector('input[name=t-bereich]:checked').value,
    wiederkehrend_woechentlich: wk,
    datum: wk ? null : $('#t-datum').value || null,
    wochentag: wk ? Number($('#t-wochentag').value) : null,
    gueltig_ab: wk ? $('#t-ab').value || null : null,
    gueltig_bis: wk ? $('#t-bis').value || null : null,
    start: $('#t-start').value,
    ende: $('#t-ende').value,
  };
  if (!felder.titel) return;
  if (!wk && !felder.datum) return toast('Bitte ein Datum wählen.', true);
  if (wk && !felder.gueltig_ab) return toast('Bitte angeben, ab wann der Termin gilt.', true);
  if (wk && felder.gueltig_bis && felder.gueltig_bis < felder.gueltig_ab) return toast('„Bis“ liegt vor „Ab“.', true);
  if (!felder.start || !felder.ende || felder.ende <= felder.start) return toast('Das Ende muss nach dem Beginn liegen.', true);
  try {
    if (terminId) {
      Object.assign(zustand.termine.find((t) => t.id === terminId), await api.aendereTermin(terminId, felder));
    } else {
      zustand.termine.push(await api.neuerTermin(felder));
    }
    dlgTermin.close();
    render();
    if (!wk) meldeWennAusserhalb(felder.datum);
  } catch (err) {
    fehler(err, 'Termin speichern fehlgeschlagen');
  }
});

$('#t-loeschen').addEventListener('click', async () => {
  const t = zustand.termine.find((x) => x.id === terminId);
  if (!t) return;
  const frage = t.wiederkehrend_woechentlich
    ? `Die GANZE Serie „${t.titel}“ löschen, auch in vergangenen Wochen?\n(Nur künftige entfernen: „Serie ab dieser Woche beenden“.)`
    : `Termin „${t.titel}“ löschen?`;
  if (!confirm(frage)) return;
  try {
    await api.loescheTermin(t.id);
    zustand.termine = zustand.termine.filter((x) => x.id !== t.id);
    dlgTermin.close();
    render();
  } catch (err) {
    fehler(err, 'Löschen fehlgeschlagen');
  }
});

$('#t-beenden').addEventListener('click', async () => {
  const t = zustand.termine.find((x) => x.id === terminId);
  if (!t) return;
  const bis = iso(plusTage(montag(), -1));
  try {
    if (bis < t.gueltig_ab) {
      if (!confirm('Die Serie beginnt erst in dieser Woche oder später. Ganz löschen?')) return;
      await api.loescheTermin(t.id);
      zustand.termine = zustand.termine.filter((x) => x.id !== t.id);
    } else {
      Object.assign(t, await api.aendereTermin(t.id, { gueltig_bis: bis }));
    }
    dlgTermin.close();
    render();
    toast('Serie beendet.');
  } catch (err) {
    fehler(err, 'Serie beenden fehlgeschlagen');
  }
});

// =====================================================================
// Typen
// =====================================================================
const dlgTypen = $('#dlg-typen');
const sortiereTypen = () => zustand.typen.sort((a, b) => a.name.localeCompare(b.name, 'de'));
const doppelt = (err) => (err?.code === '23505' ? 'Diese Kategorie gibt es schon.' : err);

function renderTypen() {
  $('#typen-liste').replaceChildren(...zustand.typen.map((t) => el('li', {},
    el('input', {
      value: t.name,
      'aria-label': 'Name der Kategorie',
      onchange: async (e) => {
        const name = e.target.value.trim();
        if (!name || name === t.name) { e.target.value = t.name; return; }
        try {
          Object.assign(t, await api.aendereTyp(t.id, name));
          sortiereTypen();
          render();
        } catch (err) {
          e.target.value = t.name;
          fehler(doppelt(err), 'Umbenennen fehlgeschlagen');
        }
      },
      onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } },
    }),
    el('button', {
      type: 'button', class: 'icon gefahr-leise', 'aria-label': `${t.name} löschen`,
      onclick: async () => {
        if (!confirm(`Kategorie „${t.name}“ löschen?\nBetroffene Aufgaben behalten alles außer der Kategorie.`)) return;
        try {
          await api.loescheTyp(t.id);
          zustand.typen = zustand.typen.filter((x) => x.id !== t.id);
          zustand.aufgaben.forEach((a) => { if (a.typ_id === t.id) a.typ_id = null; });
          renderTypen();
          render();
        } catch (err) {
          fehler(err, 'Löschen fehlgeschlagen');
        }
      },
    }, '×'),
  )));
}

export function oeffneTypen() {
  renderTypen();
  dlgTypen.showModal();
}

$('#form-typ-neu').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#typ-neu').value.trim();
  if (!name) return;
  try {
    zustand.typen.push(await api.neuerTyp(name));
    sortiereTypen();
    $('#typ-neu').value = '';
    renderTypen();
    render();
  } catch (err) {
    fehler(doppelt(err), 'Anlegen fehlgeschlagen');
  }
});

// =====================================================================
// Allgemein
// =====================================================================
$$('dialog').forEach((d) => {
  d.addEventListener('click', (e) => { if (e.target === d && !d.hasAttribute('data-fest')) d.close(); });
  d.querySelectorAll('[data-schliessen]').forEach((b) => b.addEventListener('click', () => d.close()));
});
