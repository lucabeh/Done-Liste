import { db } from './db.js';
import * as api from './api.js';
import {
  WOCHENTAGE_KURZ, WOCHENTAGE_LANG, iso, ausIso, heute, plusTage, wochentagNr,
  montagDerWoche, kalenderwoche, kurzDatum, langDatum, uhrzeit,
} from './datum.js';

// ---------------------------------------------------------------------
// Zustand
// ---------------------------------------------------------------------
const zustand = {
  montag: montagDerWoche(heute()),
  aktiverTag: iso(heute()),      // nur Handy-Ansicht
  typen: [],
  termine: [],
  aufgaben: [],
  filter: speicher('filter') || 'alle',
};
let gestartet = false;

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => [...document.querySelectorAll(sel)];
const istHandy = () => window.matchMedia('(max-width: 760px)').matches;
const dndAktiv = () => window.matchMedia('(min-width: 761px) and (pointer: fine)').matches;

function speicher(schluessel, wert) {
  try {
    if (wert === undefined) return localStorage.getItem('dl.' + schluessel);
    localStorage.setItem('dl.' + schluessel, wert);
  } catch { /* privates Fenster o. ä. – egal */ }
  return null;
}

/** Kleines DOM-Hilfsmittel: el('li', {class: 'x'}, 'Text', kindElement) */
function el(tag, attrs = {}, ...kinder) {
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
function toast(text, fehler = false) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.toggle('fehler', fehler);
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), fehler ? 6000 : 3000);
}

function fehler(e, kontext = 'Fehler') {
  console.error(kontext, e);
  toast(`${kontext}: ${e?.message || e}`, true);
}

// ---------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------
function zeigeLogin(meldung) {
  gestartet = false;
  $('#app').hidden = true;
  $('#login').hidden = false;
  const email = speicher('email');
  if (email) $('#login-email').value = email;
  if (meldung) $('#login-meldung').textContent = meldung;
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#login-email').value.trim();
  const knopf = e.target.querySelector('button');
  const meldung = $('#login-meldung');
  knopf.disabled = true;
  meldung.textContent = 'Sende Link …';
  speicher('email', email);
  const { error } = await db.auth.signInWithOtp({
    email,
    options: {
      shouldCreateUser: false, // nur bereits angelegte Nutzer dürfen sich anmelden
      emailRedirectTo: location.origin + location.pathname,
    },
  });
  knopf.disabled = false;
  if (!error) {
    meldung.textContent = `Link verschickt an ${email}. Öffne ihn auf diesem Gerät.`;
  } else if (/signup|not allowed|not found/i.test(error.message)) {
    meldung.textContent = 'Diese E-Mail ist nicht freigeschaltet.';
  } else if (/rate|security purposes|too many/i.test(error.message)) {
    meldung.textContent = 'Zu viele Versuche. Bitte einige Minuten warten.';
  } else {
    meldung.textContent = 'Fehler: ' + error.message;
  }
});

$('#btn-abmelden').addEventListener('click', () => db.auth.signOut());

// Fehler aus einem abgelaufenen Magic Link anzeigen
function linkFehlerAusUrl() {
  const p = new URLSearchParams(location.hash.slice(1) || location.search.slice(1));
  if (!p.get('error')) return null;
  history.replaceState(null, '', location.pathname);
  return p.get('error_code') === 'otp_expired'
    ? 'Der Anmeldelink ist abgelaufen oder wurde schon benutzt. Bitte neu anfordern.'
    : 'Anmeldung fehlgeschlagen: ' + (p.get('error_description') || p.get('error'));
}

// ---------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------
async function starteApp() {
  if (gestartet) return;
  gestartet = true;
  if (location.hash.includes('access_token')) history.replaceState(null, '', location.pathname);
  $('#login').hidden = true;
  $('#app').hidden = false;
  setzeFilterKnoepfe();
  try {
    zustand.typen = await api.standardTypenFallsNeu();
    await ladeWoche();
  } catch (e) {
    fehler(e, 'Laden fehlgeschlagen');
  }
}

