// Persönliche Ziele (Hobbys, Sport …): Fortschritt, Einträge, Verwaltung.
import * as api from './api.js';
import { zustand, $, el, render, toast, fehler, montag, zielFortschritt, privatModus } from './zustand.js';
import { iso, ausIso, plusTage } from './datum.js';
import {
  istGewohnheit, FAEHIGKEITEN, BEREICH_FARBEN, BEREICH_VORLAGEN, BEREICH_SYMBOLE, symbol, faehigkeit, zielSymbol, ZIEL_SYMBOLE,
  punkteFuerEintrag, farbeFuer, bereichSymbol, bereichVorlage, vorlageFuer, vorlagenFuerBereich, staerkeZuwachs, staerkeText,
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

/** Nach dem Eintragen: wie viel Stärke hat das gebracht? („+1,2 Ausdauer · +0,6 Disziplin“) */
function gewinnText(z, e) {
  const j = zustand.journey;
  const ep = Object.values(e.punkte || {}).reduce((a, b) => a + b, 0);
  if (!j) return ep ? `+${ep} EP` : '';
  const ziele = j.ziele.some((x) => x.id === z.id) ? j.ziele : [...j.ziele, z];
  return staerkeText(staerkeZuwachs(ziele, j.eintraege, { ...e, punkte: e.punkte ?? punkteFuerEintrag(z, e) }));
}
/** Fehlermeldung mit Hinweis, wenn ein SQL-Skript noch fehlt */
function speicherFehler(err, kontext) {
  const m = String(err?.message || err);
  fehler(/flexibel|anzeigename|symbol|column/i.test(m) ? new Error(`${m} – bitte supabase/11_reise_feinschliff.sql ausführen`) : err, kontext);
}
const hatSpalte = (name) => [...zustand.ziele, ...(zustand.journey?.ziele ?? [])].some((z) => name in z);

export function zielBeschreibung(z) {
  if (z.flexibel) return 'flexibel';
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
    }, html(symbol('reise')), el('span', {}, 'Meine Reise')));

  if (!alle.length) {
    return el('section', { class: 'ziele-karte' }, kopf,
      el('p', { class: 'leise klein-text' }, 'Lege Ziele an, z. B. „Laufen 3× pro Woche“ – damit neben der Arbeit Zeit für dich bleibt.'));
  }
  // Geschaffte Ziele verschwinden für diese Woche (bzw. diesen Tag); flexible Ziele bleiben sichtbar
  const offen = alle.filter((z) => { const f = zielFortschritt(z); return z.flexibel || f.ist < f.soll; });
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
    const gewinn = gewinnText(z, e);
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
    const gewinn = gewinnText(zustand.ziele.find((x) => x.id === neu.ziel_id) ?? {}, neu);
    toast(`Eingetragen${d >= mo && d <= plusTage(mo, 6) ? '' : ' (andere Woche)'}${gewinn ? ` · ${gewinn}` : ''}`);
    dlgEintrag.close();
    render();
    document.dispatchEvent(new Event('dl:ziel-eintrag'));
  } catch (err) { fehler(err, 'Eintragen fehlgeschlagen'); }
});

// ---------------------------------------------------------------------
// Ziele verwalten: 1. Lebensbereich wählen → 2. Ziel (mit Vorschlägen) → 3. Fähigkeiten (automatisch)
// ---------------------------------------------------------------------
const dlgZiele = $('#dlg-ziele');
let bearbeiteZielId = null;
let gewaehlterBereich = null; // null = noch nicht gewählt, '' = ohne Lebensbereich, sonst ID
let gewaehlteSkills = [];
let gewaehltesSymbol = null;
let skillsManuell = false;
let symbolManuell = false;
let autoGrund = null;

export function oeffneZieleVerwalten() {
  leereZielForm();
  renderZielListe();
  dlgZiele.showModal();
  dlgZiele.querySelector('.zv-form').scrollIntoView?.({ block: 'nearest' });
}

/** Neues Ziel – optional schon mit Lebensbereich und Name (aus Vorschlägen) */
export function oeffneZielNeu({ bereich = null, name = '' } = {}) {
  oeffneZieleVerwalten();
  if (bereich && bereiche().some((b) => b.id === bereich)) gewaehlterBereich = bereich;
  $('#zv-name').value = name;
  renderBereichWahl();
  renderVorschlaege();
  autoZuordnen();
  (gewaehlterBereich === null ? $('#zv-bereiche button') : $('#zv-name'))?.focus();
}

