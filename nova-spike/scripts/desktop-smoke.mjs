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

const report = {
  endpoint, defaultRoute: false, fictionalLeague: false, fixtureChoice: false, chancePublic: false,
  resultReveal: false, stamped: false, bank: false, bankSkipped: false, settlement: false,
  headline: false, shop: false, broken: false, story: false, runItBack: false, audio: null, errors,
};

async function chooseHomeControlTicket() {
  await page.locator('.fixture-cartridge').first().click();
  report.fixtureChoice = true;
  const fields = page.locator('.prediction-console fieldset');
  await fields.nth(0).getByRole('button', { name: /^HOME / }).click();
  await fields.nth(1).getByRole('button', { name: /^0–1 / }).click();
  await fields.nth(2).getByRole('button', { name: /^0–2 / }).click();
  const text = await fields.nth(0).innerText();
  report.chancePublic = /CHANCE \d\/6/.test(text) && /PUBLIC \d+%/.test(text);
}

async function buyLabStamp(matchday) {
  const planned = ['Low Score', 'Few Cards', 'Double Bonus'][matchday - 1];
  if (!planned) return;
  await page.locator('.stamp-bays button').filter({ hasText: planned }).click();
  await page.getByRole('button', { name: 'BUY' }).click();
  report.stamped = await page.getByText(new RegExp(`STAMP PRESSED · ${planned}`, 'i')).isVisible();
}

await page.waitForLoadState('domcontentloaded');
report.defaultRoute = await page.getByTestId('unique-run-select').isVisible();
if (!report.defaultRoute) throw new Error('The release EXE did not open Unique as the default route.');

await page.goto('https://tauri.localhost/?mode=unique&audioDebug=1&seed=DESKTOP-UNIQUE');
await page.getByRole('button', { name: /BUILD LAB/ }).click();
await page.getByRole('button', { name: 'LOAD BUILD' }).click();
report.fictionalLeague = (await page.locator('.league-board tbody tr').count()) === 10
  && (await page.locator('.fixture-cartridge img').evaluateAll((images) => images.every((image) => image.getAttribute('src')?.startsWith('/assets/unique/crests/'))));

for (let matchday = 1; matchday <= 6; matchday += 1) {
  await chooseHomeControlTicket();
  await page.getByRole('button', { name: /KICK OFF/ }).click();
  if (matchday === 1) { await page.locator('.highlight-terminal[data-beat="RESULT"]').waitFor({ state: 'visible' }); report.resultReveal = true; }
  await page.getByRole('button', { name: /LET IT PLAY/ }).waitFor({ state: 'visible' });
  if (matchday === 1) report.bank = /CARDS UNRESOLVED/.test(await page.locator('.bank-surface').innerText());
  await page.getByRole('button', { name: /LET IT PLAY/ }).click();
  await page.getByRole('button', { name: 'CONTINUE' }).waitFor({ state: 'visible' });
  report.settlement = (await page.locator('.prediction-explanations p').count()) === 3 && /BANK OFFER DECLINED · CARDS PLAYED/.test(await page.locator('.settlement').innerText());
  if (matchday === 4) report.broken = /BROKEN TICKET ×4/.test(await page.locator('.settlement').innerText());
  await page.getByRole('button', { name: 'CONTINUE' }).click();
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
await page.getByRole('button', { name: 'RUN IT BACK' }).click();
report.runItBack = (await page.locator('main').getAttribute('data-phase')) === 'FIXTURE_CHOICE';

await page.locator('.fixture-cartridge').first().click();
const skipFields = page.locator('.prediction-console fieldset');
await skipFields.nth(0).getByRole('button', { name: /^DRAW / }).click();
await skipFields.nth(1).getByRole('button', { name: /^0–1 / }).click();
await skipFields.nth(2).getByRole('button', { name: /^0–2 / }).click();
await page.getByRole('button', { name: /KICK OFF/ }).click();
await page.getByText('BANK SKIPPED · RESULT MISSED', { exact: true }).waitFor({ state: 'visible' });
report.bankSkipped = true;
await page.waitForTimeout(1_200);
report.audio = await page.evaluate(() => window.__COMBINADA_UNIQUE_AUDIO__ ?? null);

if (errors.length) throw new Error(`Desktop console errors: ${JSON.stringify(errors)}`);
for (const [key, value] of Object.entries(report)) if (!['endpoint', 'audio', 'errors'].includes(key) && value !== true) throw new Error(`Desktop smoke failed: ${key}`);
if (!report.audio || report.audio.activeSources !== 0 || report.audio.activeOscillators !== 0 || report.audio.continuousSources !== 0) throw new Error(`Desktop audio cleanup failed: ${JSON.stringify(report.audio)}`);

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
await page.evaluate(() => window.close());
await new Promise((resolve) => setTimeout(resolve, 500));
await browser.close();
