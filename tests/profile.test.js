import test from 'node:test';
import assert from 'node:assert/strict';
import { profileRequest, readProfile, addLines, correctLine, strikeLine, bringBack, addOwnLine, liveLines, quoteHolds, repairRequest, usableLines } from '../src/profile.js';
import { setAnswer, useAnyway, skipAnswer } from '../src/work.js';
import { TESTSET } from '../src/testset.js';
import { workWithAnswers, workWithProfile, REPLY, NOW } from './helpers.js';

const reply = (...blocks) => `UNDERSTUDY PROFILE\n${blocks.join('\n\n')}\nEND`;
const line = (text, from = 'Q01', quote = 'the wood was already lying') => `LINE: ${text}\nFROM: ${from}\nQUOTE: ${quote}`;

test('the request holds the usable answers and the rules, and no test question', () => {
  const work = workWithAnswers();
  setAnswer(work, 'Q03', 'My wife picks', NOW); skipAnswer(work, 'Q04', NOW);
  const text = profileRequest(work);
  assert.match(text, /Q02[\s\S]*Tôi trì hoãn việc dọn kho/);
  assert.doesNotMatch(text, /My wife picks|Q04/);
  for (const q of TESTSET) for (const s of [q.id, q.en, q.vi, ...q.options.flatMap((o) => [o.en, o.vi])]) assert.ok(!text.includes(s), s);
  for (const rule of [/word for word/, /no personality types/i, /never answer.* as/i, /LINE:/, /FROM:/, /QUOTE:/, /END/]) assert.match(text, rule);
  useAnyway(work, 'Q03', true);
  assert.match(profileRequest(work), /My wife picks/);
});

test('a request without a usable answer is refused', () => {
  const work = workWithAnswers(); work.answers = {};
  assert.throws(() => profileRequest(work), /answer/);
});

test('reads a reply, and every line knows its answer', () => {
  const work = workWithAnswers(), { lines, refused } = readProfile(REPLY, work);
  assert.deepEqual(refused, []);
  assert.equal(lines.length, 3);
  assert.deepEqual(lines[1], { text: 'Gets to a delayed task once another person is waiting for it.', evidence: [{ from: 'Q02', quote: 'vì có người hẹn đến xem' }] });
});

test('reads a reply dressed up as Markdown, and several quotes for one line', () => {
  const work = workWithAnswers();
  const text = '```\n**UNDERSTUDY PROFILE**\n\n- **LINE:** Waits for a push from outside.\n  - **FROM:** Q01\n  - **QUOTE:** “It was in my way.”\n  - FROM: Q02\n  - QUOTE: "vì có người hẹn"\n```\nHope this helps!';
  const { lines, refused } = readProfile(text, work);
  assert.deepEqual(refused, []);
  assert.deepEqual(lines, [{ text: 'Waits for a push from outside.', evidence: [{ from: 'Q01', quote: 'It was in my way.' }, { from: 'Q02', quote: 'vì có người hẹn' }] }]);
});

test('text after a closing fence or END is not part of a line', () => {
  const { lines } = readProfile(REPLY + '\nLINE: Not this one\nFROM: Q01\nQUOTE: It was in my way', workWithAnswers());
  assert.equal(lines.length, 3);
});

test('a line without a true quote is refused, with the reason', () => {
  const work = workWithAnswers();
  setAnswer(work, 'Q03', 'My wife picks the first one', NOW);
  for (const [block, why] of [
    [line('Is quick.', 'Q01', 'I am always quick'), /not in the answer/],
    [line('Is quick.', 'Q05', 'the wood was'), /Q05.*no answer/],
    [line('Is quick.', 'T01', 'the wood was'), /T01/],
    [line('Is quick.', 'Q01', 'wood'), /too short/],
    ['LINE: Has no quote', /no quote/],
    [line('Is a perfectionist.'), /“perfectionist”/],
    [line('Lets someone else pick', 'Q03', 'My wife picks the'), /held back/],
    [line('x'.repeat(301)), /too long/],
  ]) {
    const { lines, refused } = readProfile(reply(block), work);
    assert.equal(lines.length, 0, block); assert.match(refused[0].why, why);
  }
});

test('a good quote carries a line even if a second one is false, and only the good one is kept', () => {
  const { lines } = readProfile(reply('LINE: Starts by chance.\nFROM: Q01\nQUOTE: It was in my way\nFROM: Q17\nQUOTE: I roll a die'), workWithAnswers());
  assert.deepEqual(lines[0].evidence, [{ from: 'Q01', quote: 'It was in my way' }]);
});

test('a whole answer of one word may be quoted', () => {
  const work = workWithAnswers(); setAnswer(work, 'Q05', 'Never.', NOW);
  assert.equal(readProfile(reply(line('Calls nothing finished.', 'Q05', 'Never')), work).lines.length, 1);
});

test('text without any line is a problem that says what to do', () => {
  assert.throws(() => readProfile('Sorry, I cannot do that.', workWithAnswers()), (e) => e.name === 'Problem' && /LINE:/.test(e.message));
});

test('lines get numbers, and a line that is there or was struck out does not come back', () => {
  const work = workWithProfile();
  assert.deepEqual(work.profile.lines.map((l) => l.id), ['P1', 'P2', 'P3']);
  assert.equal(work.profile.version, 1);
  strikeLine(work, 'P2', NOW);
  const { lines, refused } = readProfile(REPLY, work);
  assert.equal(lines.length, 0);
  assert.match(refused[1].why, /struck out/); assert.match(refused[0].why, /already/);
});

