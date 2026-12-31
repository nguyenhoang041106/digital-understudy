import test from 'node:test';
import assert from 'node:assert/strict';
import { startRound, predictionRequest, readPredictions, seal, answerTest, clearTest, reveal, openRound, nextRound, discardRound, sealHolds, misses, review, left } from '../src/blind.js';
import { TESTSET } from '../src/testset.js';
import { INTERVIEW } from '../src/interview.js';
import { readWork, writeWork } from '../src/work.js';
import { addOwnLine, strikeLine } from '../src/profile.js';
import { workWithProfile, workWithAnswers, workWithRound, replyFor, luck, NOW } from './helpers.js';

const sealed = (choose, seed) => { const work = workWithRound(seed), r = work.rounds[0]; seal(work, readPredictions(replyFor(r, choose), r), { now: NOW }); return work; };
const finish = (work, choose = () => 0) => { for (const q of openRound(work).questions) answerTest(work, q.id, { option: choose(q.id) }, NOW); reveal(work, NOW); return work.rounds.at(-1); };

test('a round holds its twenty questions, with codes that are used once', () => {
  const r = workWithRound().rounds[0], codes = r.questions.flatMap((q) => q.codes);
  assert.deepEqual(r.questions.map((q) => q.id).sort(), TESTSET.filter((t) => t.round === 1).map((t) => t.id));
  assert.equal(new Set(codes).size, 60);
  for (const c of codes) assert.match(c, /^[A-HJKMNPQRSUVWXYZ][2-9]$/);
  for (const q of r.questions) assert.deepEqual([...q.order].sort(), [0, 1, 2]);
});

test('codes and order differ from round to round, so a code says nothing', () => {
  const at = new Map();
  for (let s = 1; s <= 300; s++) for (const q of workWithRound(s * 7919).rounds[0].questions.slice(0, 4)) for (let k = 0; k < 3; k++) { const key = `${q.id}${k}`; at.set(key, [...(at.get(key) ?? []), q.order.indexOf(k)]); }
  for (const [key, places] of at) for (const p of [0, 1, 2]) { const share = places.filter((x) => x === p).length / places.length; assert.ok(share > 0.22 && share < 0.45, `${key} ${p} ${share}`); }
});

test('no T in a code, because questions begin with T', () => { for (const q of workWithRound(5).rounds[0].questions) for (const c of q.codes) assert.notEqual(c[0], 'T'); });

test('a round needs a profile, and only one is open at a time', () => {
  assert.throws(() => startRound(workWithAnswers(), { now: NOW, random: luck() }), /profile/);
  assert.throws(() => startRound(workWithRound(), { now: NOW, random: luck() }), /open/);
});

test('the request holds the profile with quotes and all options in the same order as the codes, but nothing about the simple guess', () => {
  const work = workWithRound(), r = work.rounds[0], text = predictionRequest(work);
  assert.match(text, /P2: Gets to a delayed task/); assert.match(text, /vì có người hẹn đến xem/);
  for (const q of r.questions) { const t = TESTSET.find((x) => x.id === q.id); assert.ok(text.includes(t.en)); q.codes.forEach((c, k) => assert.ok(text.includes(`${c}  ${t.options[k].en}`), `${q.id} ${c}`)); }
  assert.doesNotMatch(text, /usual|simple guess/i);
  assert.ok(text.includes(r.code));
  for (const q of INTERVIEW) assert.ok(!text.includes(q.en));
  assert.match(text, /do not .*(repeat|write).* in words/i);
});

test('in the request the options stand in the shuffled order', () => {
  const work = workWithRound(3), text = predictionRequest(work);
  for (const q of work.rounds[0].questions) { const at = q.order.map((k) => text.indexOf(`${q.codes[k]}  `)); assert.deepEqual(at, [...at].sort((a, b) => a - b)); }
});

test('the request follows the language of the questions', () => {
  const work = workWithRound(); work.language = 'vi';
  assert.ok(predictionRequest(work).includes(TESTSET[0].vi)); assert.ok(!predictionRequest(work).includes(TESTSET[0].en));
});

test("the stranger's request says nothing about him", () => {
  const work = workWithRound(), text = predictionRequest(work, { stranger: true });
  assert.doesNotMatch(text, /P1|Begins when|hẹn đến xem|wood/); assert.ok(text.includes(work.rounds[0].code));
});