function zielZeile(z) {
  return el('li', { style: `--ziel:${farbe(z)}` },
    el('span', { class: 'ziel-icon' }, html(symbol(zielSymbol(z)))),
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
          document.dispatchEvent(new Event('dl:ziel-eintrag'));
        } catch (err) { fehler(err, 'Speichern fehlgeschlagen'); }
      },
    }, 'Beenden'));
}

/** Liste gruppiert: Lebensbereich → seine Ziele */
function renderZielListe() {
  const alle = gewohnheiten();
  const gruppen = [
    ...bereiche().map((b) => ({ b, zs: alle.filter((z) => z.eltern_id === b.id) })),
    { b: null, zs: alle.filter((z) => !bereiche().some((b) => b.id === z.eltern_id)) },
  ].filter((g) => g.b || g.zs.length);
  $('#zv-liste').replaceChildren(...gruppen.map(({ b, zs }) => el('li', { class: 'zv-gruppe', style: b ? `--ziel:${farbe(b)}` : null },
    el('div', { class: 'zv-gruppe-kopf' },
      el('span', { class: 'ziel-icon' }, html(symbol(b ? bereichSymbol(b) : 'funke'))),
      el('b', {}, b ? b.name : 'Ohne Lebensbereich'),
      el('small', { class: 'leise' }, b ? 'Lebensbereich' : ''),
      b ? el('button', { type: 'button', class: 'leise-btn klein', onclick: () => oeffneBereichBearbeiten(b.id) }, 'Bearbeiten') : null),
    zs.length ? el('ul', { class: 'zv-unterliste' }, zs.map(zielZeile)) : el('p', { class: 'leise klein-text zv-keine' }, 'Noch keine Ziele in diesem Bereich.'))));
  $('#zv-leer').hidden = alle.length > 0 || bereiche().length > 0;
}

// ---------- Schritt 1: Lebensbereich ----------
function waehleBereich(wert) {
  gewaehlterBereich = wert;
  $('#zv-bereiche').classList.remove('fehlt');
  renderBereichWahl();
  renderVorschlaege();
  autoZuordnen();
}
function renderBereichWahl() {
  const kachel = (wert, sym, name, f) => el('button', {
    type: 'button', role: 'radio', 'aria-checked': String(gewaehlterBereich === wert),
    class: `bereich-kachel${gewaehlterBereich === wert ? ' aktiv' : ''}${wert === '' ? ' ohne' : ''}`, style: f ? `--farbe:${f}` : null,
    onclick: () => waehleBereich(wert),
  }, html(symbol(sym)), el('span', {}, name));
  $('#zv-bereiche').replaceChildren(
    ...bereiche().map((b) => kachel(b.id, bereichSymbol(b), b.name, farbe(b))),
    kachel('', 'funke', 'Ohne Bereich', null),
    el('button', {
      type: 'button', class: 'bereich-kachel neu', title: 'Neuen Lebensbereich anlegen',
      onclick: () => oeffneBereichNeu((b) => { renderZielListe(); waehleBereich(b.id); }),
    }, el('span', { class: 'plus', 'aria-hidden': 'true' }, '+'), el('span', {}, 'Neuer Bereich')));
}

// ---------- Schritt 2: passende Ziele vorschlagen ----------
function renderVorschlaege() {
  const b = bereiche().find((x) => x.id === gewaehlterBereich);
  const vorhanden = new Set(gewohnheiten().map((z) => z.name.toLowerCase()));
  const liste = vorlagenFuerBereich(b).filter((v) => !vorhanden.has(v.name.toLowerCase()));
  const box = $('#zv-vorschlaege');
  box.hidden = !liste.length || !!bearbeiteZielId;
  box.replaceChildren(el('small', { class: 'leise' }, `Passend zu ${b?.name ?? ''}:`), ...liste.map((v) => el('button', {
    type: 'button', class: `chip-knopf${$('#zv-name').value.trim().toLowerCase() === v.name.toLowerCase() ? ' gewaehlt' : ''}`,
    onclick: () => { $('#zv-name').value = v.name; autoZuordnen(); renderVorschlaege(); $('#zv-wert').focus(); },
  }, html(symbol(v.sym)), v.name)));
}

