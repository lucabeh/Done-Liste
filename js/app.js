// Einstieg: Login, Laden, Ansichten, Tastenkürzel.
import { db } from './db.js';
import * as api from './api.js';
import {
  zustand, $, $$, render, setzeRender, speicher, fehler, istHandy, montag, aufgabe, aktivePause, privatModus,
  feierabendHeute,
} from './zustand.js';
import { iso, ausIso, heute, plusTage, montagDerWoche, dauerUhr, minutenAusZeit } from './datum.js';
import { starteTakt, pruefeNochDran, pruefePausenErinnerung } from './timer.js';
import { renderHeute, fokussiereSchnelleingabe, fuelleSchnellTyp } from './heute.js';
import { renderWoche, beimTagKlick } from './woche.js';
import { oeffneFokus, fokusOffen, renderFokus, fokusTaste, starteFokusPause, oeffnePause, schliesseFokus } from './fokus.js';
import { zeigeIntro, logoLaeuft } from './logo.js';
import { wendeDesignAn } from './design.js';
import { pruefeErinnerungen, beimErinnerungKlick } from './faellig.js';
import { meetingOffen, schliesseMeeting, renderMeeting } from './meeting.js';
import { pausenAnzeige } from './timer.js';
import { feierabendMachen, feierabendAufheben } from './feierabend.js';
import { oeffneZieleVerwalten } from './ziele.js';
import { pruefeRituale, oeffneRitual, ritualOffen, oeffneEinstellungen } from './woche-ritual.js';
import { oeffneIdeen } from './ideen.js';
import { oeffneAufgabe, oeffneTermin, oeffneTypen } from './dialoge.js';
import { initDnd } from './dnd.js';
import {
  renderZielbereich, oeffneZielSeite, schliesseZielSeite, zielSeiteOffen, pruefeFortschritt, levelupOffen, renderZielSeite,
} from './zielbereich.js';
import { oeffneZielEintrag, oeffneZielBearbeiten, oeffneBereichNeu, oeffneZielNeu, oeffneBereichBearbeiten } from './ziele.js';

let gestartet = false;

// ---------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------
function zeigeLogin(meldung) {
  gestartet = false;
  $('#app').hidden = true;
  $('#fokus').hidden = true;
  $('#login').hidden = false;
  const email = speicher('email');
  if (email) $('#login-email').value = email;
  if (meldung) $('#login-meldung').textContent = meldung;
}

$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const email = $('#login-email').value.trim();
  const knopf = e.target.querySelector('button');
  const meldung = $('#login-meldung');
  knopf.disabled = true;
  meldung.textContent = 'Sende Link …';
  speicher('email', email);
  const { error } = await db.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname },
  });
  knopf.disabled = false;
  if (!error) meldung.textContent = `Link verschickt an ${email}. Öffne ihn auf diesem Gerät.`;
  else if (/signup|not allowed|not found/i.test(error.message)) meldung.textContent = 'Diese E-Mail ist nicht freigeschaltet.';
  else if (/rate|security purposes|too many/i.test(error.message)) meldung.textContent = 'Zu viele Versuche. Bitte einige Minuten warten.';
  else meldung.textContent = 'Fehler: ' + error.message;
});

$('#btn-abmelden').addEventListener('click', () => db.auth.signOut());

function linkFehlerAusUrl() {
  const p = new URLSearchParams(location.hash.slice(1) || location.search.slice(1));
  if (!p.get('error')) return null;
  history.replaceState(null, '', location.pathname);
  return p.get('error_code') === 'otp_expired'
    ? 'Der Anmeldelink ist abgelaufen oder wurde schon benutzt. Bitte neu anfordern.'
    : 'Anmeldung fehlgeschlagen: ' + (p.get('error_description') || p.get('error'));
}

// ---------------------------------------------------------------------
// Laden & Rendern
// ---------------------------------------------------------------------
async function ladeWoche({ erzwingen = false } = {}) {
  const mo = iso(montag());
  if (!erzwingen && zustand.geladeneWoche === mo) return;
  document.body.classList.add('laedt');
  try {
    const daten = await api.ladeWoche(montag());
    Object.assign(zustand, daten, { geladeneWoche: mo });
  } finally {
    document.body.classList.remove('laedt');
  }
}

