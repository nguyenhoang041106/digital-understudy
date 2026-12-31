// Plants one mistake at a time into a copy of the program and checks that the tests notice.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const MISTAKES = [
  ['a quote need not stand in the answer', 'profile.js', "if (!holds(answer, said)) return", 'if (false) return'],
  ['a one-word quote is enough', 'profile.js', 'SHORTEST_QUOTE = 3', 'SHORTEST_QUOTE = 1'],
  ['held-back answers get into the request', 'work.js', 'a.useAnyway ? [] : staysOut(a.text)', '[]'],
  ['a held-back answer can be quoted', 'profile.js', "if (!usable(work).use.includes(id)) return", 'if (false) return'],
  ['changing an answer keeps the old permission', 'work.js', '{ text: said, at: now };', '{ ...work.answers[id], text: said, at: now };'],
  ['labels of a person get in', 'profile.js', ": label ? `", ": false ? `"],
  ['labels get in with his own wording', 'profile.js', 'if (label) throw', 'if (false) throw'],
  ['a struck line comes back with the next reply', 'profile.js', "same?.state === 'struck' ? 'it was struck out before' : ", ''],
  ['a struck line is still used', 'profile.js', "filter((l) => l.state === 'live');", 'filter(() => true);'],
  ['a line whose quote is gone is still used', 'profile.js', '.filter((l) => l.evidence.length);', ';'],
  ['correcting forgets the first wording', 'profile.js', ', was: line.text', ''],
  ['the profile of a running test follows later changes', 'blind.js', 'lines = usableLines(work);\n', 'lines = work.profile.lines;\n'],
  ['answers are taken before the seal', 'blind.js', "if (!round.understudy) throw new Problem('Seal", "if (false) throw new Problem('Seal"],
  ['predictions are taken after the first answer', 'blind.js', "if (Object.keys(round.answers).length) throw new Problem('An answer", "if (false) throw new Problem('An answer"],
  ['predictions can be sealed twice', 'blind.js', 'if (round[side]) throw', 'if (false) throw'],
  ['the result shows with questions left', 'blind.js', 'if (open.length) throw', 'if (false) throw'],
  ['a test can be thrown away after an answer', 'blind.js', "if (Object.keys(round.answers).length) throw new Problem('This test", "if (false) throw new Problem('This test"],
  ['thrown away tests are not counted', 'blind.js', ' work.discarded++;', ''],
  ['options are not shuffled', 'blind.js', 'order: shuffled([0, 1, 2], random)', 'order: [0, 1, 2]'],
  ['a reply of another round is taken', 'blind.js', 'if (!tags.includes(round.code)) throw', 'if (false) throw'],
  ['a missing prediction is not noticed', 'blind.js', 'if (!seen.has(q.id)) faults', 'if (false) faults'],
  ['the comparison without the profile gets the profile', 'blind.js', "const profile = stranger ? '' : ", 'const profile = '],
  ['the seal ignores the chosen option', 'blind.js', 'picks[q.id].option, ', ''],
  ['the seal ignores its time', 'blind.js', '[round.code, side, sealedAt, ', '[round.code, side, '],
  ['skipped questions count as wrong', 'blind.js', '!m.answer.skip && ', ''],
  ['a changed line gets no new quote', 'blind.js', 'changed.evidence.push(evidence)', '{}'],
  ['the simple guess is not compared', 'score.js', "const rivals = [['the simple guess', s.usual.hits, s.hits, s.usual.p]];", 'const rivals = [];'],
  ['a tie counts as a win', 'score.js', 'ours <= theirs', 'ours < theirs'],
  ['the kindest comparison decides', 'score.js', '(b[3] > a[3] ? b : a)', '(b[3] < a[3] ? b : a)'],
  ['few answers give a verdict', 'score.js', 'FEWEST = 10', 'FEWEST = 1'],
  ['a broken seal still gives a score', 'score.js', 'isBroken(round) ? { broken: true } : ', ''],
  ['chance is one half', 'score.js', 'n, 1 / 3)', 'n, 1 / 2)'],
  ['the range is too narrow', 'score.js', 'z = 1.959964', 'z = 1.0'],
  ['none of these counts as a wrong prediction', 'score.js', 'filter((q) => round.answers[q.id].option !== undefined)', 'filter(() => true)'],
  ['an answer in a note becomes a link', 'notes.js', '[\\\\`*_[\\]#', '[\\\\`*_#'],
  ['the made-up note does not say so', 'notes.js', "work.madeUp ? `${MADE_UP}\\n\\n` : ''", "''"],
  ['a damaged file is opened', 'work.js', 'if (!fine) throw', 'if (false) throw'],
  ['a file of a newer version is opened', 'work.js', 'w.version > FORMAT_VERSION', 'false'],
  ['mẹ is not seen as family', 'limits.js', "+ 'mẹ|bố", "+ 'bố"],
  ['an interview from a chat writes over an answer', 'talk.js', 'else if (!old?.text)', 'else if (true)'],
  ['an answer that was kept is not reported', 'talk.js', 'done.kept.push(f.id)', 'done.kept'],
  ['a skip from a chat deletes an answer', 'talk.js', 'if (!old) { skipAnswer', 'if (true) { skipAnswer'],
  ['the request for an interview asks everything again', 'talk.js', 'INTERVIEW.filter((q) => !work.answers[q.id])', 'INTERVIEW.filter(() => true)'],
  ['a doubled answer from a chat is taken', 'talk.js', 'found.findIndex((g) => g.id === f.id) < k', 'false'],
  ['a question named inside an answer starts a new one', 'talk.js', '[*_\\s]*[::][*_]*\\s*(.*)$/i.exec(line)', '[*_\\s]*[::]?[*_]*\\s*(.*)$/i.exec(line)'],
  ['a line of an answer from a chat is lost', 'talk.js', 'found.at(-1).text += `\\n${line}`', 'found.at(-1).text += ``'],
  ['Claude may tidy the answers of an interview', 'talk.js', 'Copy my words exactly as I wrote them', 'Copy my words'],
  ['a line that says end cuts an answer off', 'talk.js', 'lines.findLastIndex', 'lines.findIndex'],
  ['the closing words of a chat pass as his answer', 'talk.js', 'if (last < first) throw', 'if (false) throw'],
  ['a line without its quote gets into the note', 'notes.js', 'lines = usableLines(work)', 'lines = liveLines(work)'],
  ['a test question repeats in both rounds', 'testset.js', null, null],
];
const run = (cwd) => new Promise((done) => execFile('node', ['--test', 'tests/*.test.js'], { cwd }, (error) => done(Boolean(error))));