// ---------- Schritt 3: Fähigkeiten + Symbol automatisch (bis man selbst etwas ändert) ----------
function autoZuordnen() {
  const v = vorlageFuer($('#zv-name').value);
  const b = bereiche().find((x) => x.id === gewaehlterBereich);
  const bv = b ? (bereichVorlage(b.name) ?? BEREICH_VORLAGEN.find((x) => x.sym === bereichSymbol(b))) : null;
  const quelle = v ? { skills: v.skills, sym: v.sym, grund: `passend zu „${v.name}“` }
    : bv ? { skills: bv.skills, sym: null, grund: `typisch für ${b.name}` } : null;
  if (!skillsManuell) {
    gewaehlteSkills = quelle ? [...quelle.skills] : [];
    autoGrund = quelle?.grund ?? null;
    renderSkillWahl();
  }
  if (!symbolManuell) {
    gewaehltesSymbol = quelle?.sym ?? null;
    renderSymbolWahl();
  }
}

function renderSkillWahl() {
  $('#zv-skills').replaceChildren(...FAEHIGKEITEN.map((f) => {
    const pos = gewaehlteSkills.indexOf(f.key);
    return el('button', {
      type: 'button', class: `skill-wahl${pos >= 0 ? ' aktiv' : ''}`, title: f.beispiele, 'aria-pressed': String(pos >= 0),
      onclick: () => {
        skillsManuell = true;
        if (pos >= 0) gewaehlteSkills.splice(pos, 1);
        else if (gewaehlteSkills.length < 3) gewaehlteSkills.push(f.key);
        renderSkillWahl();
      },
    }, el('span', { class: 'hex mini' }, html(symbol(f.key))), el('span', { class: 'skill-wahl-name' }, f.name),
    pos === 0 ? el('small', {}, 'Haupt') : pos > 0 ? el('small', {}, 'Neben') : null);
  }));
  const auto = $('#zv-auto');
  auto.hidden = skillsManuell || !autoGrund || !gewaehlteSkills.length;
  auto.replaceChildren(html(symbol('funke')), `Automatisch zugeordnet (${autoGrund ?? ''}) – tippe auf eine Fähigkeit, um es zu ändern.`);
  $('#zv-skills-hinweis').textContent = gewaehlteSkills.length
    ? `${gewaehlteSkills.length}/3 – die erste ist die Haupt-Fähigkeit und wächst am stärksten. Punkte gibt es nur für Aktivitäten, die du einträgst.`
    : 'Bis zu 3 wählen – die erste ist deine Haupt-Fähigkeit. Punkte gibt es nur für Aktivitäten, die du einträgst.';
}

function renderSymbolWahl() {
  const aktiv = gewaehltesSymbol || gewaehlteSkills[0] || 'funke';
  $('#zv-symbole').replaceChildren(...ZIEL_SYMBOLE.map(([key, name]) => el('button', {
    type: 'button', class: `symbol-wahl${key === aktiv ? ' aktiv' : ''}`, title: name, 'aria-label': name, 'aria-pressed': String(key === aktiv),
    onclick: () => { symbolManuell = true; gewaehltesSymbol = key; renderSymbolWahl(); },
  }, html(symbol(key)))));
}

function leereZielForm() {
  bearbeiteZielId = null;
  gewaehlterBereich = null;
  skillsManuell = false;
  symbolManuell = false;
  autoGrund = null;
  $('#zv-name').value = '';
  $('#zv-art').value = 'anzahl-woche';
  $('#zv-wert').value = '';
  $('#zv-einheit').value = '';
  $('#zv-warum').value = '';
  gewaehlteSkills = [];
  gewaehltesSymbol = null;
  renderBereichWahl();
  renderVorschlaege();
  renderSkillWahl();
  renderSymbolWahl();
  $('#zv-form-titel').textContent = 'Neues Ziel';
  $('#zv-speichern').textContent = 'Ziel anlegen';
  passeZielFormAn();
}

function fuelleZielForm(z) {
  bearbeiteZielId = z.id;
  gewaehlterBereich = z.eltern_id && bereiche().some((b) => b.id === z.eltern_id) ? z.eltern_id : '';
  $('#zv-name').value = z.name;
  $('#zv-art').value = z.flexibel ? 'offen' : `${z.art}-${z.zeitraum}`;
  $('#zv-wert').value = z.flexibel ? '' : z.zielwert;
  $('#zv-einheit').value = z.einheit ?? '';
  $('#zv-warum').value = z.beschreibung ?? '';
  gewaehlteSkills = [...(z.faehigkeiten || [])];
  gewaehltesSymbol = z.symbol ?? null;
  skillsManuell = gewaehlteSkills.length > 0;
  symbolManuell = !!z.symbol;
  renderBereichWahl();
  renderVorschlaege();
  renderSkillWahl();
  renderSymbolWahl();
  autoZuordnen();
  $('#zv-form-titel').textContent = `„${z.name}“ bearbeiten`;
  $('#zv-speichern').textContent = 'Änderung speichern';
  passeZielFormAn();
  $('#zv-name').focus();
}

