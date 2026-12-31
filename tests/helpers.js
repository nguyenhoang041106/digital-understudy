import { newWork, setAnswer } from '../src/work.js';
import { addLines, readProfile } from '../src/profile.js';
import { startRound } from '../src/blind.js';

export const NOW = '2026-12-31T21:00:00+07:00';
// Repeatable numbers between 0 and 1.
export const luck = (seed = 1) => () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };

export function workWithAnswers() {
  const work = newWork({ now: NOW, madeUp: true });
  setAnswer(work, 'Q01', 'I began the shelf because the wood was already lying in the hall. It was in my way.', NOW);
  setAnswer(work, 'Q02', 'Tôi trì hoãn việc dọn kho. Cuối cùng tôi làm vì có người hẹn đến xem.', NOW);
  setAnswer(work, 'Q17', 'I toss a coin, and if I am sad about the result I take the other one.', NOW);
  return work;
}

export const REPLY = `Here is the profile.

UNDERSTUDY PROFILE
LINE: Begins when the material is already at hand.
FROM: Q01
QUOTE: the wood was already lying in the hall

LINE: Gets to a delayed task once another person is waiting for it.
FROM: Q02
QUOTE: vì có người hẹn đến xem

LINE: Ends a near tie with a coin, then checks how the result feels.
FROM: Q17
QUOTE: I toss a coin
END`;

export function workWithProfile() {
  const work = workWithAnswers();
  addLines(work, readProfile(REPLY, work).lines, NOW);
  return work;
}

export function workWithRound(seed = 1) {
  const work = workWithProfile();
  startRound(work, { now: NOW, random: luck(seed) });
  return work;
}

// A reply that picks `choose(question id, k)` for every question of the round.
export function replyFor(round, choose = () => 0, sure = () => 60, lines = () => 'P1') {
  return `UNDERSTUDY PREDICTIONS ${round.code}\n${round.questions.map((q, k) => `${q.id} ${q.codes[choose(q.id, k)]} ${sure(q.id, k)}% ${lines(q.id, k)}`).join('\n')}\nEND`;
}