if (await run(root)) { console.log('LOOK the tests fail without any planted mistake, so this check would prove nothing.'); process.exit(1); }
let missed = 0, next = 0, noticed = 0;
async function worker() {
  while (next < MISTAKES.length) {
    const [name, file, from, to] = MISTAKES[next++], copy = mkdtempSync(join(tmpdir(), 'planted-'));
    for (const part of ['src', 'tests', 'package.json', 'examples', 'tools', 'page', 'docs', 'skill', 'README.md', 'RESULT.md', 'upgrade-rules.json']) cpSync(join(root, part), join(copy, part), { recursive: true });
    const path = join(copy, 'src', file), old = readFileSync(path, 'utf8');
    const changed = from === null ? old.replace(/'T21'/, "'T01'").replace(/\bT21\b/, 'T01') : old.replace(from, () => to);
    if (changed === old) { console.log(`LOOK the place for this mistake was not found: ${name}`); missed++; continue; }
    writeFileSync(path, changed);
    if (await run(copy)) noticed++; else { console.log(`LOOK not noticed: ${name}`); missed++; }
  }
}
await Promise.all([1, 2, 3, 4].map(worker));
console.log(`${noticed} of ${MISTAKES.length} planted mistakes were noticed`);
process.exit(missed ? 1 : 0);
