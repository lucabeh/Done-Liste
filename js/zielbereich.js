// Zielbereich „Meine Reise“: Mindmap (Ich → Lebensbereiche → Ziele), Ziellevel, Fähigkeiten,
// Abzeichen, Charakterklasse, Charakterbuch, Ziel-Seite und die besonderen Momente (Level-up, Enthüllung).
import * as api from './api.js';
import { zustand, $, el, fehler, render, speicher, toast } from './zustand.js';
import { WOCHENTAGE_KURZ, ausIso, wochentagNr, kurzDatum, kalenderwoche, dauerKurz, iso } from './datum.js';
import {
  LEVEL, FAEHIGKEITEN, ABZEICHEN, KLASSEN, HYBRIDE, SYMBOL, RAENGE, faehigkeit, symbol, istGewohnheit, klasse,
  zielStatus, skillPunkte, skillStaerke, abzeichenStand, charakterStand, letzteAktivitaet, punkteFuerEintrag,
  skillStufe, rangName, zielSymbol, farbeFuer, staerkeText, ENTHUELLUNG_TAGE, SCHONFRIST_TAGE,
  bereichSymbol, vorlagenFuerBereich, bereichVorlage, emblemName, BAEUME, baumVon,
} from './journey.js';
import { text } from './texte.js';
import { baumAnsicht, baumZaehler, gewaehlterBaum, waehleBaum, baumNahrung, astNahrung } from './baeume.js';
import { designOrdner, emblemBild, emblemPfad, kernEmblem, buehnenEmblem, seltenheitsPlakette, emblemInfo } from './embleme.js';
import { hexPunkte, glut, pracht, prachtZiel, prachtBereich, motiv, MM_HINTERGRUENDE, hintergrund, einzelEmblem } from './mm-embleme.js';

const NS = 'http://www.w3.org/2000/svg';
const zahl = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const prozent = (x) => `${Math.round(x * 100)} %`;
const wochenText = (n) => `${zahl(n)} ${n === 1 ? 'Woche' : 'Wochen'}`;
const ganz = (n) => String(Math.round(n));
const langDatum = (d) => new Date(d).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
const kurzIso = (datumIso) => kurzDatum(ausIso(datumIso));
/** Name der Person (Einstellungen) – ersetzt „Ich“ in der Mindmap und beim Charakter */
export const nutzerName = () => String(zustand.einstellungen?.anzeigename ?? '').trim();

// ---------------------------------------------------------------------
// Daten
// ---------------------------------------------------------------------
export async function ladeJourney() {
  const d = await api.ladeZielbereich();
  const status = new Map(d.ziele.filter(istGewohnheit).map((z) => [z.id, zielStatus(z, d.eintraege)]));
  const j = { ...d, status };
  j.abzeichenStand = abzeichenStand(j.ziele, j.eintraege, status, j.abzeichen);
  j.charakter = charakterStand(j.ziele, j.eintraege, status, j.abzeichen);
  j.skills = skillPunkte(j.ziele, j.eintraege);
  j.staerke = skillStaerke(j.ziele, j.eintraege);
  j.letzte = letzteAktivitaet(j.ziele, j.eintraege, j.staerke);
  zustand.journey = j;
  return j;
}

const bereiche = () => (zustand.journey?.ziele ?? []).filter((z) => z.art === 'thema');
const gewohnheiten = () => (zustand.journey?.ziele ?? []).filter(istGewohnheit);

/** Farbe eines Ziels = Farbe seines Lebensbereichs (passend zu Hell/Dunkel) */
export const farbeVon = (z) => farbeFuer(z, zustand.journey?.ziele ?? zustand.ziele);

function zielBeschreibungKurz(z) {
  if (z.flexibel) return 'flexibel · noch kein fester Wert';
  if (z.art === 'zeit') {
    const w = z.zielwert >= 60 ? `${zahl(z.zielwert / 60)} h` : `${z.zielwert} min`;
    return `${w} pro ${z.zeitraum === 'tag' ? 'Tag' : 'Woche'}`;
  }
  return `${z.zielwert}× pro ${z.zeitraum === 'tag' ? 'Tag' : 'Woche'}`;
}

function svgEl(tag, attrs = {}, ...kinder) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
  }
  for (const k of kinder.flat()) if (k !== null && k !== undefined && k !== false) e.append(k);
  return e;
}
const html = (markup) => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstChild; };
const f1 = (x) => x.toFixed(1);
const ereignis = (name, detail) => document.dispatchEvent(detail === undefined ? new Event(name) : new CustomEvent(name, { detail }));

/** Sechseck-Emblem (HTML) mit Symbol; gesperrt = Schloss */
function emblem(sym, { farbe = null, klasse: k = '', gesperrt = false, titel = null } = {}) {
  return el('span', {
    class: `hex ${k}${gesperrt ? ' gesperrt' : ''}`, style: farbe ? `--hex:${farbe}` : null, title: titel,
  }, html(symbol(gesperrt ? 'schloss' : sym)));
}

// ---------------------------------------------------------------------
// Ansicht „Meine Reise“
// ---------------------------------------------------------------------
let auswahl = speicher('journey.auswahl');

export async function renderZielbereich() {
  const box = $('#ansicht-ziele');
  if (!zustand.journey) {
    box.replaceChildren(el('p', { class: 'leise' }, 'Lade deine Reise …'));
    try { await ladeJourney(); } catch (e) { fehler(e, 'Ziele laden fehlgeschlagen'); return; }
  }
  const j = zustand.journey;
  const ziele = gewohnheiten();
  if (!ziele.find((z) => z.id === auswahl)) auswahl = ziele[0]?.id ?? null;

  box.replaceChildren(...[
    el('div', { class: 'journey-kopf' },
      el('div', {},
        el('button', { type: 'button', class: 'leise-btn nur-handy reise-zurueck', onclick: () => ereignis('dl:heute') }, '‹ Heute'),
        el('h1', {}, 'Meine Reise'),
        el('p', { class: 'leise' }, 'Alles, was dich weiterbringt.')),
      el('div', { class: 'journey-aktionen' },
        el('button', {
          type: 'button', class: 'leise-btn', title: 'Ein großes Thema deines Lebens, z. B. Bewegung oder Kreativität',
          onclick: () => ereignis('dl:bereich-neu'),
        }, '+ Lebensbereich'),
        el('button', {
          type: 'button', class: 'primaer', title: 'Etwas Konkretes, das du regelmäßig tust, z. B. Laufen 2× pro Woche',
          onclick: () => ereignis('dl:ziel-neu'),
        }, '+ Ziel'))),
    ziele.length || bereiche().length ? el('div', { class: 'journey-raster' },
      el('section', { class: 'journey-karte journey-map' },
        mindmap(j),
        zielLeiste(ziele),
        auswahl ? auswahlPanel(ziele.find((z) => z.id === auswahl), j.status.get(auswahl)) : null),
      el('div', { class: 'journey-seite' }, charakterKarte(j), faehigkeitenKarte(j)))
      : leerZustand(),
    baeumeKarte(j),
    meilensteine(j),
    charakterbuch(j),
    el('p', { class: 'journey-claim' }, el('span', {}, 'Plane nicht nur deine Tage.'), el('b', {}, 'Werde, wer du sein willst.')),
  ].filter(Boolean));
}

function waehle(id) {
  auswahl = id;
  speicher('journey.auswahl', id);
  renderZielbereich();
}

/** Leiste unter der Mindmap: Lebensbereich → seine Ziele */
function zielLeiste(ziele) {
  const gruppen = [
    ...bereiche().map((b) => ({ b, ziele: ziele.filter((z) => z.eltern_id === b.id) })),
    { b: null, ziele: ziele.filter((z) => !bereiche().some((b) => b.id === z.eltern_id)) },
  ].filter((g) => g.b || g.ziele.length);
  if (!gruppen.length) return null;
  const chip = (z) => el('button', {
    type: 'button', role: 'tab', class: `journey-chip${z.id === auswahl ? ' aktiv' : ''}`, 'aria-selected': String(z.id === auswahl),
    style: `--farbe:${farbeVon(z)}`, onclick: () => waehle(z.id),
  }, html(symbol(zielSymbol(z))), z.name);
  return el('div', { class: 'journey-leiste' }, gruppen.map(({ b, ziele: zs }) => el('div', {
    class: 'leiste-gruppe', style: b ? `--farbe:${farbeVon(b)}` : null, role: 'tablist', 'aria-label': b ? `Ziele in ${b.name}` : 'Ziele ohne Lebensbereich',
  },
    b
      ? el('button', { type: 'button', class: 'leiste-bereich', title: `Lebensbereich ${b.name} öffnen`, onclick: () => oeffneBereichSeite(b.id) },
        html(symbol(bereichSymbol(b))), b.name)
      : el('span', { class: 'leiste-bereich ohne' }, 'Ohne Lebensbereich'),
    el('span', { class: 'leiste-ziele' }, zs.length ? zs.map(chip)
      : el('button', { type: 'button', class: 'journey-chip leer', onclick: () => ereignis('dl:ziel-neu', { bereich: b.id }) }, '+ Ziel')))));
}

function leerZustand() {
  return el('section', { class: 'journey-karte journey-leer' },
    html(symbol('funke', 'gross')),
    el('h2', {}, 'Deine Reise beginnt mit einem Funken.'),
    el('p', { class: 'leise' }, 'Wähle zuerst einen Lebensbereich (z. B. Bewegung), dann ein konkretes Ziel darin (z. B. Laufen 2× pro Woche). Jede Woche, in der du es (auch teilweise) schaffst, bringt dich ein Stück weiter – vom Funken bis zur Essenz.'),
    el('button', { type: 'button', class: 'primaer', onclick: () => ereignis('dl:ziel-neu') }, 'Erstes Ziel anlegen'));
}

// ---------------------------------------------------------------------
// Mindmap: verschiebbar (ziehen), zoombar (+/− oder Mausrad)
// ---------------------------------------------------------------------
const kamera = { x: 0, y: 0, k: 1 };