function passeZielFormAn() {
  const wahl = $('#zv-art').value;
  const offen = wahl === 'offen';
  $('#zv-wert-feld').hidden = offen;
  $('#zv-wert').required = !offen;
  $('#zv-offen-hinweis').hidden = !offen;
  $('#zv-wert-label').textContent = wahl.startsWith('zeit') ? 'Minuten (120 = 2 h)' : 'Wie oft';
}
$('#zv-art').addEventListener('change', passeZielFormAn);
$('#zv-name').addEventListener('input', () => { autoZuordnen(); renderVorschlaege(); });

$('#form-ziele').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (gewaehlterBereich === null) {
    $('#zv-bereiche').classList.add('fehlt');
    $('#zv-bereiche button')?.focus();
    return toast('Bitte zuerst einen Lebensbereich wählen – oder „Ohne Bereich“.', true);
  }
  const wahl = $('#zv-art').value;
  const offen = wahl === 'offen';
  const [art, zeitraum] = offen ? ['anzahl', 'woche'] : wahl.split('-');
  const felder = {
    name: $('#zv-name').value.trim(),
    art,
    zeitraum,
    zielwert: offen ? 1 : Number($('#zv-wert').value),
    einheit: $('#zv-einheit').value.trim() || null,
    eltern_id: gewaehlterBereich || null,
    beschreibung: $('#zv-warum').value.trim() || null,
    faehigkeiten: gewaehlteSkills,
  };
  if (offen || hatSpalte('flexibel')) felder.flexibel = offen;
  if (gewaehltesSymbol) felder.symbol = gewaehltesSymbol;
  const bereich = bereiche().find((b) => b.id === felder.eltern_id);
  felder.farbe = bereich?.farbe ?? '#9aa1ab';
  if (!felder.name || !(felder.zielwert > 0)) return toast('Bitte Name und „Wie oft“ angeben.', true);
  try {
    if (bearbeiteZielId) {
      const z = zustand.ziele.find((x) => x.id === bearbeiteZielId);
      Object.assign(z, await api.aendereZiel(bearbeiteZielId, felder));
      toast(`„${felder.name}“ gespeichert`);
    } else {
      felder.reihenfolge = zustand.ziele.length;
      zustand.ziele.push(await api.neuesZiel(felder));
      toast(`Ziel „${felder.name}“ angelegt${bereich ? ` in ${bereich.name}` : ''}`);
    }
    leereZielForm();
    renderZielListe();
    render();
    document.dispatchEvent(new Event('dl:ziel-eintrag'));
  } catch (err) { speicherFehler(err, 'Speichern fehlgeschlagen'); }
});

/** Ziel direkt zum Bearbeiten öffnen (von der Ziel-Seite) */
export function oeffneZielBearbeiten(id) {
  oeffneZieleVerwalten();
  const z = zustand.ziele.find((x) => x.id === id);
  if (z) fuelleZielForm(z);
}

// ---------------------------------------------------------------------
// Lebensbereich anlegen / bearbeiten (mit Symbol)
// ---------------------------------------------------------------------
const dlgBereich = $('#dlg-bereich');
let nachBereich = null;
let bearbeiteBereichId = null;
let bereichSym = null;

function renderBereichSymbole() {
  const aktiv = bereichSym || 'kompass';
  $('#bereich-symbole').replaceChildren(...BEREICH_SYMBOLE.map(([key, name]) => el('button', {
    type: 'button', class: `symbol-wahl${key === aktiv ? ' aktiv' : ''}`, title: name, 'aria-label': name, 'aria-pressed': String(key === aktiv),
    onclick: () => { bereichSym = key; renderBereichSymbole(); },
  }, html(symbol(key)))));
}

