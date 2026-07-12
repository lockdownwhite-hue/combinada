import { chromium } from '@playwright/test';

const endpoint = process.env.COMBINADA_CDP ?? 'http://127.0.0.1:9223';
const browser = await chromium.connectOverCDP(endpoint);
const context = browser.contexts()[0];
const page = context.pages()[0];
if (!page) throw new Error('Combinada WebView2 page was not found.');

const errors = [];
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
page.on('pageerror', (error) => errors.push(error.message));
page.setDefaultTimeout(12_000);

const report = { endpoint, defaultRoute: false, fixtureChoice: false, modelCrowd: false, stamped: false, bank: false, headline: false, shop: false, broken: false, story: false, runItBack: false, audio: null, errors };

async function chooseHomeControlTicket() {
  await page.locator('.fixture-cartridge').first().click();
  report.fixtureChoice = true;
  const fields = page.locator('.prediction-console fieldset');
  await fields.nth(0).getByRole('button', { name: /^HOME / }).click();
  await fields.nth(1).getByRole('button', { name: /^0–1 / }).click();
  await fields.nth(2).getByRole('button', { name: /^0–3 / }).click();
  report.modelCrowd = /CROWD \d+%/.test(await fields.nth(0).innerText());
}

async function buyLabStamp(matchday) {
  const planned = ['Tight Game', 'Calm Ref', 'Double Print'][matchday - 1];
  if (!planned) return;
  await page.locator('.stamp-bays button').filter({ hasText: planned }).click();
  const position = (await page.locator('.stamp-inspect > div > span').innerText()).split(' ')[0];
  await page.locator('.stamp-slots button').filter({ hasText: position }).first().click();
  await page.getByRole('button', { name: /BUY & PRESS|REPLACE & PRESS|UPGRADE STAMP/ }).click();
  report.stamped = true;
}

await page.waitForLoadState('domcontentloaded');
report.defaultRoute = await page.getByTestId('unique-run-select').isVisible();
if (!report.defaultRoute) throw new Error('The release EXE did not open Unique as the default route.');

await page.goto('https://tauri.localhost/?mode=unique&clock=instant&audioDebug=1&seed=DESKTOP-UNIQUE');
await page.getByRole('button', { name: /BUILD LAB/ }).click();
await page.getByRole('button', { name: /LOAD HOME CONTROL/ }).click();

for (let matchday = 1; matchday <= 6; matchday += 1) {
  await chooseHomeControlTicket();
  await page.getByRole('button', { name: /KICK OFF/ }).click();
  await page.getByRole('button', { name: /LET IT PLAY/ }).waitFor({ state: 'visible' });
  if (matchday === 1) report.bank = /CARDS STILL UNRESOLVED/.test(await page.locator('.bank-surface').innerText());
  await page.getByRole('button', { name: /LET IT PLAY/ }).click();
  await page.getByRole('button', { name: 'NEXT DECISION' }).waitFor({ state: 'visible' });
  if (matchday === 4) report.broken = /BUILD LAB ×100/.test(await page.locator('.settlement').innerText());
  await page.getByRole('button', { name: 'NEXT DECISION' }).click();
  await page.getByRole('button', { name: /CLOSE MATCHDAY/ }).click();
  await page.getByText(`MATCHDAY ${matchday} COMPLETE`).waitFor({ state: 'visible' });
  report.headline = true;
  await page.getByRole('button', { name: matchday === 6 ? 'YOUR SEASON' : 'OPEN PRINT SHOP' }).click();
  if (matchday < 6) {
    report.shop = (await page.locator('.stamp-bays button').count()) === 5;
    await buyLabStamp(matchday);
    await page.getByRole('button', { name: 'LEAVE SHOP' }).click();
  }
}

report.story = await page.getByRole('heading', { name: 'YOUR SEASON' }).isVisible();
await page.waitForTimeout(1_200);
report.audio = await page.evaluate(() => window.__COMBINADA_UNIQUE_AUDIO__ ?? null);
await page.getByRole('button', { name: 'RUN IT BACK' }).click();
report.runItBack = (await page.locator('main').getAttribute('data-phase')) === 'FIXTURE_CHOICE';

if (errors.length) throw new Error(`Desktop console errors: ${JSON.stringify(errors)}`);
for (const [key, value] of Object.entries(report)) if (!['endpoint', 'audio', 'errors'].includes(key) && value !== true) throw new Error(`Desktop smoke failed: ${key}`);
if (!report.audio || report.audio.activeSources !== 0 || report.audio.activeOscillators !== 0 || report.audio.continuousSources !== 0) throw new Error(`Desktop audio cleanup failed: ${JSON.stringify(report.audio)}`);

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
await page.evaluate(() => window.close());
await new Promise((resolve) => setTimeout(resolve, 500));
await browser.close();
