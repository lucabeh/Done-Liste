// Die drei Bäume (Körper, Geist, Herz): Fähigkeiten und Abzeichen als Skilltree.
// Aufbau wie ein Spiel-Skilltree: Wurzel → Äste (Fähigkeiten) → Ränge darunter; seitlich Zweige mit
// Abzeichen, die aufeinander aufbauen. Durchgezogene Linie = baut darauf auf, gestrichelt = gehört thematisch dazu.
import { el, speicher } from './zustand.js';
import { BAEUME, RAENGE, ABZEICHEN, faehigkeit, symbol, SKILL_STUFEN, emblemName, ZIEL_VORLAGEN, istGewohnheit } from './journey.js';
import { kernEmblem } from './embleme.js';

const NS = 'http://www.w3.org/2000/svg';
const SPALTE = 80; // Breite einer Spalte
const ZEILE = 86; // Höhe einer Reihe
const LINKS = 78; // Platz für die Rang-Beschriftung links
const OBEN = 40;
const ABSTAND = 24; // Luft zwischen Wurzel-Leiste und den Ästen (Platz für die Namen)
const reiheY = (y) => OBEN + y * ZEILE + (y >= 1 ? ABSTAND : 0);
const html = (markup) => { const t = document.createElement('template'); t.innerHTML = markup.trim(); return t.content.firstChild; };
const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };

// Rang 2, 4, 5 tragen die Abzeichen Bronze, Silber, Gold
const abzeichenFuerRang = (skill, nr) => {
  const stufe = SKILL_STUFEN.indexOf(RAENGE[nr - 1].ab) + 1;
  return stufe ? ABZEICHEN.find((a) => a.skill === skill && a.stufe === stufe) : null;
};

/** Alle Knoten eines Baums mit Lage, Zustand und Verbindungen */
export function baumKnoten(baum, j) {
  const je = j.staerke.je;
  const stand = j.abzeichenStand;
  const knoten = [];
  const kanten = [];
  let spalte = 0;
  const hauptSpalten = [];
  for (const ast of baum.aeste) {
    const s = je[ast.skill];
    const f = faehigkeit(ast.skill);
    const x = spalte;
    hauptSpalten.push(x);
    // Kopf = Fähigkeit (Rang 1 „Anfänger“)
    const kopf = { id: `${ast.skill}:1`, art: 'kopf', skill: ast.skill, x, y: 1, da: s.best >= 1, anteil: Math.min(1, s.best), name: f.name, sym: ast.skill };
    knoten.push(kopf);
    kanten.push({ von: 'wurzel', nach: kopf.id, art: 'bus' });
    let vorher = kopf;
    for (const r of RAENGE.slice(1)) {
      const a = abzeichenFuerRang(ast.skill, r.nr);
      const da = a ? stand.get(a.key)?.da || s.best >= r.ab : s.best >= r.ab;
      const k = {
        id: `${ast.skill}:${r.nr}`, art: a ? 'abzeichen-rang' : 'rang', skill: ast.skill, rang: r.nr, abzeichen: a,
        x, y: r.nr, da, anteil: Math.min(1, s.best / r.ab), name: a ? `${a.name} · ${r.name}` : `${f.name} · ${r.name}`, sym: ast.skill,
      };
      knoten.push(k);
      kanten.push({ von: vorher.id, nach: k.id, art: 'baut' });
      vorher = k;
    }
    spalte += 1;
    for (const zweig of ast.zweige) {
      let vor = kopf;
      zweig.forEach((key, i) => {
        const a = ABZEICHEN.find((x) => x.key === key);
        const st = stand.get(key);
        const k = { id: key, art: 'zweig', abzeichen: a, x: spalte, y: 2 + i, da: !!st?.da, anteil: st?.anteil ?? 0, name: a.name, sym: a.sym };
        knoten.push(k);
        kanten.push({ von: vor.id, nach: k.id, art: i === 0 ? 'thema' : 'baut' });
        vor = k;
      });
      spalte += 1;
    }
  }
  const breite = spalte;
  const wurzel = { id: 'wurzel', art: 'wurzel', x: (hauptSpalten[0] + hauptSpalten[hauptSpalten.length - 1]) / 2, y: 0, da: true, name: baum.name, sym: baum.sym };
  knoten.unshift(wurzel);
  // „bereit“ = Vorgänger erreicht, selbst noch offen → nächstes Ziel
  const nachId = new Map(knoten.map((k) => [k.id, k]));
  for (const kante of kanten) {
    const n = nachId.get(kante.nach);
    if (!n.da && nachId.get(kante.von).da) n.bereit = true;
  }
  return { knoten, kanten, breite, hoehe: Math.max(...knoten.map((k) => k.y)) + 1, hauptSpalten };
}

