// Planit.-Logo: Animationen nur bei Ereignissen (Start, Aufgabe erledigt, Timer läuft).

const logos = () => document.querySelectorAll('.planit-logo[data-animiert]');
const ruhig = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** 1 · Aufgabe abgeschlossen: Haken neu zeichnen, Punkt hüpft */
export function logoErledigt() {
  logos().forEach((l) => {
    l.classList.remove('is-done');
    requestAnimationFrame(() => requestAnimationFrame(() => l.classList.add('is-done')));
    clearTimeout(l._doneTimer);
    l._doneTimer = setTimeout(() => l.classList.remove('is-done'), 1100);
  });
}

/** 2 · Timer läuft: Punkt atmet, solange eine Session aktiv ist */
export function logoLaeuft(an) {
  logos().forEach((l) => l.classList.toggle('is-running', !!an));
}

/** 3 · App-Start: einmal pro Sitzung der animierte Schriftzug */
export function zeigeIntro() {
  const splash = document.querySelector('#intro');
  let gezeigt = false;
  try { gezeigt = sessionStorage.getItem('planit.intro') === '1'; sessionStorage.setItem('planit.intro', '1'); } catch { /* egal */ }
  if (gezeigt || ruhig()) { splash.remove(); return Promise.resolve(); }
  splash.hidden = false;
  splash.querySelector('.planit-logo').classList.add('is-intro');
  return new Promise((fertig) => {
    setTimeout(() => {
      splash.classList.add('weg');
      setTimeout(() => { splash.remove(); fertig(); }, 450);
    }, 1900);
  });
}