test('the profile is frozen when the round starts', () => {
  const work = workWithRound(); strikeLine(work, 'P1', NOW); addOwnLine(work, 'New line here.', { from: 'T10', quote: 'A place you know' }, NOW);
  assert.deepEqual(work.rounds[0].lines.map((l) => l.id), ['P1', 'P2', 'P3']);
  assert.match(predictionRequest(work), /P1: Begins/); assert.doesNotMatch(predictionRequest(work), /New line here/);
});

test('reads predictions in the form a chat gives them', () => {
  const r = workWithRound().rounds[0], picks = readPredictions('Sure!\n```\n' + replyFor(r, (id, k) => k % 3, (id, k) => 40 + k, () => 'P1, P3').replace(/^T01 (\S+) (\d+)% /m, '- **T01**: `$1` — $2 % — ') + '\n```\nDone.', r);
  assert.equal(Object.keys(picks).length, 20);
  assert.deepEqual(picks.T01, { option: 0, sure: 40, lines: ['P1', 'P3'] });
  assert.deepEqual(picks.T02, { option: 1, sure: 41, lines: ['P1', 'P3'] });
});

test('a prediction without a line counts as a guess', () => {
  const r = workWithRound().rounds[0];
  assert.deepEqual(readPredictions(replyFor(r, () => 2, () => 34, () => '-'), r).T05.lines, []);
});

test('a reply that does not fit is refused as a whole, and names every fault', () => {
  const r = workWithRound().rounds[0], good = replyFor(r);
  const other = r.questions.find((q) => q.id === 'T02').codes[0];
  for (const [text, why] of [
    ['', /nothing/i], [good.replace(r.code, 'R9-ZZZZ'), /another round/], [good.replace(/^UNDERSTUDY.*\n/, ''), /R1-/],
    [good.replace(/^T07.*\n/m, ''), /T07.*missing/], [good.replace(/^T01 \S+/m, `T01 ${other}`), /T01.*code/], [good.replace(/^(T03 \S+) 60%/m, '$1 160%'), /T03.*sure/],
    [good.replace(/^T03 (\S+) 60%/m, 'T03 $1'), /T03/], [good.replace(/^(T04.*)$/m, '$1\n$1'), /T04.*twice/], [good.replace(/^(T05 .*)P1$/m, '$1P9'), /T05.*P9/], [good.replace('T06', 'T26'), /T26/],
  ]) assert.throws(() => readPredictions(text, r), (e) => e.name === 'Problem' && why.test(e.message), String(why));
  assert.throws(() => readPredictions(good.replace(/^T0[78].*\n/gm, ''), r), /T07[\s\S]*T08/);
});

test("the stranger's predictions cannot rest on lines", () => {
  const r = workWithRound().rounds[0];
  assert.throws(() => readPredictions(replyFor(r), r, { stranger: true }), /P1/);
  assert.equal(Object.keys(readPredictions(replyFor(r, () => 0, () => 50, () => '-'), r, { stranger: true })).length, 20);
});

test('answers wait for the seal, and predictions are closed after it', () => {
  const work = workWithRound(), r = work.rounds[0], picks = readPredictions(replyFor(r), r);
  assert.throws(() => answerTest(work, 'T01', { option: 0 }, NOW), /seal/i);
  seal(work, picks, { now: NOW });
  assert.equal(r.understudy.sealedAt, NOW); assert.match(r.understudy.fingerprint, /^[0-9a-f]{64}$/);
  assert.throws(() => seal(work, picks, { now: NOW }), /already sealed/);
  answerTest(work, 'T01', { option: 2 }, NOW);
  assert.throws(() => seal(work, readPredictions(replyFor(r, () => 0, () => 50, () => '-'), r, { stranger: true }), { stranger: true, now: NOW }), /answer/);
});

test('the stranger can be sealed as long as nothing is answered, before or after the understudy', () => {
  const work = sealed(), r = work.rounds[0];
  seal(work, readPredictions(replyFor(r, () => 1, () => 50, () => '-'), r, { stranger: true }), { stranger: true, now: NOW });
  assert.equal(r.stranger.picks.T09.option, 1); assert.ok(sealHolds(r, 'stranger')); assert.notEqual(r.stranger.fingerprint, r.understudy.fingerprint);
});

