import { chromium } from '@playwright/test';

const endpoint = process.env.COMBINADA_CDP ?? 'http://127.0.0.1:9223';
const browser = await chromium.connectOverCDP(endpoint);
const context = browser.contexts()[0];
const page = context.pages()[0];
if (!page) throw new Error('Combinada WebView2 page was not found.');
const errors = [];
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
page.on('pageerror', (error) => errors.push(error.message));
page.setDefaultTimeout(10_000);

const report = { endpoint, random: {}, safe: {}, errors };

async function chooseMax() {
  for (const id of ['result', 'goals', 'cards']) {
    const choices = page.getByTestId(`reel-${id}`).locator('.outcome-key');
    let best = choices.first(); let bestTokens = -1;
    for (let index = 0; index < await choices.count(); index += 1) {
      const candidate = choices.nth(index);
      const count = Number((await candidate.getAttribute('aria-label'))?.match(/: (\d) of 6/)?.[1] ?? 0);
      if (count > bestTokens) { best = candidate; bestTokens = count; }
    }
    await best.click();
  }
}

async function settle(bankDecision) {
  await chooseMax();
  await page.getByRole('button', { name: 'Kick off' }).click();
  const bank = page.getByTestId('bank-decision');
  const settlement = page.getByTestId('play-settlement');
  await bank.or(settlement).waitFor({ state: 'visible' });
  if (await bank.isVisible()) await bank.getByRole('button', { name: bankDecision === 'BANK' ? /^Bank now for/ : /^Let it play for/ }).click();
  await settlement.waitFor({ state: 'visible' });
}

async function closeShop(safe) {
  const shop = page.getByTestId('shop');
  if (safe) {
    const expansion = shop.locator('.rack-offer:enabled'); if (await expansion.count()) await expansion.click();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const offer = shop.locator('.shop-charm').first(); if (!await offer.count()) break;
      await offer.click(); const buy = shop.locator('.shop-inspect__buy:enabled'); if (!await buy.count()) break;
      await buy.click(); const replacement = page.getByRole('dialog', { name: 'Choose a Charm to replace' });
      if (await replacement.isVisible()) await replacement.locator('button').first().click();
    }
    const owned = page.getByTestId('charm-rack').getByRole('button', { name: /^Inspect / }).first();
    if (await owned.count()) { await owned.focus(); await page.keyboard.press('Enter'); await page.getByRole('button', { name: 'Close Charm details' }).click(); }
    const fusion = shop.getByRole('button', { name: /FUSION PRESS/ }); if (await fusion.count() && await fusion.isEnabled()) await fusion.click();
  } else {
    const offer = shop.locator('.shop-charm').first();
    if (await offer.count()) { await offer.click(); await shop.locator('.shop-inspect').waitFor({ state: 'visible' }); }
  }
  await page.getByRole('button', { name: 'Close Shop' }).click();
}

async function reachShop() {
  await settle('HOLD');
  await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
  await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click();
  await page.getByTestId('shop').waitFor({ state: 'visible' });
}

async function finishRun(safe) {
  let guard = 0;
  while (await page.locator('main').getAttribute('data-phase') !== 'final' && guard++ < 180) {
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'select') await settle(safe ? 'HOLD' : 'BANK');
    else if (phase === 'settled') await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
    else if (phase === 'matchday_decision') await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click();
    else if (phase === 'target') await page.getByRole('button', { name: /Pay \d+ Cash|Face collection/ }).click();
    else if (phase === 'shop') await closeShop(safe);
    else if (phase === 'bookie_call') {
      if (safe) { await page.getByRole('button', { name: 'ANSWER' }).click(); const accept = page.getByRole('button', { name: 'Accept offer' }); if (await accept.isEnabled()) await accept.click(); else await page.getByRole('button', { name: 'Decline call' }).click(); }
      else await page.getByRole('button', { name: 'Ignore Bookie Call' }).click();
    }
  }
  if (guard >= 180) throw new Error('Desktop smoke softlocked.');
}

await page.goto('https://tauri.localhost/?autorun=random&clock=instant&seed=FINAL-DESKTOP-RANDOM');
await page.getByTestId('fixture').waitFor();
await page.getByRole('button', { name: 'Look left at Market Values' }).click();
report.random.marketValues = await page.getByTestId('market-values').getAttribute('class');
await page.getByRole('button', { name: 'Focus Reserve' }).focus();
await page.keyboard.press('Enter');
const deposit = page.getByRole('button', { name: 'Deposit 5' }); if (await deposit.isEnabled()) await deposit.click();
await page.keyboard.press('KeyC');
await page.getByRole('button', { name: 'Look right at Parlay Lines' }).click();
report.random.parlayLines = await page.getByTestId('parlay-lines').getAttribute('class');
await page.keyboard.press('KeyC');
await finishRun(false);
report.random.result = await page.getByTestId('run-final').getByRole('heading', { level: 2 }).innerText();
await page.getByRole('button', { name: 'Run It Back' }).click();
report.random.runItBack = await page.locator('main').getAttribute('data-phase');

await page.goto('https://tauri.localhost/?autorun=safe&clock=instant&seed=FINAL-DESKTOP-FUSION&blueprint=DRAW_ENGINE');
await reachShop();
for (const name of ['Draw Magnet', 'Double Vision']) {
  const offer = page.getByTestId('shop').locator('.shop-charm', { hasText: name }); await offer.click(); await page.locator('.shop-inspect__buy').click();
}
await page.getByRole('button', { name: 'Close Shop' }).click(); await page.getByRole('button', { name: 'Ignore Bookie Call' }).click();
await reachShop(); await page.getByRole('button', { name: 'Close Shop' }).click(); await page.getByRole('button', { name: 'Ignore Bookie Call' }).click();
await reachShop();
const fusion = page.getByRole('button', { name: /FUSION PRESS/ }); await fusion.click();
report.safe.fusionPresent = (await page.getByTestId('charm-rack').innerText()).includes('Mirror Magnet');

await page.goto('https://tauri.localhost/?autorun=safe&clock=instant&seed=FINAL-DESKTOP-SAFE&blueprint=DRAW_ENGINE&audioDebug=1');
await finishRun(true);
report.safe.result = await page.getByTestId('run-final').getByRole('heading', { level: 2 }).innerText();
report.safe.finalCash = await page.getByTestId('run-final').locator('dd').first().getAttribute('aria-label');
await page.waitForTimeout(1000);
report.safe.audio = (await page.getByTestId('audio-debug').innerText()).replace(/\s+/g, ' ');
report.safe.buildState = await page.getByTestId('safe-cheat').getAttribute('data-build-state');
await page.getByRole('button', { name: 'Run It Back' }).click();
report.safe.runItBack = await page.locator('main').getAttribute('data-phase');

if (errors.length) throw new Error(`Desktop console errors: ${JSON.stringify(errors)}`);
process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
await browser.close();
