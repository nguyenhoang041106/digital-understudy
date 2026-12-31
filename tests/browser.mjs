// Drives the built page in a real browser. Needs Playwright and a Chromium:
//   PLAYWRIGHT=/path/to/playwright CHROMIUM=/path/to/chrome node tests/browser.mjs [folder for pictures]
// ONLY="some words" runs the checks whose name matches.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { TESTSET } from '../src/testset.js';
import { INTERVIEW } from '../src/interview.js';
import { writeWork, readWork } from '../src/work.js';
import { workWithProfile, workWithRound, replyFor, REPLY } from './helpers.js';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const pictures = process.argv[2], tmp = mkdtempSync(join(tmpdir(), 'du-')), url = new URL('../dist/Digital%20Understudy.html', import.meta.url).href;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });
const KEY = 'digital-understudy.work', DELIBERATE = /accessible|play\(\)/;
let passed = 0;

async function check(name, run, { stored, ...options } = {}) {
  if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
  const context = await browser.newContext({ viewport: { width: 1200, height: 900 }, acceptDownloads: true, ...options }), page = await context.newPage(), problems = [];
  page.setDefaultTimeout(8000);
  await page.addInitScript(() => { delete window.showSaveFilePicker; }); // a system window cannot be driven, so the fallback is used
  if (stored) { await page.goto(url); await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, stored]); }
  page.on('pageerror', (e) => problems.push(e.message)); page.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
  page.on('request', (r) => { if (!/^(file|blob|data):/.test(r.url())) problems.push(`asked for ${r.url()}`); });
  try {
    await page.goto(url); await run(page, context);
    assert.deepEqual(problems.filter((p) => !DELIBERATE.test(p)), []);
    assert.doesNotMatch(await page.locator('body').innerText(), /\[object|undefined|NaN|\bnull\b/);
    passed++; console.log(`ok   ${name}`);
  } catch (e) { process.exitCode = 1; console.log(`FAIL ${name}\n     ${e.message.split('\n').slice(0, 12).join('\n     ')}`); }
  await context.close();
}
const tab = (page, name) => page.getByRole('tab', { name }).click();
const press = (page, name, exact = true) => page.getByRole('button', { name, exact }).click();
const text = (page) => page.locator('#view').innerText();
const kept = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
const picture = (page, name) => pictures && page.screenshot({ path: join(pictures, `${name}.png`), fullPage: true });
const saved = async (page, name) => { const [d] = await Promise.all([page.waitForEvent('download'), press(page, name)]); return { name: d.suggestedFilename(), text: readFileSync(await d.path(), 'utf8') }; };
const open = (page, name, body) => { const path = join(tmp, name); writeFileSync(path, body); return page.locator('#file').setInputFiles(path); };