function mindmap(j) {
  const themen = bereiche();
  const ziele = gewohnheiten();
  const lose = ziele.filter((z) => !themen.some((t) => t.id === z.eltern_id));
  const wurzeln = [...themen, ...lose];
  const maxKinder = Math.max(1, ...themen.map((t) => ziele.filter((z) => z.eltern_id === t.id).length));
  const R1 = 170 + Math.max(0, wurzeln.length - 6) * 14;
  const R2 = R1 + 150 + Math.max(0, maxKinder - 3) * 22;
  const pos = new Map();
  const n = Math.max(wurzeln.length, 1);
  wurzeln.forEach((w, i) => {
    const winkel = (-90 + (360 * (i + 0.5)) / n) * (Math.PI / 180);
    pos.set(w.id, { x: Math.cos(winkel) * R1, y: Math.sin(winkel) * R1 });
    if (w.art === 'thema') {
      const kinder = ziele.filter((z) => z.eltern_id === w.id);
      const facher = Math.min(((2 * Math.PI) / n) * 0.8, 0.36 * Math.max(kinder.length - 1, 1));
      kinder.forEach((k, ki) => {
        const w2 = kinder.length === 1 ? winkel : winkel - facher / 2 + (facher * ki) / (kinder.length - 1);
        pos.set(k.id, { x: Math.cos(w2) * R2, y: Math.sin(w2) * R2 });
      });
    }
  });
  // Ziele ohne Lebensbereich hängen direkt am Ich – auf der inneren Bahn
  const alle = [...pos.values()];
  const rand = 90;
  const minX = Math.min(-80, ...alle.map((p) => p.x)) - rand;
  const maxX = Math.max(80, ...alle.map((p) => p.x)) + rand;
  const minY = Math.min(-80, ...alle.map((p) => p.y)) - rand + 10;
  const maxY = Math.max(80, ...alle.map((p) => p.y)) + rand;
  const vb = { x: minX, y: minY, w: maxX - minX, h: maxY - minY };

  const kante = (a, b, farbe, klasse) => {
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const d = `M${a.x},${a.y} Q${mx + (b.y - a.y) * 0.12},${my - (b.x - a.x) * 0.12} ${b.x},${b.y}`;
    return svgEl('path', { d, class: `mm-kante ${klasse}`, stroke: farbe });
  };

  const kanten = [];
  const knoten = [];
  const tip = el('div', { class: 'mm-tip', hidden: true });
  for (const w of wurzeln) {
    const p = pos.get(w.id);
    const farbe = farbeVon(w);
    if (w.art === 'thema') {
      kanten.push(kante({ x: 0, y: 0 }, p, farbe, 'innen'));
      const kinder = ziele.filter((z) => z.eltern_id === w.id);
      for (const k of kinder) kanten.push(kante(p, pos.get(k.id), farbe, 'aussen'));
      const summe = kinder.reduce((x, z) => x + j.status.get(z.id).level, 0);
      const stufe = prachtBereich(summe);
      const bk = svgEl('g', {
        class: `mm-bereich pracht-${stufe}`, transform: `translate(${p.x},${p.y})`, style: `--farbe:${farbe}`,
        tabindex: 0, role: 'button', 'data-bereich': w.id, 'aria-label': `Lebensbereich ${w.name} – öffnen`,
        onclick: () => oeffneBereichSeite(w.id),
        onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oeffneBereichSeite(w.id); } },
        onmouseenter: (e) => zeigeBereichTip(tip, e.currentTarget, w, kinder, j),
        onmouseleave: () => { tip.hidden = true; },
        onfocus: (e) => zeigeBereichTip(tip, e.currentTarget, w, kinder, j),
        onblur: () => { tip.hidden = true; },
      },
        svgEl('circle', { class: 'mm-bereich-glanz', r: 62 }),
        ...pracht(40, stufe),
        ...glut(40),
        svgEl('polygon', { class: 'mm-bereich-kreis', points: hexPunkte(40) }),
        svgEl('polygon', { class: 'mm-hex-innen', points: hexPunkte(34) }),
        motiv(bereichSymbol(w), 34, 'mm-bereich-sym'),
        svgEl('text', { class: 'mm-bereich-text', 'text-anchor': 'middle', y: 40 + (stufe >= 3 ? 34 : stufe >= 2 ? 26 : 22) }, w.name),
        kinder.length ? svgEl('text', { class: 'mm-bereich-zahl', 'text-anchor': 'middle', y: 40 + (stufe >= 3 ? 48 : stufe >= 2 ? 40 : 36) }, `${kinder.length} ${kinder.length === 1 ? 'Ziel' : 'Ziele'} · Σ Level ${summe}`) : null);
      knoten.push(bk);
    } else {
      kanten.push(kante({ x: 0, y: 0 }, p, farbe, 'innen'));
    }
  }
  for (const z of ziele) {
    const p = pos.get(z.id);
    const s = j.status.get(z.id);
    const farbe = farbeVon(z);
    const r = 24 + Math.min(10, s.level) * 1.4;
    const stufe = prachtZiel(s.level);
    const knoten1 = svgEl('g', {
      class: `mm-ziel pracht-${stufe}${z.id === auswahl ? ' gewaehlt' : ''}${s.level >= 5 ? ' leuchtet' : ''}`,
      transform: `translate(${p.x},${p.y})`, tabindex: 0, role: 'button', 'data-id': z.id,
      'aria-label': `${z.name}, Level ${s.level} – öffnen`, style: `--farbe:${farbe}`,
      onclick: () => oeffneZielSeite(z.id),
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oeffneZielSeite(z.id); } },
      onmouseenter: (e) => zeigeTip(tip, e.currentTarget, z, s),
      onmouseleave: () => { tip.hidden = true; },
      onfocus: (e) => zeigeTip(tip, e.currentTarget, z, s),
      onblur: () => { tip.hidden = true; },
    },
      svgEl('circle', { class: 'mm-halo', r: r + 18 }),
      ...pracht(r, stufe),
      ...(s.level ? glut(r) : []),
      svgEl('polygon', { class: 'mm-kern', points: hexPunkte(r) }),
      svgEl('polygon', { class: 'mm-hex-innen', points: hexPunkte(r - 5) }),
      // Fortschritt zum nächsten Level läuft am Rahmen entlang (oben beginnend)
      svgEl('polygon', { class: 'mm-ring', points: hexPunkte(r), pathLength: 100, 'stroke-dasharray': `${(s.fortschritt * 100).toFixed(1)} 100` }),
      motiv(zielSymbol(z), r * 0.95),
      svgEl('g', { class: 'mm-abzeichen', transform: `translate(0,${f1(r)})` },
        svgEl('polygon', { points: hexPunkte(10) }),
        svgEl('text', { class: 'mm-level', 'text-anchor': 'middle', dy: 4 }, String(s.level))),
      svgEl('text', { class: 'mm-name', 'text-anchor': 'middle', y: r + (stufe >= 3 ? 34 : stufe >= 2 ? 28 : 26) }, z.name));
    knoten.push(knoten1);
  }

  // Mitte: die Person (Name) – nach der Enthüllung mit dem Emblem der Charakterklasse
  const kl = j.charakter.aktuell;
  const name = nutzerName();
  const ich = svgEl('g', { class: `mm-ich${kl ? ' mit-klasse' : ''}`, style: kl ? `--farbe:${kl.farbe}` : null },
    svgEl('circle', { class: 'mm-ich-glanz', r: 70 }),
    svgEl('circle', { class: 'mm-ich-kreis', r: 54 }),
    // nach der Enthüllung: das farbige Klassen-Emblem in der Mitte
    kl ? svgEl('image', { class: 'mm-ich-emblem', href: emblemPfad(emblemName.klasse(kl.key)), x: -60, y: -55, width: 120, height: 90 })
      : svgEl('g', { class: 'mm-sym mm-ich-sym', transform: 'translate(-12,-18)' }),
    svgEl('text', { 'text-anchor': 'middle', y: 30, class: 'mm-ich-text' }, (name || 'Du').toUpperCase().slice(0, 14)),
    kl ? svgEl('text', { 'text-anchor': 'middle', y: 76, class: 'mm-ich-klasse' }, kl.name) : null);
  if (!kl) ich.querySelector('.mm-ich-sym').innerHTML = SYMBOL.person;

  const welt = svgEl('g', { class: 'mm-welt' },
    svgEl('rect', { x: vb.x - 4000, y: vb.y - 4000, width: vb.w + 8000, height: vb.h + 8000, fill: 'url(#mm-raster)', class: 'mm-grund' }),
    svgEl('circle', { class: 'mm-bahn', r: R1 }),
    themen.length ? svgEl('circle', { class: 'mm-bahn', r: R2 }) : null,
    svgEl('g', {}, ...kanten), ich, ...knoten);

  const svg = svgEl('svg', {
    class: 'mindmap', viewBox: `${vb.x} ${vb.y} ${vb.w} ${vb.h}`, role: 'group',
    'aria-label': `Mindmap von ${name || 'dir'}: ${ziele.map((z) => `${z.name} Level ${j.status.get(z.id).level}`).join(', ')}`,
  },
    svgEl('defs', {},
      svgEl('pattern', { id: 'mm-raster', width: 26, height: 26, patternUnits: 'userSpaceOnUse' },
        svgEl('circle', { cx: 1.5, cy: 1.5, r: 1.1, class: 'mm-punkt' }))),
    welt);

  const hg = hintergrund(speicher('journey.hintergrund'));
  const box = el('div', {
    class: `mm-box mmhg-${hg.key}${hg.dunkel ? ' mm-dunkel' : ''}`,
    style: hg.bild ? `background: url("${hg.bild}") center / cover no-repeat, #0d111a` : null,
  }, svg, tip,
    el('div', { class: 'mm-steuerung' },
      el('button', { type: 'button', class: 'mm-zoom', 'aria-label': 'Vergrößern', title: 'Vergrößern', onclick: () => zoome(1.25) }, '+'),
      el('button', { type: 'button', class: 'mm-zoom', 'aria-label': 'Verkleinern', title: 'Verkleinern', onclick: () => zoome(0.8) }, '−'),
      el('button', { type: 'button', class: 'mm-zoom', 'aria-label': 'Ansicht zurücksetzen', title: 'Ansicht zurücksetzen', onclick: () => { Object.assign(kamera, { x: 0, y: 0, k: 1 }); setze(); } }, html(symbol('kompass')))));

  const mitte = { x: vb.x + vb.w / 2, y: vb.y + vb.h / 2 };
  function setze() { welt.setAttribute('transform', `translate(${kamera.x.toFixed(1)} ${kamera.y.toFixed(1)}) scale(${kamera.k.toFixed(3)})`); }
  function zoomeUm(f, px, py) {
    const k2 = Math.min(3, Math.max(0.4, kamera.k * f));
    kamera.x = px - ((px - kamera.x) * k2) / kamera.k;
    kamera.y = py - ((py - kamera.y) * k2) / kamera.k;
    kamera.k = k2;
    setze();
  }
  function zoome(f) { zoomeUm(f, mitte.x, mitte.y); tip.hidden = true; }
  const svgPunkt = (e) => {
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };

  let zug = null;
  let gezogen = false;
  svg.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    zug = { id: e.pointerId, start: svgPunkt(e), sx: e.clientX, sy: e.clientY, x: kamera.x, y: kamera.y };
    gezogen = false;
  });
  svg.addEventListener('pointermove', (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    // Taste wurde irgendwo losgelassen, ohne dass pointerup hier ankam → Ziehen beenden
    if (e.pointerType === 'mouse' && e.buttons === 0) { ende(e); return; }
    if (!gezogen && Math.hypot(e.clientX - zug.sx, e.clientY - zug.sy) < 5) return;
    if (!gezogen) { gezogen = true; svg.setPointerCapture(e.pointerId); box.classList.add('zieht'); tip.hidden = true; }
    const p = svgPunkt(e);
    // svgPunkt rechnet Bildschirm → viewBox (unabhängig von der Welt-Verschiebung), daher stabil
    kamera.x = zug.x + (p.x - zug.start.x);
    kamera.y = zug.y + (p.y - zug.start.y);
    setze();
  });
  const ende = (e) => {
    if (!zug || e.pointerId !== zug.id) return;
    zug = null;
    box.classList.remove('zieht');
    if (gezogen) setTimeout(() => { gezogen = false; }, 0);
  };
  svg.addEventListener('pointerup', ende);
  svg.addEventListener('pointercancel', ende);
  // Nach dem Ziehen keinen Klick auf ein Ziel auslösen
  svg.addEventListener('click', (e) => { if (gezogen) { e.stopPropagation(); e.preventDefault(); } }, true);
  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    tip.hidden = true;
    const p = svgPunkt(e);
    zoomeUm(e.deltaY < 0 ? 1.12 : 0.89, p.x, p.y);
  }, { passive: false });
  setze();
  return el('div', { class: 'mm-huelle' }, box,
    el('div', { class: 'mm-fuss' },
      el('p', { class: 'mm-hilfe' }, 'Ziehen zum Verschieben · Mausrad zum Zoomen · Klick öffnet Ziel oder Lebensbereich'),
      el('div', { class: 'mm-hg-wahl', role: 'radiogroup', 'aria-label': 'Hintergrund der Mindmap' },
        el('small', { class: 'leise' }, 'Hintergrund'),
        MM_HINTERGRUENDE.map((h) => el('button', {
          type: 'button', role: 'radio', class: `mm-hg-knopf mmhg-${h.key}${h === hg ? ' aktiv' : ''}`,
          style: h.klein ? `background: url("${h.klein}") center / cover no-repeat, #0d111a` : null,
          'aria-checked': String(h === hg), title: h.name, 'aria-label': h.name,
          onclick: () => { speicher('journey.hintergrund', h.key); renderZielbereich(); },
        })))));
}

