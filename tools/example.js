// Writes the worked example. Linh does not exist. Her answers, the profile, the predictions and her answers to the test
// were all written by the same author, so the example shows that the machinery works and nothing about how well it predicts.
import { writeFileSync, mkdirSync } from 'node:fs';
import { newWork, setAnswer, skipAnswer, writeWork } from '../src/work.js';
import { profileRequest, readProfile, addLines, correctLine, strikeLine, repairRequest } from '../src/profile.js';
import { startRound, predictionRequest, readPredictions, seal, answerTest, reveal, review } from '../src/blind.js';
import { profileNote, resultNote, answersNote } from '../src/notes.js';

const at = (day, time) => `2026-12-${day}T${time}:00.000Z`;
let seed = 2026;
const random = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
const out = new URL('../examples/', import.meta.url), save = (name, text) => writeFileSync(new URL(name, out), text);
mkdirSync(out, { recursive: true });

const work = newWork({ now: at(20, '02:00'), madeUp: true, name: 'Linh (made up), 34, keeps the books of a flower shop' });
const ANSWERS = {
  Q01: 'I sorted the seed drawers in the shop. The empty jars had been standing next to them since Monday, so I only had to begin. Without the jars I would have put it off.',
  Q02: 'Bản tổng kết quý. Tôi để đó gần hai tuần, rồi làm trong một buổi vì kiểm toán viên hẹn đến sáng thứ Năm.',
  Q03: 'Tôi làm hết mấy việc nhỏ trước cho trống đầu, rồi mới đụng đến việc lớn.',
  Q04: 'A course on flower photography. I noticed that I kept opening the books of the shop instead, so I stopped after the third lesson.',
  Q05: 'Khi hai cột khớp nhau thì tôi dừng. Bảng tính tháng trước nhìn hơi xấu, nhưng số đúng nên tôi gửi luôn.',
  Q07: 'On one sheet of paper, everything, also the small things. In my head I keep nothing, because then I wake up at night.',
  Q08: 'I did half of it on the first evening and the rest three days before the date. I do not like to run for things.',
  Q09: 'Tôi bỏ mấy việc tự mình đặt ra. Việc đã hẹn với người khác thì tôi giữ.',
  Q12: 'I had planned every hour of a Saturday. By ten it was wrong. Now I write down three things and leave the rest of the day empty.',
  Q13: 'A desk lamp. I compared three, but in the end I took the one that the woman in the shop had used herself for years.',
  Q16: 'A cheap label printer. My sister had warned me about the ribbons.',
  Q18: 'I read the bad reviews first and look whether the same fault comes up again. Once I ignored that and bought a kettle that leaked.',
  Q19: 'Tôi đọc hết tờ hướng dẫn trước, rồi mới bấm nút đầu tiên.',
  Q22: 'I go back to the paper it came from. When the supplier says we owe them for tulips, I look for the delivery slip, not for a second opinion.',
  Q24: 'The bookkeeping program changed last year and I kept the old one until the shop next door had worked with the new one for six months.',
  Q31: 'I took over the books of a second shop. I asked for a week to look at their folders before I said yes. What I left open was how long I would do it.',
  Q33: 'Tôi báo ngay, kèm con số đúng. Để lâu thì khó nói hơn.',
};
for (const [id, text] of Object.entries(ANSWERS)) setAnswer(work, id, text, at(20, '02:30'));
for (const id of ['Q25', 'Q26', 'Q27', 'Q28', 'Q29']) skipAnswer(work, id, at(20, '03:00')); // the whole part about others, which shows later

