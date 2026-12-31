import { readWork, writeWork } from '../src/work.js';
import { Problem } from '../src/text.js';
import { el, $, button, app, work, say, openStored, takeOver, forget, download } from './ui.js';
import { interviewView } from './view-interview.js';
import { profileView } from './view-profile.js';
import { testView } from './view-test.js';
import { resultView } from './view-result.js';

const VIEWS = { interview: interviewView, profile: profileView, test: testView, result: resultView };
const tabs = [...document.querySelectorAll('[role=tab]')];

app.render = () => {
  const banner = $('banner');
  banner.hidden = !work().madeUp;
  banner.replaceChildren(...(app.example ? ['This is the example. The person, the answers and the predictions are all made up. Changes you make here are not kept. ', button('Back to my own', () => { app.example = null; reset(); })] : ['The person in this file is made up.']));
  for (const t of tabs) { const on = t.dataset.view === app.view; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on) $('view').setAttribute('aria-labelledby', t.id); }
  $('view').replaceChildren(...VIEWS[app.view]().flat(Infinity).filter(Boolean));
};
function reset(view = 'interview') { app.view = view; app.shown = null; app.refused = []; app.notice = null; say(''); app.render(); }
function show(view) { if (document.activeElement?.blur && $('view').contains(document.activeElement)) document.activeElement.blur(); app.view = view; app.notice = null; app.refused = []; app.render(); scrollTo(0, 0); }

for (const t of tabs) {
  t.addEventListener('click', () => show(t.dataset.view));
  t.addEventListener('keydown', (e) => { const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!step) return; const next = tabs[(tabs.indexOf(t) + step + tabs.length) % tabs.length]; show(next.dataset.view); next.focus(); });
}

const FILE = 'Digital understudy.json';
$('save').addEventListener('click', async () => {
  const text = writeWork(work());
  if (typeof showSaveFilePicker === 'function') {
    try {
      const handle = await showSaveFilePicker({ suggestedName: FILE, types: [{ description: 'Digital understudy', accept: { 'application/json': ['.json'] } }] }), out = await handle.createWritable();
      await out.write(text); await out.close(); say(`Saved as ${handle.name}.`); return;
    } catch (e) { if (e.name === 'AbortError') return; }
  }
  download(FILE, text, 'application/json'); say('Saved with your downloads.');
});
$('open').addEventListener('click', () => $('file').click());
$('file').addEventListener('change', async (e) => {
  const file = e.target.files[0]; e.target.value = '';
  if (!file) return;
  try {
    const next = readWork(await file.text());
    const own = app.own, used = Object.keys(own.answers).length || own.profile.lines.length || own.rounds.length;
    if (used && !confirm('This takes the place of what is in this browser now. Save that to a file first if you still need it. Go on?')) return;
    takeOver(next); reset(); say(`Opened ${file.name}.`);
  } catch (x) { if (!(x instanceof Problem)) throw x; say(x.message, true); }
});
$('example').addEventListener('click', () => { app.example = readWork(JSON.stringify(EXAMPLE)); reset('result'); });
$('remove').addEventListener('click', () => {
  if (!confirm('This deletes your answers, the profile and the tests from this browser. Files you saved stay. Go on?')) return;
  forget(); app.example = null; reset(); say('Removed from this browser.');
});

openStored();
app.render();
