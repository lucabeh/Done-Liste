// Meine Reise – Ziellevel, Fähigkeiten, Abzeichen und Charakterklassen (reine Berechnung, keine Oberfläche).
// Grundsätze aus dem Konzept:
//  • Fortschritt misst sich am EIGENEN Ziel (1×/Woche levelt so schnell wie 5×/Woche)
//  • anteilig: 2 von 3 geschafft = 2/3 Wochenfortschritt; mehr als 100 % zählt nicht extra
//  • kein Levelverlust; Pausen sind kein Rückschritt
//  • Punkte gibt es nur für echte Aktivitäten – und nur für die Fähigkeiten, die beim Eintragen am Ziel hingen
import { iso, ausIso, plusTage, montagDerWoche, heute } from './datum.js';
import { ICONS } from './symbole.js';

// ---------- Symbole (24×24, Linienstil, currentColor) ----------
export const SYMBOL = {
  // Level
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
  // Fähigkeiten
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
  flagge: '<path d="M5.5 21V3.5M5.5 4.5h12.5l-2.5 4 2.5 4H5.5"/>',
  sanduhr: '<path d="M6.5 3.5h11M6.5 20.5h11M7.5 3.5c0 5 9 6.5 9 8.5s-9 3.5-9 8.5M16.5 3.5c0 5-9 6.5-9 8.5s9 3.5 9 8.5"/>',
  kalender: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 9.5h16M8.5 3v4M15.5 3v4M8.5 14.5l2.5 2.5 4.5-4.5"/>',
  schloss: '<rect x="5.5" y="10.5" width="13" height="10" rx="2"/><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3M12 14.5v2.5"/>',
  // Charakterklassen
  schwerter: '<path d="M5 5l9.5 9.5M12.5 16.5l4-4M14.5 14.5L19 19M19 5l-9.5 9.5M7.5 12.5l4 4M9.5 14.5L5 19"/>',
  lotus: '<path d="M12 19c-2.5-1.8-3.5-4.5-3.5-7S10 7 12 5c2 2 3.5 4.5 3.5 7s-1 5.2-3.5 7z"/><path d="M12 19c-3.5 0-7-2.2-8-6.5 2.8-.3 5 .4 6.5 2M12 19c3.5 0 7-2.2 8-6.5-2.8-.3-5 .4-6.5 2"/>',
  zirkel: '<circle cx="12" cy="4.5" r="1.6"/><path d="M11.2 6L6 20.5M12.8 6L18 20.5M7.8 15h8.4"/>',
  schild: '<path d="M12 3l7 3v6c0 4.7-3 7.9-7 9-4-1.1-7-4.3-7-9V6z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/>',
  kolben: '<path d="M9.5 3.5h5M10.5 3.5v5.5L5.2 18a2 2 0 0 0 1.7 3h10.2a2 2 0 0 0 1.7-3l-5.3-9V3.5"/><path d="M7.3 15h9.4"/>',
  hammer: '<path d="M12 7l2.5-2.5 5 5L17 12zM14.5 9.5L4.5 19.5"/>',
  gipfel: '<path d="M2.5 19.5L9 9l4 6.5 2.5-3.5 6 7.5z"/><path d="M9 9V3.5l3.5 1.4L9 6.3"/>',
  mond: '<path d="M18 15.5A7 7 0 0 1 9.5 6a7 7 0 1 0 8.5 9.5z"/><path d="M17.5 3.5v4M15.5 5.5h4"/>',
  yinyang: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a4.25 4.25 0 0 1 0 8.5 4.25 4.25 0 0 0 0 8.5"/><circle cx="12" cy="7.75" r=".9"/><circle cx="12" cy="16.25" r=".9"/>',
  stern: '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6l-5.4 2.9 1.2-6-4.5-4.2 6.1-.7z"/>',
  aufstieg: '<path d="M4 19.5l5-5 3 3 8-8M15 9.5h5v5"/>',
  // Ziel-Symbole
  laufen: '<path d="M3 17V9.5l3 1.5 3-3.5c1.5 2.5 3.5 4.5 7 5.5l3.5 1A1.5 1.5 0 0 1 21 15.5V17z"/><path d="M3 20.5h18"/>',
  rad: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l3.5-7.5H15M9.5 8.5L13 16l3-7.5 2 7.5M8 6h3"/>',
  schwimmen: '<path d="M3 15.5c2 0 2.5 1.5 4.5 1.5s2.5-1.5 4.5-1.5 2.5 1.5 4.5 1.5 2.5-1.5 4.5-1.5M3 19.5c2 0 2.5 1.5 4.5 1.5s2.5-1.5 4.5-1.5 2.5 1.5 4.5 1.5 2.5-1.5 4.5-1.5"/><circle cx="16.5" cy="7" r="2"/><path d="M5.5 13l4.5-5 3.5 3.5"/>',
  yoga: '<circle cx="12" cy="5" r="2"/><path d="M12 7.5v6M4.5 10l7.5 2 7.5-2M8 20l4-6.5 4 6.5"/>',
  pfote: '<circle cx="6.5" cy="10" r="1.7"/><circle cx="9.8" cy="6.2" r="1.7"/><circle cx="14.2" cy="6.2" r="1.7"/><circle cx="17.5" cy="10" r="1.7"/><path d="M12 11.5c-2.8 0-5.5 4-5.5 6.3 0 1.5 1.2 2.3 2.6 2 1.1-.3 2-.6 2.9-.6s1.8.3 2.9.6c1.4.3 2.6-.5 2.6-2 0-2.3-2.7-6.3-5.5-6.3z"/>',
  film: '<rect x="3.5" y="9.5" width="17" height="10.5" rx="1.5"/><path d="M3.5 9.5 4.3 5l15.8-1.4.4 3.5zM8.3 4.6l2 4.4M13.3 4.2l2 4.4M10.5 12.5v5l4-2.5z"/>',
  entspannen: '<path d="M2.5 18.5 8 11l3.5 4.5 2.8-3.3 7.2 6.3"/><circle cx="16.5" cy="6.5" r="2.3"/><path d="M2.5 21h19"/>',
  buch: '<path d="M5 4.5h11a2 2 0 0 1 2 2v13H7a2 2 0 0 1-2-2zM5 17.5a2 2 0 0 1 2-2h11"/>',
  sprache: '<path d="M4 5.5h10v7H8l-4 3zM14 9.5h6v6.5l-3-2.5h-3"/>',
  pinsel: '<path d="M19 4.5l-8.5 9M10.5 13.5c-2 0-3.5 1.5-3.5 3.5 0 1.3-.8 2.3-2 2.8 4.5.8 8-1 8-4.3"/>',
  stift: '<path d="M15.5 4.5l4 4L9 19H5v-4z"/><path d="M13.5 6.5l4 4"/>',
  kamera: '<path d="M4 8h3.5l1.5-2.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13.5" r="3.5"/>',
  kochen: '<path d="M4 11h16v2a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7zM2.5 11h19M9 7.5c0-1.5 1-1.5 1-3M13 7.5c0-1.5 1-1.5 1-3"/>',
  pflanze: '<path d="M12 20v-8M12 12c0-4-3-6-7-6 0 4 3 6 7 6zM12 14c0-3.5 2.5-5.5 6.5-5.5 0 3.5-2.5 5.5-6.5 5.5zM7 20h10"/>',
  code: '<path d="M8.5 7.5L4 12l4.5 4.5M15.5 7.5L20 12l-4.5 4.5M13.5 5l-3 14"/>',
  ich: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>',
};
// Icon-Set „Planit. / Ascension“ ersetzt die gleichnamigen Symbole; nicht enthaltene bleiben als Rückfall.
Object.assign(SYMBOL, ICONS);

