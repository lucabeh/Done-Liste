// Datums-Helfer. Alle Daten als lokale Kalendertage (Europe/Berlin = Browserzeit),
// gespeichert als 'YYYY-MM-DD'. Bewusst ohne toISOString(), das rechnet in UTC.

export const WOCHENTAGE_KURZ = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
export const WOCHENTAGE_LANG = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

const zwei = (n) => String(n).padStart(2, '0');

export function iso(d) {
  return `${d.getFullYear()}-${zwei(d.getMonth() + 1)}-${zwei(d.getDate())}`;
}

export function ausIso(s) {
  const [j, m, t] = s.split('-').map(Number);
  return new Date(j, m - 1, t);
}

export function heute() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function plusTage(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** 1 = Montag … 7 = Sonntag */
export function wochentagNr(d) {
  return ((d.getDay() + 6) % 7) + 1;
}

export function montagDerWoche(d) {
  return plusTage(d, 1 - wochentagNr(d));
}

/** ISO-Kalenderwoche */
export function kalenderwoche(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const nr = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - nr);
  const jahresanfang = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - jahresanfang) / 86400000 + 1) / 7);
}

export function kurzDatum(d) {
  return `${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}.`;
}

export function langDatum(d) {
  return `${zwei(d.getDate())}.${zwei(d.getMonth() + 1)}.${d.getFullYear()}`;
}

/** '09:30:00' -> '09:30' */
export function uhrzeit(t) {
  return (t || '').slice(0, 5);
}

export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli',
  'August', 'September', 'Oktober', 'November', 'Dezember'];

/** 'Montag, 30. November' */
export function tagTitel(d) {
  return `${WOCHENTAGE_LANG[wochentagNr(d) - 1]}, ${d.getDate()}. ${MONATE[d.getMonth()]}`;
}

/** Date -> '14:05' */
export function hhmm(d) {
  return `${zwei(d.getHours())}:${zwei(d.getMinutes())}`;
}

/** '09:30:00' -> Minuten seit Mitternacht */
export function minutenAusZeit(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

/** Millisekunden -> '1:02:03' bzw. '02:03' */
export function dauerUhr(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sek = s % 60;
  return h ? `${h}:${zwei(m)}:${zwei(sek)}` : `${zwei(m)}:${zwei(sek)}`;
}

/** Millisekunden -> '3,6 h' oder '45 min' */
export function dauerKurz(ms) {
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min} min`;
  return `${(min / 60).toFixed(1).replace('.', ',').replace(',0', '')} h`;
}
