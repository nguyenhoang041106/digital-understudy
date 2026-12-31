// Everything the page keeps: answers, profile and blind tests, in one plain JSON file.
import { INTERVIEW } from './interview.js';
import { TESTSET } from './testset.js';
import { staysOut } from './limits.js';
import { Problem, clean } from './text.js';

export const FORMAT = 'digital-understudy', FORMAT_VERSION = 1;
export const interviewQuestion = (id) => INTERVIEW.find((q) => q.id === id);
export const testQuestion = (id) => TESTSET.find((q) => q.id === id);

export const newWork = ({ now, madeUp = false, name = '' }) => ({ format: FORMAT, version: FORMAT_VERSION, madeUp, name, language: 'en', created: now, changed: now, rev: 0,
  answers: {}, profile: { version: 0, lines: [] }, rounds: [], discarded: 0 });

const known = (id) => { if (!interviewQuestion(id)) throw new Problem(`There is no interview question ${id}.`); };

export function setAnswer(work, id, text, now) {
  known(id);
  const said = clean(text);
  if (!said) delete work.answers[id];
  else if (work.answers[id]?.text !== said) work.answers[id] = { text: said, at: now };
}
export function skipAnswer(work, id, now) { known(id); work.answers[id] = { skipped: true, at: now }; }
export function useAnyway(work, id, yes) { const a = work.answers[id]; if (!a?.text) return; if (yes) a.useAnyway = true; else delete a.useAnyway; }

export const answered = (work) => INTERVIEW.map((q) => q.id).filter((id) => work.answers[id]?.text);

// Which answers may go into the profile, and which are held back because they touch something that stays out.
export function usable(work) {
  const use = [], held = [];
  for (const id of answered(work)) {
    const a = work.answers[id], why = a.useAnyway ? [] : staysOut(a.text);
    if (why.length) held.push({ id, why }); else use.push(id);
  }
  return { use, held };
}

export const writeWork = (work) => JSON.stringify(work, null, 2) + '\n';

const isObject = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const isText = (x) => typeof x === 'string';
const isCount = (x) => Number.isInteger(x) && x >= 0;
const isOption = (x) => x === 0 || x === 1 || x === 2;
const each = (x, test) => isObject(x) && Object.keys(x).every((k) => test(k, x[k]));
const list = (x, test) => Array.isArray(x) && x.every(test);
const differ = (x) => new Set(x).size === x.length;
const evidenceFine = (e) => isObject(e) && isText(e.from) && Boolean(interviewQuestion(e.from) ?? testQuestion(e.from)) && isText(e.quote);
const lineFine = (l) => isObject(l) && /^P\d+$/.test(l.id) && isText(l.text) && list(l.evidence, evidenceFine);
const reviewFine = (v) => isObject(v) && ['line', 'strike', 'new', 'exception'].includes(v.what) && (v.id === undefined || /^P\d+$/.test(v.id)) && isText(v.at);
export const answerFine = (a) => isObject(a) && [isOption(a.option), a.none === true && isText(a.text), a.skip === true].filter(Boolean).length === 1 && Object.keys(a).length === (a.none ? 2 : 1);

function roundFine(r) {
  if (!isObject(r) || !isCount(r.n) || !isText(r.code) || !isText(r.startedAt) || !(r.revealedAt === null || isText(r.revealedAt)) || !list(r.lines, lineFine)) return false;
  const questionFine = (q) => isObject(q) && testQuestion(q.id)?.round === r.n && Array.isArray(q.order) && [...q.order].sort().join() === '0,1,2' && list(q.codes, isText) && q.codes.length === 3;
  if (!list(r.questions, questionFine) || !r.questions.length || !differ(r.questions.map((q) => q.id)) || !differ(r.questions.flatMap((q) => q.codes))) return false;
  const inRound = (id) => r.questions.some((q) => q.id === id);
  const pickFine = (id, p) => inRound(id) && isObject(p) && isOption(p.option) && Number.isInteger(p.sure) && p.sure >= 1 && p.sure <= 100 && list(p.lines, isText);
  const sealedFine = (s) => s === null || (isObject(s) && isText(s.sealedAt) && isText(s.fingerprint) && each(s.picks, pickFine) && Object.keys(s.picks).length === r.questions.length);
  if (!sealedFine(r.understudy) || !sealedFine(r.stranger)) return false;
  if (!each(r.answers, (id, a) => inRound(id) && answerFine(a)) || !each(r.reviews, (id, v) => inRound(id) && reviewFine(v))) return false;
  const sealed = r.understudy !== null, all = Object.keys(r.answers).length;
  return (sealed || all === 0) && (r.revealedAt === null || all === r.questions.length);
}

export function readWork(text) {
  let w;
  try { w = JSON.parse(String(text).replace(/^\ufeff/, '')); } catch { w = null; }
  if (!isObject(w) || w.format !== FORMAT) throw new Problem('This is not a file of the Digital Understudy.');
  if (Number.isInteger(w.version) && w.version > FORMAT_VERSION) throw new Problem('This file comes from a newer Digital Understudy. Open it with that one.');
  const answersFine = each(w.answers, (id, a) => interviewQuestion(id) && isObject(a) && isText(a.at) && (a.skipped === true ? a.text === undefined : isText(a.text) && a.text !== '') && (a.useAnyway === undefined || a.useAnyway === true));
  const lines = w.profile?.lines;
  const fine = w.version === FORMAT_VERSION && typeof w.madeUp === 'boolean' && isText(w.name) && ['en', 'vi'].includes(w.language) && isText(w.created) && isText(w.changed) && isCount(w.rev) && isCount(w.discarded) && answersFine
    && isObject(w.profile) && isCount(w.profile.version)
    && list(lines, (l) => lineFine(l) && ['live', 'struck'].includes(l.state) && ['claude', 'you'].includes(l.by) && isText(l.at) && list(l.history, (h) => isObject(h) && isText(h.at) && isText(h.what) && (h.was === undefined || isText(h.was))))
    && differ(lines.map((l) => l.id)) && list(w.rounds, roundFine) && w.rounds.every((r, k) => r.n === k + 1 && (r.revealedAt !== null || k === w.rounds.length - 1));
  if (!fine) throw new Problem('This file is damaged, so it was not opened. Nothing was changed.');
  return w;
}