export function symbol(name, klasse = '') {
  return `<svg class="sym ${klasse}" viewBox="0 0 24 24" aria-hidden="true">${SYMBOL[name] ?? SYMBOL.funke}</svg>`;
}

/** Symbole, die man einem Ziel geben kann */
export const ZIEL_SYMBOLE = [
  ['laufen', 'Laufen'], ['rad', 'Radfahren'], ['schwimmen', 'Schwimmen'], ['kraft', 'Krafttraining'],
  ['yoga', 'Yoga'], ['lotus', 'Meditation'], ['gipfel', 'Wandern'], ['buch', 'Lesen'],
  ['sprache', 'Sprachen'], ['geschicklichkeit', 'Musik'], ['pinsel', 'Malen'], ['stift', 'Schreiben'],
  ['kamera', 'Fotografie'], ['kochen', 'Kochen'], ['pflanze', 'Garten'], ['code', 'Programmieren'],
  ['verbundenheit', 'Freunde & Familie'], ['herz', 'Selbstfürsorge'], ['mond', 'Schlaf'], ['pfote', 'Haustier'],
  ['film', 'Filme & Serien'], ['entspannen', 'Entspannen'], ['funke', 'Sonstiges'],
];
export const zielSymbol = (z) => z?.symbol || z?.faehigkeiten?.[0] || 'funke';

// ---------- Die 10 Level ----------
export const LEVEL = [
  { nr: 1, de: 'Der Funke', text: 'Eine Idee wird zur Handlung.', wochen: 0, sym: 'funke', bedingung: 'Erste Aktivität' },
  { nr: 2, de: 'Der Aufbruch', text: 'Du hast angefangen, etwas zu verändern.', wochen: 1, sym: 'aufbruch' },
  { nr: 3, de: 'Der Rhythmus', text: 'Du findest deinen eigenen Takt.', wochen: 2, sym: 'rhythmus' },
  { nr: 4, de: 'Der Antrieb', text: 'Aus einzelnen Handlungen entsteht Beständigkeit.', wochen: 4, sym: 'antrieb' },
  { nr: 5, de: 'Das Ritual', text: 'Dein Ziel bekommt einen festen Platz im Alltag.', wochen: 6, sym: 'ritual' },
  { nr: 6, de: 'Die Verwurzelung', text: 'Was einst eine Entscheidung war, beginnt Wurzeln zu schlagen.', wochen: 10, sym: 'wurzeln' },
  { nr: 7, de: 'Die Selbstverständlichkeit', text: 'Was früher Überwindung kostete, fällt dir leichter.', wochen: 16, sym: 'flow' },
  { nr: 8, de: 'Der Einklang', text: 'Dein Ziel fügt sich in dein Leben ein.', wochen: 26, sym: 'einklang' },
  { nr: 9, de: 'Die Verkörperung', text: 'Dein Handeln spiegelt wider, wer du sein möchtest.', wochen: 39, sym: 'verkoerperung' },
  { nr: 10, de: 'Die Essenz', text: 'Aus einem Ziel ist ein Teil deiner Identität geworden.', wochen: 52, sym: 'essenz' },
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
// ---------- Stärke einer Fähigkeit (0–100) und Ränge ----------
// Erfahrungspunkte (EP) sammeln sich für immer. Die STÄRKE ist deine aktuelle Form:
//  • jede Aktivität schließt einen Teil der Lücke bis 100 → anfangs schnell, später langsam
//    (≈ 100 Aktivitäten à 40 min im Jahr ≈ 95 = Legende)
//  • nach 14 Tagen ohne diese Fähigkeit baut sie ab (4 % pro Woche) – nie unter die Hälfte des Bestwerts
//  • Comeback: unter 90 % des Bestwerts wächst sie doppelt so schnell (Muskelgedächtnis)
export const RAENGE = [
  { nr: 1, ab: 1, name: 'Anfänger' },
  { nr: 2, ab: 20, name: 'Lehrling' },
  { nr: 3, ab: 40, name: 'Geübt' },
  { nr: 4, ab: 60, name: 'Erfahren' },
  { nr: 5, ab: 80, name: 'Meister' },
  { nr: 6, ab: 95, name: 'Legende' },
];
export const rangVon = (wert) => RAENGE.filter((r) => wert >= r.ab).length;
export const rangName = (wert) => RAENGE[rangVon(wert) - 1]?.name ?? 'Unentdeckt';
export const SCHONFRIST_TAGE = 14;
export const ABBAU_PRO_WOCHE = 0.04;
export const BODEN_ANTEIL = 0.5;
/** Anteil der Lücke bis 100, den eine Aktivität mit p EP schließt (40 min Haupt-Fähigkeit = 3 %) */
export const zuwachsAnteil = (p) => Math.min(0.06, 0.0075 * p);
/** Stärke-Schwellen der drei Fähigkeits-Abzeichen (Bronze/Silber/Gold) = Lehrling, Erfahren, Meister */
export const SKILL_STUFEN = [20, 60, 80];
export const skillStufe = (wert) => SKILL_STUFEN.filter((s) => wert >= s).length;

export const istGewohnheit = (z) => z && (z.art === 'zeit' || z.art === 'anzahl');

// ---------- Punkte pro Aktivität ----------
/** Minuten einer Aktivität; ohne Angabe: km × 6 bzw. 20 Minuten */
function minutenVon(z, e) {
  if (e.dauer_min) return e.dauer_min;
  if (e.wert && z?.einheit && /^km$/i.test(z.einheit.trim())) return e.wert * 6;
  return 20;
}
/** Haupt-Fähigkeit: 1 Punkt je 10 Minuten (mind. 2, höchstens 12); weitere: die Hälfte (mind. 1) */
export function punkteFuerEintrag(z, e) {
  const skills = z?.faehigkeiten ?? [];
  if (!skills.length) return {};
  const haupt = Math.max(2, Math.min(12, Math.round(minutenVon(z, e) / 10)));
  const neben = Math.max(1, Math.round(haupt / 2));
  return Object.fromEntries(skills.map((k, i) => [k, i === 0 ? haupt : neben]));
}
/** Gespeicherte Punkte eines Eintrags; alte Einträge (vor dem Update) mit den aktuellen Fähigkeiten */
export const eintragPunkte = (e, z) => e.punkte ?? punkteFuerEintrag(z, e);
const summeVon = (p) => Object.values(p || {}).reduce((a, b) => a + b, 0);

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
  // Wann wurde welches Level erreicht? (Datum der letzten Aktivität in der Woche, die es geschafft hat)
  const levelAm = {};
  if (eigene.length) {
    levelAm[1] = eigene[0].datum;
    let summe = 0;
    for (const v of verlauf) {
      summe += v.anteil;
      const woche = proWoche.get(v.montag);
      for (const l of LEVEL) if (l.wochen > 0 && !levelAm[l.nr] && summe + 1e-9 >= l.wochen && woche?.length) levelAm[l.nr] = woche.at(-1).datum;
    }
  }
  let level = 0;
  if (eigene.length) for (const l of LEVEL) if (erfolgreicheWochen >= l.wochen) level = l.nr;
  const naechstes = LEVEL[level] ?? null; // LEVEL ist 0-basiert, also das nächste
  const aktuell = LEVEL[level - 1] ?? null;
  const fortschritt = !naechstes ? 1
    : level === 0 ? 0
      : Math.max(0, Math.min(1, (erfolgreicheWochen - aktuell.wochen) / (naechstes.wochen - aktuell.wochen)));
  const punkteJe = {};
  for (const e of eigene) for (const [k, p] of Object.entries(eintragPunkte(e, z))) punkteJe[k] = (punkteJe[k] || 0) + p;
  const dauerMin = eigene.reduce((s, e) => s + (e.dauer_min || 0), 0);
  return {
    eigene, verlauf, erfolgreicheWochen, level, aktuell, naechstes, fortschritt, punkteJe, punkte: summeVon(punkteJe), dauerMin, levelAm,
    vorschlag: z.flexibel ? haeufigkeitsVorschlag(verlauf, proWoche, dieseWoche) : null,
    aktivitaeten: eigene.length,
    fehlendeWochen: naechstes ? Math.max(0, Math.round((naechstes.wochen - erfolgreicheWochen) * 10) / 10) : 0,
    dieseWoche: verlauf.find((v) => v.montag === dieseWoche)?.anteil ?? 0,
  };
}

