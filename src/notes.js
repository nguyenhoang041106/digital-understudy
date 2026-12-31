// Markdown notes for a second brain. The page only offers them as files; it never writes into a vault.
import { INTERVIEW, PARTS } from './interview.js';
import { testQuestion } from './work.js';
import { liveLines, usableLines, whenAsked } from './profile.js';
import { scoreRound, scoreAll, verdict } from './score.js';
import { many } from './text.js';

// Text from an answer stays text: no links, tags, comments, code or formulas.
export const safe = (s) => String(s).replace(/\s+/g, ' ').trim().replace(/[\\`*_[\]#<>|$%=^~]/g, '\\$&').replace(/^([-+])/, '\\$1').replace(/^(\d+)([.)])/, '$1\\$2');

const LIMITS = 'This is for drafts and guesses. The understudy never answers other people as the person described here, and never decides for them.';
const MADE_UP = '**Everything in this note is made up.** The person does not exist.';
const head = (work, title, today) => `---\ntags: [me]\ncreated: ${today}\nupdated: ${today}\n---\n# ${title}\n\n${work.madeUp ? `${MADE_UP}\n\n` : ''}`;
const share = (hits, n) => `${hits} of ${n}`;

export function profileNote(work, today) {
  const done = scoreAll(work), lines = usableLines(work), gone = liveLines(work).length - lines.length;
  const tested = done ? `Blind test so far: ${verdict(done).title}` : 'No blind test has been done yet, so nobody knows whether this profile predicts anything.';
  return `${head(work, 'How I choose', today)}${LIMITS}

${tested}

Version ${work.profile.version} of the profile, ${many(lines.length, 'line')}. Each one stands on the words under it.${gone ? ` ${gone} more ${gone === 1 ? 'line is' : 'lines are'} left out, because the answer behind ${gone === 1 ? 'it' : 'them'} has changed or is held back.` : ''}

${lines.map((l) => `- ${safe(l.text)} (${l.id})\n${l.evidence.map((e) => `  - “${safe(e.quote)}” (${e.from}${whenAsked(work, e.from)})`).join('\n')}`).join('\n') || 'No line yet.'}
`;
}

function roundPart(work, round) {
  const s = scoreRound(round), v = verdict(s), option = (id, k) => safe(testQuestion(id).options[k][work.language]);
  if (s.broken) return `## Round ${round.n}\n\n**${v.title}** ${v.text}\n`;
  const range = s.range.map((x) => Math.round(x * 100)), rows = [['Understudy', share(s.hits, s.counted)], ['Simple guess', share(s.usual.hits, s.counted)], ['Pure chance', `about ${s.chance.hits.toFixed(1)} of ${s.counted}`]];
  if (s.stranger) rows.splice(1, 0, ['Claude without the profile', share(s.stranger.hits, s.stranger.counted)]);
  const table = round.questions.map((q) => {
    const a = round.answers[q.id], p = round.understudy.picks[q.id].option, said = a.skip ? 'skipped' : a.none ? `none of these${a.text ? `: ${safe(a.text)}` : ''}` : option(q.id, a.option);
    return `| ${q.id} | ${option(q.id, p)} | ${said} | ${a.option === undefined ? 'not counted' : a.option === p ? 'right' : 'wrong'} |`;
  });
  return `## Round ${round.n}

**${v.title}** ${v.text}

| Who | Right |
|---|---|
${rows.map((r) => `| ${r[0]} | ${r[1]} |`).join('\n')}

With ${many(s.counted, 'answer')}, the true share of the understudy may be anywhere from ${range[0]}% to ${range[1]}%. On average it said it was ${Math.round(s.sure)}% sure, and it was right in ${s.counted ? Math.round((100 * s.hits) / s.counted) : 0}%.

| Question | Predicted | Answered | |
|---|---|---|---|
${table.join('\n')}
`;
}

export function resultNote(work, today) {
  const done = work.rounds.filter((r) => r.revealedAt !== null), all = done.length > 1 ? verdict(scoreAll(work)) : null;
  return `${head(work, 'Blind test of the understudy', today)}${LIMITS}

The predictions were sealed before the answers were given. The simple guess is what the author of the questions expected most people to say. It is an opinion, not a survey.${work.discarded ? ` Tests thrown away before the first answer: ${work.discarded}.` : ''}

${all ? `Both rounds together: **${all.title}** ${all.text}\n\n` : ''}${done.map((r) => roundPart(work, r)).join('\n') || 'No round is finished yet.\n'}`;
}

export function answersNote(work, today) {
  const parts = PARTS.map((p) => ({ p, own: INTERVIEW.filter((q) => q.part === p.id && work.answers[q.id]?.text) })).filter((x) => x.own.length);
  return `${head(work, 'How I think, my answers', today)}${parts.map(({ p, own }) => `## ${p[work.language]}\n\n${own.map((q) => `**${q.id}. ${q[work.language]}**\n\n${work.answers[q.id].text.split('\n').map((l) => `> ${safe(l)}`.trimEnd()).join('\n')}`).join('\n\n')}`).join('\n\n') || 'No answers yet.'}\n`;
}
