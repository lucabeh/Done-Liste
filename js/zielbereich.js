// Zielbereich "My Journey": Mindmap (Ich → Lebensbereiche → Ziele), Ziellevel, Skills,
// Abzeichen, My Character, Ziel-Seite und der Level-up-Moment.
import * as api from './api.js';
import { zustand, $, el, fehler, render, speicher } from './zustand.js';
import { WOCHENTAGE_KURZ, ausIso, wochentagNr, kurzDatum, kalenderwoche, dauerKurz } from './datum.js';
import {
  LEVEL, FAEHIGKEITEN, ABZEICHEN, BEREICH_FARBEN, faehigkeit, symbol, istGewohnheit,
  zielStatus, skillPunkte, abzeichenErreicht, PUNKTE_HAUPT, PUNKTE_NEBEN,
} from './journey.js';

const NS = 'http://www.w3.org/2000/svg';
const zahl = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const prozent = (x) => `${Math.round(x * 100)} %`;

// ---------------------------------------------------------------------
// Daten
// ---------------------------------------------------------------------
export async function ladeJourney() {
  const d = await api.ladeZielbereich();
  const status = new Map(d.ziele.filter(istGewohnheit).map((z) => [z.id, zielStatus(z, d.eintraege)]));
  zustand.journey = { ...d, status };
  return zustand.journey;
}

const bereiche = () => (zustand.journey?.ziele ?? []).filter((z) => z.art === 'thema');
const gewohnheiten = () => (zustand.journey?.ziele ?? []).filter(istGewohnheit);

/** Farbe eines Ziels = Farbe seines Lebensbereichs (passend zu Hell/Dunkel) */
export function farbeVon(z) {
  const alle = zustand.journey?.ziele ?? zustand.ziele;
  const bereich = z?.art === 'thema' ? z : alle.find((x) => x.id === z?.eltern_id);
  const modus = document.documentElement.dataset.design === 'hell' ? 'hell' : 'dunkel';
  if (!bereich) return modus === 'hell' ? '#6b7280' : '#9aa1ab';
  const idx = BEREICH_FARBEN.findIndex((f) => f.dunkel === bereich.farbe || f.hell === bereich.farbe);
  const i = idx >= 0 ? idx : bereiche().findIndex((b) => b.id === bereich.id);
  return BEREICH_FARBEN[Math.max(0, i) % BEREICH_FARBEN.length][modus];
}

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

// ---------------------------------------------------------------------
// Ansicht "My Journey"
// ---------------------------------------------------------------------
let auswahl = speicher('journey.auswahl');

