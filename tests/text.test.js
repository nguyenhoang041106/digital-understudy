import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { clean, loose, holds, day, clock } from '../src/text.js';
import { sha256 } from '../src/sha256.js';

test('Vietnamese typed with separate accents is stored composed', () => {
  assert.equal(clean('  Tiê\u0301ng Viê\u0323t \r\n ok  '), 'Tiếng Việt \n ok');
});

test('a quote is found whatever its quotation marks, spaces, case and end mark', () => {
  const answer = 'I said: “it’s fine”, and\nthen I waited. Tôi đợi.';
  for (const q of ['it\'s fine', '"it\'s fine", and then I waited', 'And then I waited…', 'then  I waited.', '“Tôi đợi”', '...then I waited']) assert.ok(holds(answer, q), q);
  for (const q of ['it was fine', 'toi doi', '', '...', 'I said it']) assert.ok(!holds(answer, q), q);
});

test('a quote ends at whole words', () => {
  assert.ok(!holds('I waited there', 'I wait'));
  assert.ok(!holds('Tôi đợi', 'Tôi đ'));
  assert.ok(holds('Tôi đợi, rồi đi', 'Tôi đợi'));
});

test('loose leaves accents alone', () => assert.notEqual(loose('bán'), loose('bàn')));

test('the day and the time come from the local clock', () => {
  const d = new Date(2026, 11, 31, 9, 5);
  assert.equal(day(d), '2026-12-31');
  assert.equal(clock(d), '2026-12-31 09:05');
});

test('sha256 agrees with the one of Node', () => {
  for (const s of ['', 'abc', 'Tiếng Việt 😀', 'x'.repeat(55), 'x'.repeat(56), 'x'.repeat(64), 'ế'.repeat(1000)]) assert.equal(sha256(s), createHash('sha256').update(s, 'utf8').digest('hex'));
});