await Promise.all([
  check('the interview keeps answers while typing, in Vietnamese too, and after a reload', async (page) => {
    await page.locator('#a-Q01').fill('Vì đống gỗ nằm ngay giữa lối đi.');
    assert.equal((await kept(page)).answers.Q01.text, 'Vì đống gỗ nằm ngay giữa lối đi.');
    await page.locator('#a-Q02').fill('Because someone was coming'); await page.locator('#a-Q03').focus();
    await press(page, 'Skip Q04'); assert.match(await page.locator('#q-Q04').innerText(), /Skipped/);
    assert.match(await page.locator('#progress').innerText(), /^2 answers, 1 skipped, 33 open\./);
    await page.reload(); assert.equal(await page.locator('#a-Q01').inputValue(), 'Vì đống gỗ nằm ngay giữa lối đi.');
    await picture(page, 'interview');
  }),
  check('an answer typed just before changing the tab is not lost', async (page) => {
    await page.locator('#a-Q01').fill('First words here'); await tab(page, /Profile/); assert.equal((await kept(page)).answers.Q01.text, 'First words here');
    assert.match(await text(page), /holds 1 answer\b/);
  }),
  check('the questions change language and the answers stay', async (page) => {
    await page.locator('#a-Q01').fill('Because'); await page.locator('#language').selectOption('vi');
    assert.ok((await text(page)).includes(INTERVIEW[0].vi)); assert.equal(await page.locator('#a-Q01').inputValue(), 'Because');
    await page.reload(); assert.ok((await text(page)).includes(INTERVIEW[0].vi)); await picture(page, 'vietnamese');
  }),
  check('an interview held in a chat comes in, and nothing written before is replaced', async (page) => {
    await page.locator('#a-Q01').fill('Written here first'); await page.locator('#a-Q02').focus();
    await page.getByText('Hold the interview in a chat').click();
    const request = await page.locator('#interview-request').inputValue(); assert.doesNotMatch(request, /^Q01: What/m); assert.match(request, /one question at a time/);
    await page.locator('#interview-reply').fill('Hello'); await press(page, 'Check and take over the answers'); assert.match(await text(page), /No answers were found/);
    await page.locator('#interview-reply').fill('```\nUNDERSTUDY ANSWERS\nQ01: Another story\nQ02: Vì mai có người đến.\n\nSo I had to.\nQ03: (skipped)\nQ04: My mother chose it.\nEND\n```'); await press(page, 'Check and take over the answers');
    assert.match(await page.locator('#answers-in').innerText(), /2 answers came in\. 1 was skipped\. Your own words for Q01 are already here and stayed/);
    assert.equal(await page.locator('#a-Q01').inputValue(), 'Written here first'); assert.equal(await page.locator('#a-Q02').inputValue(), 'Vì mai có người đến.\n\nSo I had to.'); assert.match(await page.locator('#q-Q04').innerText(), /Held back.*family/s);
    await page.reload(); assert.equal((await kept(page)).answers.Q02.text, 'Vì mai có người đến.\n\nSo I had to.'); assert.equal((await kept(page)).answers.Q03.skipped, true);
  }),
  check('an answer about the family is held back until it is allowed', async (page) => {
    await page.locator('#a-Q01').fill('Mẹ tôi muốn vậy nên tôi bắt đầu'); await page.locator('#a-Q02').fill('Someone was coming that day');
    await page.locator('#a-Q03').focus(); assert.match(await page.locator('#q-Q01').innerText(), /Held back.*family.*mẹ/s);
    await tab(page, /Profile/); assert.doesNotMatch(await page.locator('#profile-request').inputValue(), /Mẹ tôi/);
    await tab(page, /Interview/); await page.getByLabel('Use this answer anyway').check(); await tab(page, /Profile/); assert.match(await page.locator('#profile-request').inputValue(), /Mẹ tôi/);
  }),
  check('the whole way: reply, profile, sealed predictions, answers, result, corrections, next round', async (page) => {
    await tab(page, /Profile/); assert.match(await text(page), /Struck out|holds 3 answers/);
    await press(page, 'Copy the request for a profile'); await page.getByText('Copied.').waitFor();
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /LINE:[\s\S]*Tôi trì hoãn/);
    const extra = REPLY.replace('END', '\nLINE: Is lazy in the morning.\nFROM: Q01\nQUOTE: It was in my way\nEND');
    await page.locator('#profile-reply').fill(extra); await press(page, 'Check and add the lines');
    assert.match(await page.locator('#came-in').innerText(), /3 lines added\. 1 refused/); assert.match(await text(page), /“lazy” labels/);
    await press(page, 'Correct P1'); await page.getByLabel('New wording for P1').fill('Begins when things lie in the way.'); await press(page, 'Keep this wording'); assert.match(await page.locator('#line-P1').innerText(), /Begins when things lie in the way\.[\s\S]*First wording/);
    await press(page, 'Strike out P3'); assert.equal(await page.locator('.line.live').count(), 2); await picture(page, 'profile');

    await tab(page, /Blind test/); await press(page, 'Start round 1');
    const request = await page.locator('#understudy-request').inputValue(); assert.match(request, /P1: Begins when things lie/); assert.doesNotMatch(request, /P3:/);
    let round = (await kept(page)).rounds[0];
    await page.locator('#understudy-reply').fill(replyFor(round).replace(/^T05.*\n/m, '')); await press(page, 'Seal these predictions'); assert.match(await text(page), /T05 is missing/);
    assert.equal(await page.locator('#understudy-reply').inputValue(), replyFor(round).replace(/^T05.*\n/m, ''), 'the pasted text stays after a fault'); await picture(page, 'predictions');
    await page.locator('#understudy-reply').fill(replyFor(round, () => 0, () => 70)); await press(page, 'Seal these predictions');
    await page.locator('#stranger-reply').fill(replyFor(round, () => 1, () => 40, () => '-')); await press(page, 'Seal these predictions');
    round = (await kept(page)).rounds[0]; assert.ok(round.understudy && round.stranger);
    const shown = await text(page); for (const q of round.questions) for (const c of q.codes) assert.ok(!new RegExp(`\\b${c}\\b`).test(shown), c); assert.doesNotMatch(shown, /70%|40%/);
    assert.ok(await page.getByRole('button', { name: 'Show the result' }).isDisabled());
    for (const t of TESTSET.filter((x) => x.round === 1)) await page.locator(`#t-${t.id}`).getByText(t.id === 'T02' ? 'None of these' : t.id === 'T03' ? 'Skip this one' : t.options[Number(t.id.slice(1)) > 15 ? 2 : 0].en, { exact: true }).click();
    await page.locator('#none-T02').fill('Tôi đi ngủ'); assert.ok(!(await page.getByText('Throw this test away').isVisible())); await picture(page, 'answers');
    await page.reload(); await tab(page, /Blind test/); assert.equal(await page.locator('#none-T02').inputValue(), 'Tôi đi ngủ'); assert.equal(await page.locator('#left').innerText(), 'All done.');
    await press(page, 'Show the result');
    assert.match(await text(page), /13 of 18/); assert.match(await text(page), /0 of 18/); assert.match(await text(page), /2 skipped or answered with none/);
    const wrong = page.locator('#miss-T16'); await wrong.getByRole('button', { name: 'Change a line' }).click(); assert.equal(await wrong.getByLabel('The line, in your words').inputValue(), 'Begins when things lie in the way.');
    await wrong.getByLabel('The line, in your words').fill('Begins when things lie in the way, help or not.'); await wrong.getByRole('button', { name: 'Keep this wording' }).click(); assert.match(await wrong.innerText(), /Settled: P1 has a new wording/);
    const second = page.locator('#miss-T17'); await second.getByRole('button', { name: 'Add a line' }).click(); await second.getByLabel('The line, in your words').fill('Is an introvert'); await second.getByRole('button', { name: 'Add this line' }).click();
    assert.match(await second.innerText(), /“introvert” labels/); await second.getByLabel('The line, in your words').fill('Goes along with small things.'); await second.getByRole('button', { name: 'Add this line' }).click(); assert.match(await second.innerText(), /P4 is a new line/);
    await page.locator('#miss-T18').getByRole('button', { name: 'It was an exception' }).click();
    const last = page.locator('#miss-T19'); await last.getByRole('button', { name: 'Strike a line out' }).click(); await last.getByLabel('Which line').selectOption('P2'); await last.getByRole('button', { name: 'Strike this line out' }).click(); assert.match(await last.innerText(), /P2 is struck out/);
    assert.match(await text(page), /4 of 6 settled/); await picture(page, 'result');
    const note = await saved(page, 'Save the result as a note'); assert.match(note.name, /^Understudy blind test \d{4}-\d\d-\d\d\.md$/); assert.match(note.text, /Tôi đi ngủ/);
    await tab(page, /Blind test/); await press(page, 'Start round 2'); const r2 = await page.locator('#understudy-request').inputValue(); assert.match(r2, /T21/); assert.match(r2, /P4: Goes along/); assert.doesNotMatch(r2, /P2:/);
    await page.getByText('Throw this test away').click(); await press(page, 'Throw it away'); assert.match(await text(page), /Blind test, round 2/); assert.equal((await kept(page)).discarded, 1);
  }, { stored: writeWork({ ...workWithProfile(), profile: { version: 0, lines: [] }, madeUp: false }), permissions: ['clipboard-read', 'clipboard-write'] }),
  check('the example says that it is made up and leaves his own work alone', async (page) => {
    await page.locator('#a-Q01').fill('My own answer'); await page.locator('#a-Q02').focus(); const before = await kept(page);
    await press(page, 'See the example'); assert.match(await page.locator('#banner').innerText(), /all made up/); assert.match(await text(page), /11 of 19/); await picture(page, 'example');
    await page.locator('#miss-T03').getByRole('button', { name: 'It was an exception' }).click(); assert.match(await page.locator('#miss-T03').innerText(), /Settled/);
    await tab(page, /Interview/); await page.locator('#a-Q01').fill('changed'); await tab(page, /Profile/); await press(page, 'Strike out P2'); assert.deepEqual(await kept(page), before);
    const file = await saved(page, 'Save to a file'); assert.equal(readWork(file.text).madeUp, true);
    await press(page, 'Back to my own'); assert.equal(await page.locator('#a-Q01').inputValue(), 'My own answer'); assert.ok(await page.locator('#banner').isHidden());
  }),
  check('a saved file opens again exactly, and a wrong file changes nothing', async (page) => {
    const file = await saved(page, 'Save to a file'); assert.equal(file.name, 'Digital understudy.json');
    const before = await kept(page);
    await open(page, 'other.json', '{"format":"money-summary"}'); await page.getByText('This is not a file of the Digital Understudy.').waitFor();
    await open(page, 'cut.json', file.text.slice(0, 300)); await page.getByText('This is not a file of the Digital Understudy.').waitFor(); assert.deepEqual(await kept(page), before);
    page.once('dialog', (d) => d.dismiss()); await open(page, 'x.json', writeWork(workWithRound())); await page.waitForTimeout(200); assert.deepEqual(await kept(page), before);
    page.once('dialog', (d) => d.accept()); await open(page, 'y.json', file.text); await page.getByText('Opened y.json.').waitFor();
    const after = await kept(page); assert.deepEqual({ ...after, rev: 0, changed: '' }, { ...before, rev: 0, changed: '' });
  }, { stored: writeWork(workWithRound()) }),
  check('skipping a written answer asks first', async (page) => {
    await page.locator('#a-Q01').fill('Written with care'); page.once('dialog', (d) => d.dismiss()); await press(page, 'Skip Q01'); assert.equal((await kept(page)).answers.Q01.text, 'Written with care');
    page.once('dialog', (d) => d.accept()); await press(page, 'Skip Q01'); assert.equal((await kept(page)).answers.Q01.skipped, true); assert.equal(await page.locator('#a-Q01').inputValue(), '');
  }),
  check('two open pages do not write over each other', async (page, context) => {
    await page.locator('#a-Q01').fill('one'); await page.locator('#a-Q02').focus();
    const other = await context.newPage(); await other.goto(url); await other.locator('#a-Q02').fill('from the other page'); await other.locator('#a-Q03').focus();
    await page.locator('#a-Q03').fill('three'); await page.locator('#a-Q04').focus(); await page.getByText('This page is open twice').waitFor();
    assert.equal((await kept(page)).answers.Q03, undefined); await press(page, 'Use the newer state'); assert.equal(await page.locator('#a-Q02').inputValue(), 'from the other page');
  }),
  check('damaged storage does not stop the page and is not thrown away', async (page) => {
    await page.getByText('is damaged and could not be opened').waitFor(); const [d] = await Promise.all([page.waitForEvent('download'), press(page, 'Save the damaged copy')]); assert.match(readFileSync(await d.path(), 'utf8'), /^\{"format":"digital/);
    await page.locator('#a-Q01').fill('works again'); await page.locator('#a-Q02').focus(); assert.equal((await kept(page)).answers.Q01.text, 'works again');
  }, { stored: '{"format":"digital-understudy","version":1,"answers":' }),
  check('removing asks first and leaves nothing behind', async (page) => {
    page.once('dialog', (d) => d.dismiss()); await press(page, 'Remove from this browser'); assert.ok(await kept(page));
    page.once('dialog', (d) => d.accept()); await press(page, 'Remove from this browser'); assert.deepEqual(await page.evaluate(() => Object.keys(localStorage)), []);
  }, { stored: writeWork(workWithProfile()) }),
  check('text in an answer is never run or read as page code', async (page) => {
    const bad = '<img src=x onerror="window.hit=1"><script>window.hit=1</' + 'script> {{SCRIPT}} $& “quotes”'; await page.locator('#a-Q01').fill(bad); await tab(page, /Profile/);
    assert.ok((await page.locator('#profile-request').inputValue()).includes(bad)); await tab(page, /Interview/); await page.reload(); assert.equal(await page.locator('#a-Q01').inputValue(), bad); assert.equal(await page.evaluate(() => window.hit), undefined);
  }),
  check('a changed seal takes the result away', async (page) => {
    await press(page, 'See the example'); const file = await saved(page, 'Save to a file'), w = JSON.parse(file.text); w.rounds[0].understudy.picks.T03.option = 1;
    await press(page, 'Back to my own'); await open(page, 'z.json', JSON.stringify(w)); await page.getByText('Opened z.json.').waitFor(); await tab(page, /Result/); assert.match(await text(page), /changed after they were sealed/); assert.doesNotMatch(await text(page), / of 19/);
  }),
  check('works with the keyboard and names every field', async (page) => {
    await page.getByRole('tab', { name: /Interview/ }).focus(); await page.keyboard.press('ArrowRight'); assert.equal(await page.getByRole('tab', { selected: true }).innerText(), '2. Profile'); await page.keyboard.press('ArrowLeft');
    await press(page, 'See the example');
    for (const name of [/Interview/, /Profile/, /Blind test/, /Result/]) { await tab(page, name); await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      const bare = await page.evaluate(() => [...document.querySelectorAll('#view input, #view select, #view textarea')].filter((n) => !n.labels?.length && !n.getAttribute('aria-label')).map((n) => n.outerHTML.slice(0, 90))); assert.deepEqual(bare, []); }
  }),
  ...[['phone', { viewport: { width: 380, height: 800 } }], ['dark', { colorScheme: 'dark' }]].map(([name, options]) => check(`nothing sticks out: ${name}`, async (page) => {
    await press(page, 'See the example');
    for (const view of [/Interview/, /Profile/, /Blind test/, /Result/]) { await tab(page, view); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(view)); }
    await picture(page, `result-${name}`);
  }, options)),
]);
await browser.close();
console.log(`${passed} browser checks passed`);
