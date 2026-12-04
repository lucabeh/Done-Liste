// Zielbereich „Meine Reise“: Mindmap (Ich → Lebensbereiche → Ziele), Ziellevel, Fähigkeiten,
// Abzeichen, Charakterklasse, Charakterbuch, Ziel-Seite und die besonderen Momente (Level-up, Enthüllung).
import * as api from './api.js';
import { zustand, $, el, fehler, render, speicher } from './zustand.js';
import { WOCHENTAGE_KURZ, ausIso, wochentagNr, kurzDatum, kalenderwoche, dauerKurz } from './datum.js';
import {
  LEVEL, FAEHIGKEITEN, ABZEICHEN, KLASSEN, HYBRIDE, SYMBOL, faehigkeit, symbol, istGewohnheit, klasse,
  zielStatus, skillPunkte, abzeichenStand, charakterStand, letzteAktivitaet, punkteFuerEintrag, eintragPunkte,
  skillStufe, SKILL_STUFEN, zielSymbol, farbeFuer, punkteText, ENTHUELLUNG_TAGE,
} from './journey.js';

const NS = 'http://www.w3.org/2000/svg';
const zahl = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const prozent = (x) => `${Math.round(x * 100)} %`;
const wochenText = (n) => `${zahl(n)} ${n === 1 ? 'Woche' : 'Wochen'}`;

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
  j.letzte = letzteAktivitaet(j.ziele, j.eintraege);
  zustand.journey = j;
  return j;
}

const bereiche = () => (zustand.journey?.ziele ?? []).filter((z) => z.art === 'thema');
const gewohnheiten = () => (zustand.journey?.ziele ?? []).filter(istGewohnheit);

/** Farbe eines Ziels = Farbe seines Lebensbereichs (passend zu Hell/Dunkel) */
export const farbeVon = (z) => farbeFuer(z, zustand.journey?.ziele ?? zustand.ziele);

function zielBeschreibungKurz(z) {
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
        el('h1', {}, 'Meine Reise'),
        el('p', { class: 'leise' }, 'Alles, was dich weiterbringt.')),
      el('div', { class: 'journey-aktionen' },
        el('button', { type: 'button', class: 'leise-btn', onclick: () => ereignis('dl:bereich-neu') }, '+ Lebensbereich'),
        el('button', { type: 'button', class: 'primaer', onclick: () => ereignis('dl:ziel-neu') }, '+ Ziel'))),
    ziele.length || bereiche().length ? el('div', { class: 'journey-raster' },
      el('section', { class: 'journey-karte journey-map' },
        mindmap(j),
        ziele.length ? el('div', { class: 'journey-chips', role: 'tablist', 'aria-label': 'Ziel auswählen' }, ziele.map((z) => el('button', {
          type: 'button', role: 'tab', class: `journey-chip${z.id === auswahl ? ' aktiv' : ''}`, 'aria-selected': String(z.id === auswahl),
          style: `--farbe:${farbeVon(z)}`, onclick: () => waehle(z.id),
        }, html(symbol(zielSymbol(z))), z.name))) : null,
        auswahl ? auswahlPanel(ziele.find((z) => z.id === auswahl), j.status.get(auswahl)) : null),
      el('div', { class: 'journey-seite' }, charakterKarte(j), faehigkeitenKarte(j)))
      : leerZustand(),
    meilensteine(j),
    abzeichenKarte(j),
    charakterbuch(j),
    el('p', { class: 'journey-claim' }, el('span', {}, 'Plane nicht nur deine Tage.'), el('b', {}, 'Werde, wer du sein willst.')),
  ].filter(Boolean));
}

function waehle(id) {
  auswahl = id;
  speicher('journey.auswahl', id);
  renderZielbereich();
}

function leerZustand() {
  return el('section', { class: 'journey-karte journey-leer' },
    html(symbol('funke', 'gross')),
    el('h2', {}, 'Deine Reise beginnt mit einem Funken.'),
    el('p', { class: 'leise' }, 'Lege ein Ziel an, z. B. „Laufen 3× pro Woche“. Jede Woche, in der du es (auch teilweise) schaffst, bringt dich ein Stück weiter – vom Funken bis zur Essenz.'),
    el('button', { type: 'button', class: 'primaer', onclick: () => ereignis('dl:ziel-neu') }, 'Erstes Ziel anlegen'));
}