/** Flexible Ziele: nach 3 abgeschlossenen Wochen einen festen Wert vorschlagen (Ø der letzten 4 Wochen) */
function haeufigkeitsVorschlag(verlauf, proWoche, dieseWoche) {
  const fertig = verlauf.filter((v) => v.montag < dieseWoche).slice(-4);
  if (fertig.length < 3) return null;
  const schnitt = fertig.reduce((s, v) => s + (proWoche.get(v.montag)?.length || 0), 0) / fertig.length;
  return { schnitt: Math.round(schnitt * 10) / 10, wert: Math.max(1, Math.round(schnitt)), wochen: fertig.length };
}

/** Punkte je Fähigkeit über alle Ziele (optional nur Einträge ab `seit` = ISO-Datum) */
export function skillPunkte(ziele, eintraege, seit = null) {
  const punkte = Object.fromEntries(FAEHIGKEITEN.map((f) => [f.key, 0]));
  const anzahl = Object.fromEntries(FAEHIGKEITEN.map((f) => [f.key, 0]));
  const zielVon = new Map(ziele.map((z) => [z.id, z]));
  for (const e of eintraege) {
    if (seit && e.datum < seit) continue;
    const z = zielVon.get(e.ziel_id);
    if (!istGewohnheit(z)) continue;
    for (const [k, p] of Object.entries(eintragPunkte(e, z))) {
      if (!(k in punkte)) continue;
      punkte[k] += p;
      anzahl[k] += 1;
    }
  }
  return { punkte, anzahl, summe: summeVon(punkte) };
}

const tageZwischen = (a, b) => Math.round((b - a) / 864e5);

/**
 * Stärke aller Fähigkeiten, Schritt für Schritt aus den Aktivitäten berechnet.
 * je[skill] = { wert, best, ep, anzahl, letzte (Date), ruhtTage, bautAb, raenge: [{ nr, datum, ziel }] }
 * zuwachs: Eintrag-ID → { skill: +Stärke }
 */
export function skillStaerke(ziele, eintraege, bis = heute()) {
  const zielVon = new Map(ziele.map((z) => [z.id, z]));
  const liste = eintraege.filter((e) => istGewohnheit(zielVon.get(e.ziel_id)) && ausIso(e.datum) <= bis)
    .sort((a, b) => a.datum.localeCompare(b.datum) || String(a.erstellt_am ?? '').localeCompare(String(b.erstellt_am ?? '')));
  const je = Object.fromEntries(FAEHIGKEITEN.map((f) => [f.key, { wert: 0, best: 0, ep: 0, anzahl: 0, letzte: null, raenge: [] }]));
  const zuwachs = new Map();
  const abbau = (s, datum) => {
    if (!s.letzte) return;
    const ruhe = tageZwischen(s.letzte, datum) - SCHONFRIST_TAGE;
    if (ruhe > 0) s.wert = Math.max(s.best * BODEN_ANTEIL, s.wert * Math.pow(1 - ABBAU_PRO_WOCHE, ruhe / 7));
  };
  for (const e of liste) {
    const z = zielVon.get(e.ziel_id);
    const d = ausIso(e.datum);
    const plus = {};
    for (const [k, p] of Object.entries(eintragPunkte(e, z))) {
      const s = je[k];
      if (!s || !(p > 0)) continue;
      abbau(s, d);
      const vorher = s.wert;
      const bestVorher = s.best;
      const comeback = s.wert < s.best * 0.9 ? 2 : 1;
      s.wert = Math.min(100, s.wert + (100 - s.wert) * zuwachsAnteil(p) * comeback);
      s.best = Math.max(s.best, s.wert);
      s.ep += p;
      s.anzahl += 1;
      s.letzte = d;
      plus[k] = s.wert - vorher;
      for (const r of RAENGE) if (bestVorher < r.ab && s.best >= r.ab) s.raenge.push({ nr: r.nr, datum: e.datum, ziel: z.name, zielId: z.id });
    }
    zuwachs.set(e.id, plus);
  }
  for (const s of Object.values(je)) {
    abbau(s, bis);
    s.ruhtTage = s.letzte ? tageZwischen(s.letzte, bis) : null;
    s.bautAb = s.ruhtTage !== null && s.ruhtTage > SCHONFRIST_TAGE && s.wert > s.best * BODEN_ANTEIL + 0.05;
  }
  return { je, zuwachs };
}

/** Stärke-Zuwachs, den ein (neuer) Eintrag bringt – für die Meldung direkt nach dem Eintragen */
export function staerkeZuwachs(ziele, eintraege, neu) {
  return skillStaerke(ziele, [...eintraege.filter((e) => e.id !== neu.id), neu]).zuwachs.get(neu.id) ?? {};
}

/** "+1,2 Ausdauer · +0,6 Disziplin" */
export const staerkeText = (plus) => Object.entries(plus || {}).filter(([, n]) => n >= 0.05)
  .sort((a, b) => b[1] - a[1])
  .map(([k, n]) => `+${String(Math.round(n * 10) / 10).replace('.', ',')} ${faehigkeit(k)?.name ?? k}`).join(' · ');

/** Die zuletzt eingetragene Aktivität (für den grünen Zuwachs) */
export function letzteAktivitaet(ziele, eintraege, staerke = null) {
  const zielVon = new Map(ziele.map((z) => [z.id, z]));
  const e = eintraege.filter((x) => istGewohnheit(zielVon.get(x.ziel_id)))
    .reduce((a, b) => (!a || (b.erstellt_am ?? b.datum) > (a.erstellt_am ?? a.datum) ? b : a), null);
  if (!e) return null;
  const z = zielVon.get(e.ziel_id);
  return { e, z, punkte: eintragPunkte(e, z), staerke: staerke?.zuwachs.get(e.id) ?? {} };
}

