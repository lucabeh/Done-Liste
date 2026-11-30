// Ideen & Feedback zur App: schnell notieren, gesammelt kopieren, an Claude schicken.
import * as api from './api.js';
import { $, el, fehler, toast } from './zustand.js';
import { WOCHENTAGE_KURZ, wochentagNr, kurzDatum, hhmm, langDatum } from './datum.js';

const dlg = $('#dlg-ideen');
let ideen = [];

const stempel = (i) => {
  const d = new Date(i.erstellt_am);
  return `${WOCHENTAGE_KURZ[wochentagNr(d) - 1]} ${kurzDatum(d)} ${hhmm(d)}`;
};

function renderListe() {
  $('#ideen-zahl').textContent = ideen.length || '';
  $('#ideen-leer').hidden = ideen.length > 0;
  $('#ideen-aktionen').hidden = !ideen.length;
  $('#ideen-liste').replaceChildren(...ideen.map((i) => el('li', {},
    el('div', {}, el('small', { class: 'leise' }, stempel(i)), el('p', {}, i.text)),
    el('button', {
      type: 'button', class: 'icon leise-btn', 'aria-label': 'Löschen',
      onclick: async () => {
        try { await api.loescheIdee(i.id); ideen = ideen.filter((x) => x.id !== i.id); renderListe(); } catch (e) { fehler(e, 'Löschen fehlgeschlagen'); }
      },
    }, '×'))));
}

export async function oeffneIdeen() {
  $('#idee-text').value = '';
  dlg.showModal();
  $('#idee-text').focus();
  try { ideen = await api.ladeIdeen(); renderListe(); } catch (e) { fehler(e, 'Laden fehlgeschlagen'); }
}

async function speichern() {
  const text = $('#idee-text').value.trim();
  if (!text) return;
  try {
    ideen.push(await api.neueIdee(text));
    $('#idee-text').value = '';
    renderListe();
    toast('Notiert.');
  } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); }
}

$('#form-idee').addEventListener('submit', (e) => { e.preventDefault(); speichern(); });
$('#idee-text').addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); speichern(); }
});

function alsText() {
  return [`Feedback zur Done-Liste (Stand ${langDatum(new Date())}):`, '', ...ideen.map((i) => `- [${stempel(i)}] ${i.text}`)].join('\n');
}

$('#ideen-kopieren').addEventListener('click', async () => {
  const text = alsText();
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Fallback für Browser ohne Clipboard-API
    const t = el('textarea', { style: 'position:fixed;opacity:0' });
    t.value = text;
    dlg.append(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
  toast(`${ideen.length} ${ideen.length === 1 ? 'Idee' : 'Ideen'} kopiert – jetzt einfach einfügen und abschicken.`);
});

$('#ideen-gesendet').addEventListener('click', async () => {
  if (!confirm('Alle als gesendet markieren? Sie verschwinden dann aus der Liste.')) return;
  try {
    await Promise.all(ideen.map((i) => api.ideeGesendet(i.id)));
    ideen = [];
    renderListe();
  } catch (e) { fehler(e, 'Speichern fehlgeschlagen'); }
});