function renderAlles() {
  if (!gestartet) return;
  // Am Handy "Heute" anzeigen (außer „Meine Reise“ wurde geöffnet) – ohne die gewählte Ansicht zu überschreiben
  const ansicht = istHandy() ? (zustand.handyReise ? 'ziele' : 'heute') : zustand.ansicht;
  $('#ansicht-heute').hidden = ansicht !== 'heute';
  $('#ansicht-woche').hidden = ansicht !== 'woche';
  $('#ansicht-ziele').hidden = ansicht !== 'ziele';
  $$('[data-ansicht]').forEach((b) => b.classList.toggle('aktiv', b.dataset.ansicht === ansicht));
  $$('[data-filter]').forEach((b) => b.classList.toggle('aktiv', b.dataset.filter === zustand.filter));
  fuelleSchnellTyp();

  if (ansicht === 'heute') renderHeute();
  else if (ansicht === 'woche') renderWoche();
  else renderZielbereich();
  renderZielSeite();
  if (fokusOffen()) renderFokus();
  renderMeeting();

  $('.filter').classList.toggle('versteckt', privatModus());
  // Zwei Stimmungen: Arbeit (Fokus) und Feierabend (Freizeit)
  document.body.classList.toggle('privat', privatModus());
  renderTagesKnoepfe();
  logoLaeuft(!!zustand.laufend);
  renderPille();
}

/** Mittagspause und Feierabend nebeneinander – oder (Einstellung) ab einer Uhrzeit nur noch Feierabend */
function renderTagesKnoepfe() {
  const abend = !!feierabendHeute();
  const wechsel = zustand.einstellungen?.knopf_wechsel_ab;
  const nachWechsel = wechsel ? new Date().getHours() * 60 + new Date().getMinutes() >= minutenAusZeit(wechsel) : false;
  $('#btn-mittag').hidden = abend || !!aktivePause() || (!!wechsel && nachWechsel);
  $('#btn-feierabend').hidden = abend || (!!wechsel && !nachWechsel);
}

/** Anzeige oben: laufender Timer oder laufende Pause */
function renderPille() {
  const s = zustand.laufend;
  const p = !s && aktivePause();
  const pille = $('#laufend-pill');
  const zeit = $('#laufend-zeit');
  pille.hidden = !s && !p;
  pille.classList.toggle('pause', !!p);
  zeit.toggleAttribute('data-laufzeit', !!s);
  zeit.toggleAttribute('data-countdown', !!p);
  if (s) {
    $('#laufend-titel').textContent = aufgabe(s.aufgabe_id)?.titel ?? '';
    zeit.textContent = dauerUhr(Date.now() - Date.parse(s.start));
  } else if (p) {
    $('#laufend-titel').textContent = p.titel || 'Pause';
    zeit.textContent = pausenAnzeige(p);
  }
}
setzeRender(renderAlles);

async function starteApp() {
  if (gestartet) return;
  gestartet = true;
  if (location.hash.includes('access_token')) history.replaceState(null, '', location.pathname);
  $('#login').hidden = true;
  $('#app').hidden = false;
  const intro = zeigeIntro();     // läuft parallel zum Laden
  try {
    zustand.einstellungen = await api.ladeEinstellungen().catch(() => null);
    wendeDesignAn(zustand.einstellungen ?? {});
    zustand.typen = await api.standardTypenFallsNeu();
    await ladeWoche({ erzwingen: true });
    render();
    await intro;
    await pruefeNochDran();
    pruefePausenErinnerung();
    pruefeErinnerungen();
    await pruefeRituale({ neuLaden: true });
    // Level-ups und Abzeichen erst feiern, wenn kein Briefing offen ist
    if (!ritualOffen()) pruefeFortschritt();
  } catch (e) {
    fehler(e, 'Laden fehlgeschlagen');
  }
}

async function geheZuTag(tagIso, ansicht = zustand.ansicht) {
  zustand.tag = tagIso;
  zustand.ansicht = ansicht;
  speicher('ansicht', ansicht);
  try { await ladeWoche(); } catch (e) { fehler(e, 'Laden fehlgeschlagen'); }
  render();
}