// ---------- Abzeichen ----------
// Jedes Abzeichen hat einen Zielwert (soll) und liest seinen Ist-Wert aus dem Kontext –
// so lässt sich auch bei gesperrten Abzeichen zeigen, was noch fehlt.
// rang: 1 = leicht, 2 = mittel, 3 = selten – bestimmt die Top-Abzeichen beim Charakter
const ABZ = (gruppe, key, name, text, sym, soll, wert, extra = {}) => ({ gruppe, key, name, text, sym, soll, wert, rang: 1, ...extra });
const SKILL_NAMEN = {
  ausdauer: ['Erste Meter', 'Langstrecke', 'Unermüdlich'],
  kraft: ['Erste Wiederholung', 'Stahlhart', 'Unerschütterlich'],
  wissen: ['Wissbegierig', 'Bücherwurm', 'Gelehrt'],
  fokus: ['Gesammelt', 'Tiefenschärfe', 'Laserblick'],
  kreativitaet: ['Erster Pinselstrich', 'Ideenquelle', 'Schöpfergeist'],
  achtsamkeit: ['Erster Atemzug', 'Stille Mitte', 'Tiefe Ruhe'],
  balance: ['Durchatmen', 'Im Gleichgewicht', 'Ausgewogen'],
  disziplin: ['Dranbleiben', 'Willensstark', 'Eiserner Wille'],
  selbstreflexion: ['Erste Seite', 'Spiegelblick', 'Selbstkenner'],
  verbundenheit: ['Erstes Treffen', 'Gute Gesellschaft', 'Herzensmensch'],
  geschicklichkeit: ['Erster Handgriff', 'Fingerfertig', 'Meisterhand'],
  entdeckergeist: ['Neugierig', 'Grenzgänger', 'Weltentdecker'],
};
const ABZEICHEN_ROH = [
  ABZ('Beständigkeit', 'first-step', 'Erster Schritt', 'Erste Aktivität', 'schritte', 1, (k) => k.aktivitaeten),
  ABZ('Beständigkeit', 'on-fire', 'Feuer gefangen', '4 erfolgreiche Wochen mit einem Ziel', 'antrieb', 4, (k) => k.maxWochen, { rang: 2 }),
  ABZ('Beständigkeit', 'steady-soul', 'Fester Anker', '10 erfolgreiche Wochen mit einem Ziel', 'anker', 10, (k) => k.maxWochen, { rang: 2 }),
  ABZ('Beständigkeit', 'deep-roots', 'Tiefe Wurzeln', '26 erfolgreiche Wochen (ein halbes Jahr)', 'baum', 26, (k) => k.maxWochen, { rang: 3 }),
  ABZ('Beständigkeit', 'full-circle', 'Ein voller Kreis', 'Ein Jahr mit einem Ziel', 'sonne', 365, (k) => k.tageMitZiel, { rang: 3, einheit: 'Tage' }),
  ABZ('Beständigkeit', 'timeless', 'Zeitlos', 'Zwei Jahre mit einem Ziel', 'flow', 730, (k) => k.tageMitZiel, { rang: 3, einheit: 'Tage' }),
  ABZ('Persönliche Entwicklung', 'pathfinder', 'Eigener Weg', 'Erstes Ziel selbst festgelegt', 'kompass', 1, (k) => k.ziele),
  ABZ('Persönliche Entwicklung', 'explorer', 'Neues Terrain', 'Ein zweites Hobby begonnen', 'feder', 2, (k) => k.begonnen),
  ABZ('Persönliche Entwicklung', 'phoenix', 'Phönix', 'Nach mindestens 14 Tagen Pause zurückgekehrt', 'phoenix', 1, (k) => (k.phoenix ? 1 : 0), { rang: 2 }),
  ABZ('Persönliche Entwicklung', 'the-balance', 'Drei Welten', '3 Lebensbereiche in einer Woche gepflegt', 'balance', 3, (k) => k.maxBereicheWoche, { rang: 2 }),
  ABZ('Persönliche Entwicklung', 'inner-peace', 'Innerer Frieden', '30 Achtsamkeits-Aktivitäten', 'achtsamkeit', 30, (k) => k.anzahl.achtsamkeit, { rang: 2 }),
  ABZ('Persönliche Entwicklung', 'creative-mind', 'Kreativer Kopf', '30 kreative Aktivitäten', 'kreativitaet', 30, (k) => k.anzahl.kreativitaet, { rang: 2 }),
  ABZ('Persönliche Entwicklung', 'curious-soul', 'Neugierige Seele', '30 Lern-Aktivitäten', 'wissen', 30, (k) => k.anzahl.wissen, { rang: 2 }),
  ABZ('Persönliche Entwicklung', 'self-care', 'Selbstfürsorge', '10 bewusste Erholungs-Aktivitäten', 'herz', 10, (k) => k.anzahl.balance),
  ABZ('Persönliche Entwicklung', 'architect', 'Baumeister', '5 Ziele auf Level 5 gebracht', 'krone', 5, (k) => k.zieleAbLevel5, { rang: 3 }),
  ABZ('Strecke & Zeit', 'woche-7', 'Volle Woche', '7 Aktivitäten in einer Woche', 'kalender', 7, (k) => k.maxAktivitaetenWoche, { rang: 2 }),
  ABZ('Strecke & Zeit', 'std-10', 'Zehn Stunden', '10 Stunden Zeit für dich', 'sanduhr', 10, (k) => k.stunden, { einheit: 'h' }),
  ABZ('Strecke & Zeit', 'std-50', 'Fünfzig Stunden', '50 Stunden Zeit für dich', 'sanduhr', 50, (k) => k.stunden, { rang: 2, einheit: 'h' }),
  ABZ('Strecke & Zeit', 'std-100', 'Hundert Stunden', '100 Stunden Zeit für dich', 'sanduhr', 100, (k) => k.stunden, { rang: 3, einheit: 'h' }),
  ABZ('Strecke & Zeit', 'km-10', 'Erste Zehn', '10 km insgesamt', 'flagge', 10, (k) => k.km, { einheit: 'km' }),
  ABZ('Strecke & Zeit', 'km-42', 'Marathon-Distanz', '42,2 km insgesamt', 'flagge', 42.2, (k) => k.km, { rang: 2, einheit: 'km' }),
  ABZ('Strecke & Zeit', 'km-100', 'Hundert Kilometer', '100 km insgesamt', 'flagge', 100, (k) => k.km, { rang: 2, einheit: 'km' }),
  ABZ('Strecke & Zeit', 'km-500', 'Fünfhundert Kilometer', '500 km insgesamt', 'flagge', 500, (k) => k.km, { rang: 3, einheit: 'km' }),
  ...FAEHIGKEITEN.flatMap((f) => SKILL_STUFEN.map((soll, i) => ABZ('Fähigkeiten', `skill-${f.key}-${i + 1}`, SKILL_NAMEN[f.key][i],
    `${f.name} erreicht Rang ${rangName(soll)} (Stärke ${soll})`, f.key, soll, (k) => k.best[f.key],
    { skill: f.key, stufe: i + 1, rang: i + 1, einheit: 'Stärke' }))),
];
// eigene Symbole je Abzeichen (Fähigkeits-Abzeichen zeigen das Fähigkeits-Symbol in Bronze/Silber/Gold)
export const ABZEICHEN = ABZEICHEN_ROH.map((a) => (a.skill || !SYMBOL[`abzeichen-${a.key}`] ? a : { ...a, sym: `abzeichen-${a.key}` }));

