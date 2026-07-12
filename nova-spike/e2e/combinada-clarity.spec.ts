import { expect, test, type Locator, type Page } from '@playwright/test';

async function open(page: Page, mode: 'random' | 'safe', seed: string, blueprint = 'DRAW_ENGINE'): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/?autorun=${mode}&clock=instant&seed=${seed}&blueprint=${blueprint}`);
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'select');
}

async function chooseMost(page: Page): Promise<void> {
  for (const id of ['result', 'goals', 'cards']) {
    const buttons = page.getByTestId(`reel-${id}`).locator('button.outcome-key');
    let chosen: Locator = buttons.first();
    let maximum = -1;
    for (let index = 0; index < await buttons.count(); index += 1) {
      const button = buttons.nth(index);
      const tokens = Number((await button.getAttribute('aria-label'))?.match(/: (\d) of 6/)?.[1] ?? 0);
      if (tokens > maximum) { maximum = tokens; chosen = button; }
    }
    await chosen.click();
  }
}

async function reachShop(page: Page): Promise<void> {
  let guard = 0;
  while (await page.locator('main').getAttribute('data-phase') !== 'shop' && guard++ < 30) {
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'select') { await chooseMost(page); await page.getByRole('button', { name: 'Kick off' }).click(); }
    else if (phase === 'bank_decision') await page.getByRole('button', { name: /^Bank now for/ }).click();
    else if (phase === 'settled') await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
    else if (phase === 'matchday_decision') await page.getByRole('button', { name: /^KEEP PLAYING/ }).click();
    else if (phase === 'target') await page.getByRole('button', { name: /Pay \d+ Cash|Face collection/ }).click();
  }
  expect(guard).toBeLessThan(30);
  await expect(page.getByTestId('shop')).toBeVisible();
}

test('starter Charms become an inspectable Safe build and announce synergy', async ({ page }) => {
  await open(page, 'safe', 'CLARITY-SAFE');
  await reachShop(page);
  await expect(page.getByTestId('shop')).not.toContainText('Service bay');
  await expect(page.getByTestId('shop')).not.toContainText('Debt Delay');
  const sockets = page.getByTestId('shop').locator('.shop-charm');
  await sockets.nth(0).click(); await page.locator('.shop-inspect__buy').click();
  await sockets.nth(0).click(); await page.locator('.shop-inspect__buy').click();
  await expect(page.getByTestId('safe-cheat')).toHaveAttribute('data-build-state', 'scaler-online');
  await expect(page.getByTestId('build-identity')).toContainText('SYNERGY ONLINE');
  await expect(page.getByTestId('safe-cheat')).toContainText('NEXT ·');
  const equipped = page.getByTestId('charm-rack').locator('button');
  for (let index = 0; index < await equipped.count(); index += 1) {
    await equipped.nth(index).click();
    const inspector = page.getByTestId('charm-inspector');
    await expect(inspector).toContainText('Current state');
    await expect(inspector).toContainText('Next trigger');
    await inspector.getByRole('button', { name: 'Details', exact: true }).click();
    await expect(inspector).toContainText('Upgrade');
    await page.getByRole('button', { name: 'Close Charm details' }).click();
  }
});

test('one-token selection advertises and awards the Longshot Hit Ticket', async ({ page }) => {
  await open(page, 'random', 'LONG-1');
  const result = page.getByTestId('reel-result');
  await result.locator('button[data-outcome="AWAY"]').click();
  for (const id of ['goals', 'cards']) await page.getByTestId(`reel-${id}`).locator('button.outcome-key').first().click();
  await expect(page.getByTestId('ticket')).toContainText('Possible Tickets+1');
  await page.getByRole('button', { name: 'Kick off' }).click();
  await expect(page.getByText('Longshot Hit', { exact: true }).first()).toBeVisible();
  await expect(page.locator('.currency-drums')).toContainText('Tickets1');
});

test('target impact distinguishes the payout from total Cash after a hit', async ({ page }) => {
  await open(page, 'safe', 'CLARITY-TARGET');
  await chooseMost(page);
  const ticket = page.getByTestId('ticket');
  await expect(ticket).toContainText('Perfect Parlay');
  await expect(ticket).toContainText('Cash after hit:');
  await expect(ticket).not.toContainText('Perfect:');
});

for (const action of ['Accept offer', 'Decline call'] as const) {
  test(`Bookie Call is separate from the Charm Shop and can ${action.toLowerCase()}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
    await open(page, 'random', 'BOOK-0');
    await reachShop(page);
    await expect(page.getByTestId('shop')).not.toContainText('Debt Delay');
    await page.getByRole('button', { name: 'Close Shop' }).click();
    await expect(page.locator('main')).toHaveAttribute('data-phase', 'bookie_call');
    await expect(page.getByTestId('bookie-call')).toContainText('BOOKIE CALL');
    await page.getByRole('button', { name: 'ANSWER' }).click();
    await page.getByRole('button', { name: action }).click();
    await expect(page.locator('main')).toHaveAttribute('data-phase', 'select');
    expect(errors).toEqual([]);
  });
}
