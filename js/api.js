// Alle Datenbankzugriffe an einer Stelle.
import { db } from './db.js';
import { iso, plusTage } from './datum.js';

const STANDARD_TYPEN = ['Deep Work', 'Admin', 'Kommunikation', 'Lernen'];

function pruefe({ data, error }) {
  if (error) throw error;
  return data;
}

// ---------- Typen ----------
export async function ladeTypen() {
  return pruefe(await db.from('typen').select('*').order('name'));
}

/** Beim allerersten Start (keine Typen, keine Aufgaben) Standard-Typen anlegen. */
export async function standardTypenFallsNeu() {
  const typen = await ladeTypen();
  if (typen.length) return typen;
  const irgendeine = pruefe(await db.from('aufgaben').select('id').limit(1));
  if (irgendeine.length) return typen;
  return pruefe(await db.from('typen').insert(STANDARD_TYPEN.map((name) => ({ name }))).select('*'));
}

export const neuerTyp = async (name) => pruefe(await db.from('typen').insert({ name }).select('*').single());
export const aendereTyp = async (id, name) => pruefe(await db.from('typen').update({ name }).eq('id', id).select('*').single());
export const loescheTyp = async (id) => pruefe(await db.from('typen').delete().eq('id', id));

// ---------- Woche ----------
/** Lädt alles für die Kalenderwoche ab `montag` (Mo–So) plus den laufenden Timer. */
export async function ladeWoche(montag) {
  const sonntag = plusTage(montag, 6);
  const von = montag.toISOString();
  const bis = plusTage(montag, 7).toISOString();
  const [termine, aufgabenWoche, ohneTag, sessions, laufend] = await Promise.all([
    db.from('termine').select('*'),
    db.from('aufgaben').select('*').gte('geplanter_tag', iso(montag)).lte('geplanter_tag', iso(sonntag)),
    db.from('aufgaben').select('*').is('geplanter_tag', null).neq('status', 'fertig'),
    db.from('sessions').select('*').gte('start', von).lt('start', bis),
    db.from('sessions').select('*').is('ende', null).limit(1),
  ]);
  const aufgaben = [...pruefe(aufgabenWoche), ...pruefe(ohneTag)];
  const lauf = pruefe(laufend)[0] ?? null;
  // Aufgabe des laufenden Timers kann in einer anderen Woche liegen
  if (lauf && !aufgaben.some((a) => a.id === lauf.aufgabe_id)) {
    const a = pruefe(await db.from('aufgaben').select('*').eq('id', lauf.aufgabe_id));
    aufgaben.push(...a);
  }
  const sess = pruefe(sessions);
  if (lauf && !sess.some((s) => s.id === lauf.id)) sess.push(lauf);
  return { termine: pruefe(termine), aufgaben, sessions: sess, laufend: lauf };
}

// ---------- Aufgaben ----------
export const neueAufgabe = async (f) => pruefe(await db.from('aufgaben').insert(f).select('*').single());
export const aendereAufgabe = async (id, f) => pruefe(await db.from('aufgaben').update(f).eq('id', id).select('*').single());
export const loescheAufgabe = async (id) => pruefe(await db.from('aufgaben').delete().eq('id', id));

// ---------- Termine ----------
export const neuerTermin = async (f) => pruefe(await db.from('termine').insert(f).select('*').single());
export const aendereTermin = async (id, f) => pruefe(await db.from('termine').update(f).eq('id', id).select('*').single());
export const loescheTermin = async (id) => pruefe(await db.from('termine').delete().eq('id', id));

// ---------- Sessions ----------
export const sessionsVonAufgabe = async (id) => pruefe(await db.from('sessions').select('*').eq('aufgabe_id', id));
export const neueSession = async (f) => pruefe(await db.from('sessions').insert(f).select('*').single());
export const aendereSession = async (id, f) => pruefe(await db.from('sessions').update(f).eq('id', id).select('*').single());

// ---------- Unter-To-dos ----------
export const unteraufgabenVon = async (id) => pruefe(await db.from('unteraufgaben').select('*').eq('aufgabe_id', id).order('reihenfolge'));
export const neueUnteraufgabe = async (f) => pruefe(await db.from('unteraufgaben').insert(f).select('*').single());
export const aendereUnteraufgabe = async (id, f) => pruefe(await db.from('unteraufgaben').update(f).eq('id', id).select('*').single());
export const loescheUnteraufgabe = async (id) => pruefe(await db.from('unteraufgaben').delete().eq('id', id));
