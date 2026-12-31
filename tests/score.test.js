import test from 'node:test';
import assert from 'node:assert/strict';
import { signTest, atLeast, between, scoreRound, scoreAll, verdict, compare } from '../src/score.js';
import { readPredictions, seal, answerTest, reveal, openRound } from '../src/blind.js';
import { TESTSET } from '../src/testset.js';
import { workWithRound, replyFor, NOW } from './helpers.js';

const usual = (id) => TESTSET.find((t) => t.id === id).usual;
function played({ predict, answer, stranger, lines = () => 'P1', sure }) {
  const work = workWithRound(), r = work.rounds[0];
  seal(work, readPredictions(replyFor(r, predict, sure, lines), r), { now: NOW });
  if (stranger) seal(work, readPredictions(replyFor(r, stranger, undefined, () => '-'), r, { stranger: true }), { stranger: true, now: NOW });
  for (const q of openRound(work).questions) { const a = answer(q.id); answerTest(work, q.id, typeof a === 'number' ? { option: a } : a, NOW); }
  reveal(work, NOW); return work;
}
const n = (id) => Number(id.slice(1));

test('the sign test and the binomial tail agree with values worked out by hand', () => {
  assert.equal(signTest(0, 0), 1);
  assert.equal(signTest(5, 0), 1 / 32);
  assert.ok(Math.abs(signTest(8, 2) - 56 / 1024) < 1e-12); // 45 + 10 + 1
  assert.equal(signTest(0, 5), 1);
  assert.ok(Math.abs(atLeast(2, 3, 1 / 3) - 7 / 27) < 1e-12);
  assert.equal(atLeast(0, 20, 1 / 3), 1);
});

test('the range is the Wilson interval', () => {
  const [a, b] = between(10, 20); assert.ok(Math.abs(a - 0.2993) < 5e-4 && Math.abs(b - 0.7007) < 5e-4);
  const [c, d] = between(0, 5); assert.ok(c === 0 && Math.abs(d - 0.4345) < 5e-4);
  assert.deepEqual(between(0, 0), [0, 1]);
});

test('counts hits of the understudy, the simple guess and pure chance over the same questions', () => {
  const work = played({ predict: () => 0, answer: (id) => (n(id) <= 9 ? 0 : 1) }), s = scoreRound(work.rounds[0]);
  assert.equal(s.asked, 20); assert.equal(s.counted, 20); assert.equal(s.hits, 9);
  assert.equal(s.usual.hits, TESTSET.filter((t) => t.round === 1 && t.usual === (n(t.id) <= 9 ? 0 : 1)).length);
  assert.ok(Math.abs(s.chance.hits - 20 / 3) < 1e-12);
  assert.equal(s.stranger, null);
});

test('skipped questions and answers outside the options are left out for everybody', () => {
  const work = played({ predict: () => 0, answer: (id) => (id === 'T01' ? { skip: true } : id === 'T02' ? { none: true, text: '' } : 0) }), s = scoreRound(work.rounds[0]);
  assert.equal(s.counted, 18); assert.equal(s.hits, 18); assert.equal(s.leftOut, 2); assert.ok(s.usual.hits <= 18); assert.equal(s.chance.hits, 6);
});

test('no better than the simple guess is said plainly, also when both are equal', () => {
  const same = scoreRound(played({ predict: usual, answer: usual }).rounds[0]);
  assert.equal(same.hits, same.usual.hits);
  assert.equal(verdict(same).level, 'no'); assert.match(verdict(same).title, /no better than the simple guess/i);
});

test('below chance is no success even if the simple guess was worse', () => {
  const work = played({ predict: (id) => (n(id) <= 4 ? 0 : (usual(id) + 1) % 3), answer: (id) => (n(id) <= 4 ? 0 : (usual(id) + 2) % 3) }), s = scoreRound(work.rounds[0]);
  assert.ok(s.hits > s.usual.hits && s.hits < s.chance.hits, `${s.hits} ${s.usual.hits}`);
  assert.equal(verdict(s).level, 'no'); assert.match(verdict(s).title, /chance|dice|luck/i);
});