test('the seal breaks when a prediction or its time is changed, also in the saved file', () => {
  const work = sealed(); assert.ok(sealHolds(work.rounds[0], 'understudy'));
  const again = readWork(writeWork(work)); assert.ok(sealHolds(again.rounds[0], 'understudy'));
  for (const change of [(r) => { r.understudy.picks.T01.option = 1; }, (r) => { r.understudy.picks.T20.sure = 61; }, (r) => { r.understudy.sealedAt = 'x'; }, (r) => { r.understudy.picks.T03.lines = []; }, (r) => { r.code = 'R1-AAAA'; }]) {
    const w = readWork(writeWork(work)); change(w.rounds[0]); assert.ok(!sealHolds(w.rounds[0], 'understudy'), String(change));
  }
});

test('answers can be an option, none of them, or skipped, and changed until the result is shown', () => {
  const work = sealed();
  answerTest(work, 'T01', { option: 2 }, NOW); answerTest(work, 'T01', { option: 1 }, NOW);
  answerTest(work, 'T02', { none: true, text: ' Tôi ngủ ' }, NOW); answerTest(work, 'T03', { skip: true }, NOW);
  assert.deepEqual(work.rounds[0].answers, { T01: { option: 1 }, T02: { none: true, text: 'Tôi ngủ' }, T03: { skip: true } });
  clearTest(work, 'T03'); assert.equal(work.rounds[0].answers.T03, undefined);
  for (const bad of [{}, { option: 3 }, { option: '1' }, { none: true, skip: true }]) assert.throws(() => answerTest(work, 'T04', bad, NOW));
  assert.throws(() => answerTest(work, 'T21', { option: 0 }, NOW), /T21/);
});

test('the result waits until every question has an answer, and then closes the round', () => {
  const work = sealed();
  answerTest(work, 'T01', { option: 0 }, NOW); assert.equal(left(work.rounds[0]).length, 19); assert.throws(() => reveal(work, NOW), /19/);
  finish(work); assert.equal(openRound(work), null); assert.equal(work.rounds[0].revealedAt, NOW);
  assert.throws(() => answerTest(work, 'T01', { option: 1 }, NOW));
});

test('the second round uses the other questions, and there is no third', () => {
  const work = sealed(); assert.equal(nextRound(work), 2, 'the first is taken'); finish(work);
  startRound(work, { now: NOW, random: luck(9) });
  assert.ok(work.rounds[1].questions.every((q) => Number(q.id.slice(1)) > 20)); assert.match(work.rounds[1].code, /^R2-/);
  const r = work.rounds[1]; seal(work, readPredictions(replyFor(r), r), { now: NOW }); finish(work);
  assert.equal(nextRound(work), null); assert.throws(() => startRound(work, { now: NOW, random: luck() }), /no .*questions/i);
});

test('a round can be thrown away only before the first answer, and that is counted', () => {
  const work = sealed(); discardRound(work); assert.equal(work.rounds.length, 0); assert.equal(work.discarded, 1); assert.equal(nextRound(work), 1);
  const w = sealed(); answerTest(w, 'T01', { option: 0 }, NOW); assert.throws(() => discardRound(w), /answer/);
});

test('wrong predictions are listed, and each gets one of three endings', () => {
  const work = sealed(() => 0), r = finish(work, (id) => (['T03', 'T09', 'T12'].includes(id) ? 1 : 0));
  assert.deepEqual(misses(r).map((m) => m.id).sort(), ['T03', 'T09', 'T12']);
  review(work, 1, 'T03', { what: 'line', id: 'P1', text: 'Begins when the material is in the way.' }, NOW);
  assert.equal(work.profile.lines[0].text, 'Begins when the material is in the way.');
  review(work, 1, 'T09', { what: 'new', text: 'Keeps a paid thing for one more try.' }, NOW);
  assert.deepEqual(work.profile.lines.at(-1).evidence, [{ from: 'T09', quote: 'Keep it one more period on purpose' }]);
  const before = work.profile.version;
  review(work, 1, 'T12', { what: 'exception' }, NOW);
  assert.equal(work.profile.version, before);
  assert.deepEqual(Object.fromEntries(Object.entries(r.reviews).map(([k, v]) => [k, v.what])), { T03: 'line', T09: 'new', T12: 'exception' });
  assert.deepEqual(r.reviews.T09.id, 'P4');
});

