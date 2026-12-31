import { profileRequest, readProfile, addLines, repairRequest, correctLine, strikeLine, bringBack, addOwnLine, quoteHolds, whenAsked } from '../src/profile.js';
import { usable, interviewQuestion } from '../src/work.js';
import { profileNote, answersNote } from '../src/notes.js';
import { openRound } from '../src/blind.js';
import { day, many } from '../src/text.js';
import { el, button, quiet, card, app, work, act, now, handOver, pasteBox, problemLine, download } from './ui.js';

export function lineEditor(line, done) {
  const area = el('textarea', { rows: 2, 'aria-label': `New wording for ${line.id}` }), problem = problemLine();
  area.value = line.text;
  return el('div', { class: 'edit' }, area, el('div', { class: 'row-of' }, button('Keep this wording', () => done(area.value, problem), { class: 'main' }), button('Leave it', () => app.render())), problem);
}
export const quotesOf = (evidence) => el('ul', { class: 'quotes' }, evidence.map((e) => el('li', { class: quoteHolds(work(), e) ? '' : 'gone' }, `“${e.quote}” `, el('span', { class: 'quiet' }, `${e.from}${whenAsked(work(), e.from)}${quoteHolds(work(), e) ? '' : ', no longer in a usable answer'}`))));

function lineRow(l) {
  const holds = l.evidence.filter((e) => quoteHolds(work(), e)), from = new Set(holds.map((e) => e.from)).size, was = l.history.filter((h) => h.was).map((h) => h.was);
  const row = el('li', { class: `line ${l.state}`, id: `line-${l.id}` }, el('div', { class: 'head' }, el('div', {}, el('b', {}, `${l.id} `), l.text), el('span', { class: 'badge' }, l.by === 'you' ? 'yours' : from > 1 ? `from ${from} answers` : 'from one answer')), quotesOf(l.evidence),
    was.length ? quiet(`First wording: ${was[0]}`) : null,
    l.state === 'live' && !holds.length ? el('p', { class: 'warn' }, 'Its answer has changed or is held back, so this line is not used. Strike it out, or ask Claude for new lines.') : null,
    el('div', { class: 'row-of' }, l.state === 'live' ? [button('Correct', () => row.replaceChildren(el('b', {}, l.id), lineEditor(l, (text, problem) => act((w) => correctLine(w, l.id, text, now()), problem))), { class: 'small', 'aria-label': `Correct ${l.id}` }),
      button('Strike out', () => act((w) => strikeLine(w, l.id, now())), { class: 'small', 'aria-label': `Strike out ${l.id}` })] : button('Bring back', () => act((w) => bringBack(w, l.id, now())), { class: 'small', 'aria-label': `Bring back ${l.id}` })));
  return row;
}

function ownLine(use) {
  const problem = problemLine(), text = el('input', { type: 'text', id: 'own-text' }), quote = el('input', { type: 'text', id: 'own-quote' }), from = el('select', { id: 'own-from' }, use.map((id) => el('option', { value: id }, `${id}  ${interviewQuestion(id)[work().language].slice(0, 60)}…`)));
  const said = el('p', { class: 'quiet' }), show = () => { said.textContent = `Your answer: ${work().answers[from.value]?.text ?? ''}`; };
  from.addEventListener('change', show); show();
  return el('details', {}, el('summary', {}, 'Add a line of your own'), el('div', { class: 'form' }, el('label', { for: 'own-text' }, 'How you choose, in one sentence'), text, el('label', { for: 'own-from' }, 'The answer that shows it'), from, said, el('label', { for: 'own-quote' }, 'A few words copied from that answer'), quote,
    el('div', { class: 'row-of' }, button('Add this line', () => act((w) => addOwnLine(w, text.value, { from: from.value, quote: quote.value }, now()), problem))), problem));
}

export function profileView() {
  const w = work(), { use, held } = usable(w), live = w.profile.lines.filter((l) => l.state === 'live'), struck = w.profile.lines.filter((l) => l.state === 'struck');
  const take = (text, problem) => {
    let result;
    if (!act((x) => { result = readProfile(text, x); addLines(x, result.lines, now()); }, problem)) return;
    app.refused = result.refused; app.notice = `${many(result.lines.length, 'line')} added.${result.refused.length ? ` ${result.refused.length} refused.` : ''}`; app.render();
  };
  const refused = app.notice ? card('What came in', el('p', { role: 'status', id: 'came-in' }, app.notice), app.refused.length ? [el('ul', {}, app.refused.map((r) => el('li', {}, r.text || '(empty)', el('div', { class: 'warn' }, `Refused: ${r.why}.`)))), handOver('Copy a request for repairs', repairRequest(app.refused), 'repair-text')] : null) : null;
  if (!use.length) return [card('No answers yet', el('p', {}, held.length ? 'All answers so far are held back. Allow some of them in the interview, or answer more questions.' : 'Answer a few interview questions first. The profile is made from them and from nothing else.'))];
  return [card('1. Hand your answers to a Claude chat', el('p', {}, `The request holds ${many(use.length, 'answer')}${held.length ? `, without the ${held.length} held back` : ''}. Copy it, paste it into a new Claude chat and send it. The test questions are not in it.`),
    quiet('This page sends nothing. But once you paste the text into Claude, those answers are with Claude, like anything else you write there.'), handOver('Copy the request for a profile', profileRequest(w), 'profile-request')),
  card('2. Bring the reply back', pasteBox('Paste the whole reply here', 'Check and add the lines', take, 'profile-reply'), quiet('A line gets in only if its quote stands word for word in the answer it names.')), refused,
  card(`3. The profile${live.length ? `, ${many(live.length, 'line')}` : ''}`, openRound(w) ? el('p', { class: 'warn' }, 'A blind test is open. It keeps the profile as it was when the test began, so changes here count from the next test on.') : null,
    live.length ? [el('p', {}, 'Read every line. Correct what is off, strike out what is wrong. You know better than the profile.'), el('ul', { class: 'lines' }, live.map(lineRow))] : quiet('No line yet.'), ownLine(use),
    struck.length ? el('details', {}, el('summary', {}, `Struck out (${struck.length})`), el('ul', { class: 'lines' }, struck.map(lineRow))) : null),
  card('Notes for your second brain', quiet('Saved as Markdown files where you choose. This page never opens or changes a vault.'), el('div', { class: 'row-of' }, live.length ? button('Save the profile as a note', () => download(`How I choose ${day(new Date())}.md`, profileNote(work(), day(new Date())))) : null, button('Save my answers as a note', () => download(`How I think ${day(new Date())}.md`, answersNote(work(), day(new Date()))))))];
}