test('a small lead is called possible luck, with the size of that luck', () => {
  // Understudy right on 10, simple guess on 7 of the same questions.
  const right = new Set(['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10']), ordinary = new Set(['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07']);
  const answer = (id) => (ordinary.has(id) ? usual(id) : (usual(id) + 1) % 3);
  const s = scoreRound(played({ predict: (id) => (right.has(id) ? answer(id) : (answer(id) + 1) % 3), answer }).rounds[0]), v = verdict(s);
  assert.equal(s.hits, 10); assert.equal(s.usual.hits, 7); assert.equal(s.usual.p, 1 / 8);
  assert.equal(v.level, 'maybe'); assert.match(v.title, /could be luck/i); assert.match(v.text, /about 13 in 100/);
});

test('a clear lead says so and still names its limits', () => {
  const answer = (id) => (n(id) <= 5 ? usual(id) : (usual(id) + 1) % 3), s = scoreRound(played({ predict: answer, answer }).rounds[0]), v = verdict(s);
  assert.equal(v.level, 'ahead'); assert.match(v.text, /these questions/i); assert.match(v.text, /without the profile/i);
});

test('with a stranger the understudy has to beat it too', () => {
  const answer = (id) => (usual(id) + 1) % 3, s = scoreRound(played({ predict: answer, answer, stranger: answer }).rounds[0]), v = verdict(s);
  assert.equal(s.stranger.hits, 20); assert.equal(v.level, 'no'); assert.match(v.title, /without the profile/i);
});

test('fewer than ten counted answers give no verdict', () => {
  const s = scoreRound(played({ predict: () => 0, answer: (id) => (n(id) <= 9 ? 0 : { skip: true }) }).rounds[0]);
  assert.equal(verdict(s).level, 'few'); assert.match(verdict(s).title, /too few/i);
});

test('compares how sure it was with how often it was right, and guesses with grounded predictions', () => {
  const s = scoreRound(played({ predict: () => 0, sure: () => 80, answer: (id) => (n(id) <= 5 ? 0 : 1), lines: (id) => (n(id) <= 8 ? 'P2' : '-') }).rounds[0]);
  assert.equal(s.sure, 80); assert.deepEqual(s.grounded, { counted: 8, hits: 5 }); assert.deepEqual(s.guessed, { counted: 12, hits: 0 });
});

test('the finished rounds add up, and open ones stay out', () => {
  const one = played({ predict: () => 0, answer: () => 0 }), all = scoreAll(one), s = scoreRound(one.rounds[0]);
  assert.equal(all.counted, s.counted); assert.equal(all.usual.p, s.usual.p);
  one.rounds.push({ ...one.rounds[0], revealedAt: null }); assert.equal(scoreAll(one).counted, 20);
  assert.equal(scoreAll(workWithRound()), null);
});

test('rounds with and without a stranger: the stranger counts only where it played', () => {
  const work = played({ predict: () => 0, answer: () => 0, stranger: () => 1 }), other = played({ predict: () => 0, answer: () => 0 });
  work.rounds.push(other.rounds[0]);
  const all = scoreAll(work); assert.equal(all.counted, 40); assert.equal(all.stranger.counted, 20); assert.equal(all.stranger.against, 20);
});

test('a broken seal takes the result away', () => {
  const work = played({ predict: () => 0, answer: () => 0 }); work.rounds[0].understudy.picks.T01.option = 1;
  const s = scoreRound(work.rounds[0]); assert.equal(s.broken, true); assert.equal(verdict(s).level, 'broken'); assert.match(verdict(s).title, /changed after/i);
});

test('random answers and random predictions are called ahead in few of many tries', () => {
  let ahead = 0; const tries = 4000; let seed = 12345; const rnd = () => { seed = (seed * 48271) % 2147483647; return Math.floor((seed / 2147483647) * 3); };
  for (let k = 0; k < tries; k++) {
    const rows = Array.from({ length: 20 }, () => { const a = rnd(); return { hit: rnd() === a, usual: rnd() === a, stranger: null, sure: 50, grounded: true }; });
    if (verdict(compare(rows, { asked: 20 })).level === 'ahead') ahead++;
  }
  assert.ok(ahead / tries < 0.05, String(ahead / tries));
});