// ---------------------------------------------------------------------
// Mindmap: verschiebbar (ziehen), zoombar (+/− oder Strg + Mausrad)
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
  for (const w of wurzeln) {
    const p = pos.get(w.id);
    const farbe = farbeVon(w);
    if (w.art === 'thema') {
      kanten.push(kante({ x: 0, y: 0 }, p, farbe, 'innen'));
      const kinder = ziele.filter((z) => z.eltern_id === w.id);
      for (const k of kinder) kanten.push(kante(p, pos.get(k.id), farbe, 'aussen'));
      knoten.push(svgEl('g', { class: 'mm-bereich', transform: `translate(${p.x},${p.y})`, style: `--farbe:${farbe}` },
        svgEl('circle', { class: 'mm-bereich-glanz', r: 54 }),
        svgEl('circle', { class: 'mm-bereich-kreis', r: 44 }),
        svgEl('text', { class: 'mm-bereich-text', 'text-anchor': 'middle', dy: kinder.length ? 0 : 4 }, w.name),
        kinder.length ? svgEl('text', { class: 'mm-bereich-zahl', 'text-anchor': 'middle', dy: 16 }, `${kinder.length} ${kinder.length === 1 ? 'Ziel' : 'Ziele'}`) : null));
    } else {
      kanten.push(kante({ x: 0, y: 0 }, p, farbe, 'innen'));
    }
  }
  const tip = el('div', { class: 'mm-tip', hidden: true });
  for (const z of ziele) {
    const p = pos.get(z.id);
    const s = j.status.get(z.id);
    const farbe = farbeVon(z);
    const r = 22 + Math.min(10, s.level) * 1.5;
    const umfang = 2 * Math.PI * (r + 5);
    const symGroesse = r * 0.95;
    const knoten1 = svgEl('g', {
      class: `mm-ziel${z.id === auswahl ? ' gewaehlt' : ''}${s.level >= 5 ? ' leuchtet' : ''}`,
      transform: `translate(${p.x},${p.y})`, tabindex: 0, role: 'button', 'data-id': z.id,
      'aria-label': `${z.name}, Level ${s.level} – öffnen`, style: `--farbe:${farbe}`,
      onclick: () => oeffneZielSeite(z.id),
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); oeffneZielSeite(z.id); } },
      onmouseenter: (e) => zeigeTip(tip, e.currentTarget, z, s),
      onmouseleave: () => { tip.hidden = true; },
      onfocus: (e) => zeigeTip(tip, e.currentTarget, z, s),
      onblur: () => { tip.hidden = true; },
    },
      svgEl('circle', { class: 'mm-halo', r: r + 14 }),
      svgEl('circle', { class: 'mm-ring-spur', r: r + 5 }),
      svgEl('circle', {
        class: 'mm-ring', r: r + 5, transform: 'rotate(-90)',
        'stroke-dasharray': `${(umfang * s.fortschritt).toFixed(1)} ${umfang.toFixed(1)}`,
      }),
      svgEl('circle', { class: 'mm-kern', r }),
      svgEl('g', { class: 'mm-sym', transform: `translate(${-symGroesse / 2},${-symGroesse / 2}) scale(${symGroesse / 24})` }),
      svgEl('g', { class: 'mm-abzeichen', transform: `translate(${(r * 0.74).toFixed(1)},${(r * 0.74).toFixed(1)})` },
        svgEl('circle', { r: 10.5 }),
        svgEl('text', { class: 'mm-level', 'text-anchor': 'middle', dy: 4 }, String(s.level))),
      svgEl('text', { class: 'mm-name', 'text-anchor': 'middle', y: r + 26 }, z.name));
    knoten1.querySelector('.mm-sym').innerHTML = SYMBOL[zielSymbol(z)] ?? SYMBOL.funke;
    knoten.push(knoten1);
  }

  // Mitte: Ich – nach der Enthüllung mit dem Emblem der Charakterklasse
  const kl = j.charakter.aktuell;
  const ich = svgEl('g', { class: `mm-ich${kl ? ' mit-klasse' : ''}`, style: kl ? `--farbe:${kl.farbe}` : null },
    svgEl('circle', { class: 'mm-ich-glanz', r: 70 }),
    svgEl('circle', { class: 'mm-ich-kreis', r: 54 }),
    kl ? svgEl('path', { class: 'mm-ich-hex', d: 'M0,-34 L29,-17 L29,17 L0,34 L-29,17 L-29,-17 Z', transform: 'translate(0,-6) scale(.78)' }) : null,
    kl ? svgEl('g', { class: 'mm-sym mm-ich-sym', transform: 'translate(-12,-18)' }) : svgEl('circle', { class: 'mm-ich-figur', cy: -16, r: 9 }),
    kl ? null : svgEl('path', { class: 'mm-ich-figur', d: 'M-16,9 C-16,-3 16,-3 16,9 Z' }),
    svgEl('text', { 'text-anchor': 'middle', y: 30, class: 'mm-ich-text' }, kl ? kl.name.replace(/^(Der|Die|Das) /, '').toUpperCase() : 'MEIN ICH'));
  if (kl) ich.querySelector('.mm-ich-sym').innerHTML = SYMBOL[kl.sym];

  const welt = svgEl('g', { class: 'mm-welt' },
    svgEl('rect', { x: vb.x - 4000, y: vb.y - 4000, width: vb.w + 8000, height: vb.h + 8000, fill: 'url(#mm-raster)', class: 'mm-grund' }),
    svgEl('circle', { class: 'mm-bahn', r: R1 }),
    themen.length ? svgEl('circle', { class: 'mm-bahn', r: R2 }) : null,
    svgEl('g', {}, ...kanten), ich, ...knoten);

  const svg = svgEl('svg', {
    class: 'mindmap', viewBox: `${vb.x} ${vb.y} ${vb.w} ${vb.h}`, role: 'group',
    'aria-label': `Mindmap deiner Ziele: ${ziele.map((z) => `${z.name} Level ${j.status.get(z.id).level}`).join(', ')}`,
  },
    svgEl('defs', {},
      svgEl('pattern', { id: 'mm-raster', width: 26, height: 26, patternUnits: 'userSpaceOnUse' },
        svgEl('circle', { cx: 1.5, cy: 1.5, r: 1.1, class: 'mm-punkt' }))),
    welt);

  const box = el('div', { class: 'mm-box' }, svg, tip,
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
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const p = svgPunkt(e);
    zoomeUm(e.deltaY < 0 ? 1.12 : 0.89, p.x, p.y);
  }, { passive: false });
  setze();
  return el('div', { class: 'mm-huelle' }, box,
    el('p', { class: 'mm-hilfe' }, 'Ziehen zum Verschieben · Strg + Mausrad zum Zoomen · Hover zeigt die Fähigkeiten · Klick öffnet das Ziel'));
}