export const baumZaehler = (baum, j) => {
  const { knoten } = baumKnoten(baum, j);
  const echte = knoten.filter((k) => k.art !== 'wurzel');
  return { da: echte.filter((k) => k.da).length, alle: echte.length };
};

const GROESSE = { kopf: 56, 'abzeichen-rang': 52, rang: 42, zweig: 50 };
const knotenEmblem = (k) => (k.art === 'kopf' ? emblemName.faehigkeit(k.skill)
  : k.art === 'rang' ? emblemName.rang(k.rang) : emblemName.abzeichen(k.abzeichen));

/** Gezeichneter Skilltree eines Baums */
export function baumAnsicht(baum, j, { beiKlick }) {
  const { knoten, kanten, breite, hoehe } = baumKnoten(baum, j);
  const px = (k) => LINKS + k.x * SPALTE + SPALTE / 2;
  const py = (k) => reiheY(k.y);
  const W = LINKS + breite * SPALTE + 8;
  const H = reiheY(hoehe - 1) + 50;
  const nach = new Map(knoten.map((k) => [k.id, k]));
  const busY = OBEN + 46;

  const svg = svgEl('svg', { class: 'tb-linien', width: W, height: H, viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' });
  // Rang-Reihen (wie Stufen in einem Spiel)
  for (const r of RAENGE) {
    const y = reiheY(r.nr);
    svg.append(svgEl('line', { class: 'tb-reihe', x1: LINKS - 6, x2: W, y1: y, y2: y }));
  }
  for (const kante of kanten) {
    const a = nach.get(kante.von);
    const b = nach.get(kante.nach);
    const an = a.da && b.da;
    let d;
    if (kante.art === 'bus') d = `M${px(a)} ${py(a) + 30} V${busY} H${px(b)} V${py(b) - 24}`;
    else if (kante.art === 'thema') d = `M${px(a) + 20} ${py(a) + 8} H${px(b) - 12} Q${px(b)} ${py(a) + 8} ${px(b)} ${py(a) + 20} V${py(b) - 24}`;
    else d = `M${px(a)} ${py(a) + 24} V${py(b) - 24}`;
    svg.append(svgEl('path', { d, class: `tb-kante ${kante.art}${an ? ' an' : ''}${!an && a.da ? ' halb' : ''}` }));
  }

  const beschriftung = el('div', { class: 'tb-raenge', 'aria-hidden': 'true' },
    RAENGE.map((r) => el('span', { style: `top:${reiheY(r.nr)}px` }, el('b', {}, r.name), el('small', {}, `ab ${r.ab}`))));

  const knopf = (k) => {
    const stufe = k.abzeichen ? (k.abzeichen.stufe ?? k.abzeichen.rang) : 0;
    const titel = k.art === 'wurzel' ? `${baum.name} – ${baum.untertitel}`
      : `${k.name}${k.da ? '' : ` – noch gesperrt (${Math.round(k.anteil * 100)} %)`}`;
    return el('button', {
      type: 'button',
      class: `tb-knoten ${k.art}${k.da ? ' da' : ''}${k.bereit ? ' bereit' : ''}${stufe ? ` stufe-${stufe}` : ''}`,
      style: `left:${px(k)}px;top:${py(k)}px;--p:${Math.round((k.anteil ?? 0) * 100)}`,
      title: titel, 'aria-label': titel,
      onclick: () => beiKlick(k),
    },
      k.art === 'wurzel' ? el('span', { class: 'hex' }, html(symbol(k.sym)))
        // gesperrt: Emblem bleibt eine Überraschung – nur ein Schloss
        : k.da ? kernEmblem(knotenEmblem(k), { h: GROESSE[k.art] })
          : el('span', { class: 'hex gesperrt tb-schloss', style: `--h:${GROESSE[k.art]}px` }, html(symbol('schloss'))),
      k.art === 'kopf' || k.art === 'wurzel' ? el('span', { class: 'tb-name' }, k.name) : null);
  };

  return el('div', { class: 'tb-scroll' },
    el('div', { class: 'tb-flaeche', style: `width:${W}px;height:${H}px;--baum:${baum.farbe}` },
      svg, beschriftung, knoten.map(knopf)));
}

/** Was einen Ast wachsen lässt: eigene Ziele (Haupt- oder Neben-Fähigkeit) und typische Aktivitäten */
export function astNahrung(skill, ziele) {
  const eigene = ziele.filter((z) => istGewohnheit(z) && z.faehigkeiten?.includes(skill))
    .map((z) => ({ z, haupt: z.faehigkeiten[0] === skill }))
    .sort((a, b) => b.haupt - a.haupt);
  let typisch = ZIEL_VORLAGEN.filter((v) => v.skills[0] === skill);
  if (!typisch.length) typisch = ZIEL_VORLAGEN.filter((v) => v.skills.includes(skill));
  return { eigene, typisch: typisch.map((v) => v.name) };
}

/** „So wächst der Baum“: welche Aktivität welchen Ast füttert (Laufen → Ausdauer, Krafttraining → Kraft …) */
export function baumNahrung(baum, ziele) {
  return el('div', { class: 'tb-nahrung', style: `--baum:${baum.farbe}` },
    el('h3', {}, `So wächst ${baum.name}`),
    el('p', { class: 'leise klein-text' }, 'Jede Aktivität stärkt die Fähigkeiten ihres Ziels: die erste (Haupt-Fähigkeit) voll, weitere zur Hälfte. Welche Fähigkeiten ein Ziel trainiert, legst du beim Ziel fest.'),
    el('ul', {}, baum.aeste.map((ast) => {
      const f = faehigkeit(ast.skill);
      const { eigene, typisch } = astNahrung(ast.skill, ziele);
      return el('li', {},
        el('span', { class: 'tb-nahrung-ast' }, el('span', { class: 'hex mini' }, html(symbol(ast.skill))), el('b', {}, f.name)),
        el('span', { class: 'tb-nahrung-chips' },
          eigene.map(({ z, haupt }) => el('span', {
            class: `nahrung-chip ${haupt ? 'haupt' : 'neben'}`,
            title: `${z.name} trainiert ${f.name} als ${haupt ? 'Haupt-Fähigkeit (volle Punkte)' : 'Neben-Fähigkeit (halbe Punkte)'}`,
          }, z.name, haupt ? null : el('small', {}, ' ½'))),
          eigene.length ? null : el('span', { class: 'nahrung-leer leise' }, `z. B. ${typisch.slice(0, 3).join(', ')}`)));
    })));
}

let gewaehlt = speicher('journey.baum');
export const gewaehlterBaum = (j) => {
  const summe = (b) => b.aeste.reduce((s, a) => s + j.staerke.je[a.skill].best, 0);
  return BAEUME.find((b) => b.key === gewaehlt) ?? [...BAEUME].sort((a, b) => summe(b) - summe(a))[0];
};
export const waehleBaum = (key) => { gewaehlt = key; speicher('journey.baum', key); };
