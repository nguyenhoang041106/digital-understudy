// The interview as a talk with Claude: the text to hand over, and the answers brought back. His words stay his words.
import { INTERVIEW, PARTS } from './interview.js';
import { interviewQuestion, setAnswer, skipAnswer } from './work.js';
import { Problem, clean } from './text.js';

const TALK_RULES = `- Ask one question at a time, in the order below, and wait for my answer. I may write in English, in Vietnamese or in both.
- If an answer holds no reason or no example, ask for it once, in one short sentence. What I say then belongs to the same answer.
- I can skip every question and stop at any time. Do not press me, and do not praise, judge or interpret an answer.
- Never answer for me, and suggest no answers, also not from memory or earlier chats.
- Health, family, relationships, exact amounts of money and other people's private matters stay out. If I go there, tell me once and ask whether to leave it out.
- When I stop, or when the questions are over, give my answers back in the form below, inside one code block. Copy my words exactly as I wrote them, with every mistake. Do not translate, shorten, join or improve them. Leave out questions that we did not reach.`;

const TALK_FORM = `UNDERSTUDY ANSWERS
Q01: my words, exactly as I wrote them
Q02: (skipped)
END`;

const talkIntro = 'My answers go into a program that later quotes them word for word, so they have to stay exactly as I write them.';

export function interviewRequest(work) {
  const open = INTERVIEW.filter((q) => !work.answers[q.id]);
  if (!open.length) throw new Problem('Every question has an answer or was skipped. Nothing is left to ask.');
  const parts = PARTS.map((p) => ({ p, own: open.filter((q) => q.part === p.id) })).filter((x) => x.own.length);
  return `Hold an interview with me about how I make decisions. The questions are below. ${talkIntro}

Rules
${TALK_RULES}

The form for the end

${TALK_FORM}

The questions

${parts.map(({ p, own }) => `${p[work.language]}\n${own.map((q) => `${q.id}: ${q[work.language]}`).join('\n')}`).join('\n\n')}
`;
}

// The same interview as a reference file of the skill, with every question in both languages.
export const interviewReference = () => `# The interview

Written by the build from \`src/interview.js\` and \`src/talk.js\`. In the rules, "I" is the person who is interviewed.

${talkIntro}

## Rules

${TALK_RULES}

## The form for the end

\`\`\`
${TALK_FORM}
\`\`\`

## The questions

${PARTS.map((p) => `### ${p.en} / ${p.vi}\n\n${INTERVIEW.filter((q) => q.part === p.id).map((q) => `- **${q.id}** ${q.en}\n  - ${q.vi}`).join('\n')}`).join('\n\n')}
`;

export function readAnswers(text) {
  const said = clean(text);
  if (!said) throw new Problem('There is nothing here yet. Paste the whole reply.');
  const lines = said.split('\n'), first = lines.findIndex((l) => /UNDERSTUDY ANSWERS/i.test(l)), last = lines.findLastIndex((l) => /^[\s>*_]*END[\s*_.]*$/i.test(l));
  if (first < 0) throw new Problem('No answers were found in this text. They begin with the line UNDERSTUDY ANSWERS.');
  if (last < first) throw new Problem('The last line, END, is missing. Copy the whole block once more.'); // without it, other text would pass as his words
  const found = [], faults = [];
  for (const raw of lines.slice(first + 1, last)) {
    if (/^\s*```/.test(raw)) continue;
    const line = raw.replace(/^\s*>\s?/, ''), m = /^[\s*_#-]*(Q\d\d)[*_\s]*[::][*_]*\s*(.*)$/i.exec(line);
    if (m) found.push({ id: m[1].toUpperCase(), text: m[2] }); else if (found.length) found.at(-1).text += `\n${line}`;
  }
  for (const [k, f] of found.entries()) {
    if (!interviewQuestion(f.id)) faults.push(`${f.id} is not a question of the interview.`);
    else if (found.findIndex((g) => g.id === f.id) < k) faults.push(`${f.id} is there twice.`);
  }
  if (faults.length) throw new Problem(`Nothing was taken over:\n${faults.join('\n')}`);
  const out = found.map((f) => ({ id: f.id, text: clean(f.text) })).filter((f) => f.text).map((f) => (/^\(?skipped\)?\.?$/i.test(f.text) ? { id: f.id, skipped: true } : f));
  if (!out.length) throw new Problem('There is no answer in this text.');
  return out;
}

// Only open or skipped questions are filled. An answer that is already there stays, because a line may quote it.
export function takeAnswers(work, found, now) {
  const done = { added: [], skipped: [], kept: [] };
  for (const f of found) {
    const old = work.answers[f.id];
    if (f.skipped) { if (!old) { skipAnswer(work, f.id, now); done.skipped.push(f.id); } }
    else if (!old?.text) { setAnswer(work, f.id, f.text, now); done.added.push(f.id); }
    else if (old.text !== f.text) done.kept.push(f.id);
  }
  return done;
}
