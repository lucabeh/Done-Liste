// My Journey – Ziellevel, Skills und Abzeichen (reine Berechnung, keine Oberfläche).
// Grundsätze aus dem Konzept:
//  • Fortschritt misst sich am EIGENEN Ziel (1×/Woche levelt so schnell wie 5×/Woche)
//  • anteilig: 2 von 3 geschafft = 2/3 Wochenfortschritt; mehr als 100 % zählt nicht extra
//  • kein Levelverlust; Pausen sind kein Rückschritt
import { iso, ausIso, plusTage, montagDerWoche, heute } from './datum.js';

// ---------- Symbole (24×24, Linienstil, currentColor) ----------
export const SYMBOL = {
  funke: '<path d="M12 3l1.8 6.2L20 11l-6.2 1.8L12 19l-1.8-6.2L4 11l6.2-1.8z"/>',
  aufbruch: '<circle cx="12" cy="12" r="3.5"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  rhythmus: '<path d="M3 9c2.5-2.5 5.5 2.5 9 0s6.5-2.5 9 0M3 15c2.5-2.5 5.5 2.5 9 0s6.5-2.5 9 0"/>',
  antrieb: '<path d="M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.3 2.3-5 3.5-7.6.6 1.6 1.6 2.4 2.6 2.9.2-2.8 1.4-5.3 3.4-7.1-.3 3.3 3.5 6 3.5 11.1 0 4.1-2.7 6.9-6.5 6.9z"/>',
  ritual: '<path d="M19.5 14.6A7.5 7.5 0 0 1 9.4 4.5a7.5 7.5 0 1 0 10.1 10.1z"/>',
  wurzeln: '<path d="M12 13V8M12 8c0-3-2.2-4.8-5.5-4.8 0 3.2 2.3 4.8 5.5 4.8zM12 10c0-3 2.2-4.8 5.5-4.8 0 3.2-2.3 4.8-5.5 4.8zM12 13c0 2.5-1.5 4-3.5 5.5M12 13c0 2.5 1.5 4 3.5 5.5M12 13v8"/>',
  flow: '<path d="M8 9a3 3 0 1 0 0 6c3 0 5-6 8-6a3 3 0 1 1 0 6c-3 0-5-6-8-6z"/>',
  einklang: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  verkoerperung: '<path d="M7.5 18.5c-1-2.6-1.2-5.6-.3-8.3a5 5 0 0 1 9.6 0c.7 2.3.6 4.7-.1 7M12 10.5c.6 3.2.4 6.4-.9 9.3M9.7 12.5c.3 2 .1 4-.6 5.8M14.3 12.2c.3 2.3.2 4.4-.4 6.2M4.8 15.5c-.8-3.6-.2-7.4 2.2-10a7.5 7.5 0 0 1 10 0c2.4 2.6 3 6.4 2.2 10"/>',
  essenz: '<path d="M12 3l8 9-8 9-8-9z"/><path d="M4 12h16M12 3l-3 9 3 9 3-9z"/>',
  // Skills
  ausdauer: '<path d="M3 12h4l2-5 4 10 2.2-5H21"/>',
  kraft: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
  wissen: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.8 10.6c.7.6 1 1.4 1 2.4h5.6c0-1 .3-1.8 1-2.4A6 6 0 0 0 12 3z"/>',
  fokus: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  kreativitaet: '<path d="M12 3a9 9 0 1 0 0 18c1.3 0 1.8-1.1 1.2-2.1-.8-1.4 0-2.9 1.6-2.9H17a4 4 0 0 0 4-4c0-5-4-9-9-9z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
  achtsamkeit: '<path d="M5 19c0-8.3 5.7-14 14-14 0 8.3-5.7 14-14 14zM5 19l7.5-7.5"/>',
  balance: '<path d="M12 4v16M7 20h10M5 8h14M5 8l-2.5 6h5zM19 8l-2.5 6h5z"/>',
  disziplin: '<path d="M12 3l7 3v6c0 4.7-3 7.9-7 9-4-1.1-7-4.3-7-9V6z"/>',
  selbstreflexion: '<path d="M3.5 5.5h6a2.5 2.5 0 0 1 2.5 2.5v11a2 2 0 0 0-2-2H3.5zM20.5 5.5h-6A2.5 2.5 0 0 0 12 8v11a2 2 0 0 1 2-2h6.5z"/>',
  verbundenheit: '<circle cx="9" cy="8" r="3"/><path d="M3.5 19.5c0-3 2.5-5 5.5-5s5.5 2 5.5 5M15.5 5a3 3 0 0 1 0 6M17.5 14.7c1.9.8 3 2.6 3 4.8"/>',
  geschicklichkeit: '<path d="M9 18V6l10-2v12"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/>',
  entdeckergeist: '<path d="M2.5 19.5l6.5-11 4.5 7 3-4.5 5 8.5z"/>',
  // Abzeichen
  schritte: '<ellipse cx="8.5" cy="8" rx="2.3" ry="3.3"/><ellipse cx="15.5" cy="15" rx="2.3" ry="3.3"/>',
  anker: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 11h8M4.5 14c0 4 3.4 7 7.5 7s7.5-3 7.5-7"/>',
  baum: '<path d="M12 3l5 6h-3l4 5h-3l4 5H5l4-5H6l4-5H7z"/><path d="M12 19v2.5"/>',
  sonne: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
  feder: '<path d="M20 4c-8 0-14 5-14 13v3M6 17c4 0 9-1.5 11-6M8.5 13.5c3 0 6-1 8-3.5"/>',
  kompass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  phoenix: '<path d="M4 19c5 0 8-2.5 9-7 1-4 3.5-6.5 7-7-1 3-2.5 4.5-4.5 5.5 1.5 1 2.5 2.5 2.5 4.5-2-1-3.5-1-5 0"/>',
  herz: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  krone: '<path d="M3.5 8l4 4 4.5-6 4.5 6 4-4-2 10.5h-13z"/>',
  ich: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>',
};

