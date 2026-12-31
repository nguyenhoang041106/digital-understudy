import test from 'node:test';
import assert from 'node:assert/strict';
import { profileNote, resultNote, answersNote, safe } from '../src/notes.js';
import { strikeLine, addOwnLine } from '../src/profile.js';
import { readPredictions, seal, answerTest, reveal, openRound } from '../src/blind.js';
import { setAnswer } from '../src/work.js';
import { workWithProfile, workWithRound, replyFor, NOW } from './helpers.js';

const front = (note) => /^---\n([\s\S]*?)\n---\n/.exec(note)[1];

test('the profile note quotes every line and says what it must not be used for', () => {
  const work = workWithProfile(); strikeLine(work, 'P3', NOW);
  const note = profileNote(work, '2026-12-31');
  assert.match(front(note), /^tags: \[me\]\ncreated: 2026-12-31\nupdated: 2026-12-31$/);
  assert.match(note, /- Gets to a delayed task.*\n {2}- “vì có người hẹn đến xem” \(Q02\)/);
  assert.doesNotMatch(note, /Ends a near tie/); assert.match(note, /never answers other people as/i); assert.match(note, /not tested|no blind test/i);
  assert.match(note, /made up/i);
});

test('the note of a real person does not say made up', () => { const work = workWithProfile(); work.madeUp = false; assert.doesNotMatch(profileNote(work, '2026-12-31'), /made up/i); });

test('a line whose answer has changed stays out of the note', () => {
  const work = workWithProfile(); setAnswer(work, 'Q02', 'Something else entirely', NOW);
  assert.doesNotMatch(profileNote(work, '2026-12-31'), /hẹn đến xem/);
});

test('the result note gives the numbers, the verdict and each question', () => {
  const work = workWithRound(), r = work.rounds[0];
  seal(work, readPredictions(replyFor(r), r), { now: NOW }); for (const q of openRound(work).questions) answerTest(work, q.id, q.id === 'T04' ? { none: true, text: 'Ngủ | nghỉ' } : { option: 1 }, NOW); reveal(work, NOW);
  const note = resultNote(work, '2026-12-31');
  assert.match(note, /Understudy \| 0 of 19/); assert.match(note, /no better than the simple guess/i); assert.match(note, /Ngủ \\\| nghỉ/); assert.match(note, /made up/i);
  const rows = note.split('\n').filter((l) => /^\| T\d\d/.test(l)); assert.equal(rows.length, 20);
  for (const l of rows) assert.equal(l.replace(/\\\|/g, '').split('|').length, 6, l);
});

test('the answers can be saved as a readable note, skipped ones left out', () => {
  const note = answersNote(workWithProfile(), '2026-12-31'); assert.match(note, /## Starting and finishing/); assert.match(note, /Tôi trì hoãn việc dọn kho/); assert.doesNotMatch(note, /Q03|## Plans/);
});

test('text from an answer cannot become a link, a tag, code or a property', () => {
  const work = workWithProfile();
  addOwnLine(work, 'See [[Other]] #tag `code` <b>x</b> %%hidden%% $a$ ^id', { from: 'T10', quote: '![[x]] ==y== ---' }, NOW);
  setAnswer(work, 'Q05', '---\nstatus: gone\n---\n# Head\n- [ ] task\n```\nopen', NOW);
  for (const note of [profileNote(work, '2026-12-31'), answersNote(work, '2026-12-31')]) {
    assert.doesNotMatch(note.replace(/\\./g, ''), /\[\[|(^|\s)#tag|`|<b>|%%|==|^# Head|^- \[ \] task/m);
    assert.equal(note.split('\n').filter((l) => l === '---').length, 2);
  }
  assert.equal(safe('Tiếng Việt, rất ổn.'), 'Tiếng Việt, rất ổn.');
});

test('a quote from a test question is shown with that question', () => {
  const work = workWithProfile(); addOwnLine(work, 'Takes the known place when alone.', { from: 'T10', quote: 'A place you know' }, NOW);
  assert.match(profileNote(work, '2026-12-31'), /“A place you know” \(T10, when asked: You eat out alone, and any place is fine\. Where do you go\?\)/);
});

test('the profile note leaves out a line whose answer has changed or is held back', () => {
  const work = workWithProfile(); setAnswer(work, 'Q01', 'My mother asked me to begin.', NOW);
  const note = profileNote(work, '2027-01-09'), live = work.profile.lines.filter((l) => l.state === 'live');
  assert.ok(live[0].evidence.every((e) => e.from === 'Q01'));
  assert.ok(!note.includes('(P1)')); assert.ok(!note.includes(live[0].evidence[0].quote)); assert.ok(note.includes('(P2)')); assert.match(note, /1 more line is left out/);
});
