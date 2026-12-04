// Alle Datenbankzugriffe an einer Stelle.
import { db } from './db.js';
import { iso, plusTage, heute } from './datum.js';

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
/** Lädt alles für die Kalenderwoche ab `montag` (Mo–So) plus laufenden Timer und heutigen Tag. */
export async function ladeWoche(montag) {
  const sonntag = plusTage(montag, 6);
  const von = montag.toISOString();
  const bis = plusTage(montag, 7).toISOString();
  const [termine, aufgabenWoche, ohneTag, sessions, laufend, pausen, offenePausen, tage, tagHeute, ziele, eintraege, wochen, mitZieldatum, mitErinnerung] = await Promise.all([
    db.from('termine').select('*'),
    db.from('aufgaben').select('*').gte('geplanter_tag', iso(montag)).lte('geplanter_tag', iso(sonntag)),
    db.from('aufgaben').select('*').is('geplanter_tag', null).neq('status', 'fertig'),
    db.from('sessions').select('*').gte('start', von).lt('start', bis),
    db.from('sessions').select('*').is('ende', null).limit(1),
    db.from('pausen').select('*').gte('start', plusTage(montag, -1).toISOString()).lt('start', bis),
    db.from('pausen').select('*').is('ende', null),
    db.from('tage').select('*').gte('datum', iso(montag)).lte('datum', iso(sonntag)),
    db.from('tage').select('*').eq('datum', iso(heute())),
    db.from('ziele').select('*').eq('aktiv', true).order('reihenfolge'),
    db.from('ziel_eintraege').select('*').gte('datum', iso(montag)).lte('datum', iso(sonntag)),
    db.from('wochen').select('*').eq('montag', iso(montag)),
    // für "bald fällig" und Erinnerungen – unabhängig davon, auf welchem Tag die Aufgabe liegt
    db.from('aufgaben').select('*').gte('zieldatum', '1900-01-01').neq('status', 'fertig'),
    db.from('aufgaben').select('*').gte('erinnerung_am', plusTage(heute(), -1).toISOString()).neq('status', 'fertig'),
  ]);
  const aufgaben = [...pruefe(aufgabenWoche), ...pruefe(ohneTag)];
  for (const a of [...pruefe(mitZieldatum), ...pruefe(mitErinnerung)]) {
    if (a.status !== 'gestrichen' && !aufgaben.some((x) => x.id === a.id)) aufgaben.push(a);
  }
  const lauf = pruefe(laufend)[0] ?? null;
  // Aufgabe des laufenden Timers kann in einer anderen Woche liegen
  if (lauf && !aufgaben.some((a) => a.id === lauf.aufgabe_id)) {
    aufgaben.push(...pruefe(await db.from('aufgaben').select('*').eq('id', lauf.aufgabe_id)));
  }
  const sess = pruefe(sessions);
  if (lauf && !sess.some((s) => s.id === lauf.id)) sess.push(lauf);
  // Fortschritt der Unter-To-dos für alle geladenen Aufgaben
  const ids = aufgaben.map((a) => a.id);
  const unter = ids.length ? pruefe(await db.from('unteraufgaben').select('aufgabe_id, erledigt').in('aufgabe_id', ids)) : [];
  for (const a of aufgaben) {
    const eigene = unter.filter((u) => u.aufgabe_id === a.id);
    a._unter = { gesamt: eigene.length, erledigt: eigene.filter((u) => u.erledigt).length };
  }
  const alleTage = [...pruefe(tage)];
  for (const t of pruefe(tagHeute)) if (!alleTage.some((x) => x.id === t.id)) alleTage.push(t);
  return {
    termine: pruefe(termine), aufgaben, sessions: sess, laufend: lauf,
    pausen: [...pruefe(pausen), ...pruefe(offenePausen).filter((p) => !pruefe(pausen).some((x) => x.id === p.id))], tage: alleTage, ziele: pruefe(ziele), zielEintraege: pruefe(eintraege),
    wochenEintrag: pruefe(wochen)[0] ?? null,
  };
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

// ---------- Pausen ----------
export const neuePause = async (f) => pruefe(await db.from('pausen').insert(f).select('*').single());
export const aenderePause = async (id, f) => pruefe(await db.from('pausen').update(f).eq('id', id).select('*').single());

// ---------- Tage (Feierabend) ----------
export const setzeFeierabend = (datum, feierabend_am) => aendereTag(datum, { feierabend_am });

// ---------- Ziele ----------
export const neuesZiel = async (f) => pruefe(await db.from('ziele').insert(f).select('*').single());
export const aendereZiel = async (id, f) => pruefe(await db.from('ziele').update(f).eq('id', id).select('*').single());
export const neuerZielEintrag = async (f) => pruefe(await db.from('ziel_eintraege').insert(f).select('*').single());
export const loescheZielEintrag = async (id) => pruefe(await db.from('ziel_eintraege').delete().eq('id', id));
export const aendereZielEintrag = async (id, f) => pruefe(await db.from('ziel_eintraege').update(f).eq('id', id).select('*').single());

// ---------- Einstellungen ----------
export const STANDARD_EINSTELLUNGEN = {
  woche_start_tag: 1, woche_start_zeit: '08:00:00', woche_ende_tag: 5, woche_ende_zeit: '15:00:00',
};
export async function ladeEinstellungen() {
  const zeilen = pruefe(await db.from('einstellungen').select('*'));
  return zeilen[0] ?? { ...STANDARD_EINSTELLUNGEN };
}
export async function speichereEinstellungen(f) {
  const zeilen = pruefe(await db.from('einstellungen').select('*'));
  if (zeilen.length) return pruefe(await db.from('einstellungen').update(f).eq('user_id', zeilen[0].user_id).select('*').single());
  return pruefe(await db.from('einstellungen').insert(f).select('*').single());
}

// ---------- Wochen (Briefing / Feedback) ----------
export async function ladeWochenEintrag(montag) {
  return pruefe(await db.from('wochen').select('*').eq('montag', iso(montag)))[0] ?? null;
}
export async function speichereWoche(montag, f) {
  const vorhanden = await ladeWochenEintrag(montag);
  if (vorhanden) return pruefe(await db.from('wochen').update(f).eq('id', vorhanden.id).select('*').single());
  return pruefe(await db.from('wochen').insert({ montag: iso(montag), ...f }).select('*').single());
}

/** Offene/pausierte Aufgaben mit Tag vor `montag` */
export async function ladeOffeneVor(montag) {
  const zeilen = pruefe(await db.from('aufgaben').select('*').lt('geplanter_tag', iso(montag)).neq('status', 'fertig'));
  return zeilen.filter((a) => a.status !== 'gestrichen');
}

/** Alles für eine Wochenbilanz (Mo–So ab `montag`) */
export async function ladeRueckblick(montag) {
  const von = montag.toISOString();
  const bis = plusTage(montag, 7).toISOString();
  const [sessions, fertig, unter, eintraege, pausen, woche] = await Promise.all([
    db.from('sessions').select('*').gte('start', von).lt('start', bis),
    db.from('aufgaben').select('*').gte('erledigt_am', von).lt('erledigt_am', bis),
    db.from('unteraufgaben').select('*').gte('erledigt_am', von).lt('erledigt_am', bis),
    db.from('ziel_eintraege').select('*').gte('datum', iso(montag)).lte('datum', iso(plusTage(montag, 6))),
    db.from('pausen').select('*').gte('start', von).lt('start', bis),
    ladeWochenEintrag(montag),
  ]);
  return {
    sessions: pruefe(sessions).filter((s) => s.ende),
    fertig: pruefe(fertig).filter((a) => a.status === 'fertig'),
    unter: pruefe(unter).filter((u) => u.erledigt),
    eintraege: pruefe(eintraege),
    pausen: pruefe(pausen),
    woche,
  };
}

// ---------- Ideen ----------
export const ladeIdeen = async () => pruefe(await db.from('ideen').select('*').eq('gesendet', false).order('erstellt_am'));
export const neueIdee = async (text) => pruefe(await db.from('ideen').insert({ text }).select('*').single());
export const ideeGesendet = async (id) => pruefe(await db.from('ideen').update({ gesendet: true }).eq('id', id).select('*').single());
export const loescheIdee = async (id) => pruefe(await db.from('ideen').delete().eq('id', id));

// ---------- Tage: Feierabend, Morgen-Briefing, Tagesfokus ----------
export async function aendereTag(datum, felder) {
  const vorhanden = pruefe(await db.from('tage').select('*').eq('datum', datum));
  if (vorhanden.length) {
    return pruefe(await db.from('tage').update(felder).eq('id', vorhanden[0].id).select('*').single());
  }
  return pruefe(await db.from('tage').insert({ datum, ...felder }).select('*').single());
}

// ---------- Post-its ----------
export const postitsVon = async (aufgabeId) => pruefe(await db.from('postits').select('*').eq('aufgabe_id', aufgabeId).order('erstellt_am'));
export const neuesPostit = async (f) => pruefe(await db.from('postits').insert(f).select('*').single());
export const aenderePostit = async (id, f) => pruefe(await db.from('postits').update(f).eq('id', id).select('*').single());
export const loeschePostit = async (id) => pruefe(await db.from('postits').delete().eq('id', id));

// ---------- Meeting-Notizen (pro Termin und Datum) ----------
export async function ladeTerminNotiz(terminId, datum) {
  return pruefe(await db.from('termin_notizen').select('*').eq('termin_id', terminId).eq('datum', datum))[0] ?? null;
}
export async function speichereTerminNotiz(terminId, datum, notizen) {
  const vorhanden = await ladeTerminNotiz(terminId, datum);
  const felder = { notizen, aktualisiert_am: new Date().toISOString() };
  if (vorhanden) return pruefe(await db.from('termin_notizen').update(felder).eq('id', vorhanden.id).select('*').single());
  return pruefe(await db.from('termin_notizen').insert({ termin_id: terminId, datum, ...felder }).select('*').single());
}

// ---------- Zielbereich "My Journey": alle Ziele + alle Einträge + Abzeichen ----------
export async function ladeZielbereich() {
  const [ziele, eintraege, abzeichen] = await Promise.all([
    db.from('ziele').select('*').eq('aktiv', true).order('reihenfolge'),
    db.from('ziel_eintraege').select('*').order('datum'),
    db.from('abzeichen').select('*'),
  ]);
  return { ziele: pruefe(ziele), eintraege: pruefe(eintraege), abzeichen: pruefe(abzeichen) };
}
export const neuesAbzeichen = async (schluessel) => pruefe(await db.from('abzeichen').insert({ schluessel }).select('*').single());
