import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { interviewRequest, readAnswers, takeAnswers, interviewReference } from '../src/talk.js';
import { newWork, setAnswer, skipAnswer, usable } from '../src/work.js';
import { INTERVIEW } from '../src/interview.js';
import { TESTSET } from '../src/testset.js';
import { NOW, workWithAnswers } from './helpers.js';

const fresh = () => newWork({ now: NOW });
const reply = (body) => `Thank you, that was the last one.\n\n\`\`\`\nUNDERSTUDY ANSWERS\n${body}\nEND\n\`\`\`\nPaste it into the page.`;

test('the request for an interview holds the open questions only, in the chosen language', () => {
  const work = workWithAnswers(); skipAnswer(work, 'Q05', NOW);
  const text = interviewRequest(work);
  assert.ok(!text.includes(INTERVIEW[0].en)); assert.ok(!text.includes(INTERVIEW[4].en)); assert.ok(text.includes(`Q03: ${INTERVIEW[2].en}`)); assert.ok(!text.includes(INTERVIEW[2].vi));
  assert.ok(!text.includes('the wood was already'), 'answers that exist are not handed over');
  work.language = 'vi'; assert.ok(interviewRequest(work).includes(`Q03: ${INTERVIEW[2].vi}`));
  for (const q of INTERVIEW) setAnswer(work, q.id, 'something', NOW);
  assert.throws(() => interviewRequest(work), /every question/i);
});

test('the request says that words stay as they are, that skipping is fine, and what stays out', () => {
  const text = interviewRequest(fresh());
  for (const need of [/one question at a time/i, /exactly as I wrote/i, /skip/i, /stop at any time/i, /health, family, relationships/i, /UNDERSTUDY ANSWERS\nQ01: /]) assert.match(text, need);
});

test('neither the request nor the skill gives a test question away', () => {
  const all = interviewRequest(fresh()) + interviewReference() + readFileSync(new URL('../skill/digital-understudy/SKILL.md', import.meta.url), 'utf8');
  for (const t of TESTSET) { assert.ok(!all.includes(t.en), t.id); assert.ok(!all.includes(t.vi), t.id); }
});

test('answers come back word for word, over several lines and in Vietnamese', () => {
  const found = readAnswers(reply('Q01: Vì đống gỗ nằm ngay lối đi.\n\nI had to do somthing.\nQ02: (skipped)\n**Q03:** The small one: quick, done.'));
  assert.deepEqual(found, [{ id: 'Q01', text: 'Vì đống gỗ nằm ngay lối đi.\n\nI had to do somthing.' }, { id: 'Q02', skipped: true }, { id: 'Q03', text: 'The small one: quick, done.' }]);
});

test('a question number on its own line, quote marks and capital letters do no harm', () => {
  assert.deepEqual(readAnswers('understudy answers\nq07:\n> On paper.\n> Always.\nend'), [{ id: 'Q07', text: 'On paper.\nAlways.' }]);
});

test('a question that is mentioned inside an answer starts no new answer', () => {
  assert.deepEqual(readAnswers(reply('Q01: As I said in Q05, it was in my way.\nQ05 again, really.')), [{ id: 'Q01', text: 'As I said in Q05, it was in my way.\nQ05 again, really.' }]);
});

test('a line that says only end does not cut an answer off, and a block without END is refused', () => {
  assert.deepEqual(readAnswers('UNDERSTUDY ANSWERS\nQ01: I worked until the\nend\nand then slept.\nQ02: b\nEND\nGood luck!'), [{ id: 'Q01', text: 'I worked until the\nend\nand then slept.' }, { id: 'Q02', text: 'b' }]);
  assert.throws(() => readAnswers('UNDERSTUDY ANSWERS\nQ01: a\n\nPaste this into the page.'), /last line, END, is missing/);
});

test('text without answers, unknown questions and doubled ones are refused, and nothing is taken', () => {
  assert.throws(() => readAnswers('  '), /nothing here/i); assert.throws(() => readAnswers('Hello!'), /UNDERSTUDY ANSWERS/);
  assert.throws(() => readAnswers('Q01: without the first line'), /UNDERSTUDY ANSWERS/);
  assert.throws(() => readAnswers(reply('Q01: a\nQ77: b')), /Q77/); assert.throws(() => readAnswers(reply('Q01: a\nQ01: b')), /Q01 is there twice/);
  assert.throws(() => readAnswers('UNDERSTUDY ANSWERS\nEND'), /no answer/i);
});

test('an answer that is already there is never replaced', () => {
  const work = workWithAnswers(), first = work.answers.Q01.text;
  const done = takeAnswers(work, [{ id: 'Q01', text: 'another story' }, { id: 'Q02', text: work.answers.Q02.text }, { id: 'Q17', skipped: true }, { id: 'Q03', text: 'The nearest one.' }, { id: 'Q04', skipped: true }], NOW);
  assert.deepEqual(done, { added: ['Q03'], skipped: ['Q04'], kept: ['Q01'] });
  assert.equal(work.answers.Q01.text, first); assert.equal(work.answers.Q03.text, 'The nearest one.'); assert.equal(work.answers.Q04.skipped, true); assert.ok(work.answers.Q17.text);
});

test('an answer takes the place of a skipped question, and is held back like any other', () => {
  const work = fresh(); skipAnswer(work, 'Q08', NOW);
  takeAnswers(work, [{ id: 'Q08', text: 'My mother told me to.' }], NOW);
  assert.deepEqual(usable(work).held.map((h) => h.id), ['Q08']);
});

test('the skill follows the form that Claude accepts, and carries the current questions', () => {
  const skill = readFileSync(new URL('../skill/digital-understudy/SKILL.md', import.meta.url), 'utf8'), [, head, body] = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(skill);
  const name = /^name: (.*)$/m.exec(head)[1], description = /^description: (.*)$/m.exec(head)[1];
  assert.equal(name, 'digital-understudy'); assert.ok(description.length <= 1024 && description.startsWith('Use when')); assert.doesNotMatch(description, /[<>]/); assert.doesNotMatch(description, /: /, 'a colon with a space breaks the head');
  assert.equal(readFileSync(new URL('../skill/digital-understudy/references/interview.md', import.meta.url), 'utf8'), interviewReference());
  for (const [, file] of body.matchAll(/\]\((references\/[^)]+)\)/g)) assert.ok(readFileSync(new URL(`../skill/digital-understudy/${file}`, import.meta.url)));
  for (const q of INTERVIEW) { assert.ok(interviewReference().includes(q.en)); assert.ok(interviewReference().includes(q.vi)); }
  for (const need of [/never decides?/i, /never answers? other people/i, /personality types/i, /not what is best/i]) assert.match(body, need);
});