async function ladeWoche() {
  document.body.classList.add('laedt');
  try {
    const { termine, aufgaben } = await api.ladeWoche(zustand.montag);
    zustand.termine = termine;
    zustand.aufgaben = aufgaben;
    render();
  } finally {
    document.body.classList.remove('laedt');
  }
}

// ---------------------------------------------------------------------
// Abfragen auf dem Zustand
// ---------------------------------------------------------------------
const passtFilter = (x) => zustand.filter === 'alle' || x.bereich === zustand.filter;
const typName = (id) => zustand.typen.find((t) => t.id === id)?.name;
const wochenTage = () => Array.from({ length: 7 }, (_, i) => plusTage(zustand.montag, i));

function termineAm(datumIso) {
  const wt = wochentagNr(ausIso(datumIso));
  return zustand.termine
    .filter((t) => (t.wiederkehrend_woechentlich
      ? t.wochentag === wt && t.gueltig_ab <= datumIso && (!t.gueltig_bis || t.gueltig_bis >= datumIso)
      : t.datum === datumIso))
    .filter(passtFilter)
    .sort((a, b) => a.start.localeCompare(b.start));
}

function aufgabenAm(tag /* 'YYYY-MM-DD' oder null */) {
  return zustand.aufgaben
    .filter((a) => (a.geplanter_tag || null) === tag)
    .filter(passtFilter)
    .sort((a, b) => a.reihenfolge - b.reihenfolge || a.erstellt_am.localeCompare(b.erstellt_am));
}

function reihenfolgeAmEnde(tag) {
  const alle = zustand.aufgaben.filter((a) => (a.geplanter_tag || null) === tag);
  return alle.length ? Math.max(...alle.map((a) => a.reihenfolge)) + 1000 : 1000;
}

function standardTag() {
  if (istHandy()) return zustand.aktiverTag;
  const h = heute();
  const imBild = h >= zustand.montag && h <= plusTage(zustand.montag, 6);
  return iso(imBild ? h : zustand.montag);
}

// ---------------------------------------------------------------------
// Rendern
// ---------------------------------------------------------------------
function render() {
  const tage = wochenTage();
  const heuteIso = iso(heute());

  $('#wochen-titel').replaceChildren(
    `KW ${kalenderwoche(zustand.montag)}`,
    el('span', { class: 'zeitraum' }, ` · ${kurzDatum(tage[0])}–${langDatum(tage[6])}`));

  // Wochenspalten
  const woche = $('#woche');
  woche.replaceChildren(...tage.map((d) => {
    const t = iso(d);
    const termine = termineAm(t);
    const aufgaben = aufgabenAm(t);
    return el('div', {
      class: ['tag', t === heuteIso && 'heute', t < heuteIso && 'vergangen', t === zustand.aktiverTag && 'aktiv-tag']
        .filter(Boolean).join(' '),
      'data-datum': t,
    },
      el('div', { class: 'tag-kopf' },
        el('span', { class: 'wt' }, WOCHENTAGE_KURZ[wochentagNr(d) - 1]),
        el('span', { class: 'dat' }, kurzDatum(d)),
        el('span', { class: 'anzahl', title: 'erledigt / gesamt' },
          aufgaben.length ? `${aufgaben.filter((a) => a.status === 'fertig').length}/${aufgaben.length}` : '')),
      termine.length ? el('ul', { class: 'terminliste' }, termine.map(terminEl)) : null,
      el('ul', { class: 'aufgabenliste', 'data-tag': t }, aufgaben.map(aufgabeEl)),
      el('button', { class: 'tag-plus', onclick: () => oeffneAufgabe(null, t) }, '+ Aufgabe'),
    );
  }));

  // Ohne Tag
  const ohne = aufgabenAm(null);
  $('#ohne-tag').replaceChildren(...ohne.map(aufgabeEl));
  $('#ohne-tag-zaehler').textContent = ohne.length || '';

  // Tagesleiste (Handy)
  $('#tagesleiste').replaceChildren(...tage.map((d) => {
    const t = iso(d);
    return el('button', {
      class: [t === zustand.aktiverTag && 'aktiv', t === heuteIso && 'heute'].filter(Boolean).join(' '),
      onclick: () => { zustand.aktiverTag = t; render(); },
    }, el('span', {}, WOCHENTAGE_KURZ[wochentagNr(d) - 1]), el('b', {}, String(d.getDate())));
  }));
}

