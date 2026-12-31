// The score. The understudy has to beat every rival on the same questions: the simple guess, pure chance,
// and, if it was asked, Claude without the profile. The weakest of these comparisons decides the verdict.
import { TESTSET } from './testset.js';
import { sealHolds } from './blind.js';
import { many } from './text.js';

export const FEWEST = 10, CLEAR = 0.05;

// Chance of at least k hits in n tries that each hit with chance p.
export function atLeast(k, n, p) {
  if (k <= 0) return 1;
  let sum = 0;
  for (let i = k; i <= n; i++) { let c = 1; for (let j = 0; j < i; j++) c = (c * (n - j)) / (j + 1); sum += c * p ** i * (1 - p) ** (n - i); }
  return Math.min(1, sum);
}
// Only questions where one was right and the other wrong say anything. If both are equally good, each such question is a coin toss.
export const signTest = (better, worse) => atLeast(better, better + worse, 0.5);

// 95% Wilson range of a share.
export function between(hits, n) {
  if (!n) return [0, 1];
  const z = 1.959964, p = hits / n, mid = p + (z * z) / (2 * n), half = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n)), all = 1 + (z * z) / n;
  return [hits === 0 ? 0 : (mid - half) / all, hits === n ? 1 : (mid + half) / all];
}

const count = (rows, test) => rows.filter(test).length;
const against = (rows, rival) => ({ hits: count(rows, (r) => r[rival]), p: signTest(count(rows, (r) => r.hit && !r[rival]), count(rows, (r) => !r.hit && r[rival])) });

export function compare(rows, { asked }) {
  const n = rows.length, hits = count(rows, (r) => r.hit), met = rows.filter((r) => r.stranger !== null), part = (yes) => { const some = rows.filter((r) => r.grounded === yes); return { counted: some.length, hits: count(some, (r) => r.hit) }; };
  return { asked, counted: n, leftOut: asked - n, hits, range: between(hits, n), usual: against(rows, 'usual'), chance: { hits: n / 3, p: atLeast(hits, n, 1 / 3) },
    stranger: met.length ? { counted: met.length, against: count(met, (r) => r.hit), ...against(met, 'stranger') } : null,
    sure: n ? rows.reduce((a, r) => a + r.sure, 0) / n : 0, grounded: part(true), guessed: part(false) };
}

const isBroken = (round) => !sealHolds(round, 'understudy') || Boolean(round.stranger && !sealHolds(round, 'stranger'));
function rowsOf(round) {
  return round.questions.filter((q) => round.answers[q.id].option !== undefined).map((q) => {
    const said = round.answers[q.id].option, pick = round.understudy.picks[q.id];
    return { hit: pick.option === said, usual: TESTSET.find((t) => t.id === q.id).usual === said, stranger: round.stranger ? round.stranger.picks[q.id].option === said : null, sure: pick.sure, grounded: pick.lines.length > 0 };
  });
}
export const scoreRound = (round) => (isBroken(round) ? { broken: true } : compare(rowsOf(round), { asked: round.questions.length }));

export function scoreAll(work) {
  const done = work.rounds.filter((r) => r.revealedAt !== null);
  if (!done.length) return null;
  if (done.some(isBroken)) return { broken: true };
  return compare(done.flatMap(rowsOf), { asked: done.reduce((a, r) => a + r.questions.length, 0) });
}

const inHundred = (p) => (p < 0.01 ? 'fewer than 1 in 100' : `about ${Math.round(p * 100)} in 100`);

export function verdict(s) {
  if (s.broken) return { level: 'broken', title: 'No result: the predictions were changed after they were sealed.', text: 'The fingerprint does not fit the predictions any more, so nothing can be said about this test.' };
  if (s.counted < FEWEST) return { level: 'few', title: 'Too few answers for a result.', text: `Only ${many(s.counted, 'answer')} could be counted. Below ${FEWEST}, luck decides more than anything else.` };
  const rivals = [['the simple guess', s.usual.hits, s.hits, s.usual.p]];
  if (s.stranger) rivals.push(['Claude without the profile', s.stranger.hits, s.stranger.against, s.stranger.p]);
  rivals.push(['pure chance', s.chance.hits, s.hits, s.chance.p]);
  const lost = rivals.find(([, theirs, ours]) => ours <= theirs);
  if (lost) return { level: 'no', title: `The understudy did no better than ${lost[0]}.`, text: 'So this test gives no reason to trust it. Do not use its predictions. Correct the profile, and let the next round decide. If that one ends the same way, leave the understudy aside.' };
  const [name, , , p] = rivals.reduce((a, b) => (b[3] > a[3] ? b : a));
  if (p > CLEAR) return { level: 'maybe', title: 'The understudy was ahead, but it could be luck.', text: `If it were really no better than ${name}, a lead like this would still turn up in ${inHundred(p)} such tests. Treat its predictions as guesses.` };
  return { level: 'ahead', title: 'The understudy was clearly ahead on this test.', text: `If it were really no better than ${name}, a lead like this would turn up in ${inHundred(p)} such tests. This holds for these questions, which are small everyday choices, not for large decisions.${s.stranger ? '' : ' Whether the profile did it, or Claude would have done as well without the profile, was not tested.'}` };
}
