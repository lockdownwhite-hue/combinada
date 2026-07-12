import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const OUTPUT = resolve('reports/combinada-art-production');
const DRAW = ['DRAW', 'GOALS_2_3', 'CARDS_4_5'] as const;
const STORM = ['HOME', 'GOALS_4_PLUS', 'CARDS_6_PLUS'] as const;

test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => { await rm(OUTPUT, { recursive: true, force: true }); await mkdir(OUTPUT, { recursive: true }); });
const capture = (page: Page, name: string) => page.screenshot({ path: resolve(OUTPUT, name), animations: 'disabled' });
async function semantic(page: Page, name: string): Promise<void> { const button = page.getByRole('button', { name }); await button.focus(); await page.keyboard.press('Enter'); }

async function select(page: Page, picks: readonly string[]): Promise<void> {
  for (const [index, reel] of ['result', 'goals', 'cards'].entries()) await page.getByTestId(`reel-${reel}`).locator(`[data-outcome="${picks[index]}"]`).click();
}

async function chooseMax(page: Page): Promise<void> {
  for (const reel of ['result', 'goals', 'cards']) {
    const buttons = page.getByTestId(`reel-${reel}`).locator('.outcome-key'); let best: Locator = buttons.first(); let tokens = -1;
    for (let index = 0; index < await buttons.count(); index += 1) { const candidate = buttons.nth(index); const count = Number((await candidate.getAttribute('aria-label'))?.match(/: (\d) of 6/)?.[1] ?? 0); if (count > tokens) { best = candidate; tokens = count; } }
    await best.click();
  }
}

async function settle(page: Page, picks = DRAW, hold = false): Promise<void> {
  await select(page, picks); await page.getByRole('button', { name: 'Kick off' }).click();
  const bank = page.getByTestId('bank-decision'); await expect(bank.or(page.getByTestId('play-settlement'))).toBeVisible();
  if (await bank.isVisible()) await bank.getByRole('button', { name: hold ? /^Let it play for/ : /^Bank now for/ }).click();
}

async function enterShop(page: Page): Promise<void> {
  await settle(page); await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
  if (await page.getByTestId('matchday-decision').isVisible()) await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click();
  if (await page.getByTestId('target-payment').isVisible()) await page.getByTestId('target-payment').getByRole('button').click();
  await expect(page.getByTestId('shop')).toBeVisible();
}

async function advanceToFinal(page: Page): Promise<void> {
  let guard = 0;
  while (await page.locator('main').getAttribute('data-phase') !== 'final' && guard++ < 150) {
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'select') { await chooseMax(page); await page.getByRole('button', { name: 'Kick off' }).click(); }
    else if (phase === 'bank_decision') await page.getByRole('button', { name: /^Bank now for/ }).click();
    else if (phase === 'settled') await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
    else if (phase === 'matchday_decision') await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click();
    else if (phase === 'target') await page.getByRole('button', { name: /Pay \d+ Cash|Face collection/ }).click();
    else if (phase === 'shop') await page.getByRole('button', { name: 'Close Shop' }).click();
    else if (phase === 'bookie_call') await page.getByRole('button', { name: /Ignore Bookie Call|Decline call/ }).click();
  }
  expect(guard).toBeLessThan(150);
}

test('captures authored booth, boards, Reserve, Shop, Charm inspect and phone', async ({ page }) => {
  test.setTimeout(90_000); const errors: string[] = []; page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.setViewportSize({ width: 1600, height: 900 }); await page.goto('/'); await expect(page.getByRole('heading', { name: 'COMBINADA' })).toBeVisible(); await expect(page.getByTestId('three-cabinet').locator('canvas')).toBeVisible(); await capture(page, 'run-select.png');
  await page.goto('/?autorun=safe&clock=instant&seed=ART-ROOM&blueprint=DRAW_ENGINE'); await expect(page.getByTestId('fixture')).toBeVisible(); await capture(page, 'center.png');
  await semantic(page, 'Focus Market Values'); await capture(page, 'market-values.png');
  await semantic(page, 'Focus Parlay Lines'); await capture(page, 'parlay-lines.png');
  await semantic(page, 'Focus Reserve'); await capture(page, 'reserve.png');
  await page.keyboard.press('Escape'); await enterShop(page); await capture(page, 'shop.png');
  await page.getByTestId('shop').locator('.shop-charm').first().click(); await capture(page, 'charm-inspect.png');
  await page.getByRole('button', { name: 'Close Shop' }).click(); await expect(page.getByTestId('bookie-call')).toBeVisible(); await capture(page, 'phone.png');
  const diagnostics = await page.evaluate(() => window.__COMBINADA_DIAGNOSTICS__!); expect(diagnostics.calls).toBeLessThan(300); expect(diagnostics.triangles).toBeLessThan(250_000); expect(diagnostics.textures).toBeLessThan(40); expect(errors).toEqual([]);
});

test('captures Bank, Perfect Parlay and final receipt', async ({ page }) => {
  test.setTimeout(100_000); await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?autorun=safe&clock=instant&seed=ART-BANK&blueprint=DRAW_ENGINE'); await select(page, DRAW); await page.getByRole('button', { name: 'Kick off' }).click(); await expect(page.getByTestId('bank-decision')).toBeVisible(); await capture(page, 'bank-decision.png');
  await page.goto('/?autorun=safe&clock=instant&seed=ART-PERFECT&blueprint=CARD_STORM'); await settle(page, STORM, true); await expect(page.getByTestId('play-settlement')).toBeVisible(); await capture(page, 'perfect-parlay.png');
  await page.goto('/?autorun=random&clock=instant&seed=ART-RESULT'); await advanceToFinal(page); await expect(page.getByTestId('run-final')).toBeVisible(); await capture(page, 'result.png');
});

test('captures the physical fusion press', async ({ page }) => {
  test.setTimeout(120_000); await page.setViewportSize({ width: 1600, height: 900 }); await page.goto('/?autorun=safe&clock=instant&seed=ART-FUSION&blueprint=DRAW_ENGINE');
  await enterShop(page);
  for (const name of ['Draw Magnet', 'Double Vision']) { await page.getByTestId('shop').locator('.shop-charm', { hasText: name }).click(); await page.locator('.shop-inspect__buy').click(); }
  await page.getByRole('button', { name: 'Close Shop' }).click(); await page.getByRole('button', { name: 'Ignore Bookie Call' }).click();
  for (let day = 0; day < 2; day += 1) { await enterShop(page); await page.getByRole('button', { name: 'Close Shop' }).click(); await page.getByRole('button', { name: 'Ignore Bookie Call' }).click(); }
  await enterShop(page); const preview = page.locator('.fusion-preview'); await expect(preview).toContainText('Mirror Magnet'); await capture(page, 'fusion.png');
});