/** Hover: welche Fähigkeiten das Ziel levelt */
function zeigeTip(tip, knoten, z, s) {
  const box = knoten.closest('.mm-box');
  if (!box) return;
  const r = knoten.querySelector('.mm-kern').getBoundingClientRect();
  const b = box.getBoundingClientRect();
  const beispiel = punkteFuerEintrag(z, { dauer_min: 30 });
  tip.replaceChildren(...[
    el('b', {}, z.name),
    el('span', { class: 'mm-tip-level' }, s.level ? `Level ${s.level} · ${s.aktuell.de}` : 'Noch nicht gestartet'),
    s.naechstes ? el('span', { class: 'leise' }, `${prozent(s.fortschritt)} bis ${s.naechstes.de}`) : null,
    z.faehigkeiten?.length
      ? el('span', { class: 'mm-tip-skills' }, el('small', { class: 'leise' }, 'Levelt:'), z.faehigkeiten.map((k) => el('span', { class: 'mm-tip-skill' },
        html(symbol(k)), faehigkeit(k)?.name ?? k, el('small', { class: 'wachstum' }, ` +${beispiel[k]}`))))
      : el('span', { class: 'leise' }, 'Noch keine Fähigkeiten – über ✎ zuordnen.'),
    z.faehigkeiten?.length ? el('small', { class: 'leise' }, 'Punkte pro 30 Minuten · Klick öffnet das Ziel') : null,
  ].filter(Boolean));
  tip.hidden = false;
  const x = r.left + r.width / 2 - b.left;
  tip.style.left = `${Math.min(Math.max(x, 110), b.width - 110)}px`;
  tip.style.top = `${r.top - b.top - 10}px`;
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
        s.punkteJe[k] ? el('small', { class: 'wachstum' }, ` +${s.punkteJe[k]}`) : null)))
      : el('p', { class: 'leise klein-text' }, 'Noch keine Fähigkeiten zugeordnet – über „Bearbeiten“ auswählen.'),
    el('div', { class: 'panel-knoepfe' },
      el('button', { type: 'button', onclick: () => oeffneZielSeite(z.id) }, 'Ziel öffnen'),
      el('button', { type: 'button', class: 'leise-btn', onclick: () => ereignis('dl:ziel-eintragen', z.id) }, '+ Eintragen'),
      el('button', { type: 'button', class: 'leise-btn', onclick: () => ereignis('dl:ziel-bearbeiten', z.id) }, 'Bearbeiten')));
}