function oeffneBereichDialog(b) {
  bearbeiteBereichId = b?.id ?? null;
  bereichSym = b ? bereichSymbol(b) : null;
  $('#bereich-titel').textContent = b ? 'Lebensbereich bearbeiten' : 'Neuer Lebensbereich';
  $('#bereich-speichern').textContent = b ? 'Speichern' : 'Anlegen';
  $('#bereich-entfernen').hidden = !b;
  $('#bereich-name').value = b?.name ?? '';
  const vorhanden = new Set(bereiche().map((x) => x.name.toLowerCase()));
  const vorschlaege = b ? [] : BEREICH_VORLAGEN.filter((v) => !vorhanden.has(v.name.toLowerCase()));
  $('#bereich-vorschlaege').hidden = !vorschlaege.length;
  $('#bereich-vorschlaege').replaceChildren(...vorschlaege.map((v) => el('button', {
    type: 'button', class: 'bereich-kachel vorschlag', title: v.text,
    onclick: () => { $('#bereich-name').value = v.name; bereichSym = v.sym; renderBereichSymbole(); $('#bereich-name').focus(); },
  }, html(symbol(v.sym)), el('span', {}, v.name), el('small', {}, v.text))));
  renderBereichSymbole();
  dlgBereich.showModal();
  $('#bereich-name').focus();
}

export function oeffneBereichNeu(danach = null) {
  nachBereich = danach;
  oeffneBereichDialog(null);
}
export function oeffneBereichBearbeiten(id) {
  nachBereich = null;
  const b = bereiche().find((x) => x.id === id);
  if (b) oeffneBereichDialog(b);
}

// Name aus einer Vorlage getippt → passendes Symbol vorschlagen
$('#bereich-name').addEventListener('input', () => {
  if (bearbeiteBereichId) return;
  const name = $('#bereich-name').value.trim();
  const sym = name.length >= 3 ? bereichSymbol({ name }) : null;
  if (sym && sym !== 'kompass') { bereichSym = sym; renderBereichSymbole(); }
});

$('#form-bereich').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('#bereich-name').value.trim();
  if (!name) return;
  const sym = bereichSym || bereichSymbol({ name });
  try {
    if (bearbeiteBereichId) {
      const b = bereiche().find((x) => x.id === bearbeiteBereichId);
      Object.assign(b, await api.aendereZiel(bearbeiteBereichId, { name, symbol: sym }));
      dlgBereich.close();
      toast(`Lebensbereich „${name}“ gespeichert`);
    } else {
      const farbe = BEREICH_FARBEN[bereiche().length % BEREICH_FARBEN.length].dunkel;
      const b = await api.neuesZiel({ name, art: 'thema', zeitraum: 'woche', zielwert: null, farbe, symbol: sym, reihenfolge: zustand.ziele.length });
      zustand.ziele.push(b);
      dlgBereich.close();
      toast(`Lebensbereich „${name}“ angelegt – jetzt passende Ziele hinzufügen`);
      if (nachBereich) nachBereich(b);
    }
    nachBereich = null;
    if (dlgZiele.open) { renderZielListe(); renderBereichWahl(); }
    render();
    document.dispatchEvent(new Event('dl:ziel-eintrag'));
  } catch (err) { speicherFehler(err, 'Speichern fehlgeschlagen'); }
});

$('#bereich-entfernen').addEventListener('click', async () => {
  const b = bereiche().find((x) => x.id === bearbeiteBereichId);
  if (!b) return;
  const kinder = gewohnheiten().filter((z) => z.eltern_id === b.id);
  if (!confirm(`Lebensbereich „${b.name}“ entfernen?${kinder.length ? ` Die ${kinder.length} Ziele darin bleiben erhalten – ohne Lebensbereich.` : ''}`)) return;
  try {
    for (const z of kinder) { await api.aendereZiel(z.id, { eltern_id: null }); z.eltern_id = null; }
    await api.aendereZiel(b.id, { aktiv: false });
    zustand.ziele = zustand.ziele.filter((x) => x.id !== b.id);
    dlgBereich.close();
    if (dlgZiele.open) { if (gewaehlterBereich === b.id) gewaehlterBereich = null; renderZielListe(); renderBereichWahl(); }
    render();
    document.dispatchEvent(new Event('dl:ziel-eintrag'));
  } catch (err) { fehler(err, 'Entfernen fehlgeschlagen'); }
});

/** Für das Feierabend-Feedback: was ist diese Woche noch offen? */
export function offeneZiele() {
  return gewohnheiten()
    .map((z) => ({ z, f: zielFortschritt(z, iso(new Date())) }))
    .filter(({ f }) => f.ist < f.soll);
}

