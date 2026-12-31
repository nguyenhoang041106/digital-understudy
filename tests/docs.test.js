import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { INTERVIEW, PARTS } from '../src/interview.js';
import { TESTSET } from '../src/testset.js';
import { readWork } from '../src/work.js';
import { scoreRound, verdict } from '../src/score.js';

const read = (name) => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const example = readWork(read('examples/example-person.json'));

test('the read-me and the result give the numbers of the program', () => {
  const s = scoreRound(example.rounds[0]), readme = read('README.md'), result = read('RESULT.md');
  for (const text of [readme, result]) {
    assert.ok(text.includes(`${INTERVIEW.length} questions in ${PARTS.length} parts`)); assert.ok(text.includes(`${TESTSET.length} test questions`));
    assert.ok(text.includes(`${s.hits} of ${s.counted}`)); assert.ok(text.includes(`${s.usual.hits} of ${s.counted}`)); assert.ok(text.includes(verdict(s).title));
    assert.match(text, /never answers other people as you/); assert.match(text, /never decides for you/); assert.match(text, new RegExp(`version ${JSON.parse(read('package.json')).version}`, 'i'));
  }
});

test('the names of saved notes fit the rules for the vault', () => {
  const rules = JSON.parse(read('upgrade-rules.json')).may_add, page = ['app.js', 'view-profile.js', 'view-result.js'].map((f) => read(`page/${f}`)).join('\n');
  for (const name of ['How I choose', 'Understudy blind test', 'How I think']) { assert.ok(page.includes(name)); assert.ok(rules.includes(`wiki/me/${name} *.md`)); }
});

test('the guide names only buttons, tabs and messages that the page has', () => {
  const guide = read('docs/GUIDE.md').split('## 6.')[0] + read('docs/GUIDE.md').split('## 7.')[1];
  const page = readdirSync(new URL('../page/', import.meta.url)).map((f) => read(`page/${f}`)).join('\n') + ['src/talk.js', 'src/profile.js', 'src/blind.js', 'src/score.js'].map(read).join('\n');
  const named = [...guide.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]).filter((n) => !['Correct', 'new incognito chat', 'If you would rather talk than fill in boxes:'].includes(n));
  assert.ok(named.length > 12);
  for (const n of named) assert.ok(page.includes(n.replace(/ 1$/, ' ${n}')) || page.includes(n), n);
  for (const [, n] of guide.split('## When')[1].matchAll(/"([^"]+)"/g)) assert.ok(page.includes(n) || page.includes(n.charAt(0).toLowerCase() + n.slice(1)), n);
});

test('the questions for trying the skill fit the example note', () => {
  assert.match(read('docs/GUIDE.md'), /line P12/); assert.match(read('examples/Example profile note.md'), /do on the spot[^\n]*\(P12\)/); assert.doesNotMatch(read('examples/Example profile note.md'), /breakfast/i);
});

test('the example files belong to the example and carry its request and reply forms', () => {
  assert.match(read('examples/1 Request for a profile.txt'), /UNDERSTUDY PROFILE\nLINE:/);
  assert.ok(read('examples/5 Reply with predictions.txt').includes(example.rounds[0].code));
});
