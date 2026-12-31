// What every view uses: making elements, the state, saving, copying and downloading.
import { newWork, readWork, writeWork } from '../src/work.js';
import { Problem } from '../src/text.js';

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && typeof v !== 'string') node[k] = v;
    else node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...children.flat(Infinity).filter((c) => c != null && c !== false));
  return node;
}
export const $ = (id) => document.getElementById(id);
export const button = (text, onclick, props = {}) => el('button', { type: 'button', onclick, ...props }, text);
export const quiet = (...text) => el('p', { class: 'quiet' }, ...text);
export const card = (title, ...rest) => el('section', { class: 'card' }, title ? el('h2', {}, title) : null, rest);

const STORE = 'digital-understudy.work', DAMAGED = 'digital-understudy.damaged';
export const now = () => new Date().toISOString();
export const luckOf = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

// `own` is his work, kept in this browser. The example is a copy in memory that is never saved.
export const app = { own: null, example: null, view: 'interview', render: () => {}, shown: null, refused: [], notice: null };
export const work = () => app.example ?? app.own;

export function say(text, bad = false) { const m = $('message'); m.textContent = text; m.hidden = !text; m.classList.toggle('bad', bad); }

export function openStored() {
  let text = null;
  try { text = localStorage.getItem(STORE); } catch { /* storage switched off */ }
  if (text === null) { app.own = newWork({ now: now() }); return; }
  try { app.own = readWork(text); } catch (e) {
    localStorage.setItem(DAMAGED, text); localStorage.removeItem(STORE); app.own = newWork({ now: now() });
    say('What was kept in this browser is damaged and could not be opened. A copy is still here. Open your last saved file if you have one.', true);
    $('message').append(' ', button('Save the damaged copy', () => download('Digital understudy, damaged copy.json', text, 'application/json')));
  }
}

// Keeps his work in this browser. Refuses to write over changes from another open tab.
export function keep() {
  if (app.example) return true;
  try {
    const there = localStorage.getItem(STORE), rev = there === null ? null : JSON.parse(there).rev;
    if (rev !== null && rev !== app.own.rev) {
      say('This page is open twice, and the other one has newer changes. Nothing more is kept from this one.', true);
      $('message').append(' ', button('Use the newer state', () => { openStored(); say(''); app.render(); }));
      return false;
    }
    app.own.rev++; app.own.changed = now();
    localStorage.setItem(STORE, writeWork(app.own));
    return true;
  } catch { say('This browser does not let the page keep anything. Save to a file before you close it.', true); return false; }
}
export function forget() { try { localStorage.removeItem(STORE); localStorage.removeItem(DAMAGED); } catch { /* nothing kept */ } app.own = newWork({ now: now() }); }
export function takeOver(next) {
  let rev = 0;
  try { rev = JSON.parse(localStorage.getItem(STORE))?.rev ?? 0; } catch { /* nothing usable there */ }
  next.rev = rev; app.own = next; app.example = null; keep();
}

// Does something to the work. A problem becomes a sentence at the place `where`, and nothing is changed.
export function act(run, where) {
  const before = writeWork(work());
  try { run(work()); } catch (e) {
    if (!(e instanceof Problem)) throw e;
    if (app.example) app.example = readWork(before); else app.own = readWork(before);
    if (where) { where.textContent = e.message; where.hidden = false; } else say(e.message, true);
    return false;
  }
  if (keep()) say('');
  app.render();
  return true;
}
export const problemLine = () => el('p', { class: 'error', role: 'alert', hidden: true });

export function download(name, text, type = 'text/markdown') {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` })), a = el('a', { href: url, download: name });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}

// A text to hand over to a chat: a button that copies it, and the text itself to look at.
export function handOver(title, text, id) {
  const area = el('textarea', { class: 'request', readOnly: true, rows: 14, 'aria-label': `The text of: ${title}`, id }), done = el('span', { class: 'quiet', role: 'status' }), box = el('details', {}, el('summary', {}, 'Look at the text first'), area);
  area.value = text;
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); done.textContent = 'Copied.'; } catch { box.open = true; area.focus(); area.select(); done.textContent = 'Press Ctrl+C to copy the marked text.'; }
  };
  return el('div', { class: 'hand' }, el('div', { class: 'row-of' }, button(title, copy, { class: 'main' }), done), box);
}

// A field to paste a reply into. `take` gets the text and gives true when it was accepted.
export function pasteBox(label, action, take, id) {
  const problem = problemLine(), area = el('textarea', { rows: 5, id, spellcheck: false });
  return el('div', { class: 'paste' }, el('label', { for: id }, label), area, el('div', { class: 'row-of' }, button(action, () => { problem.hidden = true; take(area.value, problem); })), problem);
}
