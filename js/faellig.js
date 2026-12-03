// Zieldatum & Erinnerungen ("Aufgaben als Projekte").
// Regel: 1 Tag vorher Hinweis in Heute, am Tag selbst oben im Good Morning,
// optional eine eigene Erinnerung (Datum + Uhrzeit) – Hinweise nur bei geöffneter App.
import { zustand, toast, speicher } from './zustand.js';
import { WOCHENTAGE_KURZ, iso, ausIso, heute, wochentagNr, kurzDatum } from './datum.js';

/** Tage bis zum Zieldatum (0 = heute, negativ = vorbei) */
export function tageBis(zieldatum) {
  return Math.round((ausIso(zieldatum) - heute()) / 86400000);
}

const datumKurz = (d) => `${WOCHENTAGE_KURZ[wochentagNr(d) - 1]} ${kurzDatum(d)}`;

/** Kurzer Text für Karten: "heute fällig", "morgen fällig", "bis Fr 12.12." */
export function faelligKurz(zieldatum) {
  const n = tageBis(zieldatum);
  if (n === 0) return 'heute fällig';
  if (n === 1) return 'morgen fällig';
  if (n < 0) return `Ziel war ${datumKurz(ausIso(zieldatum))}`;
  return `bis ${datumKurz(ausIso(zieldatum))}`;
}

/** Längerer Text für den Fokus: "bis Fr 12.12. · noch 9 Tage" */
export function faelligLang(zieldatum) {
  const n = tageBis(zieldatum);
  if (n <= 1) return faelligKurz(zieldatum);
  return `bis ${datumKurz(ausIso(zieldatum))} · noch ${n} Tage`;
}

export const istBald = (a) => a.zieldatum && a.status !== 'fertig' && a.status !== 'gestrichen' && tageBis(a.zieldatum) <= 1;

/** Aufgaben, die heute/morgen fällig sind oder deren Zieldatum schon vorbei ist */
export function baldFaellig() {
  return zustand.aufgaben.filter(istBald).sort((a, b) => a.zieldatum.localeCompare(b.zieldatum));
}

// ---------- eigene Erinnerungen ----------
function gemeldet() {
  try { return new Set(JSON.parse(speicher('erinnert') || '[]')); } catch { return new Set(); }
}

let oeffnen = () => {};
export const beimErinnerungKlick = (f) => { oeffnen = f; };

export function pruefeErinnerungen() {
  const jetzt = Date.now();
  const schon = gemeldet();
  for (const a of zustand.aufgaben) {
    if (!a.erinnerung_am || a.status === 'fertig' || a.status === 'gestrichen') continue;
    const zeit = Date.parse(a.erinnerung_am);
    const schluessel = `${a.id}:${a.erinnerung_am}`;
    // fällig, noch nicht gemeldet, höchstens 24 h her (sonst stört es nur noch)
    if (zeit > jetzt || jetzt - zeit > 86400000 || schon.has(schluessel)) continue;
    schon.add(schluessel);
    speicher('erinnert', JSON.stringify([...schon].slice(-200)));
    toast(`Erinnerung: ${a.titel}`, false, { text: 'Öffnen', fn: () => oeffnen(a.id) });
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification('Planit. – Erinnerung', { body: a.titel, tag: `erinnerung-${a.id}` }); } catch { /* egal */ }
    }
  }
}

/** Für den Aufgaben-Dialog: ISO <-> Wert von <input type="datetime-local"> */
export function alsLokal(isoZeit) {
  if (!isoZeit) return '';
  const d = new Date(isoZeit);
  const z = (n) => String(n).padStart(2, '0');
  return `${iso(d)}T${z(d.getHours())}:${z(d.getMinutes())}`;
}
export const ausLokal = (wert) => (wert ? new Date(wert).toISOString() : null);
