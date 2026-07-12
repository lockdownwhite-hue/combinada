import { expect, test, type Locator, type Page } from '@playwright/test';

async function chooseTicket(page: Page): Promise<void> {
  for (const reel of ['result', 'goals', 'cards']) {
    const choices = page.getByTestId(`reel-${reel}`).locator('.outcome-key');
    let choice: Locator = choices.first(); let most = -1;
    for (let index = 0; index < await choices.count(); index += 1) {
      const candidate = choices.nth(index);
      const tokens = Number((await candidate.getAttribute('aria-label'))?.match(/: (\d) of 6/)?.[1] ?? 0);
      if (tokens > most) { choice = candidate; most = tokens; }
    }
    await choice.click();
  }
}

async function open(page: Page, clock: 'instant' | 'normal' | 'test-hold' = 'instant'): Promise<void> {
  await page.goto(`/?mode=base&autorun=safe&blueprint=HOLD_FORTRESS&seed=COM-PRODUCTION&clock=${clock}`);
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'select', { timeout: 10_000 });
  await chooseTicket(page);
}

test('3D KICK OFF button and semantic mirror emit one identical locked-pull command', async ({ browser }) => {
  test.setTimeout(75_000);
  const semantic = await browser.newPage();
  await open(semantic, 'test-hold');
  await semantic.getByRole('button', { name: 'Kick off' }).click();
  await expect(semantic.getByTestId('live-broadcast')).toBeVisible({ timeout: 15_000 });
  const semanticCash = await semantic.locator('.currency-drums dd').first().getAttribute('title');
  await semantic.close();

  const physical = await browser.newPage();
  await open(physical, 'test-hold');
  const kickoff = await physical.evaluate(() => window.__COMBINADA_DIAGNOSTICS__?.kickoffScreen);
  expect(kickoff).toBeTruthy();
  await physical.mouse.click(kickoff![0], kickoff![1]);
  await expect(physical.getByTestId('live-broadcast')).toBeVisible({ timeout: 15_000 });
  const physicalCash = await physical.locator('.currency-drums dd').first().getAttribute('title');
  expect(physicalCash).toBe(semanticCash);
  expect((await physical.evaluate(() => window.__COMBINADA_DIAGNOSTICS__))?.kickoffDispatches).toBe(1);
  await physical.mouse.click(kickoff![0], kickoff![1]);
  expect((await physical.evaluate(() => window.__COMBINADA_DIAGNOSTICS__))?.kickoffDispatches).toBe(1);
  await physical.close();
});

test('reduced motion and reveal skip complete with the same ledger result', async ({ browser }) => {
  test.setTimeout(60_000);
  const settle = async (skip: boolean): Promise<string> => {
    const page = await browser.newPage();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page, skip ? 'test-hold' : 'instant');
    await page.getByRole('button', { name: 'Kick off' }).click();
    const decision = page.getByTestId('bank-decision');
    await expect(decision.or(page.getByTestId('play-settlement'))).toBeVisible({ timeout: 8_000 });
    if (await decision.isVisible()) {
      await decision.getByRole('button', { name: /^Let it play for/ }).click();
      if (skip) {
        const skipButton = page.getByRole('button', { name: 'Skip reveal' });
        await expect(skipButton).toBeVisible({ timeout: 2_000 });
        await skipButton.click();
      }
    }
    await expect(page.getByTestId('play-settlement')).toBeVisible({ timeout: 8_000 });
    const result = (await page.getByTestId('play-settlement').innerText()).replace(/\s+/g, ' ');
    await page.close(); return result;
  };
  expect(await settle(true)).toBe(await settle(false));
});
