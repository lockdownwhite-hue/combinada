import { expect, test, type Page } from '@playwright/test';

async function select(page: Page, reel: string, outcome: string): Promise<void> {
  await page.getByTestId(`reel-${reel}`).locator(`[data-outcome="${outcome}"]`).click();
}

async function reachFirstShop(page: Page): Promise<void> {
  await select(page, 'result', 'DRAW');
  await select(page, 'goals', 'GOALS_2_3');
  await select(page, 'cards', 'CARDS_4_5');
  await page.getByRole('button', { name: 'Kick off' }).click();
  const bank = page.getByTestId('bank-decision');
  await expect(bank.or(page.getByTestId('play-settlement'))).toBeVisible();
  if (await bank.isVisible()) await bank.getByRole('button', { name: /^Bank now for/ }).click();
  await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
  await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click();
  await expect(page.getByTestId('shop')).toBeVisible();
}

test('first Random Run teaches probability context through persistent surfaces and optional Help', async ({ page }) => {
  await page.addInitScript(() => localStorage.clear());
  await page.goto('/?autorun=random&clock=instant&seed=COMPREHENSION-TIPS');
  await expect(page.getByTestId('context-help')).toHaveCount(0);
  await page.getByRole('button', { name: 'Help' }).click();
  const help = page.getByRole('complementary', { name: 'How to play' });
  await expect(help).toContainText('More tokens = more likely');
  await expect(help).toContainText('Fewer tokens = more Cash');
  await help.getByRole('button', { name: 'Close Help' }).click();
  const oneToken = page.getByTestId('reel-result').locator('.outcome-key').filter({ has: page.locator('[aria-label="1 of 6 tokens"]') }).first();
  if (await oneToken.count()) await oneToken.click();
  else await page.getByTestId('reel-result').locator('.outcome-key').last().click();
  await expect(page.getByTestId('current-plan')).toBeVisible();
});

test('center plan, side boards and Bank decision explain the current route', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/?autorun=safe&clock=instant&seed=COMPREHENSION-PLAN&blueprint=DRAW_ENGINE');
  await expect(page.getByTestId('current-plan')).toContainText('NO LINE YET');
  await select(page, 'result', 'DRAW');
  await select(page, 'goals', 'GOALS_2_3');
  await expect(page.getByTestId('current-plan')).toContainText('TENSE DRAW');
  await expect(page.getByTestId('current-plan')).toContainText('NEEDS 4–5 CARDS');
  await page.getByRole('button', { name: 'Look right at Parlay Lines' }).click();
  const tense = page.getByTestId('parlay-lines').locator('[data-line="TENSE_DRAW"]');
  await expect(tense).toContainText('2 OF 3');
  await expect(tense).toContainText('ONE PICK AWAY');
  await page.keyboard.press('KeyC');
  await select(page, 'cards', 'CARDS_4_5');
  await expect(page.getByTestId('current-plan')).toContainText('ACTIVE');
  await page.getByRole('button', { name: 'Kick off' }).click();
  const bank = page.getByTestId('bank-decision');
  await expect(bank).toBeVisible();
  await expect(bank).toContainText('TWO PREDICTIONS HIT');
  await expect(bank).toContainText('UNRESOLVED');
  await expect(bank).toContainText('CARDS: 4–5');
  await expect(bank).toContainText(/RISK \d+ TO WIN \d+/);
  await bank.getByRole('button', { name: /^Bank now for/ }).click();
  expect(errors).toEqual([]);
});

test('five-offer Shop uses one concrete focused explanation and protected budget', async ({ page }) => {
  await page.goto('/?autorun=safe&clock=instant&seed=COMPREHENSION-SHOP&blueprint=DRAW_ENGINE');
  await reachFirstShop(page);
  const shop = page.getByTestId('shop');
  await expect(shop.locator('.shop-charm')).toHaveCount(5);
  await shop.locator('.shop-charm').first().click();
  const inspect = shop.locator('.shop-inspect');
  await expect(inspect).toContainText('WHAT IT DOES');
  await expect(inspect).toContainText('WORKS WITH');
  await inspect.getByRole('button', { name: 'Details' }).click();
  await expect(page.getByRole('complementary', { name: /details/ })).toContainText('NEXT TRIGGER');
  await expect(page.getByRole('complementary', { name: /details/ })).toContainText('UPGRADE');
  await expect(shop).toContainText(/Cash \d+ − Target \d+ − Pulls \d+ = \d+ FREE/);
});

for (const viewport of [{ width: 1280, height: 720 }, { width: 1600, height: 900 }, { width: 1920, height: 1080 }]) {
  test(`comprehension surfaces fit ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/?autorun=safe&clock=instant&seed=COMPREHENSION-FIT&blueprint=DRAW_ENGINE');
    await select(page, 'result', 'DRAW'); await select(page, 'goals', 'GOALS_2_3');
    await expect(page.getByTestId('current-plan')).toBeInViewport();
    const overflow = await page.evaluate(() => ({ x: document.documentElement.scrollWidth - innerWidth, y: document.documentElement.scrollHeight - innerHeight }));
    expect(overflow.x).toBeLessThanOrEqual(1); expect(overflow.y).toBeLessThanOrEqual(1);
  });
}
