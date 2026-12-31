import { INTERVIEW, PARTS } from '../src/interview.js';
import { setAnswer, skipAnswer, useAnyway, usable, answered } from '../src/work.js';
import { kindsText } from '../src/limits.js';
import { many } from '../src/text.js';
import { interviewRequest, readAnswers, takeAnswers } from '../src/talk.js';
import { el, button, quiet, card, app, work, keep, now, act, handOver, pasteBox } from './ui.js';

const openParts = new Set([PARTS[0].id]);

function questionRow(q, refresh) {
  const w = work(), state = el('div', { class: 'state', role: 'status' }), area = el('textarea', { rows: 3, id: `a-${q.id}`, 'aria-describedby': `s-${q.id}` });
  state.id = `s-${q.id}`; area.value = w.answers[q.id]?.text ?? '';
  const show = () => {
    const a = work().answers[q.id], held = usable(work()).held.find((h) => h.id === q.id);
    const note = held ? el('p', { class: 'warn' }, `Held back, because it touches something that stays out: ${kindsText(held.why)}. `) : null;
    const tick = held || a?.useAnyway ? el('label', { class: 'tick' }, el('input', { type: 'checkbox', checked: Boolean(a.useAnyway), onchange: (e) => { useAnyway(work(), q.id, e.target.checked); keep(); show(); refresh(); } }), ' Use this answer anyway') : null;
    state.replaceChildren(...[note, tick, a?.skipped ? el('span', { class: 'badge' }, 'Skipped') : a?.text ? el('span', { class: 'quiet' }, 'Kept') : null].filter(Boolean));
  };
  // Kept with every letter, so nothing is lost if the page is closed.
  area.addEventListener('input', () => {
    const before = JSON.stringify(work().answers[q.id]);
    setAnswer(work(), q.id, area.value, now());
    if (before !== JSON.stringify(work().answers[q.id])) { keep(); show(); refresh(); }
  });
  show();
  return el('div', { class: 'question', id: `q-${q.id}` }, el('label', { for: `a-${q.id}` }, el('b', {}, `${q.id} `), q[w.language]), area,
    el('div', { class: 'row-of' }, button('Skip', () => { if (area.value.trim() && !confirm('This deletes what you wrote here. Skip the question?')) return; area.value = ''; skipAnswer(work(), q.id, now()); keep(); show(); refresh(); }, { class: 'small', 'aria-label': `Skip ${q.id}` }), state));
}

function byChat() {
  const take = (reply, problem) => {
    let done;
    if (!act((w) => { done = takeAnswers(w, readAnswers(reply), now()); }, problem)) return;
    app.notice = `${done.added.length ? `${many(done.added.length, 'answer')} came in.` : 'No new answer came in.'}${done.skipped.length ? ` ${done.skipped.length} ${done.skipped.length === 1 ? 'was' : 'were'} skipped.` : ''}${done.kept.length ? ` Your own words for ${done.kept.join(', ')} are already here and stayed. To change them, write in the box below.` : ''}`;
    app.render();
  };
  const open = INTERVIEW.filter((q) => !work().answers[q.id]).length;
  return el('details', { class: 'group', id: 'by-chat', open: Boolean(app.notice) }, el('summary', {}, 'Hold the interview in a chat instead'), el('div', { class: 'body' },
    app.notice ? el('p', { role: 'status', id: 'answers-in' }, app.notice) : null,
    open ? [el('p', {}, 'Claude can ask you the open questions one by one. Copy the request into a new Claude chat, answer there, and bring the block from the end back here. Read it once before you add it: your words should stand there exactly as you wrote them.'), quiet('What you write in the chat is with Claude, like anything else you write there.'),
      handOver('Copy the request for an interview', interviewRequest(work()), 'interview-request')] : quiet('Every question has an answer or was skipped, so there is nothing left to ask.'),
    pasteBox('Paste the block with your answers here', 'Check and take over the answers', take, 'interview-reply')));
}

export function interviewView() {
  const w = work(), total = el('p', { id: 'progress', role: 'status' }), counts = new Map();
  const refresh = () => {
    const done = answered(work()).length, skipped = Object.values(work().answers).filter((a) => a.skipped).length, held = usable(work()).held.length;
    total.textContent = `${many(done, 'answer')}, ${skipped} skipped, ${INTERVIEW.length - done - skipped} open.${held ? ` ${held} held back.` : ''} ${done < 10 ? 'About ten answers are enough for a first profile.' : 'That is enough for a first profile. More answers make it better.'}`;
    for (const [id, node] of counts) node.textContent = ` ${INTERVIEW.filter((q) => q.part === id && work().answers[q.id]).length} of ${INTERVIEW.filter((q) => q.part === id).length}`;
  };
  const language = el('select', { id: 'language', onchange: (e) => { w.language = e.target.value; keep(); app.render(); } }, [['en', 'English'], ['vi', 'Tiếng Việt']].map(([k, t]) => el('option', { value: k, selected: k === w.language }, t)));
  const parts = PARTS.map((p) => {
    const count = el('span', { class: 'quiet' }); counts.set(p.id, count);
    return el('details', { class: 'group', open: openParts.has(p.id), ontoggle: (e) => (e.target.open ? openParts.add(p.id) : openParts.delete(p.id)) }, el('summary', {}, p[w.language], count), el('div', { class: 'body' }, INTERVIEW.filter((q) => q.part === p.id).map((q) => questionRow(q, refresh))));
  });
  refresh();
  return [card('How you think', el('p', {}, 'Answer in your own words, in English or Vietnamese or both. Tell what you really did the last time, not what would be sensible. Two or three sentences are plenty. Skip whatever you like, stop whenever you like, and come back later.'),
    quiet('Health, family, relationships, exact amounts of money and other people’s private matters stay out. No question asks for them. If an answer seems to touch one, it is held back until you say otherwise. This works by word lists, so it can be wrong both ways.'),
    el('div', { class: 'row-of' }, el('label', { for: 'language' }, 'Questions in'), language), total), byChat(), parts];
}
