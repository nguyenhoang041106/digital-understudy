import { startRound, predictionRequest, readPredictions, seal, answerTest, clearTest, reveal, openRound, nextRound, discardRound, left } from '../src/blind.js';
import { testQuestion } from '../src/work.js';
import { usableLines } from '../src/profile.js';
import { clock, many } from '../src/text.js';
import { el, button, quiet, card, app, work, act, keep, now, luckOf, handOver, pasteBox, problemLine } from './ui.js';

const when = (iso) => clock(new Date(iso));

function beforeTest(w) {
  const n = nextRound(w), lines = usableLines(w).length;
  if (!n) return [card('No test questions are left', el('p', {}, 'Both rounds are done. A test question works only once, because corrections after a round may have learned from it.'))];
  return [card(`Blind test, round ${n}`, el('p', {}, 'Twenty small situations with three options each. A Claude chat predicts what you will pick. The predictions are sealed first, and only then you answer.'),
    el('p', {}, 'The understudy has to beat a simple guess: what the author of the questions expected most people to say. If it does not, this page says so. Twenty questions rarely settle it, so expect “it could be luck” after one round, even if the understudy is good.'),
    lines ? el('p', {}, `The profile as it is now goes into the test: ${many(lines, 'line')}.`) : el('p', { class: 'warn' }, 'There is no profile to test yet. Make one first.'),
    lines ? button(`Start round ${n}`, () => act((x) => startRound(x, { now: now(), random: luckOf })), { class: 'main' }) : null)];
}

function handAndSeal(round, stranger) {
  const side = stranger ? 'stranger' : 'understudy', sealed = round[side];
  if (sealed) return el('p', { class: 'sealed' }, `Sealed ${when(sealed.sealedAt)}. Fingerprint `, el('code', {}, sealed.fingerprint.slice(0, 16)), '…');
  const take = (text, problem) => act((w) => seal(w, readPredictions(text, openRound(w), { stranger }), { stranger, now: now() }), problem);
  return [el('p', {}, 'Copy the request, paste it into a ', el('b', {}, 'new incognito chat'), ' and send it. Claude may know you from other chats, and an incognito chat does not use that.'),
    handOver(stranger ? 'Copy the request without the profile' : 'Copy the request for predictions', predictionRequest(work(), { stranger }), `${side}-request`),
    el('p', {}, 'The reply holds only codes, so it tells you nothing. Do not look the codes up. Copy the whole reply and paste it here.'), pasteBox('Paste the reply here', 'Seal these predictions', take, `${side}-reply`)];
}

function questionCard(q, k, refresh) {
  const t = testQuestion(q.id), w = work(), name = `r-${q.id}`, own = el('input', { type: 'text', id: `none-${q.id}`, 'aria-label': `${q.id}: what you would do instead`, placeholder: 'What you would do instead (can stay empty)', hidden: true });
  const set = (a) => { if (a) answerTest(work(), q.id, a); else clearTest(work(), q.id); keep(); own.hidden = !a?.none; refresh(); };
  const now_ = () => openRound(work())?.answers[q.id];
  const radio = (text, answer, picked) => el('label', { class: 'option' }, el('input', { type: 'radio', name, checked: picked, onchange: () => set(answer()) }), ` ${text}`);
  const a = now_();
  if (a?.none) { own.hidden = false; own.value = a.text; }
  own.addEventListener('input', () => { if (now_()?.none) { answerTest(work(), q.id, { none: true, text: own.value }); keep(); } });
  return el('fieldset', { class: 'test', id: `t-${q.id}` }, el('legend', {}, el('b', {}, `${k + 1}. `), t[w.language]), q.order.map((o) => radio(t.options[o][w.language], () => ({ option: o }), a?.option === o)),
    radio('None of these', () => ({ none: true, text: own.value }), Boolean(a?.none)), own, radio('Skip this one', () => ({ skip: true }), Boolean(a?.skip)));
}

export function testView() {
  const w = work(), round = openRound(w);
  if (!round) return beforeTest(w);
  const any = Object.keys(round.answers).length > 0, problem = problemLine();
  const throwAway = any ? null : el('details', {}, el('summary', {}, 'Throw this test away'), quiet('Possible only before the first answer. The questions stay unused, and the page counts how often this was done.'), button('Throw it away', () => act(discardRound)));
  if (!round.understudy) return [card(`Round ${round.n}: get the predictions`, handAndSeal(round, false), throwAway)];
  const progress = el('p', { role: 'status', id: 'left' }), show = button('Show the result', () => { if (act((x) => reveal(x, now()), problem)) { app.shown = round.n; app.view = 'result'; app.render(); } }, { class: 'main' });
  const later = el('div', {});
  const refresh = () => { const open = left(openRound(work())).length; progress.textContent = open ? `${many(open, 'question')} to go.` : 'All done.'; show.disabled = open > 0; later.hidden = Object.keys(openRound(work()).answers).length > 0; };
  later.append(card('Optional: is it the profile, or just Claude?', el('p', {}, 'A second prediction by Claude without the profile. If it does as well as the understudy, the profile adds nothing. This is possible only before your first answer.'), handAndSeal(round, true)), throwAway ?? '');
  refresh();
  return [card(`Round ${round.n}: the predictions are sealed`, handAndSeal(round, false), quiet('The fingerprint shows whether the predictions were changed afterwards. It is a promise you can check, not a lock: the file on your computer can be opened.')), later,
    card('Now your answers', el('p', {}, 'Pick what you would really do, quickly and honestly. You can change an answer until the result is shown.'), round.questions.map((q, k) => questionCard(q, k, refresh)), progress, show, problem)];
}
