import test from 'node:test';
import assert from 'node:assert/strict';
import { INTERVIEW, PARTS } from '../src/interview.js';
import { TESTSET } from '../src/testset.js';
import { staysOut } from '../src/limits.js';

const all = [...INTERVIEW, ...TESTSET], texts = (q) => [q.en, q.vi, ...(q.options ?? []).flatMap((o) => [o.en, o.vi])];

test('there are 36 interview questions in six parts and 40 test questions in two rounds', () => {
  for (const p of PARTS) assert.equal(INTERVIEW.filter((q) => q.part === p.id).length, 6, p.id);
  for (const r of [1, 2]) {
    assert.equal(TESTSET.filter((q) => q.round === r).length, 20);
    for (const p of PARTS) assert.ok(TESTSET.filter((q) => q.round === r && q.part === p.id).length >= 3, `${r} ${p.id}`);
  }
  assert.equal(new Set(all.map((q) => q.id)).size, all.length);
});

test('every question and option is in English and in Vietnamese with its accents composed', () => {
  for (const q of all) {
    for (const s of texts(q)) { assert.ok(s?.trim(), q.id); assert.equal(s, s.normalize('NFC'), q.id); }
    assert.match(q.vi, /[ăâđêôơưàáảãạèéẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵấầẩẫậắằẳẵặếềểễệốồổỗộớờởỡợứừửữự]/i, q.id);
    assert.doesNotMatch(q.en, /[ăâđêôơư]/i, q.id);
  }
});

test('every test question has three different options and one simple guess', () => {
  for (const q of TESTSET) {
    assert.equal(new Set(q.options.map((o) => o.en)).size, 3, q.id);
    assert.equal(new Set(q.options.map((o) => o.vi)).size, 3, q.id);
    assert.ok([0, 1, 2].includes(q.usual), q.id);
  }
});

test('the simple guess is spread over the three places', () => {
  for (const r of [1, 2]) for (const k of [0, 1, 2]) assert.ok(TESTSET.filter((q) => q.round === r && q.usual === k).length >= 5);
});

test('no question asks for something that stays out', () => {
  for (const q of all) for (const s of texts(q)) assert.deepEqual(staysOut(s), [], `${q.id}: ${s}`);
});

test('no test question repeats an interview question', () => {
  const bag = (s) => new Set(s.toLowerCase().match(/\p{L}{4,}/gu));
  for (const a of TESTSET) for (const b of INTERVIEW) {
    const x = bag(a.en), y = bag(b.en), same = [...x].filter((w) => y.has(w)).length;
    assert.ok(same / Math.min(x.size, y.size) < 0.6, `${a.id} and ${b.id}`);
  }
});