test('the same line twice in one reply is taken once', () => {
  assert.equal(readProfile(reply(line('Begins when things are at hand.'), line('begins when things are at hand')), workWithAnswers()).lines.length, 1);
});

test('correcting keeps the quote, the first wording and the history', () => {
  const work = workWithProfile(), quote = work.profile.lines[0].evidence;
  correctLine(work, 'P1', 'Begins when the material is in the way.', NOW);
  const l = work.profile.lines[0];
  assert.equal(l.text, 'Begins when the material is in the way.'); assert.deepEqual(l.evidence, quote);
  assert.deepEqual(l.history, [{ at: NOW, what: 'corrected', was: 'Begins when the material is already at hand.' }]);
  assert.equal(work.profile.version, 2);
  correctLine(work, 'P1', 'Begins when the material is in the way.', NOW);
  assert.equal(work.profile.version, 2, 'nothing changed');
  assert.throws(() => correctLine(work, 'P1', '  ', NOW), /strike/i);
});

test('a struck line leaves the live profile and can come back', () => {
  const work = workWithProfile();
  strikeLine(work, 'P3', NOW);
  assert.deepEqual(liveLines(work).map((l) => l.id), ['P1', 'P2']);
  bringBack(work, 'P3', NOW);
  assert.deepEqual(liveLines(work).map((l) => l.id), ['P1', 'P2', 'P3']);
  assert.equal(work.profile.version, 3);
});

test('his own line quotes where it came from', () => {
  const work = workWithProfile();
  addOwnLine(work, 'Takes the known place when alone.', { from: 'T10', quote: 'A place you know' }, NOW);
  assert.deepEqual(work.profile.lines[3], { id: 'P4', text: 'Takes the known place when alone.', by: 'you', state: 'live', evidence: [{ from: 'T10', quote: 'A place you know' }], history: [], at: NOW });
});

test('a quote stops holding when its answer changes, is emptied or is held back', () => {
  const work = workWithProfile(), [a] = work.profile.lines[0].evidence;
  assert.ok(quoteHolds(work, a));
  setAnswer(work, 'Q01', 'I began because it rained.', NOW); assert.ok(!quoteHolds(work, a));
  setAnswer(work, 'Q01', '', NOW); assert.ok(!quoteHolds(work, a));
  assert.ok(quoteHolds(work, { from: 'T10', quote: 'A place you know' }), 'the text of a test question does not change');
});

test('a second request sends the profile along and asks for new lines only', () => {
  const work = workWithProfile(); strikeLine(work, 'P3', NOW); correctLine(work, 'P1', 'Begins when things lie in the way.', NOW);
  const text = profileRequest(work);
  assert.match(text, /P1: Begins when things lie in the way\./); assert.match(text, /struck out[\s\S]*Ends a near tie with a coin/i);
  assert.match(text, /only new lines/i);
});

test('own lines that came from the test are never sent with a profile request', () => {
  const work = workWithProfile(); addOwnLine(work, 'Takes the known place when alone.', { from: 'T10', quote: 'A place you know' }, NOW);
  const text = profileRequest(work);
  assert.match(text, /P4: Takes the known place/); assert.doesNotMatch(text, /A place you know|T10/);
});

test('refused lines can be handed back with their reasons', () => {
  const { refused } = readProfile(reply(line('Is a perfectionist.')), workWithAnswers()), text = repairRequest(refused);
  assert.match(text, /Is a perfectionist\./); assert.match(text, /“perfectionist”/); assert.match(text, /LINE:/);
});

test('a line whose quotes no longer stand is not used, and can come in again with a new quote', () => {
  const work = workWithProfile(); setAnswer(work, 'Q01', 'The boards were lying in the hall that day.', NOW);
  assert.deepEqual(usableLines(work).map((l) => l.id), ['P2', 'P3']);
  assert.doesNotMatch(profileRequest(work), /Begins when the material/);
  const { lines, refused } = readProfile(reply(line('Begins when the material is already at hand.', 'Q01', 'The boards were lying in the hall')), work);
  assert.deepEqual(refused, []); addLines(work, lines, NOW);
  assert.equal(work.profile.lines.length, 3); assert.equal(usableLines(work)[0].id, 'P1');
});

test('his own words keep to the same limits, and a quote from an answer has to be true', () => {
  const work = workWithProfile();
  assert.throws(() => correctLine(work, 'P1', 'I am lazy in the morning', NOW), /“lazy”/);
  assert.throws(() => correctLine(work, 'P1', 'Asks my mother first', NOW), /family/);
  assert.throws(() => addOwnLine(work, 'Waits for a dry day.', { from: 'Q01', quote: 'a dry day' }, NOW), /Q01/);
  assert.throws(() => addOwnLine(work, 'begins when the material is already at hand', { from: 'Q01', quote: 'in my way' }, NOW), /already/);
  assert.equal(work.profile.version, 1);
  addOwnLine(work, 'Clears the way first.', { from: 'Q01', quote: '“It was in my way”' }, NOW); assert.equal(work.profile.lines.at(-1).evidence[0].quote, 'It was in my way');
});

test('a line that was corrected does not come back in its first wording', () => {
  const work = workWithProfile(); correctLine(work, 'P1', 'Begins when things lie in the way.', NOW);
  assert.match(readProfile(REPLY, work).refused[0].why, /already/);
});