/** Kennzahlen, aus denen alle Abzeichen ihren Ist-Wert lesen */
function abzeichenKontext(ziele, eintraege, status) {
  const gewohnheiten = ziele.filter(istGewohnheit);
  const ids = new Set(gewohnheiten.map((z) => z.id));
  const eigene = eintraege.filter((e) => ids.has(e.ziel_id));
  const st = gewohnheiten.map((z) => status.get(z.id)).filter(Boolean);
  const tageMitZiel = Math.max(0, ...st.filter((s) => s.eigene.length).map((s) => {
    const erste = ausIso(s.eigene[0].datum);
    const letzte = ausIso(s.eigene[s.eigene.length - 1].datum);
    // "mit einem Ziel": von der ersten Aktivität bis heute, und zuletzt noch dabei (≤ 3 Wochen her)
    return (heute() - letzte) / 864e5 <= 21 ? Math.round((heute() - erste) / 864e5) : 0;
  }));
  const bereichProWoche = new Map();
  const proWoche = new Map();
  for (const e of eigene) {
    const z = gewohnheiten.find((x) => x.id === e.ziel_id);
    const k = wochenSchluessel(e.datum);
    if (!bereichProWoche.has(k)) bereichProWoche.set(k, new Set());
    bereichProWoche.get(k).add(z.eltern_id || `ohne:${z.id}`);
    proWoche.set(k, (proWoche.get(k) || 0) + 1);
  }
  const kmZiele = new Set(gewohnheiten.filter((z) => /^km$/i.test((z.einheit || '').trim())).map((z) => z.id));
  const { punkte, anzahl } = skillPunkte(ziele, eintraege);
  const { je } = skillStaerke(ziele, eintraege);
  const best = Object.fromEntries(Object.entries(je).map(([k, x]) => [k, Math.floor(x.best)]));
  return {
    aktivitaeten: eigene.length,
    ziele: gewohnheiten.length,
    begonnen: st.filter((s) => s.eigene.length).length,
    maxWochen: Math.max(0, ...st.map((s) => s.erfolgreicheWochen)),
    tageMitZiel,
    phoenix: st.some((s) => s.eigene.some((e, i) => i > 0 && (ausIso(e.datum) - ausIso(s.eigene[i - 1].datum)) / 864e5 >= 14)),
    maxBereicheWoche: Math.max(0, ...[...bereichProWoche.values()].map((s) => s.size)),
    maxAktivitaetenWoche: Math.max(0, ...proWoche.values()),
    zieleAbLevel5: st.filter((s) => s.level >= 5).length,
    stunden: Math.round(eigene.reduce((s, e) => s + (e.dauer_min || 0), 0) / 6) / 10,
    km: Math.round(eigene.filter((e) => kmZiele.has(e.ziel_id)).reduce((s, e) => s + (Number(e.wert) || 0), 0) * 10) / 10,
    punkte, anzahl, best,
  };
}

/** Stand aller Abzeichen: key → { ist, soll, anteil, da } (gespeicherte bleiben für immer) */
export function abzeichenStand(ziele, eintraege, status, gespeichert = []) {
  const k = abzeichenKontext(ziele, eintraege, status);
  const schon = new Set(gespeichert.map((a) => a.schluessel));
  const stand = new Map();
  for (const a of ABZEICHEN) {
    const ist = Math.max(0, Number(a.wert(k)) || 0);
    const da = ist >= a.soll || schon.has(a.key);
    stand.set(a.key, { ist: Math.min(ist, a.soll), soll: a.soll, anteil: da ? 1 : Math.min(1, ist / a.soll), da, rechnerisch: ist >= a.soll });
  }
  return stand;
}

// ---------- Charakterklassen ----------
export const ENTHUELLUNG_TAGE = 28;
export const ENTHUELLUNG_AKTIVITAETEN = 8;
export const KLASSEN = [
  { key: 'kaempfer', name: 'Der Kämpfer', thema: 'Stärke & Willenskraft', sym: 'schwerter', farbe: '#d9735b', skills: ['kraft', 'ausdauer', 'disziplin'],
    text: 'Du wächst an Herausforderungen und verschiebst deine persönlichen Grenzen.', motto: 'Grenzen sind da, um sie zu verschieben.' },
  { key: 'wanderer', name: 'Der Wanderer', thema: 'Freiheit & Entdeckung', sym: 'kompass', farbe: '#7fae7a', skills: ['entdeckergeist', 'ausdauer', 'balance'],
    text: 'Du steckst deine Energie in Bewegung, neue Erfahrungen und die Welt um dich herum.', motto: 'Der Weg ist das Ziel.' },
  { key: 'kuenstler', name: 'Der Künstler', thema: 'Ausdruck & Vorstellungskraft', sym: 'kreativitaet', farbe: '#b48ad6', skills: ['kreativitaet', 'geschicklichkeit', 'fokus'],
    text: 'Du erschaffst etwas Eigenes und bringst deine Gedanken und Gefühle zum Ausdruck.', motto: 'Die Welt ist deine Leinwand.' },
  { key: 'weiser', name: 'Der Weise', thema: 'Wissen & Erkenntnis', sym: 'selbstreflexion', farbe: '#d2a85a', skills: ['wissen', 'selbstreflexion', 'fokus'],
    text: 'Du möchtest verstehen, hinterfragst Zusammenhänge und entwickelst dich durch Erkenntnisse weiter.', motto: 'Verstehen ist der Anfang von allem.' },
  { key: 'moench', name: 'Der Mönch', thema: 'Ruhe & Bewusstsein', sym: 'lotus', farbe: '#5fb59b', skills: ['achtsamkeit', 'balance', 'selbstreflexion'],
    text: 'Du findest deine Stärke in innerer Ruhe und einem bewussten Umgang mit dir selbst.', motto: 'In der Ruhe liegt die Kraft.' },
  { key: 'architekt', name: 'Der Architekt', thema: 'Struktur & Zielstrebigkeit', sym: 'zirkel', farbe: '#6f97d6', skills: ['disziplin', 'fokus', 'wissen'],
    text: 'Du verwandelst Ideen in konkrete Pläne und arbeitest konsequent an deiner Zukunft.', motto: 'Aus Ideen werden Pläne.' },
  { key: 'hueter', name: 'Der Hüter', thema: 'Fürsorge & Verbundenheit', sym: 'schild', farbe: '#d97f98', skills: ['verbundenheit', 'achtsamkeit', 'balance'],
    text: 'Du investierst in Beziehungen und schaffst einen guten Raum für dich und andere.', motto: 'Gemeinsam wächst man weiter.' },
  { key: 'alchemist', name: 'Der Alchemist', thema: 'Neugier & Verwandlung', sym: 'kolben', farbe: '#9d8ee6', skills: ['wissen', 'kreativitaet', 'entdeckergeist'],
    text: 'Du verbindest Wissen mit Kreativität und entdeckst immer wieder neue Möglichkeiten.', motto: 'Alles lässt sich neu verbinden.' },
  { key: 'handwerker', name: 'Der Handwerksmeister', thema: 'Präzision & Hingabe', sym: 'hammer', farbe: '#c98d5e', skills: ['geschicklichkeit', 'fokus', 'disziplin'],
    text: 'Du findest Erfüllung darin, eine Fähigkeit Schritt für Schritt zu perfektionieren.', motto: 'Meisterschaft ist Übung mit Hingabe.' },
  { key: 'wegbereiter', name: 'Der Wegbereiter', thema: 'Mut & Entwicklung', sym: 'gipfel', farbe: '#4fa3a8', skills: ['entdeckergeist', 'disziplin', 'ausdauer'],
    text: 'Du suchst bewusst neue Herausforderungen und wächst außerhalb deiner Komfortzone.', motto: 'Wachstum beginnt hinter der Komfortzone.' },
  { key: 'traeumer', name: 'Der Träumer', thema: 'Inspiration & Innenwelt', sym: 'mond', farbe: '#8f97e0', skills: ['kreativitaet', 'selbstreflexion', 'achtsamkeit'],
    text: 'Du gibst deinen Gedanken Raum und entdeckst neue Blickwinkel durch deine Vorstellungskraft.', motto: 'Jede Wirklichkeit war erst ein Traum.' },
  { key: 'harmonist', name: 'Der Ausgeglichene', thema: 'Harmonie & Lebensqualität', sym: 'yinyang', farbe: '#86b88d', skills: ['balance', 'achtsamkeit', 'verbundenheit'],
    text: 'Du strebst nicht nach Extremen, sondern nach einem erfüllten und ausgewogenen Leben.', motto: 'Nicht das Extreme, sondern das Erfüllte.' },
];
export const klasse = (key) => KLASSEN.find((k) => k.key === key) ?? HYBRIDE.find((k) => k.key === key);