function setzeTip(tip, ziel, inhalt) {
  const box = ziel.closest('.mm-box');
  if (!box) return;
  const r = ziel.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  tip.replaceChildren(...inhalt.filter(Boolean));
  tip.hidden = false;
  const x = r.left + r.width / 2 - b.left;
  tip.style.left = `${Math.min(Math.max(x, 110), b.width - 110)}px`;
  tip.style.top = `${r.top - b.top - 10}px`;
}

/** Hover: welche Fähigkeiten das Ziel levelt (mit aktueller Stärke) */
function zeigeTip(tip, knoten, z, s) {
  const je = zustand.journey?.staerke.je ?? {};
  setzeTip(tip, knoten.querySelector('.mm-kern'), [
    el('b', {}, z.name),
    el('span', { class: 'mm-tip-level' }, s.level ? `Level ${s.level} · ${s.aktuell.de}` : 'Noch nicht gestartet'),
    s.naechstes ? el('span', { class: 'leise' }, `${prozent(s.fortschritt)} bis ${s.naechstes.de}`) : null,
    z.faehigkeiten?.length
      ? el('span', { class: 'mm-tip-skills' }, el('small', { class: 'leise' }, 'Levelt:'), z.faehigkeiten.map((k) => el('span', { class: 'mm-tip-skill' },
        html(symbol(k)), faehigkeit(k)?.name ?? k, el('small', { class: 'leise' }, ` ${ganz(je[k]?.wert ?? 0)}`))))
      : el('span', { class: 'leise' }, 'Noch keine Fähigkeiten – über ✎ zuordnen.'),
    el('small', { class: 'leise' }, 'Klick öffnet das Ziel'),
  ]);
}

/** Hover über einen Lebensbereich: seine Ziele mit Level */
function zeigeBereichTip(tip, knoten, b, kinder, j) {
  setzeTip(tip, knoten.querySelector('.mm-bereich-kreis'), [
    el('b', {}, b.name),
    el('span', { class: 'mm-tip-level' }, kinder.length ? `${kinder.length} ${kinder.length === 1 ? 'Ziel' : 'Ziele'} · Gesamtlevel ${kinder.reduce((x, z) => x + j.status.get(z.id).level, 0)}` : 'Noch keine Ziele'),
    kinder.length ? el('span', { class: 'mm-tip-skills' }, kinder.map((z) => el('span', { class: 'mm-tip-skill' },
      html(symbol(zielSymbol(z))), z.name, el('small', { class: 'leise' }, ` Lv ${j.status.get(z.id).level}`)))) : null,
    el('small', { class: 'leise' }, 'Klick öffnet den Lebensbereich'),
  ]);
}

// ---------- Panel des ausgewählten Ziels ----------
function auswahlPanel(z, s) {
  if (!z || !s) return null;
  const naechstes = s.naechstes;
  return el('div', { class: 'journey-panel', style: `--farbe:${farbeVon(z)}` },
    el('div', { class: 'journey-panel-kopf' },
      el('div', {},
        el('p', { class: 'ueberzeile' }, `LEVEL ${s.level} · ${zielBeschreibungKurz(z)}`),
        el('h3', {}, z.name),
        el('p', { class: 'panel-level' }, s.aktuell ? s.aktuell.de : 'Noch nicht gestartet')),
      emblem(zielSymbol(z), { farbe: farbeVon(z), klasse: 'panel-hex' })),
    el('div', { class: 'level-balken', role: 'progressbar', 'aria-valuenow': Math.round(s.fortschritt * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 },
      el('i', { style: `width:${s.fortschritt * 100}%` })),
    el('p', { class: 'leise klein-text' }, naechstes
      ? (s.level ? `${prozent(s.fortschritt)} bis zum nächsten Level · ${naechstes.de} (noch ${wochenText(s.fehlendeWochen)})`
        : 'Trag deine erste Aktivität ein – dann zündet der Funke.')
      : 'Höchstes Level erreicht – Die Essenz.'),
    z.faehigkeiten?.length ? el('p', { class: 'panel-skills' },
      z.faehigkeiten.map((k, i) => el('span', { class: 'skill-chip', title: i === 0 ? 'Haupt-Fähigkeit' : 'Neben-Fähigkeit' },
        html(symbol(k)), faehigkeit(k)?.name ?? k,
        s.punkteJe[k] ? el('small', { class: 'leise' }, ` ${s.punkteJe[k]} EP`) : null)))
      : el('p', { class: 'leise klein-text' }, 'Noch keine Fähigkeiten zugeordnet – über „Bearbeiten“ auswählen.'),
    el('div', { class: 'panel-knoepfe' },
      el('button', { type: 'button', onclick: () => oeffneZielSeite(z.id) }, 'Ziel öffnen'),
      el('button', { type: 'button', class: 'leise-btn', onclick: () => ereignis('dl:ziel-eintragen', z.id) }, '+ Eintragen'),
      el('button', { type: 'button', class: 'leise-btn', onclick: () => ereignis('dl:ziel-bearbeiten', z.id) }, 'Bearbeiten')));
}

// ---------- Charakter (mit Namen, Klasse und Top-Abzeichen) ----------
function charakterKarte(j) {
  const c = j.charakter;
  const ziele = gewohnheiten();
  const level = ziele.reduce((s, z) => s + j.status.get(z.id).level, 0);
  const erreicht = [...j.abzeichenStand.values()].filter((x) => x.da).length;
  const kl = c.aktuell;
  const je = j.staerke.je;
  const name = nutzerName();
  const schritte = [[1, 'Beginn'], [7, 'Erste Spuren'], [14, 'Stärken'], [ENTHUELLUNG_TAGE, 'Enthüllung']];
  return el('section', { class: 'journey-karte character' },
    el('div', { class: 'character-kopf' },
      el('div', {},
        el('p', { class: 'ueberzeile' }, 'Charakter'),
        el('h2', { class: 'character-name' }, name || 'Dein Charakter')),
      el('div', { class: 'character-level' }, el('b', {}, String(level)), el('span', {}, 'Charakterlevel'))),
    name ? null : nameFrage(),
    kl
      ? el('div', { class: 'klasse-block', style: `--hex:${kl.farbe}` },
        el('button', { type: 'button', class: 'klasse-emblem', title: 'Mehr über deine Klasse', onclick: () => zeigeKlasse(kl) },
          emblemBild(emblemName.klasse(kl.key), { klasse: 'klasse-bild', alt: kl.name })),
        el('div', {},
          el('p', { class: 'ueberzeile' }, 'Klasse'),
          el('h3', { class: 'klasse-name' }, kl.name),
          el('p', { class: 'klasse-motto' }, kl.motto ?? kl.text),
          kl.skills ? el('ul', { class: 'staerken' }, kl.skills.map((k) => el('li', {},
            el('span', {}, faehigkeit(k).name),
            el('span', { class: 'skill-balken' }, el('i', { style: `width:${je[k].wert}%` })),
            el('b', {}, ganz(je[k].wert))))) : null,
          el('p', { class: 'leise klein-text klasse-weiter' }, html(symbol('schloss')), 'Spezialisierung ab Woche 12')))
      : el('div', { class: 'entdeckung' },
        el('p', { class: 'ueberzeile' }, 'Entdeckungsphase'),
        el('ol', { class: 'entdeckung-schritte' }, schritte.map(([t, name]) => el('li', { class: c.tage >= t ? 'fertig' : '' },
          el('i', {}, c.tage >= t ? '✓' : t === ENTHUELLUNG_TAGE ? '?' : ''), el('b', {}, `Tag ${t}`), el('span', {}, name)))),
        el('div', { class: 'level-balken' }, el('i', { style: `width:${Math.min(1, c.tage / ENTHUELLUNG_TAGE) * 100}%` })),
        el('p', { class: 'leise klein-text' }, !c.aktivitaeten
          ? 'Mit deiner ersten Aktivität beginnt Planit, deine Charakterklasse zu entdecken.'
          : c.fehlendeTage
            ? `Deine Charakterklasse entsteht · noch ${c.fehlendeTage} ${c.fehlendeTage === 1 ? 'Tag' : 'Tage'} bis zur Enthüllung`
            : `Fast so weit · noch ${c.fehlendeAktivitaeten} ${c.fehlendeAktivitaeten === 1 ? 'Aktivität' : 'Aktivitäten'} bis zur Enthüllung`),
        spurHinweis(c)),
    topAbzeichen(j),
    el('div', { class: 'kacheln drei' },
      el('div', { class: 'kachel' }, el('b', {}, String(ziele.length)), el('span', {}, 'Aktive Ziele')),
      el('div', { class: 'kachel', title: 'Erfahrungspunkte sammeln sich für immer – anders als die Stärke' },
        el('b', {}, j.skills.summe.toLocaleString('de-DE')), el('span', {}, 'Erfahrung (EP)')),
      el('div', { class: 'kachel' }, el('b', {}, `${erreicht}/${ABZEICHEN.length}`), el('span', {}, 'Abzeichen'))));
}

/** Ab Tag 7: erste Spuren der Klasse, ab Tag 14: vorläufige Tendenz */
function spurHinweis(c) {
  const sp = c.spur;
  if (!sp) {
    return c.aktivitaeten && c.tage < 7
      ? el('p', { class: 'leise klein-text' }, `Erste Spuren deiner Klasse zeigen sich an Tag 7 – noch ${7 - c.tage} ${7 - c.tage === 1 ? 'Tag' : 'Tage'}.`)
      : null;
  }
  return el('div', { class: 'spur', style: `--hex:${sp.tendenz.farbe}` },
    sp.stufe === 14 ? emblem(sp.tendenz.sym, { farbe: sp.tendenz.farbe, klasse: 'klein' }) : el('span', { class: 'hex klein unbekannt' }, el('span', {}, '?')),
    el('div', {},
      el('p', { class: 'ueberzeile' }, sp.stufe === 14 ? 'Vorläufige Tendenz' : 'Erste Spuren'),
      sp.stufe === 14
        ? el('p', {}, el('b', {}, sp.tendenz.name), el('span', { class: 'leise' }, ' – kann sich bis zur Enthüllung noch ändern.'))
        : el('p', {}, 'Deine Reise deutet auf ', el('b', {}, sp.themen[0].thema), sp.themen[1] ? [' und ', el('b', {}, sp.themen[1].thema)] : '', ' hin.')));
}

/** Name fehlt noch: kurz fragen (wird in den Einstellungen gespeichert) */
function nameFrage() {
  const eingabe = el('input', { type: 'text', maxlength: 30, placeholder: 'Vorname', autocomplete: 'given-name', 'aria-label': 'Dein Name', required: true });
  return el('form', {
    class: 'name-frage',
    onsubmit: async (e) => {
      e.preventDefault();
      const anzeigename = eingabe.value.trim();
      if (!anzeigename) return;
      try {
        const gespeichert = await api.speichereEinstellungen({ anzeigename });
        zustand.einstellungen = { ...(zustand.einstellungen ?? {}), ...gespeichert };
        renderZielbereich();
      } catch (err) { fehler(err, 'Name speichern fehlgeschlagen (wurde SQL 11 ausgeführt?)'); }
    },
  }, el('label', {}, 'Wie sollen wir dich nennen?'), el('span', { class: 'name-zeile' }, eingabe, el('button', { type: 'submit', class: 'primaer klein' }, 'OK')));
}

/** Die seltensten freigeschalteten Abzeichen */
function topAbzeichen(j) {
  const am = new Map(j.abzeichen.map((a) => [a.schluessel, String(a.erreicht_am ?? '')]));
  const top = ABZEICHEN.filter((a) => j.abzeichenStand.get(a.key)?.da)
    .sort((a, b) => b.rang - a.rang || (am.get(b.key) ?? '').localeCompare(am.get(a.key) ?? ''))
    .slice(0, 3);
  return el('div', { class: 'top-abzeichen' },
    el('p', { class: 'ueberzeile' }, 'Top-Abzeichen'),
    top.length
      ? el('ul', {}, top.map((a) => el('li', {},
        el('button', { type: 'button', class: 'top-abz', title: a.text, onclick: () => zeigeAbzeichen(a) },
          kernEmblem(emblemName.abzeichen(a), { h: 40 }), el('span', {}, a.name)))))
      : el('p', { class: 'leise klein-text' }, 'Deine seltensten Abzeichen erscheinen hier.'));
}

// ---------- Fähigkeiten: Stärke 0–100, Rang, grüner Zuwachs der letzten Aktivität, Abbau nach Pause ----------
function faehigkeitenKarte(j) {
  const je = j.staerke.je;
  const zuletzt = j.letzte?.staerke ?? {};
  const liste = [...FAEHIGKEITEN].sort((a, b) => je[b.key].wert - je[a.key].wert || je[b.key].ep - je[a.key].ep);
  return el('section', { class: 'journey-karte skills' },
    el('h2', {}, 'Fähigkeiten'),
    j.letzte && staerkeText(zuletzt)
      ? el('p', { class: 'skills-zuletzt' }, 'Zuletzt: ', el('b', {}, j.letzte.z.name),
        j.letzte.e.dauer_min ? ` · ${j.letzte.e.dauer_min} min` : '', ' ', el('span', { class: 'wachstum' }, staerkeText(zuletzt)))
      : el('p', { class: 'leise klein-text' }, 'Jede Aktivität stärkt die Fähigkeiten ihres Ziels – je länger, desto mehr.'),
    el('ul', { class: 'skill-liste' }, liste.map((f) => {
      const s = je[f.key];
      const d = Math.min(s.wert, zuletzt[f.key] || 0);
      const rang = s.ep ? rangName(s.wert) : 'Unentdeckt';
      return el('li', {
        class: `klickbar${s.ep ? '' : ' ohne-punkte'}`, tabindex: '0', role: 'button',
        onclick: () => zeigeFaehigkeit(f),
        onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); zeigeFaehigkeit(f); } },
        title: `${f.name}: Stärke ${ganz(s.wert)} von 100 · ${rang}${s.best > s.wert + 0.5 ? ` · Bestwert ${ganz(s.best)}` : ''} · ${s.ep} EP\n${f.beispiele}`,
      },
        emblem(f.key, { klasse: `mini stufe-${skillStufe(s.wert)}` }),
        el('span', { class: 'skill-name' }, f.name,
          el('small', { class: `skill-rang${s.bautAb ? ' abbau' : ''}` }, s.bautAb ? `ruht seit ${s.ruhtTage} Tagen` : rang)),
        el('span', { class: 'skill-balken mit-best' },
          el('i', { style: `width:${s.wert - d}%` }),
          d ? el('i', { class: 'zuwachs', style: `width:${d}%` }) : null,
          s.best > s.wert + 0.5 ? el('b', { class: 'bestmarke', style: `left:${s.best}%`, title: `Bestwert ${ganz(s.best)}` }) : null),
        el('span', { class: 'skill-wert' }, ganz(s.wert), d >= 0.05 ? el('small', { class: 'wachstum' }, ` +${zahl(d)}`) : null));
    })),
    el('details', { class: 'skills-regeln' },
      el('summary', {}, 'Wie funktioniert die Stärke?'),
      el('ul', {},
        el('li', {}, 'Stärke geht von 0 bis 100. Jede Aktivität bringt dich ein Stück näher an 100 – am Anfang schnell, später langsamer.'),
        el('li', {}, 'Etwa 100 Aktivitäten à 40 Minuten im Jahr bringen eine Fähigkeit auf rund 95 (Legende).'),
        el('li', {}, `Nach ${SCHONFRIST_TAGE} Tagen ohne die Fähigkeit baut sie langsam ab (4 % pro Woche) – aber nie unter die Hälfte deines Bestwerts.`),
        el('li', {}, 'Comeback: Liegst du unter deinem Bestwert, wächst die Stärke doppelt so schnell.'),
        el('li', {}, 'Erfahrungspunkte (EP) zählen alles, was du je gemacht hast – sie gehen nie verloren.'))));
}