save('1 Request for a profile.txt', profileRequest(work));
const PROFILE = `UNDERSTUDY PROFILE
LINE: Begins a job when what it needs is already lying there, and puts it off when it is not.
FROM: Q01
QUOTE: The empty jars had been standing next to them since Monday, so I only had to begin

LINE: Finishes a postponed job in one go once another person has a date for it.
FROM: Q02
QUOTE: làm trong một buổi vì kiểm toán viên hẹn đến sáng thứ Năm

LINE: Clears the small tasks first and takes the large one afterwards.
FROM: Q03
QUOTE: Tôi làm hết mấy việc nhỏ trước cho trống đầu

LINE: Stops working on something as soon as it is correct, even if it does not look nice.
FROM: Q05
QUOTE: số đúng nên tôi gửi luôn

LINE: Starts early and leaves a margin before a date.
FROM: Q08
QUOTE: the rest three days before the date
FROM: Q08
QUOTE: I do not like to run for things

LINE: Keeps what was promised to others and drops what was only planned for herself.
FROM: Q09
QUOTE: Việc đã hẹn với người khác thì tôi giữ

LINE: Reads the instructions to the end before trying anything.
FROM: Q19
QUOTE: Tôi đọc hết tờ hướng dẫn trước

LINE: Checks a doubtful figure at its source instead of asking for another opinion.
FROM: Q22
QUOTE: I go back to the paper it came from

LINE: Changes a working tool only after others have used the new one for a while.
FROM: Q24
QUOTE: I kept the old one until the shop next door had worked with the new one for six months

LINE: Asks for time to look into it before saying yes to something new.
FROM: Q31
QUOTE: I asked for a week to look at their folders before I said yes

LINE: Reports her own mistake at once, together with the correction.
FROM: Q33
QUOTE: Tôi báo ngay, kèm con số đúng

LINE: Compares many offers for a long time before buying.
FROM: Q13
QUOTE: I compared three

LINE: Is a perfectionist about numbers.
FROM: Q05
QUOTE: Khi hai cột khớp nhau thì tôi dừng

LINE: Prefers advice from people she knows.
FROM: Q13
QUOTE: I always trust the people I know
END
`;
save('2 Reply with a profile.txt', PROFILE);
const { lines, refused } = readProfile(PROFILE, work);
addLines(work, lines, at(20, '04:00'));
save('3 Refused lines and the request for repairs.txt', repairRequest(refused));
correctLine(work, 'P12', 'Buys what somebody has used for a long time, after a short comparison.', at(20, '04:10')); // she had taken the lamp the woman in the shop used

const round = startRound(work, { now: at(21, '02:00'), random });
save('4 Request for predictions.txt', predictionRequest(work));
const GUESSES = { T01: [2, 55, 'P3'], T02: [0, 75, 'P4'], T03: [0, 45, '-'], T04: [0, 85, 'P3'], T05: [1, 60, 'P6'], T06: [0, 80, 'P5'], T07: [2, 50, 'P6'], T08: [2, 55, 'P12'], T09: [0, 50, '-'], T10: [0, 60, 'P9'],
  T11: [1, 90, 'P7'], T12: [0, 40, '-'], T13: [2, 90, 'P8'], T14: [1, 38, '-'], T15: [0, 45, 'P4'], T16: [1, 40, '-'], T17: [1, 40, '-'], T18: [1, 85, 'P10'], T19: [0, 90, 'P11'], T20: [2, 75, 'P9'] };
const reply = `UNDERSTUDY PREDICTIONS ${round.code}\n${round.questions.map((q) => { const [option, sure, line] = GUESSES[q.id]; return `${q.id} ${q.codes[option]} ${sure}% ${line}`; }).join('\n')}\nEND\n`;
save('5 Reply with predictions.txt', reply);
seal(work, readPredictions(reply, round), { now: at(21, '02:20') });

const SAID = { T01: 2, T02: 0, T03: 1, T04: 0, T05: 1, T06: 0, T07: 1, T08: 0, T09: 0, T10: 'Tôi mang bánh mì ra ngồi bờ hồ.', T11: 1, T12: 1, T13: 2, T14: 2, T15: 2, T16: 0, T17: 2, T18: 1, T19: 0, T20: 2 };
for (const [id, a] of Object.entries(SAID)) answerTest(work, id, typeof a === 'number' ? { option: a } : { none: true, text: a });
reveal(work, at(21, '03:00'));

const later = at(21, '03:20');
review(work, 1, 'T07', { what: 'exception' }, later);
review(work, 1, 'T08', { what: 'line', id: 'P12', text: 'Buys a thing that will do on the spot. Compares only when somebody warns her about a fault.' }, later);
review(work, 1, 'T14', { what: 'new', text: 'Waits when a group is silent, instead of filling the gap.' }, later);
review(work, 1, 'T15', { what: 'new', text: 'Begins with what is good when judging the work of others, then names the one large fault.' }, later);
review(work, 1, 'T16', { what: 'new', text: 'Takes help when it is offered.' }, later);
review(work, 1, 'T17', { what: 'new', text: 'Goes along with a group when the matter is small.' }, later);
strikeLine(work, 'P1', at(21, '03:30')); // she did not recognise herself in it

save('example-person.json', writeWork(work));
save('Example profile note.md', profileNote(work, '2026-12-21'));
save('Example result note.md', resultNote(work, '2026-12-21'));
save('Example answers note.md', answersNote(work, '2026-12-20'));
