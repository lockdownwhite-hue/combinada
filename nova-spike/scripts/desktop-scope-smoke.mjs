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

await page.waitForLoadState('domcontentloaded');
const defaultRoute = await page.getByTestId('unique-run-select').isVisible();
await page.goto('https://tauri.localhost/?mode=unique&clock=instant&audioDebug=1&seed=DESKTOP-SCOPE-V2');
await page.getByRole('button', { name: /NEW SEASON/ }).click();

const tableRows = await page.locator('.league-board tbody tr').count();
const fixtureChoices = await page.locator('.fixture-cartridge').count();
const uniqueCrests = await page.locator('.fixture-cartridge img').evaluateAll((images) => images.every((image) => image.getAttribute('src')?.startsWith('/assets/unique/crests/')));
await page.locator('.fixture-cartridge').first().click();
const chancePublic = /CHANCE \d\/6/.test(await page.locator('.prediction-console fieldset').first().innerText())
  && /PUBLIC \d+%/.test(await page.locator('.prediction-console fieldset').first().innerText());
const cards = await page.getByRole('group', { name: 'TOTAL CARDS' }).innerText();
const cardsBands = cards.includes('0–2') && cards.includes('3–4') && cards.includes('5+');
await page.waitForTimeout(400);
const audio = await page.evaluate(() => window.__COMBINADA_UNIQUE_AUDIO__ ?? null);

const report = { endpoint, defaultRoute, tableRows, fixtureChoices, uniqueCrests, chancePublic, cardsBands, audio, errors };
if (!defaultRoute || tableRows !== 10 || fixtureChoices !== 3 || !uniqueCrests || !chancePublic || !cardsBands) throw new Error(`Desktop scope smoke failed: ${JSON.stringify(report)}`);
if (errors.length) throw new Error(`Desktop scope console errors: ${JSON.stringify(errors)}`);
if (!audio || audio.activeSources !== 0 || audio.activeOscillators !== 0 || audio.continuousSources !== 0) throw new Error(`Desktop scope audio cleanup failed: ${JSON.stringify(audio)}`);

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
await page.evaluate(() => window.close());
await new Promise((resolve) => setTimeout(resolve, 500));
await browser.close();
