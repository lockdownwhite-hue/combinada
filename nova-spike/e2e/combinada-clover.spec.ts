import { expect, test, type Locator, type Page } from '@playwright/test';

async function chooseMost(page: Page): Promise<void> {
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

async function play(page: Page): Promise<void> {
  await chooseMost(page);
  await page.getByRole('button', { name: 'Kick off' }).click();
  const bank = page.getByTestId('bank-decision');
  await expect(bank.or(page.getByTestId('play-settlement'))).toBeVisible();
  if (await bank.isVisible()) await bank.getByRole('button', { name: /^Bank now for/ }).click();
  await expect(page.getByTestId('play-settlement')).toBeVisible();
  await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
}

test('spatial Clover loop exposes Reserve, Close/Keep, reroll curve and permanent call', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/?autorun=safe&clock=instant&seed=CLOVER-E2E&blueprint=DRAW_ENGINE');
  await page.getByRole('button', { name: 'Look left at Market Values' }).click();
  await expect(page.getByTestId('market-values')).toHaveClass(/focused/);
  await page.keyboard.press('KeyD');
  await page.keyboard.press('KeyD');
  await expect(page.getByTestId('parlay-lines')).toHaveClass(/focused/);
  await page.keyboard.press('KeyC');

  await page.getByRole('button', { name: 'Focus Reserve' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('reserve-atm')).toContainText('COVERED');
  await page.getByRole('button', { name: 'Deposit 5' }).click();
  await expect(page.getByTestId('reserve-atm')).toContainText('5 Cash');
  await page.keyboard.press('KeyC');
  await play(page);
  await expect(page.getByTestId('matchday-decision')).toBeVisible();
  await page.getByRole('button', { name: /^KEEP PLAYING/ }).click();
  await play(page);
  await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click();

  const shop = page.getByTestId('shop');
  await expect(shop.getByRole('button', { name: /Reroll Charms · 3 Cash/ })).toBeVisible();
  await shop.getByRole('button', { name: /Reroll Charms · 3 Cash/ }).click();
  await expect(shop.getByRole('button', { name: /Reroll Charms · 5 Cash/ })).toBeVisible();
  await shop.getByRole('button', { name: /Reroll Charms · 5 Cash/ }).click();
  await expect(shop.getByRole('button', { name: /Reroll Charms · 8 Cash/ })).toBeVisible();
  await page.getByRole('button', { name: 'Close Shop' }).click();
  await page.getByRole('button', { name: 'ANSWER' }).click();
  await expect(page.getByTestId('bookie-call')).toContainText('PERMANENT OFFER');
  await page.getByRole('button', { name: 'Decline call' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'select');
  expect(errors).toEqual([]);
});