// ---------- Die drei Bäume: Fähigkeiten + Abzeichen als Skilltree, darunter die Chronik ----------
function baeumeKarte(j) {
  const aktiv = gewaehlterBaum(j);
  const klick = (k) => {
    if (k.art === 'kopf') zeigeFaehigkeit(faehigkeit(k.skill));
    else if (k.art === 'abzeichen-rang' || k.art === 'zweig') zeigeAbzeichen(k.abzeichen);
    else if (k.art === 'rang') zeigeRang(faehigkeit(k.skill), k.rang);
  };
  return el('section', { class: 'journey-karte baeume' },
    el('div', { class: 'karte-kopf' },
      el('div', {}, el('h2', {}, 'Deine Bäume'),
        el('p', { class: 'leise klein-text' }, 'Jede Fähigkeit ist ein Ast: Ränge bauen von oben nach unten aufeinander auf, Bronze, Silber und Gold sind ihre Abzeichen. Seitlich wachsen Zweige mit weiteren Abzeichen.'))),
    el('div', { class: 'baum-tabs', role: 'tablist' }, BAEUME.map((b) => {
      const z = baumZaehler(b, j);
      return el('button', {
        type: 'button', role: 'tab', class: `baum-tab${b === aktiv ? ' aktiv' : ''}`, style: `--baum:${b.farbe}`,
        'aria-selected': String(b === aktiv), onclick: () => { waehleBaum(b.key); renderZielbereich(); },
      }, el('span', { class: 'hex mini' }, html(symbol(b.sym))),
        el('span', { class: 'baum-tab-text' }, el('b', {}, b.name), el('small', {}, b.untertitel)),
        el('span', { class: 'baum-tab-zahl' }, `${z.da}/${z.alle}`));
    })),
    baumAnsicht(aktiv, j, { beiKlick: klick }),
    el('p', { class: 'tb-legende leise klein-text' },
      el('span', { class: 'tb-leg baut' }), 'baut darauf auf ',
      el('span', { class: 'tb-leg thema' }), 'gehört thematisch dazu ',
      el('span', { class: 'tb-leg bereit' }), 'als Nächstes erreichbar ',
      el('span', { class: 'tb-leg schloss' }, html(symbol('schloss'))), 'Emblem noch verborgen'),
    baumNahrung(aktiv, j.ziele ?? []),
    chronik(j));
}

/** Chronik: wann du womit aufgestiegen bist */
function chronik(j) {
  const ev = [];
  for (const f of FAEHIGKEITEN) {
    for (const r of j.staerke.je[f.key].raenge) {
      if (r.nr > 1) ev.push({ datum: r.datum, emb: emblemName.rang(r.nr), text: `${f.name} erreicht ${RAENGE[r.nr - 1].name}`, sub: `durch ${r.ziel}` });
    }
  }
  for (const z of gewohnheiten()) {
    for (const [nr, d] of Object.entries(j.status.get(z.id).levelAm)) {
      ev.push({ datum: d, emb: emblemName.level(Number(nr)), text: `${z.name}: Level ${nr} · ${LEVEL[nr - 1].de}` });
    }
  }
  for (const a of j.abzeichen) {
    const zeit = new Date(a.erreicht_am ?? a.erstellt_am ?? NaN);
    if (Number.isNaN(zeit.getTime())) continue;
    const datum = iso(zeit);
    const def = ABZEICHEN.find((x) => x.key === a.schluessel);
    const k = a.schluessel.startsWith('klasse:') ? klasse(a.schluessel.slice(7)) : null;
    if (def) ev.push({ datum, emb: emblemName.abzeichen(def), text: `Abzeichen: ${def.name}`, sub: def.text });
    else if (k) ev.push({ datum, emb: emblemName.klasse(k.key), text: `Klasse entdeckt: ${k.name}` });
  }
  if (!ev.length) return null;
  ev.sort((a, b) => b.datum.localeCompare(a.datum));
  const zeile = (e) => el('li', {},
    el('time', { datetime: e.datum }, kurzIso(e.datum)),
    kernEmblem(e.emb, { h: 26 }),
    el('span', {}, el('b', {}, e.text), e.sub ? el('small', { class: 'leise' }, ` · ${e.sub}`) : null));
  return el('div', { class: 'chronik' },
    el('h3', { class: 'abschnitt' }, 'Chronik'),
    el('ol', {}, ev.slice(0, 8).map(zeile)),
    ev.length > 8 ? el('details', {}, el('summary', {}, `Ältere Einträge (${ev.length - 8})`), el('ol', {}, ev.slice(8, 80).map(zeile))) : null);
}

// ---------- Nächste Meilensteine: was fehlt bis zum nächsten Abzeichen ----------
function meilensteine(j) {
  const eigeneSkills = new Set(gewohnheiten().flatMap((z) => z.faehigkeiten || []));
  const kandidaten = ABZEICHEN.map((a) => ({ a, s: j.abzeichenStand.get(a.key) }))
    .filter(({ a, s }) => !s.da && (!a.skill || eigeneSkills.has(a.skill)) && (!a.einheit || a.einheit !== 'km' || s.ist > 0))
    // pro Reihe (z. B. Strecke, eine Fähigkeit) nur die nächste Stufe
    .filter(({ a }, i, xs) => !xs.slice(0, i).some((x) => reihe(x.a) === reihe(a)))
    .sort((x, y) => y.s.anteil - x.s.anteil)
    .slice(0, 4);
  if (!kandidaten.length) return null;
  return el('section', { class: 'journey-karte meilensteine' },
    el('h2', {}, 'Nächste Meilensteine'),
    el('ul', { class: 'meilenstein-liste' }, kandidaten.map(({ a, s }) => el('li', {},
      emblem(a.sym, { gesperrt: true }),
      el('div', {},
        el('b', {}, a.text),
        el('span', { class: 'skill-balken' }, el('i', { style: `width:${s.anteil * 100}%` })),
        el('small', { class: 'leise' }, `${zahl(s.ist)} von ${zahl(s.soll)}${a.einheit ? ` ${a.einheit}` : ''}`))))));
}
const reihe = (a) => a.skill ? `skill-${a.skill}` : a.einheit === 'km' ? 'km' : a.einheit === 'h' ? 'h'
  : ['on-fire', 'steady-soul', 'deep-roots'].includes(a.key) ? 'wochen' : ['full-circle', 'timeless'].includes(a.key) ? 'jahre' : a.key;