// ---------- Mein Charakter ----------
function charakterKarte(j) {
  const c = j.charakter;
  const ziele = gewohnheiten();
  const level = ziele.reduce((s, z) => s + j.status.get(z.id).level, 0);
  const erreicht = [...j.abzeichenStand.values()].filter((x) => x.da).length;
  const kl = c.aktuell;
  const schritte = [[1, 'Beginn'], [7, 'Erste Spuren'], [14, 'Stärken'], [ENTHUELLUNG_TAGE, 'Enthüllung']];
  return el('section', { class: 'journey-karte character' },
    el('div', { class: 'character-kopf' },
      el('h2', {}, 'Mein Charakter'),
      el('div', { class: 'character-level' }, el('b', {}, String(level)), el('span', {}, 'Charakterlevel'))),
    kl
      ? el('div', { class: 'klasse-block', style: `--hex:${kl.farbe}` },
        emblem(kl.sym, { farbe: kl.farbe, klasse: 'gross' }),
        el('div', {},
          el('p', { class: 'ueberzeile' }, 'Deine Klasse'),
          el('h3', { class: 'klasse-name' }, kl.name),
          el('p', { class: 'klasse-motto' }, kl.motto ?? kl.text),
          kl.skills ? el('ul', { class: 'staerken' }, kl.skills.map((k) => {
            const p = c.fenster.punkte[k] || 0;
            const max = Math.max(1, ...Object.values(c.fenster.punkte));
            return el('li', {}, el('span', {}, faehigkeit(k).name), el('span', { class: 'skill-balken' }, el('i', { style: `width:${(p / max) * 100}%` })), el('b', {}, String(p)));
          })) : null,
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
            : `Fast so weit · noch ${c.fehlendeAktivitaeten} ${c.fehlendeAktivitaeten === 1 ? 'Aktivität' : 'Aktivitäten'} bis zur Enthüllung`)),
    el('div', { class: 'kacheln drei' },
      el('div', { class: 'kachel' }, el('b', {}, String(ziele.length)), el('span', {}, 'Aktive Ziele')),
      el('div', { class: 'kachel' }, el('b', {}, j.skills.summe.toLocaleString('de-DE')), el('span', {}, 'Skillpunkte')),
      el('div', { class: 'kachel' }, el('b', {}, `${erreicht}/${ABZEICHEN.length}`), el('span', {}, 'Abzeichen'))));
}