export async function renderZielbereich() {
  const box = $('#ansicht-ziele');
  if (!zustand.journey) {
    box.replaceChildren(el('p', { class: 'leise' }, 'Lade deine Journey …'));
    try { await ladeJourney(); } catch (e) { fehler(e, 'Ziele laden fehlgeschlagen'); return; }
  }
  const j = zustand.journey;
  const ziele = gewohnheiten();
  if (!ziele.find((z) => z.id === auswahl)) auswahl = ziele[0]?.id ?? null;

  box.replaceChildren(...[
    el('div', { class: 'journey-kopf' },
      el('div', {},
        el('h1', {}, 'My Journey'),
        el('p', { class: 'leise' }, 'Alles, was dich weiterbringt.')),
      el('div', { class: 'journey-aktionen' },
        el('button', { type: 'button', class: 'leise-btn', onclick: () => document.dispatchEvent(new Event('dl:bereich-neu')) }, '+ Lebensbereich'),
        el('button', { type: 'button', class: 'primaer', onclick: () => document.dispatchEvent(new Event('dl:ziel-neu')) }, '+ Ziel'))),
    ziele.length ? el('div', { class: 'journey-raster' },
      el('section', { class: 'journey-karte journey-map' },
        mindmap(j),
        el('p', { class: 'leise klein-text' }, 'Ziel auswählen und Fortschritt ansehen'),
        el('div', { class: 'journey-chips', role: 'tablist' }, ziele.map((z) => el('button', {
          type: 'button', role: 'tab', class: `journey-chip${z.id === auswahl ? ' aktiv' : ''}`, 'aria-selected': String(z.id === auswahl),
          style: `--farbe:${farbeVon(z)}`, onclick: () => waehle(z.id),
        }, z.name))),
        auswahl ? auswahlPanel(ziele.find((z) => z.id === auswahl), j.status.get(auswahl)) : null),
      el('div', { class: 'journey-seite' }, character(j), skills(j)))
      : leerZustand(),
    abzeichenKarte(j),
    el('p', { class: 'journey-claim' }, el('span', {}, 'Don’t just plan your days.'), el('b', {}, 'Become who you want to be.')),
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
    el('button', { type: 'button', class: 'primaer', onclick: () => document.dispatchEvent(new Event('dl:ziel-neu')) }, 'Erstes Ziel anlegen'));
}

// ---------- Mindmap ----------
function mindmap(j) {
  const themen = bereiche();
  const ziele = gewohnheiten();
  const lose = ziele.filter((z) => !themen.some((t) => t.id === z.eltern_id));
  const wurzeln = [...themen, ...lose];
  const R1 = 165;
  const R2 = 300;
  const pos = new Map();
  const n = Math.max(wurzeln.length, 1);
  wurzeln.forEach((w, i) => {
    const winkel = (-90 + (360 * (i + 0.5)) / n) * (Math.PI / 180);
    pos.set(w.id, { x: Math.cos(winkel) * R1, y: Math.sin(winkel) * R1, winkel });
    if (w.art === 'thema') {
      const kinder = ziele.filter((z) => z.eltern_id === w.id);
      const facher = Math.min((2 * Math.PI) / n * 0.8, 0.42 * Math.max(kinder.length - 1, 1));
      kinder.forEach((k, ki) => {
        const w2 = kinder.length === 1 ? winkel : winkel - facher / 2 + (facher * ki) / (kinder.length - 1);
        pos.set(k.id, { x: Math.cos(w2) * R2, y: Math.sin(w2) * R2 });
      });
    }
  });
  const alle = [...pos.values()];
  const minX = Math.min(-70, ...alle.map((p) => p.x)) - 70;
  const maxX = Math.max(70, ...alle.map((p) => p.x)) + 70;
  const minY = Math.min(-70, ...alle.map((p) => p.y)) - 60;
  const maxY = Math.max(70, ...alle.map((p) => p.y)) + 60;

  const kante = (a, b, farbe) => {
    const mx = (a.x + b.x) / 2;
    const my = (a.y + b.y) / 2;
    const d = `M${a.x},${a.y} Q${mx + (b.y - a.y) * 0.12},${my - (b.x - a.x) * 0.12} ${b.x},${b.y}`;
    return svgEl('path', { d, class: 'mm-kante', stroke: farbe });
  };

  const kanten = [];
  const knoten = [];
  for (const w of wurzeln) {
    const p = pos.get(w.id);
    const farbe = farbeVon(w);
    kanten.push(kante({ x: 0, y: 0 }, p, farbe));
    if (w.art === 'thema') {
      for (const k of ziele.filter((z) => z.eltern_id === w.id)) kanten.push(kante(p, pos.get(k.id), farbe));
      knoten.push(svgEl('g', { class: 'mm-bereich', transform: `translate(${p.x},${p.y})` },
        svgEl('circle', { r: 40, fill: farbe, 'fill-opacity': 0.14, stroke: farbe, 'stroke-width': 1.5 }),
        svgEl('text', { class: 'mm-bereich-text', 'text-anchor': 'middle', dy: 4 }, w.name)));
    }
  }
  for (const z of ziele) {
    const p = pos.get(z.id);
    const s = j.status.get(z.id);
    const farbe = farbeVon(z);
    const r = 15 + Math.min(10, s.level) * 1.9;
    knoten.push(svgEl('g', {
      class: `mm-ziel${z.id === auswahl ? ' gewaehlt' : ''}${s.level >= 5 ? ' leuchtet' : ''}`,
      transform: `translate(${p.x},${p.y})`, tabindex: 0, role: 'button',
      'aria-label': `${z.name}, Level ${s.level}`, style: `--farbe:${farbe}`,
      onclick: () => waehle(z.id),
      onkeydown: (e) => { if (e.key === 'Enter') waehle(z.id); },
    },
      svgEl('title', {}, `${z.name} · Level ${s.level}${s.aktuell ? ` · ${s.aktuell.de}` : ''}`),
      svgEl('circle', { class: 'mm-auswahl', r: r + 6 }),
      svgEl('circle', { r, fill: farbe, 'fill-opacity': 0.18 + Math.min(10, s.level) * 0.05, stroke: farbe, 'stroke-width': 1.5 }),
      svgEl('text', { class: 'mm-level', 'text-anchor': 'middle', dy: 5 }, String(s.level)),
      svgEl('text', { class: 'mm-name', 'text-anchor': 'middle', y: r + 22 }, z.name)));
  }
  const ich = svgEl('g', { class: 'mm-ich' },
    svgEl('circle', { r: 50 }),
    svgEl('circle', { class: 'mm-ich-figur', cy: -15, r: 9 }),
    svgEl('path', { class: 'mm-ich-figur', d: 'M-16,10 C-16,-2 16,-2 16,10 Z' }),
    svgEl('text', { 'text-anchor': 'middle', y: 30, class: 'mm-ich-text' }, 'MEIN ICH'));

  return svgEl('svg', {
    class: 'mindmap', viewBox: `${minX} ${minY} ${maxX - minX} ${maxY - minY}`, role: 'img',
    'aria-label': `Mindmap deiner Ziele: ${ziele.map((z) => `${z.name} Level ${j.status.get(z.id).level}`).join(', ')}`,
  }, svgEl('g', {}, ...kanten), ich, ...knoten);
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
      s.aktuell ? html(symbol(s.aktuell.sym, 'panel-symbol')) : null),
    el('div', { class: 'level-balken', role: 'progressbar', 'aria-valuenow': Math.round(s.fortschritt * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 },
      el('i', { style: `width:${s.fortschritt * 100}%` })),
    el('p', { class: 'leise klein-text' }, naechstes
      ? `${prozent(s.fortschritt)} bis zum nächsten Level · ${naechstes.de}`
      : 'Höchstes Level erreicht – Die Essenz.'),
    z.faehigkeiten?.length ? el('p', { class: 'panel-skills' },
      z.faehigkeiten.map((k, i) => el('span', { class: 'skill-chip' }, html(symbol(k)), faehigkeit(k)?.name ?? k,
        el('small', {}, ` +${i === 0 ? PUNKTE_HAUPT : PUNKTE_NEBEN}`)))) : null,
    el('div', { class: 'panel-knoepfe' },
      el('button', { type: 'button', onclick: () => oeffneZielSeite(z.id) }, 'Ziel öffnen'),
      el('button', { type: 'button', class: 'leise-btn', onclick: () => document.dispatchEvent(new CustomEvent('dl:ziel-eintragen', { detail: z.id })) }, '+ Eintragen')));
}

