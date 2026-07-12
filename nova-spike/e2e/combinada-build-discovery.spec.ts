import { expect, test, type Locator, type Page } from '@playwright/test';

const PICKS = { DRAW_ENGINE: ['DRAW', 'GOALS_2_3', 'CARDS_4_5'], HOLD_FORTRESS: ['HOME', 'GOALS_2_3', 'CARDS_4_5'] } as const;

async function playAndClose(page: Page, blueprint: keyof typeof PICKS): Promise<void> {
  for (const [index, reel] of ['result', 'goals', 'cards'].entries()) await page.getByTestId(`reel-${reel}`).locator(`[data-outcome="${PICKS[blueprint][index]}"]`).click();
  await page.getByRole('button', { name: 'Kick off' }).click();
  const bank = page.getByTestId('bank-decision'); await expect(bank.or(page.getByTestId('play-settlement'))).toBeVisible();
  if (await bank.isVisible()) await bank.getByRole('button', { name: /^Bank now for/ }).click();
  await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
  await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click();
  await expect(page.getByTestId('shop')).toBeVisible();
}

async function buy(page: Page, name: string): Promise<void> {
  await page.getByTestId('shop').locator('.shop-charm', { hasText: name }).click();
  await page.locator('.shop-inspect__buy').click();
}

test('five offers explain a build in player language without exposing internal roles', async ({ page }) => {
  await page.goto('/?autorun=safe&clock=instant&seed=BUILD-STAGES&blueprint=DRAW_ENGINE');
  await expect(page.getByTestId('safe-cheat')).toContainText('STARTING');
  await playAndClose(page, 'DRAW_ENGINE');
  await expect(page.getByTestId('shop').locator('.shop-charm')).toHaveCount(5);
  await buy(page, 'Draw Magnet');
  await expect(page.getByTestId('safe-cheat')).toContainText('BUILD STARTED');
  const ledger = page.getByTestId('shop').locator('.shop-charm', { hasText: 'Draw Ledger' }); await ledger.click();
  await expect(page.locator('.shop-inspect')).not.toContainText(/SETTER|SCALER|PAYOFF/);
  await page.locator('.shop-inspect').getByRole('button', { name: 'Details' }).click();
  await expect(page.getByRole('complementary', { name: 'Draw Ledger details' })).toContainText('GROWS ITS CASH VALUE');
  await page.getByRole('button', { name: 'Close Shop details' }).click();
  await page.locator('.shop-inspect__buy').click();
  await expect(page.getByTestId('safe-cheat')).toContainText('BUILD GROWING');
  await expect(page.getByTestId('build-identity')).toContainText('SYNERGY ONLINE');
  await buy(page, 'Double Vision');
  await expect(page.getByTestId('safe-cheat')).toContainText('SYNERGY ONLINE');
});

test('Random discovery presents several build directions without recommending one', async ({ page }) => {
  await page.goto('/?autorun=random&clock=instant&seed=DISCOVERY-DIRECTIONS');
  // Use the deterministic core route to reach the first Shop without choosing a family.
  for (let play = 0; play < 3; play += 1) {
    for (const id of ['result', 'goals', 'cards']) {
      const choices = page.getByTestId(`reel-${id}`).locator('.outcome-key'); const count = await choices.count(); let chosen: Locator = choices.nth(0); let most = -1;
      for (let index = 0; index < count; index += 1) { const candidate = choices.nth(index); const tokens = Number((await candidate.getAttribute('aria-label'))?.match(/: (\d) of 6/)?.[1] ?? 0); if (tokens > most) { most = tokens; chosen = candidate; } }
      await chosen.click();
    }
    await page.getByRole('button', { name: 'Kick off' }).click(); const bank = page.getByTestId('bank-decision'); await expect(bank.or(page.getByTestId('play-settlement'))).toBeVisible(); if (await bank.isVisible()) await bank.getByRole('button', { name: /^Bank now for/ }).click();
    await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
    const decision = page.getByTestId('matchday-decision'); if (await decision.isVisible()) { await decision.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click(); break; }
  }
  if (await page.getByTestId('target-payment').isVisible()) await page.getByTestId('target-payment').getByRole('button').click();
  const offers = page.getByTestId('shop').locator('.shop-charm'); await expect(offers).toHaveCount(5);
  const values = await page.evaluate(() => [...document.querySelectorAll('[data-testid="shop"] .shop-charm')].map((node) => node.getAttribute('data-build-direction')));
  expect(new Set(values).size).toBeGreaterThanOrEqual(2);
  await expect(page.getByTestId('shop')).not.toContainText('BEST PICK');
});

test('Active preview and Fusion disclose exact consequences', async ({ page }) => {
  await page.goto('/?autorun=safe&clock=instant&seed=BUILD-ACTIVE&blueprint=HOLD_FORTRESS');
  await playAndClose(page, 'HOLD_FORTRESS'); await buy(page, 'Freeze Tag');
  await page.getByRole('button', { name: 'Close Shop' }).click(); await page.getByRole('button', { name: 'Ignore Bookie Call' }).click();
  for (const [index, reel] of ['result', 'goals', 'cards'].entries()) await page.getByTestId(`reel-${reel}`).locator(`[data-outcome="${PICKS.HOLD_FORTRESS[index]}"]`).click();
  await page.getByTestId('active-charms').getByRole('button', { name: 'ARM' }).click();
  await expect(page.getByTestId('active-charms').getByRole('dialog')).toContainText('STREAK RESET → STREAK PRESERVED');
});