// ---------- Charakterbuch: alle entdeckten und noch unbekannten Klassen ----------
function charakterbuch(j) {
  const c = j.charakter;
  const alle = [...KLASSEN, ...HYBRIDE];
  const gefunden = alle.filter((k) => c.entdeckt.has(k.key)).length;
  const kachel = (k) => {
    const da = c.entdeckt.has(k.key);
    const istHybrid = !KLASSEN.includes(k);
    const aktuell = c.aktuell?.key === k.key;
    const embleme = emblemBild(emblemName.klasse(k.key), { klasse: 'buch-bild' });
    const knopf = (...inhalt) => el('button', { type: 'button', class: 'abz-knopf', onclick: () => zeigeKlasse(k) }, ...inhalt);
    if (!da) {
      return el('li', { class: 'gesperrt', title: istHybrid ? k.hinweis : k.thema },
        knopf(el('span', { class: 'hex mittel unbekannt' }, el('span', {}, '?')),
          el('b', {}, istHybrid ? 'Geheime Klasse' : k.name),
          el('small', {}, istHybrid ? `„${k.hinweis}“` : 'Noch nicht entdeckt')));
    }
    return el('li', { class: `entdeckt${aktuell ? ' aktuell' : ''}`, style: `--hex:${k.farbe ?? klasse(k.paar[0]).farbe}`, title: k.text },
      knopf(embleme,
        el('b', {}, k.name),
        el('small', {}, aktuell ? 'Deine Klasse' : istHybrid ? 'Seltene Klasse' : 'Entdeckt')));
  };
  return el('section', { class: 'journey-karte charakterbuch' },
    el('div', { class: 'karte-kopf' },
      el('div', {}, el('h2', {}, 'Charakterbuch'), el('p', { class: 'leise klein-text' }, 'Jede Reise erzählt eine andere Geschichte.')),
      el('b', { class: 'buch-zahl' }, `${gefunden}/${alle.length}`)),
    el('div', { class: 'level-balken' }, el('i', { style: `width:${(gefunden / alle.length) * 100}%` })),
    el('ul', { class: 'buch-raster' }, alle.map(kachel)),
    el('p', { class: 'leise klein-text' }, `Deine erste Klasse wird nach ${ENTHUELLUNG_TAGE} Tagen enthüllt. Sie kann sich verändern – entdeckte Klassen bleiben hier für immer.`));
}

// ---------------------------------------------------------------------
// Detail-Fenster: Abzeichen und Klassen anklicken → Text dazu
// ---------------------------------------------------------------------
let dlgDetail = null;
function zeigeDetail({ emblemEl, ueber, titel, unter, inhalt, farbe }) {
  if (!dlgDetail) {
    dlgDetail = el('dialog', { class: 'dlg-klein dlg-detail', onclick: (e) => { if (e.target === dlgDetail) dlgDetail.close(); } });
    document.body.append(dlgDetail);
  }
  if (farbe) dlgDetail.style.setProperty('--hex', farbe); else dlgDetail.style.removeProperty('--hex');
  dlgDetail.replaceChildren(el('div', { class: 'detail' },
    emblemEl,
    el('p', { class: 'ueberzeile' }, ueber),
    el('h2', {}, titel),
    unter ? el('p', { class: 'detail-unter' }, unter) : null,
    ...inhalt.filter(Boolean),
    el('div', { class: 'dialog-knoepfe' }, el('span', { class: 'platz' }),
      el('button', { type: 'button', class: 'primaer', onclick: () => dlgDetail.close() }, 'Schließen'))));
  dlgDetail.showModal();
}
const textBlock = (t) => (t ? [
  t.beschreibung ? el('p', { class: 'detail-text' }, t.beschreibung) : null,
  t.zitat ? el('blockquote', { class: 'detail-zitat' }, `„${t.zitat}“`) : null,
] : []);

export function zeigeAbzeichen(a) {
  const j = zustand.journey;
  const s = j.abzeichenStand.get(a.key);
  const am = j.abzeichen.find((x) => x.schluessel === a.key)?.erreicht_am;
  zeigeDetail({
    emblemEl: s.da ? buehnenEmblem(emblemName.abzeichen(a), { design: designOrdner() })
      : emblem(a.sym, { gesperrt: true, klasse: 'gross abz' }),
    ueber: `${s.da ? 'Abzeichen' : 'Noch gesperrt'} · ${a.skill ? `Baum ${baumVon(a.skill)?.name}` : a.gruppe}`,
    titel: a.name,
    unter: a.text,
    inhalt: [
      ...textBlock(text(`abzeichen:${a.key}`)),
      s.da ? seltenheitsPlakette(emblemName.abzeichen(a)) : null,
      s.da
        ? el('p', { class: 'leise klein-text' }, am ? `Freigeschaltet am ${langDatum(am)}` : 'Freigeschaltet')
        : el('div', { class: 'detail-fortschritt' },
          el('span', { class: 'skill-balken' }, el('i', { style: `width:${s.anteil * 100}%` })),
          el('p', { class: 'leise klein-text' }, `${zahl(s.ist)} von ${zahl(s.soll)}${a.einheit ? ` ${a.einheit}` : ''} – noch ${zahl(Math.max(0, s.soll - s.ist))}`)),
    ],
  });
}

export function zeigeKlasse(k) {
  const c = zustand.journey.charakter;
  const je = zustand.journey.staerke.je;
  const hybrid = !KLASSEN.includes(k);
  const da = c.entdeckt.has(k.key) || c.aktuell?.key === k.key;
  const farbe = k.farbe ?? klasse(k.paar?.[0])?.farbe;
  const geheim = hybrid && !da;
  zeigeDetail({
    farbe: da ? farbe : null,
    emblemEl: geheim ? el('span', { class: 'hex gross unbekannt' }, el('span', {}, '?'))
      : da ? buehnenEmblem(emblemName.klasse(k.key), { design: designOrdner() })
        : emblem(k.sym, { klasse: 'gross' }),
    ueber: c.aktuell?.key === k.key ? 'Deine Klasse' : hybrid ? (da ? 'Seltene Klasse · entdeckt' : 'Geheime Klasse') : (da ? 'Charakterklasse · entdeckt' : 'Charakterklasse · noch nicht entdeckt'),
    titel: geheim ? 'Geheime Klasse' : k.name,
    unter: geheim ? `„${k.hinweis}“` : (k.thema ?? k.text),
    inhalt: geheim ? [el('p', { class: 'leise klein-text' }, 'Seltene Klassen entstehen aus einer besonderen Mischung deiner Stärken.')] : [
      ...textBlock(text(`klasse:${k.key}`)),
      da ? seltenheitsPlakette(emblemName.klasse(k.key)) : null,
      k.thema ? el('p', { class: 'detail-text' }, k.text) : null,
      k.motto ? el('blockquote', { class: 'detail-zitat' }, `„${k.motto}“`) : null,
      k.skills ? el('ul', { class: 'staerken' }, k.skills.map((s) => el('li', {},
        el('span', {}, faehigkeit(s).name), el('span', { class: 'skill-balken' }, el('i', { style: `width:${je[s].wert}%` })), el('b', {}, ganz(je[s].wert))))) : null,
      k.paar ? el('p', { class: 'leise klein-text' }, `Verbindet ${k.paar.map((p) => klasse(p).name).join(' und ')}.`) : null,
    ],
  });
}

/** Fähigkeit: Text, aktuelle Stärke und wann welcher Rang durch welches Ziel erreicht wurde */
export function zeigeFaehigkeit(f) {
  const s = zustand.journey.staerke.je[f.key];
  const baum = baumVon(f.key);
  zeigeDetail({
    farbe: baum?.farbe,
    emblemEl: s.best >= 1 ? emblemBild(emblemName.faehigkeit(f.key), { klasse: 'detail-emblem' }) : emblem(f.key, { gesperrt: true, klasse: 'gross' }),
    ueber: `Fähigkeit · Baum ${baum?.name ?? ''}`,
    titel: f.name,
    unter: f.beispiele,
    inhalt: [
      ...textBlock(text(`faehigkeit:${f.key}`)),
      waechstDurch(f),
      el('div', { class: 'kacheln drei detail-kacheln' },
        el('div', { class: 'kachel' }, el('b', {}, ganz(s.wert)), el('span', {}, 'Stärke')),
        el('div', { class: 'kachel' }, el('b', {}, s.ep ? rangName(s.wert) : '–'), el('span', {}, 'Rang')),
        el('div', { class: 'kachel' }, el('b', {}, String(s.ep)), el('span', {}, 'Erfahrung (EP)'))),
      s.raenge.length ? el('ol', { class: 'detail-raenge' }, s.raenge.map((r) => el('li', {},
        el('b', {}, RAENGE[r.nr - 1].name), el('span', { class: 'leise' }, ` · ${kurzIso(r.datum)} durch ${r.ziel}`))))
        : el('p', { class: 'leise klein-text' }, 'Noch nicht begonnen – ordne die Fähigkeit einem Ziel zu.'),
    ],
  });
}

/** „Wächst durch“: eigene Ziele, die diese Fähigkeit trainieren, sonst typische Aktivitäten */
function waechstDurch(f) {
  const { eigene, typisch } = astNahrung(f.key, zustand.journey.ziele ?? []);
  return el('div', { class: 'waechst-durch' },
    el('small', { class: 'leise' }, 'Wächst durch'),
    eigene.length
      ? eigene.map(({ z, haupt }) => el('span', { class: `nahrung-chip ${haupt ? 'haupt' : 'neben'}`, title: haupt ? 'Haupt-Fähigkeit: volle Punkte' : 'Neben-Fähigkeit: halbe Punkte' }, z.name, haupt ? null : el('small', {}, ' ½')))
      : typisch.map((t) => el('span', { class: 'nahrung-chip vorschlag' }, t)));
}

/** Rang einer Fähigkeit (Anfänger … Legende) */
export function zeigeRang(f, nr) {
  const r = RAENGE[nr - 1];
  const s = zustand.journey.staerke.je[f.key];
  const da = s.raenge.find((x) => x.nr === nr);
  zeigeDetail({
    farbe: baumVon(f.key)?.farbe,
    emblemEl: da || s.best >= r.ab ? buehnenEmblem(emblemName.rang(nr), { design: designOrdner() }) : emblem(f.key, { gesperrt: true, klasse: 'gross' }),
    ueber: `${f.name} · Rang ${nr} von ${RAENGE.length}`,
    titel: r.name,
    unter: `ab Stärke ${r.ab}`,
    inhalt: [
      ...textBlock(text(`rang:${nr}`)),
      da || s.best >= r.ab ? seltenheitsPlakette(emblemName.rang(nr)) : null,
      da ? el('p', { class: 'leise klein-text' }, `Erreicht am ${langDatum(ausIso(da.datum))} durch ${da.ziel}`)
        : el('div', { class: 'detail-fortschritt' },
          el('span', { class: 'skill-balken' }, el('i', { style: `width:${Math.min(1, s.best / r.ab) * 100}%` })),
          el('p', { class: 'leise klein-text' }, `Bestwert ${ganz(s.best)} von ${r.ab}`)),
    ],
  });
}

