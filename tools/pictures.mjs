// Takes the pictures of the guide from the built page. Needs Playwright and a Chromium, like tests/browser.mjs:
//   PLAYWRIGHT=... CHROMIUM=... node tools/pictures.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { newWork, setAnswer, readWork, writeWork } from '../src/work.js';
import { readFileSync } from 'node:fs';
import { replyFor } from '../tests/helpers.js';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? 'playwright');
const folder = fileURLToPath(new URL('../docs/pictures/', import.meta.url)), url = new URL('../dist/Digital%20Understudy.html', import.meta.url).href, KEY = 'digital-understudy.work';
const example = () => readWork(readFileSync(new URL('../examples/example-person.json', import.meta.url), 'utf8'));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--no-sandbox'] });

async function open(work, tab) {
  const page = await (await browser.newContext({ viewport: { width: 860, height: 900 }, deviceScaleFactor: 2 })).newPage();
  await page.goto(url); await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, writeWork(work)]); await page.reload();
  await page.getByRole('tab', { name: tab }).click();
  return page;
}
// One picture of everything from the top of the first element to the bottom of the last.
async function shoot(page, name, first, last = first) {
  await page.evaluate(() => { document.activeElement?.blur(); scrollTo(0, 0); });
  const a = await first.boundingBox(), b = await last.boundingBox(), pad = 8, x = Math.min(a.x, b.x) - pad;
  await page.screenshot({ path: join(folder, `${name}.png`), fullPage: true, clip: { x, y: a.y - pad, width: Math.max(a.x + a.width, b.x + b.width) + pad - x, height: b.y + b.height - a.y + 2 * pad } });
}

const begun = newWork({ now: '2027-02-06T10:00:00.000Z' }); setAnswer(begun, 'Q01', example().answers.Q01.text, '2027-02-06T10:00:00.000Z');
let page = await open(begun, /Interview/); await shoot(page, 'interview', page.locator('.tabs'), page.locator('#q-Q01'));
page = await open(example(), /Profile/); await shoot(page, 'profile', page.locator('.line.live').nth(0), page.locator('.line.live').nth(2));
await page.getByRole('tab', { name: /Result/ }).click(); await shoot(page, 'result', page.locator('.verdict'), page.locator('.bars')); await shoot(page, 'miss', page.locator('#miss-T08'));
const fresh = example(); fresh.rounds = [];
page = await open(fresh, /Blind test/); await page.getByRole('button', { name: 'Start round 1' }).click(); await shoot(page, 'predictions', page.locator('#view .card').first());
const round = (await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY)).rounds[0];
await page.locator('#understudy-reply').fill(replyFor(round, () => 0, () => 50, () => '-')); await page.getByRole('button', { name: 'Seal these predictions' }).click();
await page.locator('#t-T01').getByRole('radio').nth(1).check(); await shoot(page, 'answers', page.locator('#t-T01'), page.locator('#t-T02'));
await browser.close();
