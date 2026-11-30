// Alle Datenbankzugriffe an einer Stelle.
import { db } from './db.js';
import { iso, plusTage } from './datum.js';

const STANDARD_TYPEN = ['Deep Work', 'Admin', 'Kommunikation', 'Lernen'];

function pruefe({ data, error }) {
  if (error) throw error;
  return data;
}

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

export async function ladeWoche(montag) {
  const sonntag = plusTage(montag, 6);
  const [termine, aufgabenWoche, ohneTag] = await Promise.all([
    db.from('termine').select('*'),
    db.from('aufgaben').select('*').gte('geplanter_tag', iso(montag)).lte('geplanter_tag', iso(sonntag)),
    db.from('aufgaben').select('*').is('geplanter_tag', null).neq('status', 'fertig'),
  ]);
  return {
    termine: pruefe(termine),
    aufgaben: [...pruefe(aufgabenWoche), ...pruefe(ohneTag)],
  };
}

export async function neueAufgabe(felder) {
  return pruefe(await db.from('aufgaben').insert(felder).select('*').single());
}

export async function aendereAufgabe(id, felder) {
  return pruefe(await db.from('aufgaben').update(felder).eq('id', id).select('*').single());
}

export async function loescheAufgabe(id) {
  pruefe(await db.from('aufgaben').delete().eq('id', id));
}

export async function neuerTermin(felder) {
  return pruefe(await db.from('termine').insert(felder).select('*').single());
}

export async function aendereTermin(id, felder) {
  return pruefe(await db.from('termine').update(felder).eq('id', id).select('*').single());
}

export async function loescheTermin(id) {
  pruefe(await db.from('termine').delete().eq('id', id));
}

export async function neuerTyp(name) {
  return pruefe(await db.from('typen').insert({ name }).select('*').single());
}

export async function aendereTyp(id, name) {
  return pruefe(await db.from('typen').update({ name }).eq('id', id).select('*').single());
}

export async function loescheTyp(id) {
  pruefe(await db.from('typen').delete().eq('id', id));
}