export function symbol(name, klasse = '') {
  return `<svg class="sym ${klasse}" viewBox="0 0 24 24" aria-hidden="true">${SYMBOL[name] ?? ''}</svg>`;
}

// ---------- Die 10 Level ----------
export const LEVEL = [
  { nr: 1, de: 'Der Funke', en: 'The Spark', text: 'Eine Idee wird zur Handlung.', wochen: 0, sym: 'funke', bedingung: 'Erste Aktivität' },
  { nr: 2, de: 'Der Aufbruch', en: 'The Awakening', text: 'Du hast angefangen, etwas zu verändern.', wochen: 1, sym: 'aufbruch' },
  { nr: 3, de: 'Der Rhythmus', en: 'The Rhythm', text: 'Du findest deinen eigenen Takt.', wochen: 2, sym: 'rhythmus' },
  { nr: 4, de: 'Der Antrieb', en: 'The Momentum', text: 'Aus einzelnen Handlungen entsteht Beständigkeit.', wochen: 4, sym: 'antrieb' },
  { nr: 5, de: 'Das Ritual', en: 'The Ritual', text: 'Dein Ziel bekommt einen festen Platz im Alltag.', wochen: 6, sym: 'ritual' },
  { nr: 6, de: 'Die Verwurzelung', en: 'The Roots', text: 'Was einst eine Entscheidung war, beginnt Wurzeln zu schlagen.', wochen: 10, sym: 'wurzeln' },
  { nr: 7, de: 'Die Selbstverständlichkeit', en: 'The Flow', text: 'Was früher Überwindung kostete, fällt dir leichter.', wochen: 16, sym: 'flow' },
  { nr: 8, de: 'Der Einklang', en: 'The Harmony', text: 'Dein Ziel fügt sich in dein Leben ein.', wochen: 26, sym: 'einklang' },
  { nr: 9, de: 'Die Verkörperung', en: 'The Embodiment', text: 'Dein Handeln spiegelt wider, wer du sein möchtest.', wochen: 39, sym: 'verkoerperung' },
  { nr: 10, de: 'Die Essenz', en: 'The Essence', text: 'Aus einem Ziel ist ein Teil deiner Identität geworden.', wochen: 52, sym: 'essenz' },
];
for (const l of LEVEL) if (!l.bedingung) l.bedingung = `${l.wochen} erfolgreiche ${l.wochen === 1 ? 'Woche' : 'Wochen'}`;

