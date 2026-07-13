import { expect, test, type Locator, type Page } from '@playwright/test';

async function click(page: Page, locator: Locator): Promise<void> {
  await expect(locator).toBeVisible(); await expect(locator).toBeEnabled();
  const box = await locator.boundingBox(); expect(box).not.toBeNull();
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
}

test('Unique v0.2 first Play and first upgrade expose the Fun Engine', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/?mode=unique&clock=instant&seed=V02-FUN-SMOKE');
  await click(page, page.getByRole('button', { name: /NEW SEASON/ }));
  await expect(page.locator('.matchday-progress')).toContainText('1 · 2 · 3 · 4 · 5 · FINAL');
  await expect(page.locator('.league-board thead th')).toHaveCount(4);
  await expect(page.locator('.fixture-cartridge')).toHaveCount(3);
  await expect(page.locator('.fixture-bonus-preview')).toHaveCount(3);
  await click(page, page.locator('.fixture-cartridge').first());
  await expect(page.locator('.prediction-console button')).toHaveCount(9);
  await expect(page.locator('.prediction-console')).not.toContainText('PIPS = CHANCE');
  await expect(page.locator('.prediction-console')).not.toContainText('PUBLIC = PAYOUT ONLY');
  await expect(page.locator('.ticket-multiplier')).toContainText('×1');
  const recipe = await page.locator('.ticket-bonus p strong').allInnerTexts();
  const fields = page.locator('.prediction-console fieldset');
  for (let index = 0; index < 3; index += 1) await click(page, fields.nth(index).getByRole('button', { name: new RegExp(`^${recipe[index]!.replace('+', '\\+')}`) }));
  await expect(page.locator('.ticket-bonus')).toContainText('FIXTURE BONUS READY');

  await page.goto('/?mode=unique&clock=instant&seed=V02-UPGRADE-SMOKE');
  await click(page, page.getByRole('button', { name: /BUILD LAB/ }));
  await click(page, page.getByRole('button', { name: /LOAD BUILD/ }));
  await click(page, page.locator('.fixture-cartridge').first());
  for (const field of await fields.all()) await click(page, field.getByRole('button').first());
  await click(page, page.getByRole('button', { name: /KICK OFF/ }));
  await expect.poll(() => page.locator('main').getAttribute('data-phase')).toMatch(/BANK_DECISION|SETTLED/);
  if ((await page.locator('main').getAttribute('data-phase')) === 'BANK_DECISION') await click(page, page.getByRole('button', { name: /BANK/ }));
  await expect(page.getByRole('button', { name: 'CONTINUE' })).toBeVisible();
  await click(page, page.getByRole('button', { name: 'CONTINUE' }));
  await click(page, page.getByRole('button', { name: /CLOSE MATCHDAY/ }));
  await click(page, page.getByRole('button', { name: 'OPEN PRINT SHOP' }));
  const duplicate = page.locator('.stamp-bays button').filter({ hasText: 'Home Bias' });
  await expect(duplicate).toContainText('UPGRADE AVAILABLE');
  await click(page, duplicate);
  await expect(page.getByRole('button', { name: 'UPGRADE LV1 → LV2' })).toBeVisible();
  await click(page, page.getByRole('button', { name: 'UPGRADE LV1 → LV2' }));
  await expect(page.getByRole('button', { name: /RESULT Home Bias LEVEL 2/ })).toBeVisible();
});