test('striking a line is a review too, and a second look replaces only the note', () => {
  const work = sealed(() => 0); finish(work, () => 1);
  review(work, 1, 'T01', { what: 'strike', id: 'P2' }, NOW); assert.equal(work.profile.lines[1].state, 'struck');
  review(work, 1, 'T01', { what: 'exception' }, NOW); assert.equal(work.rounds[0].reviews.T01.what, 'exception'); assert.equal(work.profile.lines[1].state, 'struck');
});

test('only wrong predictions of a shown round can be reviewed', () => {
  const work = sealed(() => 0); assert.throws(() => review(work, 1, 'T01', { what: 'exception' }, NOW), /result/);
  finish(work, () => 0); assert.throws(() => review(work, 1, 'T01', { what: 'exception' }, NOW), /T01/);
  assert.throws(() => review(work, 1, 'T01', { what: 'dance' }, NOW));
});

test('an answer outside the options is no wrong prediction, but it can still give a line in his words', () => {
  const work = sealed(() => 0), r = openRound(work);
  for (const q of r.questions) answerTest(work, q.id, q.id === 'T10' ? { none: true, text: 'I cook at home instead' } : { option: 0 }, NOW);
  reveal(work, NOW); assert.deepEqual(misses(r).map((m) => m.id), ['T10']);
  review(work, 1, 'T10', { what: 'new', text: 'Cooks when alone.' }, NOW);
  assert.deepEqual(work.profile.lines.at(-1).evidence, [{ from: 'T10', quote: 'I cook at home instead' }]);
});

test('an answer in own words that touches a private subject does not get into the profile', () => {
  const work = sealed(() => 0), r = openRound(work);
  for (const q of r.questions) answerTest(work, q.id, q.id === 'T10' ? { none: true, text: 'I eat with my mother' } : q.id === 'T11' ? { none: true, text: '' } : { option: 0 }, NOW);
  reveal(work, NOW);
  review(work, 1, 'T10', { what: 'new', text: 'Does not eat out alone.' }, NOW); review(work, 1, 'T11', { what: 'new', text: 'Leaves new things in the box.' }, NOW);
  assert.doesNotMatch(JSON.stringify(work.profile), /mother/); assert.equal(work.profile.lines.at(-1).evidence[0].quote, 'none of the three options');
});

test('a line changed after a wrong prediction also quotes the answer that changed it', () => {
  const work = sealed(() => 0); finish(work, (id) => (id === 'T03' ? 1 : 0));
  review(work, 1, 'T03', { what: 'line', id: 'P1', text: 'Begins when the material is in the way.' }, NOW);
  assert.deepEqual(work.profile.lines[0].evidence.at(-1), { from: 'T03', quote: 'Skip to the parts you need' }); assert.equal(work.profile.lines[0].evidence.length, 2);
  review(work, 1, 'T03', { what: 'line', id: 'P1', text: 'Begins when the material lies in the way.' }, NOW); assert.equal(work.profile.lines[0].evidence.length, 2, 'not twice');
});

test('a quote from an earlier test carries its question, because an option alone says little', () => {
  const work = sealed(() => 0); finish(work, (id) => (id === 'T16' ? 1 : 0));
  review(work, 1, 'T16', { what: 'new', text: 'Does things alone if that is possible.' }, NOW);
  startRound(work, { now: NOW, random: luck(4) });
  assert.match(predictionRequest(work), /in their words: “Do it alone”, when asked: You are offered help/);
});

test('a skipped question is not a wrong prediction and cannot be reviewed as one', () => {
  const work = workWithRound(), r = work.rounds[0];
  seal(work, readPredictions(replyFor(r), r), { now: NOW });
  for (const q of r.questions) answerTest(work, q.id, q.id === 'T05' ? { skip: true } : { option: r.understudy.picks[q.id].option });
  reveal(work, NOW);
  assert.deepEqual(misses(r), []); assert.throws(() => review(work, 1, 'T05', { what: 'exception' }, NOW), /not predicted wrongly/);
});
