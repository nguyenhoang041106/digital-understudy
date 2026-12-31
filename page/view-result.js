import { misses, review, nextRound, openRound } from '../src/blind.js';
import { scoreRound, scoreAll, verdict } from '../src/score.js';
import { testQuestion } from '../src/work.js';
import { liveLines } from '../src/profile.js';
import { resultNote } from '../src/notes.js';
import { day } from '../src/text.js';
import { el, button, quiet, card, app, work, act, now, problemLine, download } from './ui.js';
import { quotesOf } from './view-profile.js';

const optionText = (id, k) => testQuestion(id).options[k][work().language];
const answerText = (id, a) => (a.skip ? 'Skipped' : a.none ? `None of these${a.text ? `: ${a.text}` : ''}` : optionText(id, a.option));
const ENDED = { line: (id) => `Settled: ${id} has a new wording.`, strike: (id) => `Settled: ${id} is struck out.`, new: (id) => `Settled: ${id} is a new line.`, exception: () => 'Settled: an exception, the profile stays as it is.' };

function scoreCard(title, s) {
  const v = verdict(s), bar = (name, hits, n, main) => el('div', { class: 'bar-row' }, el('span', {}, name), el('div', { class: 'bar' }, el('i', { class: main ? 'fill us' : 'fill', style: `width:${n ? (100 * hits) / n : 0}%` })), el('b', { class: 'num' }, `${Number.isInteger(hits) ? hits : hits.toFixed(1)} of ${n}`));
  const head = el('div', { class: `verdict ${v.level}` }, el('p', { class: 'title' }, v.title), el('p', {}, v.text));
  if (s.broken) return card(title, head);
  const range = s.range.map((x) => Math.round(100 * x)), right = s.counted ? Math.round((100 * s.hits) / s.counted) : 0;
  return card(title, head, s.counted ? [el('div', { class: 'bars' }, bar('Understudy', s.hits, s.counted, true), s.stranger ? bar('Claude without the profile', s.stranger.hits, s.stranger.counted) : null, bar('Simple guess', s.usual.hits, s.counted), bar('Pure chance, on average', s.chance.hits, s.counted)),
    el('p', {}, `With so few questions, the understudy’s true share may be anywhere from ${range[0]}% to ${range[1]}%.${s.leftOut ? ` ${s.leftOut} skipped or answered with none of these, so not counted.` : ''}`),
    el('p', {}, `On average it said it was ${Math.round(s.sure)}% sure, and it was right in ${right}%. Predictions that named a line: ${s.grounded.hits} of ${s.grounded.counted} right. Plain guesses: ${s.guessed.hits} of ${s.guessed.counted} right.`)] : null,
  quiet('The simple guess is what the author of the questions expected most people to say, fixed before anybody answered. It is an opinion, not a survey.'));
}

function missRow(round, m) {
  const w = work(), done = round.reviews[m.id], cited = w.profile.lines.filter((l) => m.lines.includes(l.id)), problem = problemLine(), place = el('div', {});
  const end = (what) => act((x) => review(x, round.n, m.id, what, now()), problem), live = liveLines(w), first = cited.filter((l) => l.state === 'live'), choices = [...first, ...live.filter((l) => !first.includes(l))];
  const pick = () => el('select', { 'aria-label': 'Which line' }, choices.map((l) => el('option', { value: l.id }, `${l.id}  ${l.text.slice(0, 90)}`)));
  const ask = (kind) => {
    problem.hidden = true;
    const which = pick(), area = el('textarea', { rows: 2, 'aria-label': 'The line, in your words' }), fill = () => { area.value = kind === 'line' ? live.find((l) => l.id === which.value)?.text ?? '' : ''; };
    which.addEventListener('change', fill); fill();
    place.replaceChildren(...[kind === 'new' ? quiet('Write how you choose in such a moment. Your answer to this question becomes the quote.') : which, kind === 'strike' ? null : area, el('div', { class: 'row-of' }, button(kind === 'line' ? 'Keep this wording' : kind === 'new' ? 'Add this line' : 'Strike this line out', () => end({ what: kind, id: which.value, text: area.value }), { class: 'main' }))].filter(Boolean));
  };
  return el('li', { id: `miss-${m.id}` }, el('p', {}, el('b', {}, `${m.id} `), testQuestion(m.id)[w.language]), el('p', {}, 'Predicted: ', el('b', {}, optionText(m.id, m.option)), ` (${m.sure}% sure). You said: `, el('b', {}, answerText(m.id, m.answer))),
    cited.length ? el('div', { class: 'cited' }, cited.map((l) => el('div', {}, `${l.id}  ${l.text}${l.state === 'struck' ? ' (struck out)' : ''}`, quotesOf(l.evidence)))) : quiet('No line led there. It was a guess.'),
    done ? el('p', { class: 'settled' }, ENDED[done.what](done.id)) : null,
    el('div', { class: 'row-of' }, choices.length ? [button('Change a line', () => ask('line'), { class: 'small' }), button('Strike a line out', () => ask('strike'), { class: 'small' })] : null, button('Add a line', () => ask('new'), { class: 'small' }), button('It was an exception', () => end({ what: 'exception' }), { class: 'small' })), place, problem);
}

export function resultView() {
  const w = work(), done = w.rounds.filter((r) => r.revealedAt !== null);
  if (!done.length) return [card('No result yet', el('p', {}, openRound(w) ? 'The blind test is still open. The result shows once every question is answered or skipped.' : 'The result shows here after the first blind test.'))];
  const round = done.find((r) => r.n === app.shown) ?? done.at(-1), s = scoreRound(round), wrong = misses(round), settled = wrong.filter((m) => round.reviews[m.id]).length;
  const table = el('details', {}, el('summary', {}, 'Every question'), el('div', { class: 'scroll' }, el('table', {}, el('thead', {}, el('tr', {}, ['Question', 'Predicted', 'Answered', ''].map((h) => el('th', {}, h)))), el('tbody', {}, round.questions.map((q) => {
    const a = round.answers[q.id], p = round.understudy.picks[q.id].option;
    return el('tr', {}, el('td', {}, `${q.id} ${testQuestion(q.id)[w.language]}`), el('td', {}, optionText(q.id, p)), el('td', {}, answerText(q.id, a)), el('td', {}, a.option === undefined ? 'not counted' : a.option === p ? 'right' : 'wrong'));
  })))));
  return [done.length > 1 ? el('div', { class: 'row-of' }, done.map((r) => button(`Round ${r.n}`, () => { app.shown = r.n; app.render(); }, { 'aria-pressed': String(r === round) }))) : null,
    scoreCard(`Round ${round.n}`, s), done.length > 1 ? scoreCard('Both rounds together', scoreAll(w)) : null, card(null, table),
    wrong.length && !s.broken ? card(`What the wrong ones teach (${settled} of ${wrong.length} settled)`, el('p', {}, 'For each one, decide: was a line of the profile wrong, was one missing, or was it an exception? Do not bend the profile for every single miss. One answer is thin evidence.'), el('ul', { class: 'misses' }, wrong.map((m) => missRow(round, m)))) : null,
    card('What now', el('p', {}, nextRound(w) && !openRound(w) ? 'Settle what you want to settle, then take the next round. It uses new questions, so it shows whether the corrected profile is better.' : openRound(w) ? 'The next round is open.' : 'There are no test questions left.'),
      button('Save the result as a note', () => download(`Understudy blind test ${day(new Date())}.md`, resultNote(work(), day(new Date())))))];
}