// ---------- My Character ----------
function character(j) {
  const ziele = gewohnheiten();
  const level = ziele.reduce((s, z) => s + j.status.get(z.id).level, 0);
  const { punkte } = skillPunkte(j.ziele, j.eintraege);
  const summe = Object.values(punkte).reduce((a, b) => a + b, 0);
  const erreicht = Object.values(abzeichenErreicht(j.ziele, j.eintraege, j.status)).filter(Boolean).length;
  return el('section', { class: 'journey-karte character' },
    el('div', { class: 'character-kopf' },
      el('div', {}, el('h2', {}, 'My Character'), el('p', { class: 'leise klein-text' }, 'The Growing Soul')),
      el('div', { class: 'character-level' }, el('b', {}, String(level)), el('span', {}, 'Character Level'))),
    el('div', { class: 'kacheln drei' },
      el('div', { class: 'kachel' }, el('b', {}, String(ziele.length)), el('span', {}, 'Aktive Ziele')),
      el('div', { class: 'kachel' }, el('b', {}, summe.toLocaleString('de-DE')), el('span', {}, 'Skill Points')),
      el('div', { class: 'kachel' }, el('b', {}, `${erreicht}/${ABZEICHEN.length}`), el('span', {}, 'Abzeichen'))));
}

// ---------- Skills (ein Farbton, Namen immer direkt dabei) ----------
function skills(j) {
  const { punkte } = skillPunkte(j.ziele, j.eintraege);
  const liste = [...FAEHIGKEITEN].sort((a, b) => punkte[b.key] - punkte[a.key]);
  const max = Math.max(1, ...Object.values(punkte));
  return el('section', { class: 'journey-karte skills' },
    el('h2', {}, 'Skills'),
    el('p', { class: 'leise klein-text' }, 'Spielerische Fortschrittspunkte, keine Messung deiner Fähigkeiten.'),
    el('ul', { class: 'skill-liste' }, liste.map((f) => el('li', { class: punkte[f.key] ? '' : 'ohne-punkte', title: f.beispiele },
      html(symbol(f.key)),
      el('span', { class: 'skill-name' }, f.name),
      el('span', { class: 'skill-balken' }, el('i', { style: `width:${(punkte[f.key] / max) * 100}%` })),
      el('span', { class: 'skill-wert' }, String(punkte[f.key]))))));
}