function terminEl(t) {
  return el('li', {
    class: `termin bereich-${t.bereich}`,
    tabindex: 0,
    title: t.wiederkehrend_woechentlich ? 'Wöchentlicher Termin' : 'Termin',
    onclick: () => oeffneTermin(t.id),
    onkeydown: (e) => e.key === 'Enter' && oeffneTermin(t.id),
  },
    el('span', { class: 'zeit' }, `${uhrzeit(t.start)}–${uhrzeit(t.ende)}`),
    el('span', { class: 't-titel' }, t.titel),
    t.wiederkehrend_woechentlich ? el('span', { class: 'serie', 'aria-label': 'wöchentlich' }, '↻') : null,
  );
}

function aufgabeEl(a) {
  const typ = typName(a.typ_id);
  return el('li', {
    class: `aufgabe bereich-${a.bereich} status-${a.status}`,
    'data-id': a.id,
    draggable: dndAktiv() ? 'true' : 'false',
    tabindex: 0,
    onclick: () => oeffneAufgabe(a.id),
    onkeydown: (e) => e.key === 'Enter' && oeffneAufgabe(a.id),
  },
    el('span', { class: 'a-titel' }, a.titel),
    (typ || a.status !== 'offen') ? el('span', { class: 'a-meta' },
      typ ? el('span', { class: 'typ' }, typ) : null,
      a.status === 'pausiert' ? el('span', { class: 'status' }, 'pausiert') : null,
      a.status === 'fertig' ? el('span', { class: 'status' }, '✓ fertig') : null,
    ) : null,
  );
}

// ---------------------------------------------------------------------
// Drag & Drop (nur Desktop)
// ---------------------------------------------------------------------
let gezogenId = null;
const platzhalter = el('li', { class: 'platzhalter', 'aria-hidden': 'true' });

function zielListe(ziel) {
  if (!(ziel instanceof Element)) return null;
  return ziel.closest('.aufgabenliste')
    || ziel.closest('.tag')?.querySelector('.aufgabenliste')
    || ziel.closest('.seitenleiste')?.querySelector('.aufgabenliste');
}

function nachbarAufgabe(start, richtung) {
  let n = start?.[richtung];
  while (n && (!n.classList.contains('aufgabe') || n.dataset.id === gezogenId)) n = n[richtung];
  return n ? zustand.aufgaben.find((a) => a.id === n.dataset.id) : null;
}

function aufraeumen() {
  platzhalter.remove();
  $$('.wird-gezogen').forEach((x) => x.classList.remove('wird-gezogen'));
  $$('.drop-ziel').forEach((x) => x.classList.remove('drop-ziel'));
  gezogenId = null;
}

document.addEventListener('dragstart', (e) => {
  const li = e.target instanceof Element && e.target.closest('.aufgabe');
  if (!li) return;
  gezogenId = li.dataset.id;
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', gezogenId);
  requestAnimationFrame(() => li.classList.add('wird-gezogen'));
});

