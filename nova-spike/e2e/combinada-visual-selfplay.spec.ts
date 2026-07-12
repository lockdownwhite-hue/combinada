import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const OUTPUT = resolve('reports/combinada-football-overhaul');

async function chooseMax(page: Page): Promise<void> {
  for (const id of ['result', 'goals', 'cards']) {
    const buttons = page.getByTestId(`reel-${id}`).locator('button.outcome-key');
    let best: Locator = buttons.first(); let bestTokens = -1;
    for (let index = 0; index < await buttons.count(); index += 1) {
      const candidate = buttons.nth(index);
      const tokens = Number((await candidate.getAttribute('aria-label'))?.match(/: (\d) of 6/)?.[1] ?? 0);
      if (tokens > bestTokens) { best = candidate; bestTokens = tokens; }
    }
    await best.click();
  }
}

async function advanceToShop(page: Page): Promise<void> {
  let guard = 0;
  while (await page.locator('main').getAttribute('data-phase') !== 'shop' && guard++ < 30) {
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'select') { await chooseMax(page); await page.getByRole('button', { name: 'Kick off' }).click(); }
    else if (phase === 'reveal') await expect(page.locator('main')).not.toHaveAttribute('data-phase', 'reveal');
    else if (phase === 'bank_decision') await page.getByRole('button', { name: /^Bank now for/ }).click();
    else if (phase === 'settled') await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
    else if (phase === 'target') await page.getByRole('button', { name: /Pay \d+ Cash|Face collection/ }).click();
  }
  expect(guard).toBeLessThan(30);
}

async function advanceToFinal(page: Page): Promise<void> {
  let guard = 0;
  while (await page.locator('main').getAttribute('data-phase') !== 'final' && guard++ < 120) {
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'select') { await chooseMax(page); await page.getByRole('button', { name: 'Kick off' }).click(); }
    else if (phase === 'reveal') await expect(page.locator('main')).not.toHaveAttribute('data-phase', 'reveal');
    else if (phase === 'bank_decision') await page.getByRole('button', { name: /Let it play for/ }).click();
    else if (phase === 'settled') await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
    else if (phase === 'target') await page.getByRole('button', { name: /Pay \d+ Cash|Face collection/ }).click();
    else if (phase === 'shop') await page.getByRole('button', { name: 'Close Shop' }).click();
    else if (phase === 'bookie_call') await page.getByRole('button', { name: 'Decline call' }).click();
  }
  expect(guard).toBeLessThan(120);
}

test('captures the compact football-first visual QA route', async ({ page }) => {
  test.setTimeout(180_000);
  await rm(OUTPUT, { recursive: true, force: true });
  await mkdir(OUTPUT, { recursive: true });
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1600, height: 900 });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'COMBINADA' })).toBeVisible();
  await page.screenshot({ path: resolve(OUTPUT, 'run-select.png') });

  await page.goto('/?autorun=safe&clock=normal&seed=COM-FOOTBALL-QA&blueprint=DRAW_ENGINE');
  await expect(page.getByTestId('fixture')).toContainText('Hull City');
  await page.screenshot({ path: resolve(OUTPUT, 'selection.png') });
  await chooseMax(page);
  const kickoff = await page.evaluate(() => window.__COMBINADA_DIAGNOSTICS__?.kickoffScreen);
  if (!kickoff) throw new Error('KICK OFF diagnostics unavailable.');
  await page.mouse.move(kickoff[0], kickoff[1]);
  await page.mouse.down();
  await page.screenshot({ path: resolve(OUTPUT, 'kickoff.png') });
  await page.mouse.up();
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'reveal');
  await expect(page.getByTestId('live-broadcast')).toBeVisible();
  await page.screenshot({ path: resolve(OUTPUT, 'live.png') });

  await page.goto('/?autorun=safe&clock=instant&seed=COM-FOOTBALL-QA&blueprint=DRAW_ENGINE');
  await advanceToShop(page);
  await page.screenshot({ path: resolve(OUTPUT, 'charm-shop.png') });
  await advanceToFinal(page);
  await page.screenshot({ path: resolve(OUTPUT, 'run-result.png') });

  await page.goto('/?autorun=random&clock=instant&seed=BOOK-0');
  await advanceToShop(page);
  await page.getByRole('button', { name: 'Close Shop' }).click();
  await expect(page.getByTestId('bookie-call')).toBeVisible();
  await page.screenshot({ path: resolve(OUTPUT, 'bookie-call.png') });

  expect(errors).toEqual([]);
});