const tagVerschieben = (n) => geheZuTag(iso(plusTage(ausIso(zustand.tag), n)));
const wocheVerschieben = (n) => {
  const mo = plusTage(montag(), 7 * n);
  const h = heute();
  geheZuTag(iso(montagDerWoche(h).getTime() === mo.getTime() ? h : mo));
};
const zuHeute = (ansicht) => geheZuTag(iso(heute()), ansicht);

document.addEventListener('dl:neu-laden', () => ladeWoche({ erzwingen: true }).then(render).catch(() => {}));

// ---------------------------------------------------------------------
// Bedienelemente
// ---------------------------------------------------------------------
$$('[data-ansicht]').forEach((b) => b.addEventListener('click', () => geheZuTag(zustand.tag, b.dataset.ansicht)));
$$('[data-filter]').forEach((b) => b.addEventListener('click', () => {
  zustand.filter = b.dataset.filter;
  speicher('filter', zustand.filter);
  render();
}));
$('#h-zurueck').addEventListener('click', () => tagVerschieben(-1));
$('#h-vor').addEventListener('click', () => tagVerschieben(1));
$('#h-heute').addEventListener('click', () => zuHeute());
$('#w-zurueck').addEventListener('click', () => wocheVerschieben(-1));
$('#w-vor').addEventListener('click', () => wocheVerschieben(1));
$('#w-heute').addEventListener('click', () => zuHeute());
$('#w-neu-ohne').addEventListener('click', () => oeffneAufgabe(null, ''));
$('#btn-neuer-termin').addEventListener('click', () => oeffneTermin());
$('#btn-typen').addEventListener('click', oeffneTypen);
$('#fab').addEventListener('click', () => oeffneAufgabe(null, zustand.tag));
$('#laufend-pill').addEventListener('click', () => {
  if (zustand.laufend) oeffneFokus(zustand.laufend.aufgabe_id);
  else if (aktivePause()) oeffnePause();
});
$('#btn-ziele').addEventListener('click', oeffneZieleVerwalten);
$('#btn-idee').addEventListener('click', oeffneIdeen);
$('#btn-einstellungen').addEventListener('click', oeffneEinstellungen);
$('#btn-briefing').addEventListener('click', () => oeffneRitual('briefing'));
$('#btn-rueckblick').addEventListener('click', () => oeffneRitual('feedback'));
// Menü schließt nach Auswahl und bei Klick daneben
$('#menue-mehr').addEventListener('click', (e) => { if (e.target.closest('.menue-liste button')) $('#menue-mehr').open = false; });
document.addEventListener('click', (e) => { if (!e.target.closest('#menue-mehr')) $('#menue-mehr').open = false; });
$('#btn-feierabend').addEventListener('click', feierabendMachen);
$('#btn-mittag').addEventListener('click', () => starteFokusPause(null, 'Mittagspause'));
// Klick aufs Logo: zurück zum heutigen Tag
async function zumHeutigenTag() {
  if (meetingOffen()) await schliesseMeeting();
  if (fokusOffen()) await schliesseFokus();
  zuHeute('heute');
}
$('.marke').addEventListener('click', zumHeutigenTag);
$('.marke').addEventListener('keydown', (e) => { if (e.key === 'Enter') zumHeutigenTag(); });
$('#h-feierabend-weg').addEventListener('click', feierabendAufheben);
$('#h-arbeit-zeigen').addEventListener('click', () => { zustand.arbeitZeigen = !zustand.arbeitZeigen; render(); });
$('#pb-5').addEventListener('click', () => starteFokusPause(null));
$$('[data-wochemodus]').forEach((b) => b.addEventListener('click', () => {
  zustand.wocheModus = b.dataset.wochemodus;
  speicher('wochemodus', zustand.wocheModus);
  render();
}));
beimTagKlick((t) => geheZuTag(t, 'heute'));