// ---------- Abzeichen ----------
function abzeichenKarte(j) {
  const erreicht = abzeichenErreicht(j.ziele, j.eintraege, j.status);
  const gespeichert = new Map(j.abzeichen.map((a) => [a.schluessel, a.erreicht_am]));
  const gruppen = [...new Set(ABZEICHEN.map((a) => a.gruppe))];
  return el('section', { class: 'journey-karte abzeichen' },
    el('h2', {}, 'Achievements'),
    gruppen.map((g) => el('div', { class: 'abzeichen-gruppe' },
      el('h3', { class: 'abschnitt' }, g),
      el('ul', { class: 'abzeichen-raster' }, ABZEICHEN.filter((a) => a.gruppe === g).map((a) => {
        const da = erreicht[a.key] || gespeichert.has(a.key);
        const am = gespeichert.get(a.key);
        return el('li', { class: da ? 'erreicht' : 'gesperrt', title: da && am ? `Freigeschaltet am ${kurzDatum(new Date(am))}` : 'Noch nicht freigeschaltet' },
          el('span', { class: 'abzeichen-icon' }, html(symbol(a.sym))),
          el('b', {}, a.name),
          el('small', {}, a.text));
      })))));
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
      el('div', { class: 'emblem' }, html(symbol(s.aktuell?.sym ?? 'funke'))),
      el('p', { class: 'ueberzeile' }, s.level ? `LEVEL ${s.level} · ${s.aktuell.en}` : 'NOCH NICHT GESTARTET'),
      el('h2', {}, s.aktuell ? s.aktuell.de : 'Der erste Schritt fehlt noch'),
      el('p', { class: 'leise' }, s.aktuell ? s.aktuell.text : 'Trag deine erste Aktivität ein – dann zündet der Funke.'),
      el('div', { class: 'level-balken breit' }, el('i', { style: `width:${s.fortschritt * 100}%` })),
      el('p', { class: 'leise klein-text' }, s.naechstes
        ? `${prozent(s.fortschritt)} bis ${s.naechstes.de} (${s.naechstes.bedingung})`
        : 'Höchstes Level erreicht.')),

    el('div', { class: 'kacheln' },
      el('div', { class: 'kachel' }, el('b', {}, zahl(s.erfolgreicheWochen)), el('span', {}, 'Erfolgreiche Wochen')),
      el('div', { class: 'kachel' }, el('b', {}, String(s.aktivitaeten)), el('span', {}, 'Aktivitäten')),
      el('div', { class: 'kachel' }, el('b', {}, s.dauerMin ? dauerKurz(s.dauerMin * 60000) : '–'), el('span', {}, 'Zeit investiert')),
      el('div', { class: 'kachel' }, el('b', {}, `+${s.punkte}`), el('span', {}, 'Skill Points'))),

    el('section', { class: 'zs-block' },
      el('h3', { class: 'abschnitt' }, 'Deine Level'),
      el('ol', { class: 'level-pfad' }, LEVEL.map((l) => el('li', {
        class: l.nr < s.level ? 'erreicht' : l.nr === s.level ? 'aktuell' : 'offen',
        title: `Level ${l.nr} · ${l.de} – ${l.bedingung}`,
      }, html(symbol(l.sym)), el('span', {}, String(l.nr)))))),

    el('section', { class: 'zs-block' },
      el('h3', { class: 'abschnitt' }, 'Zielerfüllung pro Woche'),
      wochenDiagramm(s, farbe)),

    z.faehigkeiten?.length ? el('section', { class: 'zs-block' },
      el('h3', { class: 'abschnitt' }, 'Skills pro Aktivität'),
      el('p', { class: 'panel-skills' }, z.faehigkeiten.map((k, i) => el('span', { class: 'skill-chip' },
        html(symbol(k)), faehigkeit(k)?.name ?? k, el('small', {}, ` +${i === 0 ? PUNKTE_HAUPT : PUNKTE_NEBEN}`))))) : null,

    el('section', { class: 'zs-block' },
      el('div', { class: 'zs-block-kopf' },
        el('h3', { class: 'abschnitt' }, 'Verlauf'),
        el('button', { type: 'button', class: 'primaer klein', onclick: () => document.dispatchEvent(new CustomEvent('dl:ziel-eintragen', { detail: z.id })) }, '+ Eintragen')),
      s.eigene.length
        ? el('ul', { class: 'zs-verlauf' }, [...s.eigene].reverse().slice(0, 20).map((e) => el('li', {},
          el('span', { class: 'zs-datum' }, `${WOCHENTAGE_KURZ[wochentagNr(ausIso(e.datum)) - 1]} ${kurzDatum(ausIso(e.datum))}`),
          el('span', {}, [e.dauer_min ? `${e.dauer_min} min` : '1×', e.wert ? `${zahl(e.wert)} ${z.einheit ?? ''}` : ''].filter(Boolean).join(' · ')),
          el('span', { class: 'leise zs-notiz' }, e.notiz ?? ''),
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
        onmouseenter: (e) => {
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
$('#zs-bearbeiten').addEventListener('click', () => seitenZiel && document.dispatchEvent(new CustomEvent('dl:ziel-bearbeiten', { detail: seitenZiel })));

// ---------------------------------------------------------------------
// Level-up & Abzeichen: ein besonderer Moment, nacheinander gezeigt
// ---------------------------------------------------------------------
const lu = $('#levelup');
const warteschlange = [];
let zeigt = false;

/** Nach Einträgen und beim Start: neue Level / Abzeichen feiern */
export async function pruefeFortschritt() {
  let j;
  try { j = await ladeJourney(); } catch { return; }
  for (const z of gewohnheiten()) {
    const s = j.status.get(z.id);
    if (s.level > (z.level_gefeiert || 0) && s.level >= 1) {
      warteschlange.push({ art: 'level', z, s });
    }
  }
  const erreicht = abzeichenErreicht(j.ziele, j.eintraege, j.status);
  const schon = new Set(j.abzeichen.map((a) => a.schluessel));
  for (const a of ABZEICHEN) {
    if (!erreicht[a.key] || schon.has(a.key)) continue;
    try {
      j.abzeichen.push(await api.neuesAbzeichen(a.key));
      warteschlange.push({ art: 'abzeichen', a });
    } catch { /* doppelt o. ä. – nicht schlimm */ }
  }
  zeigeNaechstes();
  if (!$('#ansicht-ziele').hidden) renderZielbereich();
  renderZielSeite();
}

function zeigeNaechstes() {
  if (zeigt) return;
  const x = warteschlange.shift();
  if (!x) return;
  zeigt = true;
  const karte = $('#lu-karte');
  if (x.art === 'level') {
    const l = x.s.aktuell;
    const punkte = (x.z.faehigkeiten || []).map((k, i) => ({
      k, p: x.s.aktivitaeten * (i === 0 ? PUNKTE_HAUPT : PUNKTE_NEBEN),
    }));
    karte.replaceChildren(...[
      el('p', { class: 'lu-ueber' }, 'A NEW MILESTONE'),
      el('div', { class: 'lu-emblem' }, el('span', { class: 'lu-funken', 'aria-hidden': 'true' }, '+  +  +'), html(symbol(l.sym))),
      el('p', { class: 'lu-ueber' }, `LEVEL ${l.nr} UNLOCKED`),
      el('h2', {}, l.en),
      el('p', { class: 'lu-de' }, l.de),
      el('p', { class: 'lu-text' }, l.text),
      el('hr'),
      el('p', { class: 'lu-ziel' }, `${x.z.name} · ${l.nr === 1 ? 'erste Aktivität'
        : `${zahl(x.s.erfolgreicheWochen)} erfolgreiche ${x.s.erfolgreicheWochen === 1 ? 'Woche' : 'Wochen'}`}`),
      punkte.length ? el('div', { class: 'lu-punkte' }, punkte.map(({ k, p }) => el('div', {},
        el('b', {}, `+${p}`), el('span', {}, faehigkeit(k)?.name ?? k)))) : null,
    ].filter(Boolean));
    lu.dataset.ziel = x.z.id;
    lu.dataset.level = String(x.s.level);
  } else {
    karte.replaceChildren(
      el('p', { class: 'lu-ueber' }, 'ACHIEVEMENT UNLOCKED'),
      el('div', { class: 'lu-emblem rund' }, html(symbol(x.a.sym))),
      el('h2', {}, x.a.name),
      el('p', { class: 'lu-text' }, x.a.text),
    );
    delete lu.dataset.ziel;
  }
  lu.hidden = false;
  requestAnimationFrame(() => lu.classList.add('sichtbar'));
  $('#lu-weiter').focus();
}

$('#lu-weiter').addEventListener('click', async () => {
  lu.classList.remove('sichtbar');
  const id = lu.dataset.ziel;
  const level = Number(lu.dataset.level);
  setTimeout(() => { lu.hidden = true; zeigt = false; zeigeNaechstes(); }, 250);
  if (id) {
    const z = zustand.journey?.ziele.find((x) => x.id === id);
    if (z) z.level_gefeiert = level;
    try { await api.aendereZiel(id, { level_gefeiert: level }); } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); }
  }
});
export const levelupOffen = () => !lu.hidden;