/** Seltene Mischklassen – bis zur Freischaltung nur mit Hinweis sichtbar */
export const HYBRIDE = [
  { key: 'philosoph-krieger', name: 'Der Philosoph-Krieger', paar: ['kaempfer', 'weiser'], text: 'Körperliche Stärke trifft auf geistige Tiefe.',
    hinweis: 'Manche trainieren den Körper, andere den Geist. Wenige beides.' },
  { key: 'zen-krieger', name: 'Der Zen-Krieger', paar: ['kaempfer', 'moench'], text: 'Disziplin, Kraft und innere Ruhe.',
    hinweis: 'Manche finden ihre größte Stärke in der Stille, andere in der Bewegung. Doch wenige finden sie in beidem.' },
  { key: 'renaissance', name: 'Die Renaissance-Seele', paar: ['kuenstler', 'weiser'], text: 'Kreativität und Wissen in außergewöhnlicher Verbindung.',
    hinweis: 'Wer malt und liest, sieht die Welt doppelt.' },
  { key: 'seelenhueter', name: 'Der Seelenhüter', paar: ['hueter', 'traeumer'], text: 'Emotionale Tiefe und menschliche Verbundenheit.',
    hinweis: 'Ein Herz für andere und ein Kopf voller Träume.' },
  { key: 'schoepfer', name: 'Der Schöpfer', paar: ['handwerker', 'kuenstler'], text: 'Handwerkliches Können trifft auf kreative Vision.',
    hinweis: 'Wenn die Hände umsetzen, was die Fantasie sieht.' },
  { key: 'stiller-entdecker', name: 'Der stille Entdecker', paar: ['wanderer', 'moench'], text: 'Die äußere Welt entdecken und innerlich wachsen.',
    hinweis: 'Die weiteste Reise führt nach außen – und nach innen.' },
  { key: 'visionaer', name: 'Der visionäre Architekt', paar: ['kuenstler', 'architekt'], text: 'Aus Vorstellungskraft entsteht Wirklichkeit.',
    hinweis: 'Träume, die einen Bauplan bekommen.' },
  { key: 'universalgelehrter', name: 'Der Universalgelehrte', sym: 'stern', farbe: '#d2a85a', text: 'Vielseitigkeit als besondere Stärke.',
    hinweis: 'Nicht eine Stärke, sondern viele. (Vier ausgeprägte Fähigkeiten)' },
  { key: 'immergruen', name: 'Der Immergrüne', sym: 'pflanze', farbe: '#5fb59b', text: 'Nachhaltiges Wachstum statt kurzfristiger Höchstleistung.',
    hinweis: 'Was in mehreren Gärten wächst, blüht lange. (Drei Lebensbereiche auf Level 5)' },
  { key: 'aufsteigender', name: 'Der Aufsteigende', sym: 'aufstieg', farbe: '#d2a85a', text: 'Ein Charakter, der sich immer wieder neu entwickelt.',
    hinweis: 'Wer sich oft neu erfindet, steigt immer höher.' },
];

// jede Klasse (auch die seltenen) hat ein eigenes Symbol aus dem Icon-Set
for (const k of [...KLASSEN, ...HYBRIDE]) if (SYMBOL[`klasse-${k.key}`]) k.sym = `klasse-${k.key}`;

/**
 * Stand des Charakters: Entdeckungsphase, Klassen-Affinität, aktuelle Klasse, neu zu enthüllende Klassen.
 * Klassen werden wie Abzeichen gespeichert (schluessel "klasse:<key>") und bleiben im Charakterbuch.
 */
