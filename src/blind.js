// The blind test. The order is the point: freeze the profile, seal the predictions, only then answer, only then look.
import { TESTSET } from './testset.js';
import { answerFine, testQuestion } from './work.js';
import { usableLines, whenAsked, correctLine, strikeLine, addOwnLine } from './profile.js';
import { staysOut } from './limits.js';
import { sha256 } from './sha256.js';
import { Problem, clean, many } from './text.js';

const CODE_LETTERS = 'ABCDEFGHJKMNSUVWXYZ', CODE_DIGITS = '23456789'; // no P, Q, R or T: lines, questions and rounds begin with those
const LAST_ROUND = Math.max(...TESTSET.map((t) => t.round));

export const openRound = (work) => work.rounds.find((r) => r.revealedAt === null) ?? null;
export const nextRound = (work) => (work.rounds.length < LAST_ROUND ? work.rounds.length + 1 : null);
export const left = (round) => round.questions.map((q) => q.id).filter((id) => !round.answers[id]);
const mustBeOpen = (work) => { const r = openRound(work); if (!r) throw new Problem('No blind test is open.'); return r; };

function shuffled(items, random) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

export function startRound(work, { now, random }) {
  if (openRound(work)) throw new Problem('A blind test is already open. Finish it first.');
  const n = nextRound(work), lines = usableLines(work);
  if (!n) throw new Problem('There are no test questions left. Each one works only once, because the profile may have learned from it.');
  if (!lines.length) throw new Problem('There is no profile to test yet. It needs at least one line with a quote.');
  const codes = shuffled([...CODE_LETTERS].flatMap((a) => [...CODE_DIGITS].map((b) => a + b)), random), take = () => codes.pop();
  const questions = TESTSET.filter((t) => t.round === n).map((t) => ({ id: t.id, order: shuffled([0, 1, 2], random), codes: [take(), take(), take()] }));
  const tag = Array.from({ length: 4 }, () => '23456789ABCDEFGHJKMNPQRSTUVWXYZ'[Math.floor(random() * 31)]).join('');
  const round = { n, code: `R${n}-${tag}`, startedAt: now, profileVersion: work.profile.version, lines, questions, understudy: null, stranger: null, answers: {}, revealedAt: null, reviews: {} };
  work.rounds.push(round);
  return round;
}

export function discardRound(work) {
  const round = mustBeOpen(work);
  if (Object.keys(round.answers).length) throw new Problem('This test already has an answer in it, so it has to be finished. Skip the questions you do not want to answer.');
  work.rounds.pop(); work.discarded++;
}

export function predictionRequest(work, { stranger = false } = {}) {
  const round = mustBeOpen(work), questions = round.questions.map((q) => { const t = testQuestion(q.id); return `${q.id}  ${t[work.language]}\n${q.order.map((k) => `  ${q.codes[k]}  ${t.options[k][work.language]}`).join('\n')}`; }).join('\n\n');
  const who = stranger ? 'You know nothing about the person who will answer them. Predict what most people like that would pick.' : `The person who will answer them is described by the profile below. Predict what this person will pick, not what would be best.`;
  const grounds = stranger ? 'put a dash, because there is no profile here' : 'name the lines of the profile that led you there, or put a dash if none did and it is a guess';
  const profile = stranger ? '' : `The profile\n\n${round.lines.map((l) => `${l.id}: ${l.text}\n${l.evidence.map((e) => `    in their words: “${e.quote.replace(/\s+/g, ' ')}”${whenAsked(work, e.from)}`).join('\n')}`).join('\n')}\n\n`;
  return `This is a blind test with ${questions.split('\n\n').length} questions, each with three options. ${who}

Rules
- Use only what stands in this message. Do not use memory, earlier chats, files or the web.
- Predict every question. For each one give the code of one option, how sure you are in percent (34% is a pure guess among three), and ${grounds}.
- The person carries your reply to a program and must not learn what you predicted. So do not repeat an option or say anything about it in words. No reasons, no summary, only the lines below.
- This is a test of a profile. It is not an answer in this person's name, and nothing is decided by it.

Reply in exactly this form, one line for each question:

UNDERSTUDY PREDICTIONS ${round.code}
${round.questions[0].id} code 70% ${stranger ? '-' : `${round.lines[0].id}`}
${round.questions[1].id} code 34% -
END

${profile}The questions

${questions}
`;
}