/** Level eines Ziels (Der Funke … Die Essenz) */
function zeigeLevel(l, z, s) {
  const da = l.nr <= s.level;
  const am = s.levelAm?.[l.nr];
  zeigeDetail({
    farbe: farbeVon(z),
    emblemEl: da ? buehnenEmblem(emblemName.level(l.nr), { design: designOrdner() }) : emblem(l.sym, { gesperrt: true, klasse: 'gross' }),
    ueber: `${z.name} · Level ${l.nr}`,
    titel: l.de,
    unter: l.text,
    inhalt: [
      ...textBlock(text(`level:${l.nr}`)),
      da ? seltenheitsPlakette(emblemName.level(l.nr)) : null,
      el('p', { class: 'leise klein-text' }, da ? (am ? `Erreicht am ${langDatum(ausIso(am))}` : 'Erreicht') : `Bedingung: ${l.bedingung}`),
    ],
  });
}

// ---------------------------------------------------------------------
// Ziel-Seite und Lebensbereich-Seite (gleiche Vollbild-Ansicht, mit Zurück-Verlauf)
// ---------------------------------------------------------------------
const seite = $('#zielseite');
let seitenZiel = null; // { art: 'ziel' | 'bereich', id }
const stapel = [];
export const zielSeiteOffen = () => !seite.hidden;

export const oeffneZielSeite = (id) => oeffneSeite({ art: 'ziel', id });
export const oeffneBereichSeite = (id) => oeffneSeite({ art: 'bereich', id });

async function oeffneSeite(ziel) {
  try { if (!zustand.journey) await ladeJourney(); } catch (e) { fehler(e, 'Laden fehlgeschlagen'); return; }
  if (!seite.hidden && seitenZiel && (seitenZiel.art !== ziel.art || seitenZiel.id !== ziel.id)) stapel.push(seitenZiel);
  if (seite.hidden) stapel.length = 0;
  seitenZiel = ziel;
  seite.hidden = false;
  document.body.classList.add('fokus-aktiv');
  renderZielSeite();
  seite.scrollTop = 0;
}

/** Zurück: erst zur vorherigen Seite (z. B. vom Ziel zum Lebensbereich), sonst schließen */
export function schliesseZielSeite(ganz = false) {
  if (!ganz && stapel.length) {
    seitenZiel = stapel.pop();
    renderZielSeite();
    return;
  }
  stapel.length = 0;
  seite.hidden = true;
  seitenZiel = null;
  if ($('#fokus').hidden && $('#meeting').hidden) document.body.classList.remove('fokus-aktiv');
}

export function renderZielSeite() {
  if (seite.hidden || !seitenZiel) return;
  const j = zustand.journey;
  const z = j?.ziele.find((x) => x.id === seitenZiel.id);
  if (!z) { schliesseZielSeite(true); return; }
  $('#zs-bearbeiten').title = z.art === 'thema' ? 'Lebensbereich bearbeiten' : 'Ziel bearbeiten';
  $('#zs-bearbeiten').setAttribute('aria-label', $('#zs-bearbeiten').title);
  if (z.art === 'thema') { renderBereichSeite(z); return; }
  const s = j.status.get(z.id);
  const bereich = j.ziele.find((x) => x.id === z.eltern_id);
  const farbe = farbeVon(z);
  seite.style.setProperty('--farbe', farbe);

  $('#zs-inhalt').replaceChildren(...[
    el('div', { class: 'zs-meta' },
      bereich ? el('button', { type: 'button', class: 'chip chip-knopf', title: 'Lebensbereich öffnen', onclick: () => oeffneBereichSeite(bereich.id) },
        html(symbol(bereichSymbol(bereich))), bereich.name) : null,
      el('span', { class: 'chip' }, zielBeschreibungKurz(z))),
    el('h1', {}, z.name),
    z.beschreibung ? el('p', { class: 'zs-warum' }, `„${z.beschreibung}“`) : null,

    el('div', { class: 'zs-level' },
      // links das Ziel-Emblem (Symbol des Ziels, Pracht nach Level), rechts das Level-Emblem
      el('div', { class: 'zs-embleme' },
        el('figure', { class: 'zs-ziel-emblem', title: `${z.name} – dein Ziel-Emblem` },
          einzelEmblem({ sym: zielSymbol(z), farbe, stufe: prachtZiel(s.level), px: 170 })),
        s.level ? el('button', { type: 'button', class: 'zs-emblem-knopf', title: 'Mehr über dieses Level', onclick: () => zeigeLevel(s.aktuell, z, s) },
          emblemBild(emblemName.level(s.level), { klasse: 'zs-emblem', alt: s.aktuell.de })) : null),
      el('p', { class: 'ueberzeile' }, s.level ? `Level ${s.level}` : 'Noch nicht gestartet'),
      el('h2', {}, s.aktuell ? s.aktuell.de : 'Der erste Schritt fehlt noch'),
      el('p', { class: 'leise' }, s.aktuell ? s.aktuell.text : 'Trag deine erste Aktivität ein – dann zündet der Funke.'),
      el('div', { class: 'level-balken breit' }, el('i', { style: `width:${s.fortschritt * 100}%` })),
      el('p', { class: 'leise klein-text' }, s.naechstes
        ? `${prozent(s.fortschritt)} bis ${s.naechstes.de} · ${s.level ? `noch ${wochenText(s.fehlendeWochen)}` : s.naechstes.bedingung}`
        : 'Höchstes Level erreicht.')),

    z.flexibel ? flexHinweis(z, s) : null,

    el('div', { class: 'kacheln' },
      el('div', { class: 'kachel' }, el('b', {}, zahl(s.erfolgreicheWochen)), el('span', {}, 'Erfolgreiche Wochen')),
      el('div', { class: 'kachel' }, el('b', {}, String(s.aktivitaeten)), el('span', {}, 'Aktivitäten')),
      el('div', { class: 'kachel' }, el('b', {}, s.dauerMin ? dauerKurz(s.dauerMin * 60000) : '–'), el('span', {}, 'Zeit investiert')),
      el('div', { class: 'kachel', title: 'Erfahrungspunkte gehen nie verloren' }, el('b', {}, String(s.punkte)), el('span', {}, 'Erfahrung (EP)'))),

    el('section', { class: 'zs-block' },
      el('h3', { class: 'abschnitt' }, 'Deine Level'),
      el('ol', { class: 'level-pfad' }, LEVEL.map((l) => el('li', {
        class: l.nr < s.level ? 'erreicht' : l.nr === s.level ? 'aktuell' : l.nr === s.level + 1 ? 'offen naechstes' : 'offen',
      }, el('button', {
        type: 'button', class: 'pfad-knopf', onclick: () => zeigeLevel(l, z, s),
        title: l.nr <= s.level ? `Level ${l.nr} · ${l.de}` : `Gesperrt · ${l.bedingung}`,
      }, kernEmblem(emblemName.level(l.nr), { h: 44, zu: l.nr > s.level }), el('span', {}, String(l.nr)))))),
      s.naechstes ? el('p', { class: 'pfad-naechstes' },
        html(symbol('schloss')),
        el('span', {}, `Level ${s.naechstes.nr} · ${s.naechstes.de} – ${s.naechstes.bedingung}`,
          s.level ? el('span', { class: 'leise' }, ` · noch ${wochenText(s.fehlendeWochen)}`) : null)) : null),

    el('section', { class: 'zs-block' },
      el('h3', { class: 'abschnitt' }, 'Zielerfüllung pro Woche'),
      wochenDiagramm(s, farbe)),

    el('section', { class: 'zs-block' },
      el('h3', { class: 'abschnitt' }, 'Fähigkeiten dieses Ziels'),
      z.faehigkeiten?.length
        ? el('p', { class: 'panel-skills' }, z.faehigkeiten.map((k, i) => el('span', { class: 'skill-chip', title: i === 0 ? 'Haupt-Fähigkeit' : 'Neben-Fähigkeit' },
          html(symbol(k)), faehigkeit(k)?.name ?? k, el('small', { class: 'leise' }, ` ${s.punkteJe[k] || 0} EP`))))
        : el('p', { class: 'leise' }, 'Noch keine Fähigkeiten – über ✎ oben rechts zuordnen. Punkte gibt es ab dann für jede Aktivität.')),

    el('section', { class: 'zs-block' },
      el('div', { class: 'zs-block-kopf' },
        el('h3', { class: 'abschnitt' }, 'Verlauf'),
        el('button', { type: 'button', class: 'primaer klein', onclick: () => ereignis('dl:ziel-eintragen', z.id) }, '+ Eintragen')),
      s.eigene.length
        ? el('ul', { class: 'zs-verlauf' }, [...s.eigene].reverse().slice(0, 20).map((e) => el('li', {},
          el('span', { class: 'zs-datum' }, `${WOCHENTAGE_KURZ[wochentagNr(ausIso(e.datum)) - 1]} ${kurzDatum(ausIso(e.datum))}`),
          el('span', {}, [e.dauer_min ? `${e.dauer_min} min` : '1×', e.wert ? `${zahl(e.wert)} ${z.einheit ?? ''}` : ''].filter(Boolean).join(' · ')),
          el('span', { class: 'zs-notiz' }, el('span', { class: 'wachstum' }, staerkeText(j.staerke.zuwachs.get(e.id))), e.notiz ? el('span', { class: 'leise' }, ` · ${e.notiz}`) : null),
          el('button', {
            type: 'button', class: 'icon leise-btn', 'aria-label': 'Eintrag löschen',
            onclick: async () => {
              if (!confirm('Diesen Eintrag löschen?')) return;
              try { await api.loescheZielEintrag(e.id); await ladeJourney(); renderZielSeite(); render(); } catch (err) { fehler(err, 'Löschen fehlgeschlagen'); }
            },
          }, '×'))))
        : el('p', { class: 'leise' }, 'Noch keine Aktivitäten.')),
  ].filter(Boolean));
}

/** „Noch unentschlossen“: Erklärung bzw. nach 3 Wochen ein Vorschlag für einen festen Wert */
function flexHinweis(z, s) {
  const v = s.vorschlag;
  return el('section', { class: 'zs-block flex-hinweis' },
    el('h3', { class: 'abschnitt' }, 'Noch unentschlossen'),
    v
      ? [
        el('p', {}, `In den letzten ${v.wochen} Wochen warst du im Schnitt ${zahl(v.schnitt)}× pro Woche aktiv.`),
        el('button', {
          type: 'button', class: 'primaer klein',
          onclick: async () => {
            try {
              const neu = await api.aendereZiel(z.id, { flexibel: false, art: 'anzahl', zeitraum: 'woche', zielwert: v.wert });
              for (const liste of [zustand.ziele, zustand.journey.ziele]) { const x = liste.find((y) => y.id === z.id); if (x) Object.assign(x, neu); }
              await ladeJourney();
              renderZielSeite();
              render();
              toast(`${z.name}: ab jetzt ${v.wert}× pro Woche`);
            } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); }
          },
        }, `Als Ziel übernehmen: ${v.wert}× pro Woche`),
      ]
      : el('p', { class: 'leise' }, 'Jede Woche mit mindestens einer Aktivität zählt. Nach drei Wochen schlagen wir dir einen festen Wert vor – passend zu dem, was du wirklich machst.'));
}