// ---------- Fähigkeiten: Emblem mit Stufe, Balken, grüner Zuwachs der letzten Aktivität ----------
function faehigkeitenKarte(j) {
  const { punkte } = j.skills;
  const zuletzt = j.letzte?.punkte ?? {};
  const liste = [...FAEHIGKEITEN].sort((a, b) => punkte[b.key] - punkte[a.key]);
  const max = Math.max(1, ...Object.values(punkte));
  return el('section', { class: 'journey-karte skills' },
    el('h2', {}, 'Fähigkeiten'),
    j.letzte && Object.keys(zuletzt).length
      ? el('p', { class: 'skills-zuletzt' }, 'Zuletzt: ', el('b', {}, j.letzte.z.name),
        j.letzte.e.dauer_min ? ` · ${j.letzte.e.dauer_min} min` : '', ' ', el('span', { class: 'wachstum' }, punkteText(zuletzt)))
      : el('p', { class: 'leise klein-text' }, 'Jede Aktivität stärkt die Fähigkeiten ihres Ziels – je länger, desto mehr.'),
    el('ul', { class: 'skill-liste' }, liste.map((f) => {
      const p = punkte[f.key];
      const d = zuletzt[f.key] || 0;
      const stufe = skillStufe(p);
      const naechste = SKILL_STUFEN[stufe];
      return el('li', {
        class: p ? '' : 'ohne-punkte',
        title: `${f.name}: ${p} Punkte · Stufe ${stufe}${naechste ? ` · nächste Stufe bei ${naechste}` : ''}\n${f.beispiele}`,
      },
        emblem(f.key, { klasse: `mini stufe-${stufe}` }),
        el('span', { class: 'skill-name' }, f.name),
        el('span', { class: 'skill-balken' },
          el('i', { style: `width:${((p - d) / max) * 100}%` }),
          d ? el('i', { class: 'zuwachs', style: `width:${(d / max) * 100}%` }) : null),
        el('span', { class: 'skill-wert' }, String(p), d ? el('small', { class: 'wachstum' }, ` +${d}`) : null));
    })));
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

// ---------- Abzeichen: erreicht = Emblem, gesperrt = Schloss + was noch fehlt ----------
function abzeichenKachel(a, s, gespeichert) {
  const am = gespeichert.get(a.key);
  if (s.da) {
    return el('li', { class: `erreicht${a.stufe ? ` stufe-${a.stufe}` : ''}`, title: am ? `Freigeschaltet am ${kurzDatum(new Date(am))}` : a.text },
      emblem(a.sym, { klasse: `abz${a.stufe ? ` stufe-${a.stufe}` : ''}` }),
      el('b', {}, a.name),
      el('small', {}, a.text));
  }
  return el('li', { class: 'gesperrt', title: `Noch gesperrt · ${a.text}` },
    emblem(a.sym, { gesperrt: true, klasse: 'abz' }),
    el('b', {}, 'Gesperrt'),
    el('small', {}, a.text),
    el('span', { class: 'skill-balken klein' }, el('i', { style: `width:${s.anteil * 100}%` })),
    el('small', { class: 'leise' }, `${zahl(s.ist)} / ${zahl(s.soll)}`));
}

function abzeichenKarte(j) {
  const gespeichert = new Map(j.abzeichen.map((a) => [a.schluessel, a.erreicht_am]));
  const stand = j.abzeichenStand;
  const erreicht = [...stand.values()].filter((x) => x.da).length;
  const gruppen = ['Beständigkeit', 'Persönliche Entwicklung', 'Strecke & Zeit'];
  const { punkte } = j.skills;
  const eigeneSkills = new Set(gewohnheiten().flatMap((z) => z.faehigkeiten || []));
  const skillReihe = (f) => el('li', { class: 'abz-reihe' },
    el('span', { class: 'abz-reihe-name' }, html(symbol(f.key)), f.name, el('small', { class: 'leise' }, ` ${punkte[f.key]} Punkte`)),
    el('ul', { class: 'abzeichen-raster drei' }, ABZEICHEN.filter((a) => a.skill === f.key).map((a) => abzeichenKachel(a, stand.get(a.key), gespeichert))));
  const aktiv = FAEHIGKEITEN.filter((f) => eigeneSkills.has(f.key) || punkte[f.key] > 0).sort((a, b) => punkte[b.key] - punkte[a.key]);
  const weitere = FAEHIGKEITEN.filter((f) => !aktiv.includes(f));
  return el('section', { class: 'journey-karte abzeichen' },
    el('div', { class: 'karte-kopf' }, el('h2', {}, 'Abzeichen'), el('span', { class: 'leise' }, `${erreicht} von ${ABZEICHEN.length} freigeschaltet`)),
    gruppen.map((g) => el('div', { class: 'abzeichen-gruppe' },
      el('h3', { class: 'abschnitt' }, g),
      el('ul', { class: 'abzeichen-raster' }, ABZEICHEN.filter((a) => a.gruppe === g).map((a) => abzeichenKachel(a, stand.get(a.key), gespeichert))))),
    el('div', { class: 'abzeichen-gruppe' },
      el('h3', { class: 'abschnitt' }, 'Fähigkeiten'),
      aktiv.length ? el('ul', { class: 'abz-reihen' }, aktiv.map(skillReihe)) : el('p', { class: 'leise klein-text' }, 'Ordne deinen Zielen Fähigkeiten zu – jede hat eigene Abzeichen.'),
      weitere.length ? el('details', { class: 'abz-weitere' },
        el('summary', {}, `Weitere Fähigkeiten (${weitere.length})`),
        el('ul', { class: 'abz-reihen' }, weitere.map(skillReihe))) : null));
}

// ---------- Charakterbuch: alle entdeckten und noch unbekannten Klassen ----------
function charakterbuch(j) {
  const c = j.charakter;
  const alle = [...KLASSEN, ...HYBRIDE];
  const gefunden = alle.filter((k) => c.entdeckt.has(k.key)).length;
  const kachel = (k) => {
    const da = c.entdeckt.has(k.key);
    const istHybrid = !KLASSEN.includes(k);
    const aktuell = c.aktuell?.key === k.key;
    const embleme = istHybrid && k.paar
      ? el('span', { class: 'hex-paar' }, k.paar.map((p) => emblem(klasse(p).sym, { farbe: da ? klasse(p).farbe : null, klasse: 'klein', gesperrt: false })))
      : emblem(k.sym, { farbe: da ? k.farbe : null, klasse: 'mittel' });
    if (!da) {
      return el('li', { class: 'gesperrt', title: istHybrid ? k.hinweis : k.thema },
        el('span', { class: 'hex mittel unbekannt' }, el('span', {}, '?')),
        el('b', {}, istHybrid ? 'Geheime Klasse' : k.name),
        el('small', {}, istHybrid ? `„${k.hinweis}“` : 'Noch nicht entdeckt'));
    }
    return el('li', { class: `entdeckt${aktuell ? ' aktuell' : ''}`, style: `--hex:${k.farbe ?? klasse(k.paar[0]).farbe}`, title: k.text },
      embleme,
      el('b', {}, k.name),
      el('small', {}, aktuell ? 'Deine Klasse' : istHybrid ? 'Seltene Klasse' : 'Entdeckt'));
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
// Ziel-Seite
// ---------------------------------------------------------------------
const seite = $('#zielseite');
let seitenZiel = null;
export const zielSeiteOffen = () => !seite.hidden;

export async function oeffneZielSeite(id) {
  try { if (!zustand.journey) await ladeJourney(); } catch (e) { fehler(e, 'Laden fehlgeschlagen'); return; }
  seitenZiel = id;
  seite.hidden = false;
  document.body.classList.add('fokus-aktiv');
  renderZielSeite();
}

export function schliesseZielSeite() {
  seite.hidden = true;
  seitenZiel = null;
  if ($('#fokus').hidden && $('#meeting').hidden) document.body.classList.remove('fokus-aktiv');
}

export function renderZielSeite() {
  if (seite.hidden) return;
  const j = zustand.journey;
  const z = j?.ziele.find((x) => x.id === seitenZiel);
  if (!z) { schliesseZielSeite(); return; }
  const s = j.status.get(z.id);
  const bereich = j.ziele.find((x) => x.id === z.eltern_id);
  const farbe = farbeVon(z);
  seite.style.setProperty('--farbe', farbe);

  $('#zs-inhalt').replaceChildren(...[
    el('div', { class: 'zs-meta' },
      bereich ? el('span', { class: 'chip' }, el('i', { class: 'punkt', style: `background:${farbe}` }), bereich.name) : null,
      el('span', { class: 'chip' }, zielBeschreibungKurz(z))),
    el('h1', {}, z.name),
    z.beschreibung ? el('p', { class: 'zs-warum' }, `„${z.beschreibung}“`) : null,

    el('div', { class: 'zs-level' },
      emblem(s.aktuell?.sym ?? zielSymbol(z), { farbe, klasse: 'gross' }),
      el('p', { class: 'ueberzeile' }, s.level ? `Level ${s.level}` : 'Noch nicht gestartet'),
      el('h2', {}, s.aktuell ? s.aktuell.de : 'Der erste Schritt fehlt noch'),
      el('p', { class: 'leise' }, s.aktuell ? s.aktuell.text : 'Trag deine erste Aktivität ein – dann zündet der Funke.'),
      el('div', { class: 'level-balken breit' }, el('i', { style: `width:${s.fortschritt * 100}%` })),
      el('p', { class: 'leise klein-text' }, s.naechstes
        ? `${prozent(s.fortschritt)} bis ${s.naechstes.de} · ${s.level ? `noch ${wochenText(s.fehlendeWochen)}` : s.naechstes.bedingung}`
        : 'Höchstes Level erreicht.')),

    el('div', { class: 'kacheln' },
      el('div', { class: 'kachel' }, el('b', {}, zahl(s.erfolgreicheWochen)), el('span', {}, 'Erfolgreiche Wochen')),
      el('div', { class: 'kachel' }, el('b', {}, String(s.aktivitaeten)), el('span', {}, 'Aktivitäten')),
      el('div', { class: 'kachel' }, el('b', {}, s.dauerMin ? dauerKurz(s.dauerMin * 60000) : '–'), el('span', {}, 'Zeit investiert')),
      el('div', { class: 'kachel' }, el('b', {}, `+${s.punkte}`), el('span', {}, 'Skillpunkte'))),

    el('section', { class: 'zs-block' },
      el('h3', { class: 'abschnitt' }, 'Deine Level'),
      el('ol', { class: 'level-pfad' }, LEVEL.map((l) => el('li', {
        class: l.nr < s.level ? 'erreicht' : l.nr === s.level ? 'aktuell' : l.nr === s.level + 1 ? 'offen naechstes' : 'offen',
        title: l.nr <= s.level ? `Level ${l.nr} · ${l.de}` : `Gesperrt · ${l.bedingung}`,
      }, emblem(l.nr <= s.level ? l.sym : 'schloss', { klasse: 'pfad' }), el('span', {}, String(l.nr))))),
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
          html(symbol(k)), faehigkeit(k)?.name ?? k, el('small', { class: 'wachstum' }, ` +${s.punkteJe[k] || 0}`))))
        : el('p', { class: 'leise' }, 'Noch keine Fähigkeiten – über ✎ oben rechts zuordnen. Punkte gibt es ab dann für jede Aktivität.')),

    el('section', { class: 'zs-block' },
      el('div', { class: 'zs-block-kopf' },
        el('h3', { class: 'abschnitt' }, 'Verlauf'),
        el('button', { type: 'button', class: 'primaer klein', onclick: () => ereignis('dl:ziel-eintragen', z.id) }, '+ Eintragen')),
      s.eigene.length
        ? el('ul', { class: 'zs-verlauf' }, [...s.eigene].reverse().slice(0, 20).map((e) => el('li', {},
          el('span', { class: 'zs-datum' }, `${WOCHENTAGE_KURZ[wochentagNr(ausIso(e.datum)) - 1]} ${kurzDatum(ausIso(e.datum))}`),
          el('span', {}, [e.dauer_min ? `${e.dauer_min} min` : '1×', e.wert ? `${zahl(e.wert)} ${z.einheit ?? ''}` : ''].filter(Boolean).join(' · ')),
          el('span', { class: 'zs-notiz' }, el('span', { class: 'wachstum' }, punkteText(eintragPunkte(e, z))), e.notiz ? el('span', { class: 'leise' }, ` · ${e.notiz}`) : null),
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

$('#zs-zurueck').addEventListener('click', schliesseZielSeite);
$('#zs-bearbeiten').addEventListener('click', () => seitenZiel && ereignis('dl:ziel-bearbeiten', seitenZiel));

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

function zeigeNaechstes() {
  if (zeigt) return;
  const x = warteschlange.shift();
  if (!x) return;
  zeigt = true;
  const karte = $('#lu-karte');
  const knopf = $('#lu-weiter');
  delete lu.dataset.ziel;
  lu.dataset.art = x.art;
  lu.style.removeProperty('--kf');
  knopf.textContent = 'Meine Reise fortsetzen';
  if (x.art === 'level') {
    const l = x.s.aktuell;
    const punkte = Object.entries(x.s.punkteJe).filter(([, p]) => p > 0);
    karte.replaceChildren(...[
      el('p', { class: 'lu-ueber' }, 'NEUER MEILENSTEIN'),
      el('div', { class: 'lu-emblem' }, el('span', { class: 'lu-funken', 'aria-hidden': 'true' }, '+  +  +'), html(symbol(l.sym))),
      el('p', { class: 'lu-ueber' }, `LEVEL ${l.nr} ERREICHT`),
      el('h2', {}, l.de),
      el('p', { class: 'lu-text' }, l.text),
      el('hr'),
      el('p', { class: 'lu-ziel' }, `${x.z.name} · ${l.nr === 1 ? 'erste Aktivität'
        : `${zahl(x.s.erfolgreicheWochen)} erfolgreiche ${x.s.erfolgreicheWochen === 1 ? 'Woche' : 'Wochen'}`}`),
      punkte.length ? el('div', { class: 'lu-punkte' }, punkte.map(([k, p]) => el('div', {},
        el('b', {}, `+${p}`), el('span', {}, faehigkeit(k)?.name ?? k)))) : null,
    ].filter(Boolean));
    lu.dataset.ziel = x.z.id;
    lu.dataset.level = String(x.s.level);
  } else if (x.art === 'klasse') {
    const k = x.k;
    const hybrid = !KLASSEN.includes(k);
    const farbe = k.farbe ?? klasse(k.paar[0]).farbe;
    lu.style.setProperty('--kf', farbe);
    const skills = k.skills ?? (k.paar ? [...new Set(k.paar.flatMap((p) => klasse(p).skills))].slice(0, 3) : []);
    const fp = x.c.fenster.punkte;
    const max = Math.max(1, ...Object.values(fp));
    knopf.textContent = 'Meinen Charakter annehmen';
    karte.replaceChildren(...[
      el('p', { class: 'lu-ueber' }, 'DEINE REISE HAT ENTHÜLLT'),
      el('div', { class: 'lu-emblem klasse' }, el('span', { class: 'lu-funken', 'aria-hidden': 'true' }, '+  +  +'), html(symbol(k.sym ?? klasse(k.paar[0]).sym))),
      el('p', { class: 'lu-ueber' }, hybrid ? 'SELTENE KLASSE ENTDECKT' : 'CHARAKTERKLASSE FREIGESCHALTET'),
      el('h2', {}, k.name),
      k.motto ? el('p', { class: 'lu-de lu-motto' }, k.motto) : null,
      el('p', { class: 'lu-text' }, hybrid ? k.text
        : `In den vergangenen ${x.c.tage} Tagen hast du gezeigt, dass deine größten Stärken in ${skills.map((s) => faehigkeit(s).name).join(', ').replace(/, ([^,]*)$/, ' und $1')} liegen.`),
      skills.length ? el('div', { class: 'lu-staerken' },
        el('p', { class: 'lu-ueber' }, 'DEINE KERNSTÄRKEN'),
        skills.map((s) => el('div', { class: 'lu-staerke' }, el('span', {}, faehigkeit(s).name), el('b', {}, String(fp[s] || 0)),
          el('i', {}, el('i', { style: `width:${((fp[s] || 0) / max) * 100}%` }))))) : null,
      el('div', { class: 'lu-kacheln' },
        el('div', {}, el('b', {}, String(x.c.tage)), el('span', {}, 'Tage Entwicklung')),
        el('div', {}, el('b', {}, String(zustand.journey?.skills.summe ?? 0)), el('span', {}, 'Skillpunkte'))),
      el('p', { class: 'lu-fuss' }, 'Das ist nicht, wer du sein musst. Das ist, wer du wirst.'),
    ].filter(Boolean));
  } else {
    const liste = x.liste;
    karte.replaceChildren(...(liste.length === 1
      ? [
        el('p', { class: 'lu-ueber' }, 'ABZEICHEN FREIGESCHALTET'),
        el('div', { class: 'lu-emblem' }, html(symbol(liste[0].sym))),
        el('h2', {}, liste[0].name),
        el('p', { class: 'lu-text' }, liste[0].text),
      ]
      : [
        el('p', { class: 'lu-ueber' }, `${liste.length} NEUE ABZEICHEN`),
        el('h2', {}, 'Neue Abzeichen'),
        el('ul', { class: 'lu-abzeichen' }, liste.slice(0, 9).map((a) => el('li', {},
          el('span', { class: 'lu-mini' }, html(symbol(a.sym))), el('b', {}, a.name), el('small', {}, a.text)))),
        liste.length > 9 ? el('p', { class: 'lu-text' }, `… und ${liste.length - 9} weitere`) : null,
      ]).filter(Boolean));
  }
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