export function readPredictions(text, round, { stranger = false } = {}) {
  const said = clean(text), tags = said.toUpperCase().match(/\bR\d+-[A-Z0-9]{4}\b/g) ?? [];
  if (!said) throw new Problem('There is nothing here yet. Paste the whole reply.');
  if (!tags.length) throw new Problem(`The first line is missing. The reply has to begin with UNDERSTUDY PREDICTIONS ${round.code}`);
  if (!tags.includes(round.code)) throw new Problem(`This reply belongs to another round (${tags[0]}). This one is ${round.code}.`);
  const picks = {}, faults = [], seen = new Set();
  for (const raw of said.split('\n')) {
    const m = /^[^\p{L}\p{N}]*(T\d\d)\b(.*)$/iu.exec(raw.replace(/[*_`|]/g, ' '));
    if (!m) continue;
    const id = m[1].toUpperCase(), rest = m[2].toUpperCase(), q = round.questions.find((x) => x.id === id);
    if (!q) { faults.push(`${id} is not in this round.`); continue; }
    if (seen.has(id)) { faults.push(`${id} is there twice.`); continue; }
    seen.add(id);
    const code = /[A-Z0-9]+/.exec(rest)?.[0] ?? '', option = q.codes.indexOf(code), sure = Number(/(\d+)(?:[.,]\d+)?\s*%/.exec(rest)?.[1] ?? NaN);
    const lines = [...new Set(rest.match(/\bP\d+\b/g) ?? [])], strange = stranger ? lines : lines.filter((l) => !round.lines.some((x) => x.id === l));
    if (option < 0) faults.push(`${id}: ${code || 'nothing'} is not a code of this question.`);
    if (!(sure >= 1 && sure <= 100)) faults.push(`${id}: how sure it is has to be a percentage from 1 to 100.`);
    if (strange.length) faults.push(stranger ? `${id}: ${strange.join(', ')} is a line of the profile, which this comparison must not know.` : `${id}: ${strange.join(', ')} is not in the profile.`);
    picks[id] = { option, sure, lines };
  }
  for (const q of round.questions) if (!seen.has(q.id)) faults.push(`${q.id} is missing.`);
  if (faults.length) throw new Problem(`These predictions cannot be sealed yet:\n${faults.join('\n')}`);
  return picks;
}

const sides = (stranger) => (stranger ? 'stranger' : 'understudy');
function fingerprintOf(round, side, sealedAt, picks) {
  return sha256(JSON.stringify([round.code, side, sealedAt, round.lines.map((l) => [l.id, l.text]), round.questions.map((q) => [q.id, q.order, q.codes, picks[q.id].option, picks[q.id].sure, picks[q.id].lines])]));
}
export const sealHolds = (round, side) => fingerprintOf(round, side, round[side].sealedAt, round[side].picks) === round[side].fingerprint;

export function seal(work, picks, { stranger = false, now }) {
  const round = mustBeOpen(work), side = sides(stranger);
  if (Object.keys(round.answers).length) throw new Problem('An answer is already in, so no prediction can be added any more.');
  if (round[side]) throw new Problem('These predictions are already sealed.');
  round[side] = { picks, sealedAt: now, fingerprint: fingerprintOf(round, side, now, picks) };
}

export function answerTest(work, id, answer) {
  const round = mustBeOpen(work);
  if (!round.understudy) throw new Problem('Seal the predictions first. Answers come after that.');
  if (!round.questions.some((q) => q.id === id)) throw new Problem(`${id} is not in this round.`);
  const said = answer.none ? { ...answer, text: clean(answer.text) } : answer;
  if (!answerFine(said)) throw new Problem(`That is no answer to ${id}.`);
  round.answers[id] = said;
}
export const clearTest = (work, id) => { delete mustBeOpen(work).answers[id]; };

export function reveal(work, now) {
  const round = mustBeOpen(work), open = left(round);
  if (!round.understudy) throw new Problem('Nothing is sealed yet.');
  if (open.length) throw new Problem(`${many(open.length, 'question')} still without an answer. Answer or skip ${open.length === 1 ? 'it' : 'them'} first.`);
  round.revealedAt = now;
}

// Questions where he said something else than was predicted. Skipped ones are not among them.
export const misses = (round) => round.questions.map((q) => ({ id: q.id, ...round.understudy.picks[q.id], answer: round.answers[q.id] })).filter((m) => !m.answer.skip && m.answer.option !== m.option);

export const OUTSIDE = 'none of the three options', KEPT_OUT = 'an answer in own words, kept out of the profile';
function wordsOf(work, id, answer) {
  if (!answer.none) return testQuestion(id).options[answer.option][work.language];
  return !answer.text ? OUTSIDE : staysOut(answer.text).length ? KEPT_OUT : answer.text;
}

// What a wrong prediction leads to: another wording, a line less, a line more, or nothing because it was an exception.
export function review(work, n, id, { what, id: lineId, text }, now) {
  const round = work.rounds.find((r) => r.n === n);
  if (!round?.revealedAt) throw new Problem('The result of this round is not shown yet.');
  const miss = misses(round).find((m) => m.id === id);
  if (!miss) throw new Problem(`${id} was not predicted wrongly.`);
  const evidence = { from: id, quote: wordsOf(work, id, miss.answer) };
  let line = lineId;
  if (what === 'line') {
    correctLine(work, lineId, text, now);
    const changed = work.profile.lines.find((l) => l.id === lineId);
    if (!changed.evidence.some((e) => e.from === id)) changed.evidence.push(evidence);
  }
  else if (what === 'strike') strikeLine(work, lineId, now);
  else if (what === 'new') line = addOwnLine(work, text, evidence, now).id;
  else if (what !== 'exception') throw new Problem('A wrong prediction ends in another wording, a line less, a line more, or as an exception.');
  round.reviews[id] = what === 'exception' ? { what, at: now } : { what, id: line, at: now };
}