document.addEventListener('dragover', (e) => {
  if (!gezogenId) return;
  const liste = zielListe(e.target);
  if (!liste) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
  $$('.drop-ziel').forEach((x) => x !== liste && x.classList.remove('drop-ziel'));
  liste.classList.add('drop-ziel');
  const davor = [...liste.querySelectorAll('.aufgabe:not(.wird-gezogen)')]
    .find((k) => { const r = k.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
  if (davor) { if (platzhalter.nextSibling !== davor) liste.insertBefore(platzhalter, davor); }
  else if (liste.lastElementChild !== platzhalter) liste.append(platzhalter);
});

document.addEventListener('drop', async (e) => {
  if (!gezogenId) return;
  const liste = zielListe(e.target);
  if (!liste || platzhalter.parentElement !== liste) { aufraeumen(); return; }
  e.preventDefault();

  const id = gezogenId;
  const aufgabe = zustand.aufgaben.find((a) => a.id === id);
  const vorher = nachbarAufgabe(platzhalter, 'previousElementSibling');
  const nachher = nachbarAufgabe(platzhalter, 'nextElementSibling');
  const tag = liste.dataset.tag || null;
  aufraeumen();
  if (!aufgabe) return;

  let reihenfolge;
  if (vorher && nachher) reihenfolge = (vorher.reihenfolge + nachher.reihenfolge) / 2;
  else if (vorher) reihenfolge = vorher.reihenfolge + 1000;
  else if (nachher) reihenfolge = nachher.reihenfolge - 1000;
  else reihenfolge = 1000;

  const alt = { geplanter_tag: aufgabe.geplanter_tag, reihenfolge: aufgabe.reihenfolge };
  if ((alt.geplanter_tag || null) === tag && alt.reihenfolge === reihenfolge) return;

  Object.assign(aufgabe, { geplanter_tag: tag, reihenfolge });   // sofort anzeigen …
  render();
  try {
    await api.aendereAufgabe(id, { geplanter_tag: tag, reihenfolge }); // … dann speichern
  } catch (err) {
    Object.assign(aufgabe, alt);
    render();
    fehler(err, 'Verschieben fehlgeschlagen');
  }
});

document.addEventListener('dragend', aufraeumen);

// ---------------------------------------------------------------------
// Dialog: Aufgabe (Schnelleingabe mit N, Bearbeiten per Klick)
// ---------------------------------------------------------------------
const dlgAufgabe = $('#dlg-aufgabe');
const formAufgabe = $('#form-aufgabe');
let aufgabeId = null;

function fuelleTypAuswahl(select, gewaehlt) {
  select.replaceChildren(
    el('option', { value: '' }, '– kein Typ –'),
    ...zustand.typen.map((t) => el('option', { value: t.id, selected: t.id === gewaehlt }, t.name)),
  );
  select.value = gewaehlt && zustand.typen.some((t) => t.id === gewaehlt) ? gewaehlt : '';
}

function oeffneAufgabe(id = null, vorgabeTag) {
  const a = id ? zustand.aufgaben.find((x) => x.id === id) : null;
  aufgabeId = a?.id ?? null;
  $('#dlg-aufgabe-titel').textContent = a ? 'Aufgabe bearbeiten' : 'Neue Aufgabe';
  $('#a-titel').value = a?.titel ?? '';
  fuelleTypAuswahl($('#a-typ'), a ? a.typ_id : speicher('typ'));
  const bereich = a?.bereich ?? speicher('bereich') ?? 'beruflich';
  formAufgabe.querySelector(`input[name=bereich][value=${bereich}]`).checked = true;
  $('#a-tag').value = a ? (a.geplanter_tag ?? '') : (vorgabeTag ?? standardTag());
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
  };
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

function meldeWennAusserhalb(tag) {
  if (!tag) return;
  const d = ausIso(tag);
  if (d < zustand.montag || d > plusTage(zustand.montag, 6)) {
    toast(`Gespeichert für ${WOCHENTAGE_KURZ[wochentagNr(d) - 1]} ${langDatum(d)} (andere Woche)`);
  } else if (istHandy() && tag !== zustand.aktiverTag) {
    toast(`Gespeichert für ${WOCHENTAGE_LANG[wochentagNr(d) - 1]}`);
  }
}

$('#a-loeschen').addEventListener('click', async () => {
  const a = zustand.aufgaben.find((x) => x.id === aufgabeId);
  if (!a || !confirm(`Aufgabe „${a.titel}“ wirklich löschen?`)) return;
  try {
    await api.loescheAufgabe(a.id);
    zustand.aufgaben = zustand.aufgaben.filter((x) => x.id !== a.id);
    dlgAufgabe.close();
    render();
  } catch (err) {
    fehler(err, 'Löschen fehlgeschlagen');
  }
});

// ---------------------------------------------------------------------
// Dialog: Termin
// ---------------------------------------------------------------------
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
    $('#t-ende').value = h >= 23 ? '23:59' : `${String(h + 1).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
});

function oeffneTermin(id = null) {
  const t = id ? zustand.termine.find((x) => x.id === id) : null;
  terminId = t?.id ?? null;
  const vorgabe = standardTag();
  $('#dlg-termin-titel').textContent = t ? 'Termin bearbeiten' : 'Neuer Termin';
  $('#t-titel').value = t?.titel ?? '';
  formTermin.querySelector(`input[name=t-bereich][value=${t?.bereich ?? 'beruflich'}]`).checked = true;
  $('#t-wiederkehrend').checked = t?.wiederkehrend_woechentlich ?? false;
  $('#t-datum').value = t?.datum ?? vorgabe;
  $('#t-wochentag').value = String(t?.wochentag ?? wochentagNr(ausIso(vorgabe)));
  $('#t-ab').value = t?.gueltig_ab ?? iso(zustand.montag);
  $('#t-bis').value = t?.gueltig_bis ?? '';
  $('#t-start').value = t ? uhrzeit(t.start) : '09:00';
  $('#t-ende').value = t ? uhrzeit(t.ende) : '10:00';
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
      const neu = await api.aendereTermin(terminId, felder);
      Object.assign(zustand.termine.find((t) => t.id === terminId), neu);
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
  const bis = iso(plusTage(zustand.montag, -1));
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

// ---------------------------------------------------------------------
// Dialog: Typen
// ---------------------------------------------------------------------
const dlgTypen = $('#dlg-typen');

function renderTypen() {
  $('#typen-liste').replaceChildren(...zustand.typen.map((t) => el('li', {},
    el('input', {
      value: t.name,
      'aria-label': 'Typname',
      onchange: async (e) => {
        const name = e.target.value.trim();
        if (!name || name === t.name) { e.target.value = t.name; return; }
        try {
          Object.assign(t, await api.aendereTyp(t.id, name));
          zustand.typen.sort((a, b) => a.name.localeCompare(b.name, 'de'));
          render();
        } catch (err) {
          e.target.value = t.name;
          fehler(err.code === '23505' ? 'Diesen Typ gibt es schon.' : err, 'Umbenennen fehlgeschlagen');
        }
      },
      onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } },
    }),
    el('button', {
      type: 'button', class: 'icon gefahr-leise', 'aria-label': `${t.name} löschen`,
      onclick: async () => {
        const n = zustand.aufgaben.filter((a) => a.typ_id === t.id).length;
        if (!confirm(`Typ „${t.name}“ löschen?${n ? `\nBetroffene Aufgaben behalten alles außer dem Typ.` : ''}`)) return;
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

function oeffneTypen() {
  renderTypen();
  dlgTypen.showModal();
}

$('#form-typ-neu').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#typ-neu').value.trim();
  if (!name) return;
  try {
    zustand.typen.push(await api.neuerTyp(name));
    zustand.typen.sort((a, b) => a.name.localeCompare(b.name, 'de'));
    $('#typ-neu').value = '';
    renderTypen();
  } catch (err) {
    fehler(err.code === '23505' ? 'Diesen Typ gibt es schon.' : err, 'Anlegen fehlgeschlagen');
  }
});

// ---------------------------------------------------------------------
// Allgemeine Dialog-Bedienung
// ---------------------------------------------------------------------
$$('dialog').forEach((d) => {
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // Klick neben den Dialog
  d.querySelectorAll('[data-schliessen]').forEach((b) => b.addEventListener('click', () => d.close()));
});

// ---------------------------------------------------------------------
// Navigation, Filter, Tastenkürzel
// ---------------------------------------------------------------------
function zeigeWoche(montag, aktiverTag) {
  zustand.montag = montag;
  const h = heute();
  zustand.aktiverTag = aktiverTag
    ?? iso(h >= montag && h <= plusTage(montag, 6) ? h : montag);
  ladeWoche().catch((e) => fehler(e, 'Laden fehlgeschlagen'));
}
const wocheZurueck = () => zeigeWoche(plusTage(zustand.montag, -7));
const wocheVor = () => zeigeWoche(plusTage(zustand.montag, 7));
const zuHeute = () => zeigeWoche(montagDerWoche(heute()));

$('#btn-zurueck').addEventListener('click', wocheZurueck);
$('#btn-vor').addEventListener('click', wocheVor);
$('#btn-heute').addEventListener('click', zuHeute);
$('#btn-neue-aufgabe').addEventListener('click', () => oeffneAufgabe());
$('#fab').addEventListener('click', () => oeffneAufgabe());
$('#btn-neuer-termin').addEventListener('click', () => oeffneTermin());
$('#btn-typen').addEventListener('click', oeffneTypen);

function setzeFilterKnoepfe() {
  $$('[data-filter]').forEach((b) => b.classList.toggle('aktiv', b.dataset.filter === zustand.filter));
}
$$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
  zustand.filter = b.dataset.filter;
  speicher('filter', zustand.filter);
  setzeFilterKnoepfe();
  render();
}));

document.addEventListener('keydown', (e) => {
  if ($('#app').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector('dialog[open]')) return;
  if (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]')) return;
  const aktion = {
    n: () => oeffneAufgabe(),
    t: () => oeffneTermin(),
    h: zuHeute,
    arrowleft: wocheZurueck,
    arrowright: wocheVor,
  }[e.key.toLowerCase()];
  if (aktion) { e.preventDefault(); aktion(); }
});

// Handy: Wischen wechselt den Tag
let wischStart = null;
$('#woche').addEventListener('touchstart', (e) => {
  const t = e.touches[0];
  wischStart = { x: t.clientX, y: t.clientY };
}, { passive: true });
$('#woche').addEventListener('touchend', (e) => {
  if (!wischStart || !istHandy()) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - wischStart.x;
  const dy = t.clientY - wischStart.y;
  wischStart = null;
  if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx)) return;
  const ziel = plusTage(ausIso(zustand.aktiverTag), dx < 0 ? 1 : -1);
  const montag = montagDerWoche(ziel);
  if (iso(montag) !== iso(zustand.montag)) zeigeWoche(montag, iso(ziel));
  else { zustand.aktiverTag = iso(ziel); render(); }
});

// Beim Zurückkehren in den Tab (z. B. nach Eintrag am Handy) neu laden
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && gestartet && !document.querySelector('dialog[open]')) {
    ladeWoche().catch(() => {});
  }
});

// Bei Wechsel Desktop <-> Handy-Breite neu zeichnen (draggable an/aus)
window.matchMedia('(max-width: 760px)').addEventListener('change', () => gestartet && render());

// ---------------------------------------------------------------------
// Auth-Zustand beobachten -> Login oder App
// ---------------------------------------------------------------------
const linkFehler = linkFehlerAusUrl();
db.auth.onAuthStateChange((_ereignis, session) => {
  // Supabase empfiehlt, im Callback nichts Asynchrones direkt zu starten
  setTimeout(() => (session ? starteApp() : zeigeLogin(linkFehler)), 0);
});