// ---------- Die 12 Fähigkeiten ----------
export const FAEHIGKEITEN = [
  { key: 'ausdauer', name: 'Ausdauer', beispiele: 'Laufen, Radfahren, Schwimmen' },
  { key: 'kraft', name: 'Kraft', beispiele: 'Krafttraining, Klettern' },
  { key: 'wissen', name: 'Wissen', beispiele: 'Lesen, Sprachen, Lernen' },
  { key: 'fokus', name: 'Fokus', beispiele: 'Lernen, Schach, konzentriertes Arbeiten' },
  { key: 'kreativitaet', name: 'Kreativität', beispiele: 'Musik, Malen, Schreiben' },
  { key: 'achtsamkeit', name: 'Achtsamkeit', beispiele: 'Meditation, Journaling' },
  { key: 'balance', name: 'Balance', beispiele: 'Yoga, Spaziergänge, Erholung' },
  { key: 'disziplin', name: 'Disziplin', beispiele: 'Regelmäßige Routinen' },
  { key: 'selbstreflexion', name: 'Selbstreflexion', beispiele: 'Tagebuch, Wochenreflexion' },
  { key: 'verbundenheit', name: 'Verbundenheit', beispiele: 'Freundschaften, Familie' },
  { key: 'geschicklichkeit', name: 'Geschicklichkeit', beispiele: 'Instrumente, Handwerk' },
  { key: 'entdeckergeist', name: 'Entdeckergeist', beispiele: 'Reisen, neue Hobbys' },
];
export const faehigkeit = (key) => FAEHIGKEITEN.find((f) => f.key === key);
/** Punkte pro Aktivität: Haupt-Skill +10, weitere +5 – egal wie anstrengend das Hobby ist */
export const PUNKTE_HAUPT = 10;
export const PUNKTE_NEBEN = 5;

export const istGewohnheit = (z) => z && (z.art === 'zeit' || z.art === 'anzahl');

// ---------- Wochenfortschritt ----------
const wochenSchluessel = (datumIso) => iso(montagDerWoche(ausIso(datumIso)));

/** Anteil 0…1, wie gut das Ziel in einer Woche erfüllt wurde (anteilig, gedeckelt bei 100 %) */
function wochenAnteil(z, eintraegeDerWoche) {
  const soll = Number(z.zielwert) || 1;
  if (z.zeitraum === 'tag') {
    const proTag = new Map();
    for (const e of eintraegeDerWoche) {
      proTag.set(e.datum, (proTag.get(e.datum) || 0) + (z.art === 'zeit' ? (e.dauer_min || 0) : 1));
    }
    let summe = 0;
    for (const v of proTag.values()) summe += Math.min(1, v / soll);
    return Math.min(1, summe / 7);
  }
  const ist = z.art === 'zeit'
    ? eintraegeDerWoche.reduce((s, e) => s + (e.dauer_min || 0), 0)
    : eintraegeDerWoche.length;
  return Math.min(1, ist / soll);
}

