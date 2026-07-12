import { expect, test, type Page } from '@playwright/test';

const PICKS = {
  DRAW_ENGINE: ['DRAW', 'GOALS_2_3', 'CARDS_4_5'], CARD_STORM: ['HOME', 'GOALS_4_PLUS', 'CARDS_6_PLUS'],
  AWAY_SNOWBALL: ['AWAY', 'GOALS_2_3', 'CARDS_4_5'], HOLD_FORTRESS: ['HOME', 'GOALS_2_3', 'CARDS_4_5'],
} as const;

async function selectScript(page: Page, blueprint: keyof typeof PICKS): Promise<void> {
  for (const [index, reel] of ['result', 'goals', 'cards'].entries()) await page.getByTestId(`reel-${reel}`).locator(`[data-outcome="${PICKS[blueprint][index]}"]`).click();
}

async function playAndClose(page: Page, blueprint: keyof typeof PICKS): Promise<void> {
  await selectScript(page, blueprint);
  await page.getByRole('button', { name: 'Kick off' }).click();
  const bank = page.getByTestId('bank-decision');
  await expect(bank.or(page.getByTestId('play-settlement'))).toBeVisible();
  if (await bank.isVisible()) await bank.getByRole('button', { name: /^Bank now for/ }).click();
  await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
  await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click();
  await expect(page.getByTestId('shop')).toBeVisible();
}

async function buy(page: Page, name: string): Promise<void> {
  await page.getByTestId('shop').locator('.shop-charm', { hasText: name }).click();
  await page.locator('.shop-inspect__buy').click();
}

async function leaveShop(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Close Shop' }).click();
  await page.getByRole('button', { name: 'Ignore Bookie Call' }).click();
}

test('Active Charm requires confirmation, exposes charges, and cannot activate after lock', async ({ page }) => {
  await page.goto('/?autorun=safe&clock=instant&seed=ACTIVE-ENGINE&blueprint=HOLD_FORTRESS');
  await playAndClose(page, 'HOLD_FORTRESS');
  await buy(page, 'Freeze Tag');
  await leaveShop(page);
  await selectScript(page, 'HOLD_FORTRESS');
  const tray = page.getByTestId('active-charms');
  await expect(tray).toContainText('1 charge');
  await tray.getByRole('button', { name: 'ARM' }).click();
  await expect(tray.getByRole('dialog')).toContainText('Freeze Tag');
  await tray.getByRole('button', { name: 'CONFIRM' }).click();
  await expect(tray).toContainText('ARMED');
  await page.getByRole('button', { name: 'Kick off' }).click();
  await expect(page.getByTestId('active-charms')).toBeHidden();
  await expect(page.getByTestId('trigger-pipeline')).toContainText('Freeze Tag');
});

test('Fusion Press compresses Draw Magnet and Double Vision into Mirror Magnet', async ({ page }) => {
  test.setTimeout(60_000);
  await page.goto('/?autorun=safe&clock=instant&seed=FUSION-ENGINE&blueprint=DRAW_ENGINE');
  await playAndClose(page, 'DRAW_ENGINE');
  await buy(page, 'Draw Magnet'); await buy(page, 'Double Vision'); await leaveShop(page);
  await playAndClose(page, 'DRAW_ENGINE'); await leaveShop(page);
  await playAndClose(page, 'DRAW_ENGINE');
  const preview = page.locator('.fusion-preview');
  await expect(preview).toContainText('CREATES · Mirror Magnet');
  const press = preview.locator('.fusion-press');
  await expect(press).toBeVisible();
  await press.click();
  await expect(page.getByTestId('charm-rack')).toContainText('Mirror Magnet');
  await expect(page.getByTestId('trigger-pipeline')).toContainText('Mirror Magnet');
});

test('all Safe blueprints expose a legible build timeline and next permanent call', async ({ browser }) => {
  for (const blueprint of Object.keys(PICKS) as (keyof typeof PICKS)[]) {
    const page = await browser.newPage();
    await page.goto(`/?autorun=safe&clock=instant&seed=TIMELINE-${blueprint}&blueprint=${blueprint}`);
    const strip = page.getByTestId('safe-cheat');
    await expect(strip).toContainText('BUILD TARGET');
    await expect(strip).toContainText('NEXT');
    await expect(strip).toContainText('NEXT CALL');
    await expect(strip).toContainText('BREAKPOINT · MATCHDAY 4');
    await page.close();
  }
});
