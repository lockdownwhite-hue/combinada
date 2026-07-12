import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const OUTPUT = resolve('reports/combinada-live-pass');

async function chooseMax(page: Page): Promise<void> {
  for (const id of ['result', 'goals', 'cards']) {
    const choices = page.getByTestId(`reel-${id}`).locator('.outcome-key');
    let best: Locator = choices.first(); let tokens = -1;
    for (let index = 0; index < await choices.count(); index += 1) {
      const candidate = choices.nth(index); const count = Number((await candidate.getAttribute('aria-label'))?.match(/: (\d) of 6/)?.[1] ?? 0);
      if (count > tokens) { best = candidate; tokens = count; }
    }
    await best.click();
  }
}

async function settleAndContinue(page: Page): Promise<void> {
  if (await page.locator('main').getAttribute('data-phase') === 'bank_decision') await page.getByRole('button', { name: /^Let it play for/ }).click();
  await expect(page.getByTestId('play-settlement')).toBeVisible();
  await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
}

async function reachShop(page: Page): Promise<void> {
  while (await page.locator('main').getAttribute('data-phase') !== 'shop') {
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'select') { await chooseMax(page); await page.getByRole('button', { name: 'Kick off' }).click(); }
    else if (phase === 'reveal') await expect(page.locator('main')).not.toHaveAttribute('data-phase', 'reveal');
    else if (phase === 'bank_decision' || phase === 'settled') await settleAndContinue(page);
    else if (phase === 'target') await page.getByRole('button', { name: /Pay \d+ Cash|Face collection/ }).click();
  }
}

async function buySafeOffers(page: Page): Promise<void> {
  const shop = page.getByTestId('shop');
  const expansion = shop.locator('.rack-offer:enabled'); if (await expansion.count()) await expansion.click();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const offer = shop.locator('.shop-charm').first(); if (!await offer.count()) break;
    await offer.click(); const buy = shop.locator('.shop-inspect__buy:enabled'); if (!await buy.count()) break; await buy.click();
    const replacement = page.getByRole('dialog', { name: 'Choose a Charm to replace' }); if (await replacement.isVisible()) await replacement.locator('button').first().click();
  }
  await page.getByRole('button', { name: 'Close Shop' }).click();
  if (await page.locator('main').getAttribute('data-phase') === 'bookie_call') await page.getByRole('button', { name: 'Decline call' }).click();
}

test('captures the football match, decision and dopamine states', async ({ page }) => {
  test.setTimeout(150_000);
  await rm(OUTPUT, { recursive: true, force: true }); await mkdir(OUTPUT, { recursive: true });
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?autorun=safe&seed=LIVE-VISUAL-CARD&blueprint=CARD_STORM');
  await page.getByRole('button', { name: 'Speed x4' }).click(); await chooseMax(page); await page.getByRole('button', { name: 'Kick off' }).click();
  const stage = page.getByTestId('live-broadcast'); await expect(stage).toBeVisible();
  await page.screenshot({ path: resolve(OUTPUT, 'kickoff.png') });
  await page.waitForFunction(() => document.querySelector('.broadcast-event b')?.textContent?.includes('GOAL'), undefined, { timeout: 8_000, polling: 20 });
  await page.screenshot({ path: resolve(OUTPUT, 'goal.png') });
  await page.waitForFunction(() => document.querySelector('.broadcast-event b')?.textContent?.includes('CARD'), undefined, { timeout: 8_000, polling: 20 });
  await page.screenshot({ path: resolve(OUTPUT, 'cards.png') });
  const decision = page.getByTestId('bank-decision'); await expect(decision).toBeVisible({ timeout: 8_000 });
  await page.screenshot({ path: resolve(OUTPUT, 'bank-now.png') });
  await decision.getByRole('button', { name: /^Let it play for/ }).click(); await expect(stage).toBeVisible();
  await page.screenshot({ path: resolve(OUTPUT, 'let-it-play.png') });
  await expect(page.getByTestId('play-settlement')).toBeVisible({ timeout: 8_000 });
  await page.screenshot({ path: resolve(OUTPUT, 'perfect-parlay.png') });

  await page.goto('/?autorun=safe&seed=LIVE-VISUAL-CHARM&blueprint=DRAW_ENGINE');
  await page.getByRole('button', { name: 'Speed x4' }).click();
  await reachShop(page); await buySafeOffers(page); await chooseMax(page); await page.getByRole('button', { name: 'Kick off' }).click();
  const charmDecision = page.getByTestId('bank-decision'); await expect(charmDecision.or(page.getByTestId('play-settlement'))).toBeVisible({ timeout: 8_000 });
  if (await charmDecision.isVisible()) await charmDecision.getByRole('button', { name: /^Let it play for/ }).click();
  await expect(page.getByTestId('play-settlement').locator('.ticket-triggers, ul').first()).toBeVisible({ timeout: 8_000 });
  await page.screenshot({ path: resolve(OUTPUT, 'charm-trigger.png') });

  await page.goto('/?autorun=safe&clock=instant&seed=LIVE-VISUAL-BROKEN&blueprint=DRAW_ENGINE');
  let guard = 0;
  while (await page.getByTestId('safe-cheat').getAttribute('data-build-state') !== 'broken' && guard++ < 100) {
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'select') { await chooseMax(page); await page.getByRole('button', { name: 'Kick off' }).click(); }
    else if (phase === 'reveal') await expect(page.locator('main')).not.toHaveAttribute('data-phase', 'reveal');
    else if (phase === 'bank_decision') await page.getByRole('button', { name: /^Let it play for/ }).click();
    else if (phase === 'settled') await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
    else if (phase === 'target') await page.getByRole('button', { name: /Pay \d+ Cash|Face collection/ }).click();
    else if (phase === 'shop') await buySafeOffers(page);
    else if (phase === 'bookie_call') await page.getByRole('button', { name: 'Decline call' }).click();
  }
  expect(guard).toBeLessThan(100);
  await page.screenshot({ path: resolve(OUTPUT, 'safe-run-broken.png') });
});