// ---------- Lebensbereich-Seite ----------
function renderBereichSeite(b) {
  const j = zustand.journey;
  const zs = gewohnheiten().filter((z) => z.eltern_id === b.id);
  const st = zs.map((z) => j.status.get(z.id));
  const farbe = farbeVon(b);
  seite.style.setProperty('--farbe', farbe);
  const eintraege = zs.flatMap((z) => j.status.get(z.id).eigene.map((e) => ({ e, z }))).sort((x, y) => y.e.datum.localeCompare(x.e.datum));
  const epJe = {};
  for (const s of st) for (const [k, p] of Object.entries(s.punkteJe)) epJe[k] = (epJe[k] || 0) + p;
  // Ø Zielerfüllung je Woche über alle Ziele, die in der Woche schon liefen
  const wochen = new Map();
  for (const s of st) for (const v of s.verlauf) { if (!wochen.has(v.montag)) wochen.set(v.montag, []); wochen.get(v.montag).push(v.anteil); }
  const verlauf = [...wochen.entries()].sort((x, y) => x[0].localeCompare(y[0])).map(([montag, a]) => ({ montag, anteil: a.reduce((x, y) => x + y, 0) / a.length }));
  const vorlagen = vorlagenFuerBereich(b).filter((v) => !zs.some((z) => z.name.toLowerCase() === v.name.toLowerCase()));
  const gesamtLevel = st.reduce((x, s) => x + s.level, 0);

  $('#zs-inhalt').replaceChildren(...[
    el('div', { class: 'zs-meta' }, el('span', { class: 'chip' }, 'Lebensbereich')),
    el('div', { class: 'zs-level bs-kopf' },
      einzelEmblem({ sym: bereichSymbol(b), farbe, stufe: prachtBereich(gesamtLevel), px: 170 }),
      el('h1', {}, b.name),
      text(`bereich:${bereichVorlage(b.name)?.name}`) ? el('p', { class: 'bs-text' }, text(`bereich:${bereichVorlage(b.name).name}`).beschreibung) : null,
      el('p', { class: 'leise' }, zs.length ? `${zs.length} ${zs.length === 1 ? 'Ziel' : 'Ziele'} · Gesamtlevel ${gesamtLevel}` : 'Noch keine Ziele in diesem Lebensbereich.')),
    el('div', { class: 'kacheln' },
      el('div', { class: 'kachel' }, el('b', {}, String(zs.length)), el('span', {}, 'Ziele')),
      el('div', { class: 'kachel' }, el('b', {}, String(eintraege.length)), el('span', {}, 'Aktivitäten')),
      el('div', { class: 'kachel' }, el('b', {}, (() => { const m = st.reduce((x, s) => x + s.dauerMin, 0); return m ? dauerKurz(m * 60000) : '–'; })()), el('span', {}, 'Zeit investiert')),
      el('div', { class: 'kachel' }, el('b', {}, String(st.reduce((x, s) => x + s.punkte, 0))), el('span', {}, 'Erfahrung (EP)'))),
    el('section', { class: 'zs-block' },
      el('div', { class: 'zs-block-kopf' },
        el('h3', { class: 'abschnitt' }, 'Ziele in diesem Lebensbereich'),
        el('button', { type: 'button', class: 'primaer klein', onclick: () => ereignis('dl:ziel-neu', { bereich: b.id }) }, '+ Ziel')),
      zs.length
        ? el('ul', { class: 'bs-ziele' }, zs.map((z, i) => {
          const s = st[i];
          return el('li', {}, el('button', { type: 'button', class: 'bs-ziel', style: `--farbe:${farbeVon(z)}`, onclick: () => oeffneZielSeite(z.id) },
            emblem(zielSymbol(z), { farbe: farbeVon(z), klasse: 'klein' }),
            el('span', { class: 'bs-ziel-text' },
              el('b', {}, z.name),
              el('small', { class: 'leise' }, `Level ${s.level}${s.aktuell ? ` · ${s.aktuell.de}` : ''} · ${zielBeschreibungKurz(z)}`),
              el('span', { class: 'level-balken' }, el('i', { style: `width:${s.fortschritt * 100}%` }))),
            el('span', { class: 'bs-ziel-woche', title: 'Diese Woche' }, prozent(s.dieseWoche))));
        }))
        : el('p', { class: 'leise' }, 'Lege ein konkretes Ziel an – etwas, das du regelmäßig tun willst.'),
      vorlagen.length ? el('div', { class: 'bs-vorschlaege' },
        el('small', { class: 'leise' }, 'Passende Ziele:'),
        vorlagen.slice(0, 8).map((v) => el('button', { type: 'button', class: 'chip-knopf', onclick: () => ereignis('dl:ziel-neu', { bereich: b.id, name: v.name }) },
          html(symbol(v.sym)), v.name))) : null),
    Object.keys(epJe).length ? el('section', { class: 'zs-block' },
      el('h3', { class: 'abschnitt' }, 'Fähigkeiten aus diesem Lebensbereich'),
      el('p', { class: 'panel-skills' }, Object.entries(epJe).sort((x, y) => y[1] - x[1]).map(([k, p]) => el('span', { class: 'skill-chip' },
        html(symbol(k)), faehigkeit(k)?.name ?? k, el('small', { class: 'leise' }, ` ${p} EP`))))) : null,
    zs.length ? el('section', { class: 'zs-block' },
      el('h3', { class: 'abschnitt' }, 'Ø Zielerfüllung pro Woche'),
      wochenDiagramm({ verlauf }, farbe)) : null,
    eintraege.length ? el('section', { class: 'zs-block' },
      el('h3', { class: 'abschnitt' }, 'Letzte Aktivitäten'),
      el('ul', { class: 'zs-verlauf' }, eintraege.slice(0, 15).map(({ e, z }) => el('li', {},
        el('span', { class: 'zs-datum' }, `${WOCHENTAGE_KURZ[wochentagNr(ausIso(e.datum)) - 1]} ${kurzDatum(ausIso(e.datum))}`),
        el('span', {}, el('b', {}, z.name), ` · ${[e.dauer_min ? `${e.dauer_min} min` : '1×', e.wert ? `${zahl(e.wert)} ${z.einheit ?? ''}` : ''].filter(Boolean).join(' · ')}`),
        el('span', { class: 'zs-notiz' }, el('span', { class: 'wachstum' }, staerkeText(j.staerke.zuwachs.get(e.id)))),
        el('span', {}))))) : null,
  ].filter(Boolean));
}

// ---------- Balkendiagramm: Zielerfüllung der letzten 12 Wochen ----------
function wochenDiagramm(s, farbe) {
  const wochen = s.verlauf.slice(-12);
  if (!wochen.length) return el('p', { class: 'leise' }, 'Sobald du aktiv bist, erscheint hier dein Wochenverlauf.');
  const B = 760; const H = 180; const L = 44; const U = 24; const O = 10;
  const spalte = (B - L) / 12;
  const balken = Math.min(24, spalte - 8);
  const y = (v) => O + (H - O - U) * (1 - v);
  const tip = el('div', { class: 'chart-tip', hidden: true });
  const svg = svgEl('svg', { class: 'chart', viewBox: `0 0 ${B} ${H}`, role: 'img', 'aria-label': 'Zielerfüllung pro Woche in Prozent' },
    [0, 0.5, 1].map((v) => svgEl('g', {},
      svgEl('line', { x1: L, x2: B, y1: y(v), y2: y(v), class: v === 1 ? 'chart-ziel' : 'chart-gitter' }),
      svgEl('text', { x: L - 6, y: y(v) + 4, 'text-anchor': 'end', class: 'chart-achse' }, `${v * 100}%`))),
    wochen.map((w, i) => {
      const x = L + spalte * (12 - wochen.length + i) + (spalte - balken) / 2;
      const h = Math.max(w.anteil > 0 ? 3 : 0, (H - O - U) * w.anteil);
      const top = y(w.anteil);
      const r = Math.min(4, h);
      const d = h ? `M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + balken - r} Q${x + balken},${top} ${x + balken},${top + r} V${y(0)} Z` : '';
      const kw = kalenderwoche(ausIso(w.montag));
      return svgEl('g', {
        class: 'chart-spalte',
        onmouseenter: () => {
          tip.hidden = false;
          tip.textContent = `KW ${kw} · ${prozent(w.anteil)}`;
          const r2 = svg.getBoundingClientRect();
          tip.style.left = `${((x + balken / 2) / B) * r2.width}px`;
          tip.style.top = `${(top / H) * r2.height - 8}px`;
        },
        onmouseleave: () => { tip.hidden = true; },
      },
        svgEl('rect', { x: L + spalte * (12 - wochen.length + i), y: O, width: spalte, height: H - O - U, class: 'chart-treffer' }),
        d ? svgEl('path', { d, fill: farbe }) : null,
        svgEl('text', { x: x + balken / 2, y: H - 6, 'text-anchor': 'middle', class: 'chart-achse' }, `KW${kw}`));
    }),
    svgEl('line', { x1: L, x2: B, y1: y(0), y2: y(0), class: 'chart-basis' }));
  return el('div', { class: 'chart-box' },
    el('div', { class: 'chart-wrap' }, svg, tip),
    el('details', { class: 'chart-tabelle' },
      el('summary', {}, 'Als Tabelle'),
      el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Woche'), el('th', {}, 'Zielerfüllung'))),
        el('tbody', {}, wochen.map((w) => el('tr', {}, el('td', {}, `KW ${kalenderwoche(ausIso(w.montag))}`), el('td', {}, prozent(w.anteil))))))));
}

$('#zs-zurueck').addEventListener('click', () => schliesseZielSeite());
$('#zs-bearbeiten').addEventListener('click', () => {
  if (!seitenZiel) return;
  ereignis(seitenZiel.art === 'bereich' ? 'dl:bereich-bearbeiten' : 'dl:ziel-bearbeiten', seitenZiel.id);
});

// ---------------------------------------------------------------------
// Besondere Momente: Level-up, Klassen-Enthüllung, Abzeichen – nacheinander
// ---------------------------------------------------------------------
const lu = $('#levelup');
const warteschlange = [];
let zeigt = false;
let prueft = false;

/** Alte Einträge (vor dem Update) bekommen einmalig feste Punkte – danach zählen nur echte Aktivitäten */
async function punkteFestschreiben(j) {
  const zielVon = new Map(j.ziele.map((z) => [z.id, z]));
  const offen = j.eintraege.filter((e) => e.punkte == null && zielVon.get(e.ziel_id)?.faehigkeiten?.length).slice(0, 150);
  for (const e of offen) {
    const p = punkteFuerEintrag(zielVon.get(e.ziel_id), e);
    try { await api.aendereZielEintrag(e.id, { punkte: p }); e.punkte = p; } catch { return; } // Spalte fehlt noch (SQL 10) – später erneut
  }
}

