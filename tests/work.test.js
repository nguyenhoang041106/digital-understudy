import test from 'node:test';
import assert from 'node:assert/strict';
import { newWork, setAnswer, skipAnswer, answered, useAnyway, usable, readWork, writeWork } from '../src/work.js';
import { workWithProfile, workWithRound, replyFor, NOW } from './helpers.js';
import { readPredictions, seal } from '../src/blind.js';

test('answers are kept with their time, and an empty one is taken away', () => {
  const work = newWork({ now: NOW });
  setAnswer(work, 'Q01', '  Vì hôm đó mưa.  ', NOW);
  assert.deepEqual(work.answers.Q01, { text: 'Vì hôm đó mưa.', at: NOW });
  assert.deepEqual(answered(work), ['Q01']);
  setAnswer(work, 'Q01', '   ', NOW);
  assert.deepEqual(work.answers, {});
});

test('every question can be skipped, and answered later', () => {
  const work = newWork({ now: NOW });
  skipAnswer(work, 'Q05', NOW);
  assert.deepEqual(work.answers.Q05, { skipped: true, at: NOW });
  assert.deepEqual(answered(work), []);
  setAnswer(work, 'Q05', 'When it does what it should', NOW);
  assert.deepEqual(answered(work), ['Q05']);
});

test('an unknown question is refused', () => {
  assert.throws(() => setAnswer(newWork({ now: NOW }), 'Q99', 'x', NOW), /Q99/);
  assert.throws(() => setAnswer(newWork({ now: NOW }), 'T01', 'x', NOW), /T01/);
});

test('an answer that touches a private subject is held back until he says otherwise, for exactly that text', () => {
  const work = newWork({ now: NOW });
  setAnswer(work, 'Q01', 'Because it was there', NOW); setAnswer(work, 'Q02', 'My mother asked me to', NOW);
  assert.deepEqual(usable(work).use, ['Q01']);
  assert.deepEqual(usable(work).held, [{ id: 'Q02', why: [{ kind: 'family', words: ['mother'] }] }]);
  useAnyway(work, 'Q02', true);
  assert.deepEqual(usable(work).use, ['Q01', 'Q02']);
  setAnswer(work, 'Q02', 'My mother asked me to do it', NOW);
  assert.deepEqual(usable(work).use, ['Q01']);
  useAnyway(work, 'Q02', true); useAnyway(work, 'Q02', false);
  assert.deepEqual(usable(work).use, ['Q01']);
});

test('saving an unchanged answer again keeps the decision about it', () => {
  const work = newWork({ now: NOW });
  setAnswer(work, 'Q02', 'My mother asked me to', NOW); useAnyway(work, 'Q02', true);
  setAnswer(work, 'Q02', 'My mother asked me to ', 'later');
  assert.deepEqual(usable(work).use, ['Q02']); assert.equal(work.answers.Q02.at, NOW);
});

test('a file comes back exactly, Vietnamese letters included', () => {
  const work = workWithRound();
  seal(work, readPredictions(replyFor(work.rounds[0]), work.rounds[0]), { now: NOW });
  assert.deepEqual(readWork(writeWork(work)), work);
  assert.match(writeWork(work), /vì có người hẹn đến xem/);
  assert.deepEqual(readWork('\ufeff' + writeWork(work)), work);
});

test('files that are something else are refused with a sentence, not a crash', () => {
  const good = () => JSON.parse(writeWork(workWithProfile()));
  const broken = (change) => { const w = good(); change(w); return JSON.stringify(w); };
  for (const [text, why] of [
    ['', /not a file/i], ['{', /not a file/i], ['[]', /not a file/i], ['null', /not a file/i], ['{"format":"money-summary","version":1}', /not a file/i],
    [broken((w) => { w.version = 2; }), /newer/], [broken((w) => { w.answers = []; }), /damaged/], [broken((w) => { w.answers.Q01.text = 5; }), /damaged/],
    [broken((w) => { w.profile.lines[0].evidence = null; }), /damaged/], [broken((w) => { w.profile.lines[0].state = 'gone'; }), /damaged/], [broken((w) => { w.profile.lines[1].id = 'P1'; }), /damaged/],
    [broken((w) => { w.rounds = [{}]; }), /damaged/], [broken((w) => { w.answers.Q77 = { text: 'x', at: '' }; }), /damaged/], [broken((w) => { delete w.profile; }), /damaged/],
  ]) assert.throws(() => readWork(text), (e) => e.name === 'Problem' && why.test(e.message), text.slice(0, 60));
});

test('names that JavaScript itself uses do no harm', () => {
  const text = writeWork(workWithProfile()).replace('"answers": {', '"answers": {"__proto__": {"text":"x","at":""},');
  assert.throws(() => readWork(text), /damaged/);
});

test('a damaged round is refused', () => {
  const work = workWithRound(), text = writeWork(work);
  for (const change of [(r) => { r.questions[0].codes = ['A1']; }, (r) => { r.questions[0].id = 'T99'; }, (r) => { r.questions[1] = r.questions[0]; }, (r) => { r.answers = { T21: { option: 0 } }; }, (r) => { r.answers = { T01: { option: 7 } }; }, (r) => { r.understudy = { picks: {} }; }, (r) => { r.lines = 'x'; }]) {
    const w = JSON.parse(text); change(w.rounds[0]);
    assert.throws(() => readWork(JSON.stringify(w)), /damaged/, String(change));
  }
});