/** Alles über ein Gewohnheits-Ziel: Level, Fortschritt, Wochenverlauf, Punkte */
export function zielStatus(z, alleEintraege) {
  const eigene = alleEintraege.filter((e) => e.ziel_id === z.id).sort((a, b) => a.datum.localeCompare(b.datum));
  const proWoche = new Map();
  for (const e of eigene) {
    const k = wochenSchluessel(e.datum);
    if (!proWoche.has(k)) proWoche.set(k, []);
    proWoche.get(k).push(e);
  }
  const dieseWoche = iso(montagDerWoche(heute()));
  const verlauf = [];          // [{ montag, anteil }] von der ersten Aktivität bis heute
  let erfolgreicheWochen = 0;
  if (eigene.length) {
    let mo = montagDerWoche(ausIso(eigene[0].datum));
    while (iso(mo) <= dieseWoche) {
      const anteil = wochenAnteil(z, proWoche.get(iso(mo)) || []);
      verlauf.push({ montag: iso(mo), anteil });
      erfolgreicheWochen += anteil;
      mo = plusTage(mo, 7);
    }
  }
  erfolgreicheWochen = Math.round(erfolgreicheWochen * 100) / 100;
  let level = 0;
  if (eigene.length) for (const l of LEVEL) if (erfolgreicheWochen >= l.wochen) level = l.nr;
  const naechstes = LEVEL[level] ?? null; // LEVEL ist 0-basiert, also das nächste
  const aktuell = LEVEL[level - 1] ?? null;
  const fortschritt = !naechstes ? 1
    : level === 0 ? 0
      : Math.max(0, Math.min(1, (erfolgreicheWochen - aktuell.wochen) / (naechstes.wochen - aktuell.wochen)));
  const punkte = eigene.length * (z.faehigkeiten?.length
    ? PUNKTE_HAUPT + PUNKTE_NEBEN * (z.faehigkeiten.length - 1) : 0);
  const dauerMin = eigene.reduce((s, e) => s + (e.dauer_min || 0), 0);
  return {
    eigene, verlauf, erfolgreicheWochen, level, aktuell, naechstes, fortschritt, punkte, dauerMin,
    aktivitaeten: eigene.length,
    dieseWoche: verlauf.find((v) => v.montag === dieseWoche)?.anteil ?? 0,
  };
}

/** Skill Points je Fähigkeit über alle Ziele */
export function skillPunkte(ziele, eintraege) {
  const punkte = Object.fromEntries(FAEHIGKEITEN.map((f) => [f.key, 0]));
  const anzahl = Object.fromEntries(FAEHIGKEITEN.map((f) => [f.key, 0]));
  for (const z of ziele.filter(istGewohnheit)) {
    const n = eintraege.filter((e) => e.ziel_id === z.id).length;
    (z.faehigkeiten || []).forEach((k, i) => {
      if (!(k in punkte)) return;
      punkte[k] += n * (i === 0 ? PUNKTE_HAUPT : PUNKTE_NEBEN);
      anzahl[k] += n;
    });
  }
  return { punkte, anzahl };
}

// ---------- Abzeichen ----------
export const ABZEICHEN = [
  { key: 'first-step', gruppe: 'Beständigkeit', name: 'First Step', text: 'Erste Aktivität', sym: 'schritte' },
  { key: 'on-fire', gruppe: 'Beständigkeit', name: 'On Fire', text: '4 erfolgreiche Wochen', sym: 'antrieb' },
  { key: 'steady-soul', gruppe: 'Beständigkeit', name: 'Steady Soul', text: '10 erfolgreiche Wochen', sym: 'anker' },
  { key: 'deep-roots', gruppe: 'Beständigkeit', name: 'Deep Roots', text: '6 Monate Beständigkeit', sym: 'baum' },
  { key: 'full-circle', gruppe: 'Beständigkeit', name: 'Full Circle', text: 'Ein Jahr mit einem Ziel', sym: 'sonne' },
  { key: 'timeless', gruppe: 'Beständigkeit', name: 'Timeless', text: 'Zwei Jahre mit einem Ziel', sym: 'flow' },
  { key: 'explorer', gruppe: 'Persönliche Entwicklung', name: 'The Explorer', text: 'Ein neues Hobby begonnen', sym: 'feder' },
  { key: 'pathfinder', gruppe: 'Persönliche Entwicklung', name: 'Pathfinder', text: 'Erstes Ziel selbst definiert', sym: 'kompass' },
  { key: 'phoenix', gruppe: 'Persönliche Entwicklung', name: 'The Phoenix', text: 'Nach einer Pause zurückgekehrt', sym: 'phoenix' },
  { key: 'inner-peace', gruppe: 'Persönliche Entwicklung', name: 'Inner Peace', text: '30 Achtsamkeitsaktivitäten', sym: 'achtsamkeit' },
  { key: 'creative-mind', gruppe: 'Persönliche Entwicklung', name: 'Creative Mind', text: '30 kreative Aktivitäten', sym: 'wissen' },
  { key: 'the-balance', gruppe: 'Persönliche Entwicklung', name: 'The Balance', text: '3 Lebensbereiche in einer Woche gepflegt', sym: 'balance' },
  { key: 'curious-soul', gruppe: 'Persönliche Entwicklung', name: 'Curious Soul', text: '30 Lernaktivitäten', sym: 'selbstreflexion' },
  { key: 'self-care', gruppe: 'Persönliche Entwicklung', name: 'Self Care', text: '10 bewusste Erholungsaktivitäten', sym: 'herz' },
  { key: 'architect', gruppe: 'Persönliche Entwicklung', name: 'The Architect', text: '5 Ziele auf Level 5 gebracht', sym: 'krone' },
];