/** Nach Einträgen und beim Start: neue Level, Klassen und Abzeichen feiern */
export async function pruefeFortschritt() {
  if (prueft) return;
  prueft = true;
  try {
    let j;
    try { j = await ladeJourney(); } catch { return; }
    await punkteFestschreiben(j);
    for (const z of gewohnheiten()) {
      const s = j.status.get(z.id);
      if (s.level > (z.level_gefeiert || 0) && s.level >= 1) warteschlange.push({ art: 'level', z, s });
    }
    const schon = new Set(j.abzeichen.map((a) => a.schluessel));
    const sp = j.charakter.spur;
    if (sp && !schon.has(`spur:${sp.stufe}`)) {
      try {
        j.abzeichen.push(await api.neuesAbzeichen(`spur:${sp.stufe}`));
        warteschlange.push({ art: 'spur', spur: sp, c: j.charakter });
      } catch { /* doppelt o. ä. */ }
    }
    for (const k of j.charakter.neu) {
      try {
        j.abzeichen.push(await api.neuesAbzeichen(`klasse:${k.key}`));
        warteschlange.push({ art: 'klasse', k, c: j.charakter });
      } catch { /* doppelt o. ä. */ }
    }
    const neu = [];
    for (const a of ABZEICHEN) {
      if (!j.abzeichenStand.get(a.key)?.rechnerisch || schon.has(a.key)) continue;
      try { j.abzeichen.push(await api.neuesAbzeichen(a.key)); neu.push(a); } catch { /* doppelt o. ä. – nicht schlimm */ }
    }
    if (neu.length) warteschlange.push({ art: 'abzeichen', liste: neu });
    await ladeJourney().catch(() => {});
    zeigeNaechstes();
    if (!$('#ansicht-ziele').hidden) renderZielbereich();
    renderZielSeite();
  } finally { prueft = false; }
}

/** Kopf einer Freischaltkarte: Banner, Bühnen-Emblem, Überschrift, Titel, Untertitel */
function karteKopf({ emb, banner, ueber, titel, untertitel, alt }) {
  return [
    el('p', { class: 'lu-banner' }, el('span', { 'aria-hidden': 'true' }, '✦'), banner, el('span', { 'aria-hidden': 'true' }, '✦')),
    buehnenEmblem(emb, { design: 'dark', alt: alt ?? titel }),
    el('p', { class: 'lu-ueber' }, ueber),
    el('h2', { class: 'lu-titel' }, titel),
    untertitel ? el('p', { class: 'lu-untertitel' }, untertitel) : null,
    el('div', { class: 'lu-trenner', 'aria-hidden': 'true' }, el('span', {}, '✦')),
  ];
}
/** Infokasten: kleines Emblem + Text (Beschreibung aus der CSV) */
const karteInfo = (emb, inhalt) => (inhalt ? el('div', { class: 'lu-info' }, kernEmblem(emb, { h: 40 }), el('p', {}, inhalt)) : null);
/** Fortschritt in Rauten, z. B. Level 6 von 10 */
const karteStufen = (nr, von, label) => el('div', { class: 'lu-stufen', 'aria-label': `${label} ${nr} von ${von}` },
  el('span', {}, label), el('span', { class: 'lu-rauten' }, Array.from({ length: von }, (_, i) => el('i', { class: i < nr ? 'an' : '' }))), el('b', {}, `${nr} / ${von}`));

function zeigeNaechstes() {
  if (zeigt) return;
  const x = warteschlange.shift();
  if (!x) return;
  zeigt = true;
  const karte = $('#lu-karte');
  const knopf = $('#lu-weiter');
  delete lu.dataset.ziel;
  lu.dataset.art = x.art;
  knopf.textContent = 'Meine Reise fortsetzen';
  let emb;
  if (x.art === 'level') {
    const l = x.s.aktuell;
    emb = emblemName.level(l.nr);
    const punkte = Object.entries(x.s.punkteJe).filter(([, p]) => p > 0);
    const je = zustand.journey?.staerke.je ?? {};
    const t = text(`level:${l.nr}`);
    karte.replaceChildren(...[
      ...karteKopf({ emb, banner: 'NEUER MEILENSTEIN', ueber: `LEVEL ${l.nr} ERREICHT`, titel: l.de, untertitel: l.text }),
      t?.beschreibung ? el('p', { class: 'lu-text' }, t.beschreibung) : null,
      karteInfo(emb, t?.zitat ? `„${t.zitat}“` : null),
      karteStufen(l.nr, LEVEL.length, 'Ziellevel'),
      seltenheitsPlakette(emb),
      el('p', { class: 'lu-ziel' }, `${x.z.name} · ${l.nr === 1 ? 'erste Aktivität'
        : `${zahl(x.s.erfolgreicheWochen)} erfolgreiche ${x.s.erfolgreicheWochen === 1 ? 'Woche' : 'Wochen'}`}`),
      punkte.length ? el('div', { class: 'lu-punkte' }, punkte.map(([k]) => el('div', {},
        el('b', {}, ganz(je[k]?.wert ?? 0)), el('span', {}, `${faehigkeit(k)?.name ?? k} · ${rangName(je[k]?.wert ?? 0)}`)))) : null,
    ].filter(Boolean));
    lu.dataset.ziel = x.z.id;
    lu.dataset.level = String(x.s.level);
  } else if (x.art === 'spur') {
    const sp = x.spur;
    const k = sp.tendenz;
    emb = emblemName.entdeckung(sp.stufe);
    knopf.textContent = 'Weiter entdecken';
    karte.replaceChildren(...[
      ...karteKopf({
        emb, banner: 'DEINE REISE NIMMT GESTALT AN',
        ueber: sp.stufe === 14 ? `TAG ${x.c.tage} · DEINE STÄRKEN ZEIGEN SICH` : `TAG ${x.c.tage} · ERSTE SPUREN`,
        titel: sp.stufe === 14 ? k.name : 'Deine Reise nimmt Gestalt an',
        untertitel: sp.stufe === 14 ? `Vorläufige Tendenz: ${k.thema}` : `Erste Muster: ${sp.themen.map((t) => t.thema).join(' und ')}`,
      }),
      el('p', { class: 'lu-text' }, sp.stufe === 14 ? 'Bis zur Enthüllung kann sich noch alles ändern.' : 'Noch ist nichts festgelegt – deine Gewohnheiten schreiben die Geschichte.'),
      karteStufen(sp.stufe === 14 ? 2 : 1, 3, 'Entdeckung'),
      el('p', { class: 'lu-fuss' }, x.c.fehlendeTage
        ? `Noch ${x.c.fehlendeTage} ${x.c.fehlendeTage === 1 ? 'Tag' : 'Tage'} bis deine Charakterklasse enthüllt wird.`
        : 'Deine Charakterklasse wird bald enthüllt.'),
    ]);
  } else if (x.art === 'klasse') {
    const k = x.k;
    const hybrid = !KLASSEN.includes(k);
    emb = emblemName.klasse(k.key);
    const skills = k.skills ?? (k.paar ? [...new Set(k.paar.flatMap((p) => klasse(p).skills))].slice(0, 3) : []);
    const je = zustand.journey?.staerke.je ?? {};
    const t = text(`klasse:${k.key}`);
    knopf.textContent = 'Meinen Charakter annehmen';
    karte.replaceChildren(...[
      ...karteKopf({
        emb, banner: 'DEINE REISE HAT SICH ENTFALTET', ueber: hybrid ? 'SELTENE KLASSE ENTDECKT' : 'CHARAKTERKLASSE FREIGESCHALTET',
        titel: k.name, untertitel: k.motto ?? k.text,
      }),
      el('p', { class: 'lu-text' }, t?.beschreibung ?? (hybrid ? k.text
        : `In den vergangenen ${x.c.tage} Tagen hast du gezeigt, dass deine größten Stärken in ${skills.map((s) => faehigkeit(s).name).join(', ').replace(/, ([^,]*)$/, ' und $1')} liegen.`)),
      karteInfo(emb, t?.zitat ? `„${t.zitat}“` : null),
      skills.length ? el('div', { class: 'lu-staerken' },
        el('p', { class: 'lu-ueber' }, 'DEINE KERNSTÄRKEN'),
        skills.map((s) => el('div', { class: 'lu-staerke' }, el('span', {}, faehigkeit(s).name), el('b', {}, ganz(je[s]?.wert ?? 0)),
          el('i', {}, el('i', { style: `width:${je[s]?.wert ?? 0}%` }))))) : null,
      seltenheitsPlakette(emb),
      el('div', { class: 'lu-kacheln' },
        el('div', {}, el('b', {}, String(x.c.tage)), el('span', {}, 'Tage Entwicklung')),
        el('div', {}, el('b', {}, String(zustand.journey?.skills.summe ?? 0)), el('span', {}, 'Erfahrungspunkte'))),
      el('p', { class: 'lu-fuss' }, 'Das ist nicht, wer du sein musst. Das ist, wer du wirst.'),
    ].filter(Boolean));
  } else {
    const liste = x.liste;
    // bei mehreren: das seltenste Abzeichen steht auf der Bühne
    const top = [...liste].sort((a, b) => emblemInfo(emblemName.abzeichen(b)).stufe - emblemInfo(emblemName.abzeichen(a)).stufe)[0];
    emb = emblemName.abzeichen(top);
    const t = text(`abzeichen:${top.key}`);
    karte.replaceChildren(...(liste.length === 1
      ? [
        ...karteKopf({ emb, banner: 'DEINE REISE WÄCHST', ueber: 'ABZEICHEN FREIGESCHALTET', titel: top.name, untertitel: top.text }),
        t?.beschreibung ? el('p', { class: 'lu-text' }, t.beschreibung) : null,
        karteInfo(emb, t?.zitat ? `„${t.zitat}“` : null),
        seltenheitsPlakette(emb),
      ]
      : [
        ...karteKopf({ emb, banner: 'DEINE REISE WÄCHST', ueber: `${liste.length} NEUE ABZEICHEN`, titel: 'Neue Abzeichen', untertitel: `Darunter: ${top.name}` }),
        el('ul', { class: 'lu-abzeichen' }, liste.slice(0, 9).map((a) => el('li', {},
          kernEmblem(emblemName.abzeichen(a), { h: 52 }), el('b', {}, a.name), el('small', {}, a.text)))),
        liste.length > 9 ? el('p', { class: 'lu-text' }, `… und ${liste.length - 9} weitere`) : null,
      ]).filter(Boolean));
  }
  const info = emblemInfo(emb);
  lu.style.setProperty('--kf', info.farbe ?? '#c8b07a');
  lu.dataset.selten = String(info.seltenheit.stufe);
  lu.hidden = false;
  requestAnimationFrame(() => lu.classList.add('sichtbar'));
  knopf.focus();
}

$('#lu-weiter').addEventListener('click', async () => {
  lu.classList.remove('sichtbar');
  const id = lu.dataset.ziel;
  const level = Number(lu.dataset.level);
  setTimeout(() => { lu.hidden = true; zeigt = false; zeigeNaechstes(); }, 250);
  if (id) {
    const z = zustand.journey?.ziele.find((x) => x.id === id);
    if (z) z.level_gefeiert = level;
    const z2 = zustand.ziele.find((x) => x.id === id);
    if (z2) z2.level_gefeiert = level;
    try { await api.aendereZiel(id, { level_gefeiert: level }); } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); }
  }
});
export const levelupOffen = () => !lu.hidden;
