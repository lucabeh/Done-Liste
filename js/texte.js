// Texte zu Abzeichen, Klassen, Leveln, Fähigkeiten und Rängen – erscheinen im Detail-Fenster beim Anklicken.
// Vorlage zum Ausfüllen: docs/inhalte.csv (Spalten beschreibung + zitat).
// Schlüssel: 'abzeichen:<key>', 'klasse:<key>', 'level:<nr>', 'faehigkeit:<key>', 'rang:<nr>', 'bereich:<name>'
// Wert: { beschreibung: '2–3 Sätze', zitat: 'optional' }
export const TEXTE = {};

export const text = (schluessel) => TEXTE[schluessel] ?? null;