/** Welche Abzeichen sind (rechnerisch) erreicht? */
export function abzeichenErreicht(ziele, eintraege, status) {
  const gewohnheiten = ziele.filter(istGewohnheit);
  const st = gewohnheiten.map((z) => status.get(z.id)).filter(Boolean);
  const maxWochen = Math.max(0, ...st.map((s) => s.erfolgreicheWochen));
  const tageMitZiel = Math.max(0, ...st.filter((s) => s.eigene.length).map((s) => {
    const erste = ausIso(s.eigene[0].datum);
    const letzte = ausIso(s.eigene[s.eigene.length - 1].datum);
    // "mit einem Ziel": von der ersten Aktivität bis heute, und zuletzt noch dabei (≤ 3 Wochen her)
    return (heute() - letzte) / 864e5 <= 21 ? (heute() - erste) / 864e5 : 0;
  }));
  const { anzahl } = skillPunkte(ziele, eintraege);
  const phoenix = st.some((s) => s.eigene.some((e, i) => i > 0
    && (ausIso(e.datum) - ausIso(s.eigene[i - 1].datum)) / 864e5 >= 14));
  const bereichProWoche = new Map();
  for (const e of eintraege) {
    const z = gewohnheiten.find((x) => x.id === e.ziel_id);
    if (!z) continue;
    const k = wochenSchluessel(e.datum);
    if (!bereichProWoche.has(k)) bereichProWoche.set(k, new Set());
    bereichProWoche.get(k).add(z.eltern_id || `ohne:${z.id}`);
  }
  const begonnen = st.filter((s) => s.eigene.length).length;
  return {
    'first-step': eintraege.length > 0,
    'on-fire': maxWochen >= 4,
    'steady-soul': maxWochen >= 10,
    'deep-roots': maxWochen >= 26,
    'full-circle': tageMitZiel >= 365,
    timeless: tageMitZiel >= 730,
    explorer: begonnen >= 2,
    pathfinder: gewohnheiten.length >= 1,
    phoenix,
    'inner-peace': anzahl.achtsamkeit >= 30,
    'creative-mind': anzahl.kreativitaet >= 30,
    'the-balance': [...bereichProWoche.values()].some((s) => s.size >= 3),
    'curious-soul': anzahl.wissen >= 30,
    'self-care': anzahl.balance >= 10,
    architect: st.filter((s) => s.level >= 5).length >= 5,
  };
}

// ---------- Farben der Lebensbereiche ----------
// Geprüfte Palette (dataviz-Validator), Reihenfolge = Sicherheit für Farbfehlsichtige.
export const BEREICH_FARBEN = [
  { dunkel: '#338ced', hell: '#257de0' },
  { dunkel: '#e76624', hell: '#f47230' },
  { dunkel: '#00a888', hell: '#00b894' },
  { dunkel: '#9887ef', hell: '#6a4ce2' },
  { dunkel: '#e24d8b', hell: '#ee7fac' },
  { dunkel: '#d28e05', hell: '#f2a600' },
];
export const STANDARD_BEREICHE = ['Bewegung', 'Kreativität', 'Achtsamkeit', 'Wissen', 'Verbundenheit', 'Erholung'];