export function charakterStand(ziele, eintraege, status, gespeichert = []) {
  const gewohnheiten = ziele.filter(istGewohnheit);
  const ids = new Set(gewohnheiten.map((z) => z.id));
  const eigene = eintraege.filter((e) => ids.has(e.ziel_id)).sort((a, b) => a.datum.localeCompare(b.datum));
  const start = eigene.length ? ausIso(eigene[0].datum) : null;
  const tage = start ? Math.floor((heute() - start) / 864e5) + 1 : 0;
  // Affinität aus den letzten 12 Wochen – so kann sich die Klasse mit der Zeit verändern
  const fenster = skillPunkte(ziele, eintraege, iso(plusTage(heute(), -84)));
  const maxP = Math.max(1, ...Object.values(fenster.punkte));
  const affinitaet = KLASSEN.map((k) => {
    const [a, b, c] = k.skills.map((s) => fenster.punkte[s] || 0);
    return { k, wert: Math.round((100 * (a + 0.75 * b + 0.5 * c)) / (2.25 * maxP)) };
  }).sort((x, y) => y.wert - x.wert);
  const wertVon = (key) => affinitaet.find((x) => x.k.key === key)?.wert ?? 0;

  const klassenGespeichert = gespeichert.filter((a) => a.schluessel.startsWith('klasse:'))
    .sort((a, b) => String(a.erreicht_am).localeCompare(String(b.erreicht_am)));
  const entdeckt = new Set(klassenGespeichert.map((a) => a.schluessel.slice(7)));
  const basisGespeichert = klassenGespeichert.map((a) => a.schluessel.slice(7)).filter((k) => KLASSEN.some((x) => x.key === k));
  const letzte = basisGespeichert.at(-1) ?? null;

  const bereit = tage >= ENTHUELLUNG_TAGE && eigene.length >= ENTHUELLUNG_AKTIVITAETEN && fenster.summe > 0;
  let aktuell = letzte ? klasse(letzte) : null;
  const neu = [];
  if (bereit) {
    const top = affinitaet[0];
    // etwas Trägheit: die Klasse wechselt erst, wenn eine andere deutlich vorn liegt
    if (!letzte || top.wert >= wertVon(letzte) + 5) aktuell = top.k;
    if (!entdeckt.has(aktuell.key)) neu.push(aktuell);
    const grenze = Math.max(35, top.wert * 0.8);
    const bereiche = new Set(gewohnheiten.filter((z) => z.eltern_id && (status.get(z.id)?.level ?? 0) >= 5).map((z) => z.eltern_id));
    const erfuellt = {
      universalgelehrter: Object.values(fenster.punkte).filter((p) => p >= 60).length >= 4,
      immergruen: bereiche.size >= 3,
      aufsteigender: new Set([...basisGespeichert, aktuell.key]).size >= 4 && tage >= 182,
    };
    for (const h of HYBRIDE) {
      const ok = h.paar ? h.paar.every((p) => wertVon(p) >= grenze) : erfuellt[h.key];
      if (ok && !entdeckt.has(h.key)) neu.push(h);
    }
  }
  // Erste Spuren: ab Tag 7 die zwei stärksten Themen, ab Tag 14 die vorläufige Tendenz
  const spur = !aktuell && tage >= 7 && eigene.length >= 3 && fenster.summe > 0
    ? { stufe: tage >= 14 ? 14 : 7, themen: affinitaet.slice(0, 2).map((x) => x.k), tendenz: affinitaet[0].k }
    : null;
  return {
    start, tage, aktivitaeten: eigene.length, bereit, affinitaet, aktuell, neu, entdeckt, spur,
    fehlendeTage: Math.max(0, ENTHUELLUNG_TAGE - tage),
    fehlendeAktivitaeten: Math.max(0, ENTHUELLUNG_AKTIVITAETEN - eigene.length),
    fenster,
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

// ---------- Lebensbereiche: Vorlagen mit Symbol und typischen Fähigkeiten ----------
export const BEREICH_VORLAGEN = [
  { name: 'Bewegung', sym: 'ausdauer', skills: ['ausdauer', 'disziplin'], text: 'Sport und Bewegung' },
  { name: 'Kreativität', sym: 'kreativitaet', skills: ['kreativitaet', 'geschicklichkeit'], text: 'Musik, Kunst, Schreiben' },
  { name: 'Achtsamkeit', sym: 'lotus', skills: ['achtsamkeit', 'selbstreflexion'], text: 'Meditation, Tagebuch' },
  { name: 'Wissen', sym: 'buch', skills: ['wissen', 'fokus'], text: 'Lesen, Sprachen, Lernen' },
  { name: 'Verbundenheit', sym: 'verbundenheit', skills: ['verbundenheit', 'balance'], text: 'Freunde, Familie' },
  { name: 'Erholung', sym: 'mond', skills: ['balance', 'achtsamkeit'], text: 'Schlaf, Natur, Pausen' },
  { name: 'Gesundheit', sym: 'herz', skills: ['disziplin', 'balance'], text: 'Ernährung, Routinen' },
  { name: 'Abenteuer', sym: 'gipfel', skills: ['entdeckergeist', 'ausdauer'], text: 'Reisen, Neues ausprobieren' },
  { name: 'Haustiere', sym: 'pfote', skills: ['verbundenheit', 'disziplin'], text: 'Hund, Katze & Co.' },
  { name: 'Entspannung', sym: 'entspannen', skills: ['balance', 'achtsamkeit'], text: 'Abschalten, Wellness, Ruhe' },
];
/** Symbole, die man einem Lebensbereich geben kann */
export const BEREICH_SYMBOLE = [
  ['ausdauer', 'Bewegung'], ['kraft', 'Kraft'], ['kreativitaet', 'Kreativität'], ['lotus', 'Achtsamkeit'],
  ['buch', 'Wissen'], ['verbundenheit', 'Menschen'], ['mond', 'Erholung'], ['herz', 'Gesundheit'],
  ['gipfel', 'Abenteuer'], ['hammer', 'Handwerk'], ['pflanze', 'Natur'], ['zirkel', 'Struktur'],
  ['geschicklichkeit', 'Musik'], ['kompass', 'Entdecken'], ['sonne', 'Lebensfreude'], ['pfote', 'Haustiere'],
  ['entspannen', 'Entspannung'], ['film', 'Filme'], ['stern', 'Sonstiges'],
];
export const bereichVorlage = (name) => BEREICH_VORLAGEN.find((v) => v.name.toLowerCase() === String(name || '').trim().toLowerCase());
// freie Namen („Sport“, „Lernen“ …) auf ein passendes Symbol abbilden
const BEREICH_MUSTER = [
  [/sport|bewegung|fitness|training|lauf/, 'ausdauer'], [/kraft|gym|muskel/, 'kraft'], [/lern|wissen|bildung|studi|les/, 'buch'],
  [/kreativ|kunst|musik|mal|schreib/, 'kreativitaet'], [/achtsam|medit|seele|mental|psych/, 'lotus'],
  [/haustier|hund|katze|tier|pferd/, 'pfote'], [/entspann|relax|wellness/, 'entspannen'], [/film|kino|serie/, 'film'],
  [/erhol|schlaf|ruhe/, 'mond'], [/gesund|ernähr|körper/, 'herz'], [/freund|famil|bezieh|sozial|menschen/, 'verbundenheit'],
  [/abenteuer|reise|entdeck/, 'gipfel'], [/natur|garten|pflanz/, 'pflanze'], [/handwerk|bau|werk/, 'hammer'],
  [/arbeit|beruf|karriere|projekt|struktur/, 'zirkel'], [/freude|spaß|glück/, 'sonne'],
];
export const bereichSymbol = (b) => b?.symbol || bereichVorlage(b?.name)?.sym
  || BEREICH_MUSTER.find(([m]) => m.test(String(b?.name || '').toLowerCase()))?.[1] || 'kompass';

// ---------- Ziel-Vorlagen: Name → Symbol + Fähigkeiten (automatische Zuordnung) ----------
const V = (bereich, name, sym, skills, muster) => ({ bereich, name, sym, skills, muster });
export const ZIEL_VORLAGEN = [
  V('Bewegung', 'Laufen', 'laufen', ['ausdauer', 'disziplin'], /lauf|jogg|rennen|\brun/),
  V('Bewegung', 'Radfahren', 'rad', ['ausdauer', 'entdeckergeist'], /\brad|fahrrad|bike|cycl|spinning/),
  V('Bewegung', 'Schwimmen', 'schwimmen', ['ausdauer', 'kraft'], /schwimm|swim|kraul/),
  V('Bewegung', 'Krafttraining', 'kraft', ['kraft', 'disziplin'], /kraft|gym|fitness|hantel|workout|liegest|calisthenics/),
  V('Bewegung', 'Yoga', 'yoga', ['balance', 'achtsamkeit', 'kraft'], /yoga|pilates|dehn|stretch|mobility/),
  V('Bewegung', 'Wandern', 'gipfel', ['entdeckergeist', 'ausdauer'], /wander|hiking|bergtour/),
  V('Bewegung', 'Klettern', 'gipfel', ['kraft', 'fokus'], /kletter|boulder/),
  V('Bewegung', 'Teamsport', 'verbundenheit', ['ausdauer', 'verbundenheit'], /fu(ß|ss)ball|basketball|volleyball|handball|tennis|badminton|squash|padel|hockey/),
  V('Kreativität', 'Musik machen', 'geschicklichkeit', ['geschicklichkeit', 'kreativitaet', 'disziplin'], /musik|gitarre|klavier|piano|singen|gesang|geige|schlagzeug|ukulele|instrument|bass\b/),
  V('Kreativität', 'Malen & Zeichnen', 'pinsel', ['kreativitaet', 'geschicklichkeit'], /\bmalen|zeichn|skizz|aquarell|kunst|illustr/),
  V('Kreativität', 'Schreiben', 'stift', ['kreativitaet', 'selbstreflexion'], /schreib|roman|gedicht|blog/),
  V('Kreativität', 'Fotografie', 'kamera', ['kreativitaet', 'entdeckergeist'], /foto|photo|kamera|filmen/),
  V('Kreativität', 'Kochen', 'kochen', ['kreativitaet', 'geschicklichkeit'], /koch|backen|rezept/),
  V('Kreativität', 'Handwerk', 'hammer', ['geschicklichkeit', 'fokus'], /handwerk|basteln|holz|nähen|strick|häkel|töpfer|diy|heimwerk/),
  V('Achtsamkeit', 'Meditation', 'lotus', ['achtsamkeit', 'fokus'], /medit|achtsam|atem/),
  V('Achtsamkeit', 'Tagebuch', 'stift', ['selbstreflexion', 'achtsamkeit'], /tagebuch|journal|reflexion|dankbar/),
  V('Wissen', 'Lesen', 'buch', ['wissen', 'fokus'], /\bles|buch|bücher|book|read/),
  V('Wissen', 'Sprache lernen', 'sprache', ['wissen', 'disziplin'], /sprach|englisch|spanisch|französisch|italienisch|japanisch|vokabel|duolingo/),
  V('Wissen', 'Programmieren', 'code', ['fokus', 'wissen'], /programm|coden|coding|\bcode/),
  V('Wissen', 'Schach', 'fokus', ['fokus', 'wissen'], /schach|chess|rätsel|puzzle/),
  V('Wissen', 'Lernen & Kurse', 'wissen', ['wissen', 'disziplin'], /lern|kurs|studi|weiterbild|podcast/),
  V('Verbundenheit', 'Freunde treffen', 'verbundenheit', ['verbundenheit', 'balance'], /freund|treffen/),
  V('Verbundenheit', 'Familienzeit', 'herz', ['verbundenheit', 'achtsamkeit'], /famil|eltern|kinder|partner/),
  V('Verbundenheit', 'Ehrenamt', 'schild', ['verbundenheit', 'disziplin'], /ehrenamt|helfen|verein/),
  V('Erholung', 'Spazierengehen', 'pflanze', ['balance', 'achtsamkeit'], /spazier|natur|draußen|garten/),
  V('Erholung', 'Früh schlafen', 'mond', ['balance', 'disziplin'], /schlaf|\bbett/),
  V('Erholung', 'Digital Detox', 'balance', ['balance', 'achtsamkeit'], /detox|offline|bildschirm/),
  V('Entspannung', 'Entspannen', 'entspannen', ['balance', 'achtsamkeit'], /entspann|relax|chill|sauna|wellness|abschalt/),
  V('Haustiere', 'Gassi gehen', 'pfote', ['verbundenheit', 'ausdauer'], /gassi|hund/),
  V('Haustiere', 'Zeit mit dem Haustier', 'pfote', ['verbundenheit', 'disziplin'], /haustier|katze|pferd|reiten|tier/),
  V('Kreativität', 'Filme & Serien', 'film', ['kreativitaet', 'entdeckergeist'], /film|kino|serie|doku/),
  V('Gesundheit', 'Gesund essen', 'kochen', ['disziplin', 'balance'], /gesund|ernähr|gemüse|zucker/),
  V('Abenteuer', 'Neues ausprobieren', 'kompass', ['entdeckergeist', 'kreativitaet'], /neues|ausprobier|reise|ausflug|entdeck/),
];
/** Passende Vorlage zum eingegebenen Namen (z. B. „Joggen am Morgen“ → Laufen) */
export const vorlageFuer = (name) => {
  const n = String(name || '').trim().toLowerCase();
  return n.length >= 3 ? ZIEL_VORLAGEN.find((v) => v.muster.test(n)) ?? null : null;
};
/** Vorlagen, die zu einem Lebensbereich passen (über den Namen oder sein Symbol) */
export function vorlagenFuerBereich(b) {
  if (!b) return [];
  const v = bereichVorlage(b.name);
  const name = v?.name ?? BEREICH_VORLAGEN.find((x) => x.sym === bereichSymbol(b))?.name;
  return ZIEL_VORLAGEN.filter((z) => z.bereich === name);
}

/** Farbe eines Ziels = Farbe seines Lebensbereichs (passend zu Hell/Dunkel) */
export function farbeFuer(z, alleZiele) {
  const bereich = z?.art === 'thema' ? z : alleZiele.find((x) => x.id === z?.eltern_id);
  const modus = typeof document !== 'undefined' && document.documentElement.dataset.design === 'hell' ? 'hell' : 'dunkel';
  if (!bereich) return modus === 'hell' ? '#6b7280' : '#9aa1ab';
  const idx = BEREICH_FARBEN.findIndex((f) => f.dunkel === bereich.farbe || f.hell === bereich.farbe);
  const i = idx >= 0 ? idx : alleZiele.filter((x) => x.art === 'thema').findIndex((b) => b.id === bereich.id);
  return BEREICH_FARBEN[Math.max(0, i) % BEREICH_FARBEN.length][modus];
}

/** "+3 Ausdauer · +2 Disziplin" */
export const punkteText = (p) => Object.entries(p || {}).map(([k, n]) => `+${n} ${faehigkeit(k)?.name ?? k}`).join(' · ');

// ---------- Embleme (farbige Bilddateien in assets/embleme/<dark|light>/) ----------
const STUFEN_NAME = ['bronze', 'silber', 'gold'];
/** Dateiname (ohne .svg) des Emblems zu Level, Fähigkeit, Rang, Klasse oder Abzeichen */
export const emblemName = {
  level: (nr) => `level-${String(nr).padStart(2, '0')}-${LEVEL[nr - 1].sym}`,
  faehigkeit: (key) => `skill-${key}`,
  rang: (nr) => `rang-${String(nr).padStart(2, '0')}`,
  klasse: (key) => `klasse-${key}`,
  abzeichen: (a) => (a.skill ? `abzeichen-skill-${a.skill}-${STUFEN_NAME[a.stufe - 1]}` : `abzeichen-${a.key}`),
  entdeckung: (tag) => `entdeckung-${String(tag).padStart(2, '0')}`,
};

// ---------- Die drei Bäume: Körper, Geist, Herz ----------
// Jeder Ast ist eine Fähigkeit (Ränge Lehrling → Legende, mit den Abzeichen Bronze/Silber/Gold).
// Zweige hängen thematisch an einem Ast; innerhalb eines Zweigs baut jedes Abzeichen auf dem vorherigen auf.
export const BAEUME = [
  {
    key: 'koerper', name: 'Körper', untertitel: 'Sport & Bewegung', sym: 'ausdauer', farbe: '#d9735b',
    aeste: [
      { skill: 'ausdauer', zweige: [['km-10', 'km-42', 'km-100', 'km-500']] },
      { skill: 'kraft', zweige: [] },
      { skill: 'balance', zweige: [['self-care'], ['the-balance']] },
      { skill: 'disziplin', zweige: [['first-step', 'on-fire', 'steady-soul', 'deep-roots', 'full-circle', 'timeless'], ['woche-7']] },
    ],
  },
  {
    key: 'geist', name: 'Geist', untertitel: 'Lernen & Innehalten', sym: 'lotus', farbe: '#6f97d6',
    aeste: [
      { skill: 'wissen', zweige: [['curious-soul']] },
      { skill: 'fokus', zweige: [['std-10', 'std-50', 'std-100']] },
      { skill: 'achtsamkeit', zweige: [['inner-peace']] },
      { skill: 'selbstreflexion', zweige: [['phoenix']] },
    ],
  },
  {
    key: 'herz', name: 'Herz', untertitel: 'Schaffen & Verbinden', sym: 'herz', farbe: '#d97f98',
    aeste: [
      { skill: 'kreativitaet', zweige: [['creative-mind']] },
      { skill: 'geschicklichkeit', zweige: [['architect']] },
      { skill: 'verbundenheit', zweige: [] },
      { skill: 'entdeckergeist', zweige: [['pathfinder', 'explorer']] },
    ],
  },
];
/** Baum, zu dem eine Fähigkeit gehört */
export const baumVon = (skill) => BAEUME.find((b) => b.aeste.some((a) => a.skill === skill));