// ---------------------------------------------------------------------
// Tastenkürzel
// ---------------------------------------------------------------------
document.addEventListener('keydown', (e) => {
  if ($('#app').hidden || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector('dialog[open]') || ritualOffen()) return;
  const inFeld = e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable]');

  if (levelupOffen()) return;
  if (zielSeiteOffen()) {
    if (e.key === 'Escape') { e.preventDefault(); if (inFeld) e.target.blur(); else schliesseZielSeite(); }
    return;
  }
  if (meetingOffen()) {
    if (e.key === 'Escape') { e.preventDefault(); if (inFeld) e.target.blur(); else schliesseMeeting(); }
    return;
  }
  if (fokusOffen()) {
    if (!fokusTaste(e, !!inFeld) && !inFeld && e.key.toLowerCase() === 'i') { e.preventDefault(); oeffneIdeen(); }
    return;
  }
  if (inFeld) return;

  const woche = zustand.ansicht === 'woche';
  const aktion = {
    n: () => (woche || istHandy() ? oeffneAufgabe() : fokussiereSchnelleingabe()),
    t: () => oeffneTermin(),
    h: () => zuHeute('heute'),
    w: () => geheZuTag(zustand.tag, 'woche'),
    z: () => geheZuTag(zustand.tag, 'ziele'),
    f: () => zustand.laufend && oeffneFokus(zustand.laufend.aufgabe_id),
    i: () => oeffneIdeen(),
    arrowleft: () => (woche ? wocheVerschieben(-1) : tagVerschieben(-1)),
    arrowright: () => (woche ? wocheVerschieben(1) : tagVerschieben(1)),
  }[e.key.toLowerCase()];
  if (aktion) { e.preventDefault(); aktion(); }
});

// Handy: Wischen wechselt den Tag
let wischStart = null;
$('#ansicht-heute').addEventListener('touchstart', (e) => {
  wischStart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
}, { passive: true });
$('#ansicht-heute').addEventListener('touchend', (e) => {
  if (!wischStart || !istHandy()) return;
  const dx = e.changedTouches[0].clientX - wischStart.x;
  const dy = e.changedTouches[0].clientY - wischStart.y;
  wischStart = null;
  if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) tagVerschieben(dx < 0 ? 1 : -1);
});

// Beim Zurückkehren in den Tab neu laden (z. B. Timer am Handy gestartet)
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !gestartet || document.querySelector('dialog[open]')) return;
  try { await ladeWoche({ erzwingen: true }); render(); await pruefeNochDran(); await pruefeRituale({ neuLaden: true }); } catch { /* still */ }
});

window.matchMedia('(max-width: 760px)').addEventListener('change', () => render());

// ---------------------------------------------------------------------
// Start
// ---------------------------------------------------------------------
initDnd();
starteTakt(() => {
  if (!gestartet) return;
  // nicht neu zeichnen, während gerade etwas gezogen wird
  if (document.querySelector('.wird-gezogen')) return;
  pruefeRituale();
  if (zustand.ansicht === 'heute') renderHeute();
  else if (zustand.wocheModus === 'kalender') renderWoche();
  renderPille();
  renderTagesKnoepfe();
  if (fokusOffen()) renderFokus();
  renderMeeting();
  pruefeErinnerungen();
});
beimErinnerungKlick((id) => oeffneFokus(id));

const linkFehler = linkFehlerAusUrl();
db.auth.onAuthStateChange((_ereignis, session) => {
  setTimeout(() => (session ? starteApp() : zeigeLogin(linkFehler)), 0);
});

// ---------- Zielbereich ----------
document.addEventListener('dl:journey', () => {
  if (!istHandy()) { geheZuTag(zustand.tag, 'ziele'); return; }
  zustand.handyReise = true;
  render();
  window.scrollTo(0, 0);
});
document.addEventListener('dl:heute', () => {
  zustand.handyReise = false;
  render();
  window.scrollTo(0, 0);
});
document.addEventListener('dl:ziel-oeffnen', (e) => oeffneZielSeite(e.detail));
document.addEventListener('dl:ziel-eintragen', (e) => oeffneZielEintrag(e.detail));
document.addEventListener('dl:ziel-bearbeiten', (e) => oeffneZielBearbeiten(e.detail));
document.addEventListener('dl:ziel-neu', (e) => oeffneZielNeu(e.detail ?? {}));
document.addEventListener('dl:bereich-bearbeiten', (e) => oeffneBereichBearbeiten(e.detail));
document.addEventListener('dl:bereich-neu', () => oeffneBereichNeu());
// nach jedem Eintrag: Level und Abzeichen prüfen (und ggf. feiern)
document.addEventListener('dl:ziel-eintrag', () => pruefeFortschritt());
