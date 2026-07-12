import { expect, test, type Page } from '@playwright/test';
import { mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const OUTPUT = resolve('reports/combinada-visual-foundation');
const PICKS = ['DRAW', 'GOALS_2_3', 'CARDS_4_5'] as const;

test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => { await rm(OUTPUT, { recursive: true, force: true }); await mkdir(OUTPUT, { recursive: true }); });

async function capture(page: Page, name: string): Promise<void> { await page.screenshot({ path: resolve(OUTPUT, name), animations: 'disabled' }); }

async function selectTicket(page: Page): Promise<void> {
  for (const [index, reel] of ['result', 'goals', 'cards'].entries()) await page.getByTestId(`reel-${reel}`).locator(`[data-outcome="${PICKS[index]}"]`).click();
}

async function enterShop(page: Page): Promise<void> {
  await selectTicket(page); await page.getByRole('button', { name: 'Kick off' }).click();
  const bank = page.getByTestId('bank-decision'); await expect(bank.or(page.getByTestId('play-settlement'))).toBeVisible();
  if (await bank.isVisible()) await bank.getByRole('button', { name: /^Bank now for/ }).click();
  await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
  await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click(); await expect(page.getByTestId('shop')).toBeVisible();
}

async function clickPhysical(page: Page, intent: string): Promise<void> {
  await page.waitForFunction(() => Boolean(window.__COMBINADA_DIAGNOSTICS__?.hotspots));
  const point = await page.evaluate((key) => window.__COMBINADA_DIAGNOSTICS__?.hotspots[key as keyof typeof window.__COMBINADA_DIAGNOSTICS__['hotspots']], intent);
  expect(point).toBeTruthy(); const box = await page.getByTestId('three-cabinet').boundingBox(); expect(box).toBeTruthy();
  await page.mouse.move(box!.x + point![0], box!.y + point![1]); await page.mouse.click(box!.x + point![0], box!.y + point![1]);
}

async function useSemanticMirror(page: Page, name: string): Promise<void> { const control = page.getByRole('button', { name }); await control.focus(); await page.keyboard.press('Enter'); }

test('physical raycast hotspots focus the booth and Escape returns to center', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?autorun=safe&clock=instant&seed=VISUAL-HOTSPOTS&blueprint=DRAW_ENGINE');
  await page.waitForFunction(() => Boolean(window.__COMBINADA_DIAGNOSTICS__?.hotspots));
  const hotspotKeys = await page.evaluate(() => Object.keys(window.__COMBINADA_DIAGNOSTICS__!.hotspots));
  expect(hotspotKeys).toEqual(expect.arrayContaining(['MARKET_VALUES', 'PARLAY_LINES', 'CHARM_RACK', 'SHOP_DRAWER', 'RESERVE', 'PHONE', 'FIXTURE', 'CENTER_CONSOLE', 'KICK_OFF', 'BANK_NOW', 'LET_IT_PLAY', 'TICKET', 'TARGET', 'CHARM_0', 'SHOP_OFFER_0']));
  const fixturePoint = await page.evaluate(() => window.__COMBINADA_DIAGNOSTICS__!.hotspots.FIXTURE);
  const cabinet = await page.getByTestId('three-cabinet').boundingBox();
  await page.mouse.move(cabinet!.x + fixturePoint![0], cabinet!.y + fixturePoint![1]);
  await expect(page.locator('.physical-hover-label')).toContainText('Current fixture');
  await page.mouse.click(cabinet!.x + fixturePoint![0], cabinet!.y + fixturePoint![1]);
  await expect(page.locator('main')).toHaveAttribute('data-camera', 'center');
  await clickPhysical(page, 'MARKET_VALUES');
  await expect(page.locator('main')).toHaveAttribute('data-camera', 'left');
  await expect(page.getByTestId('market-values')).toHaveClass(/focused/);
  await page.keyboard.press('Escape'); await expect(page.locator('main')).toHaveAttribute('data-camera', 'center');
  await useSemanticMirror(page, 'Focus Reserve'); await expect(page.locator('main')).toHaveAttribute('data-camera', 'reserve');
  await page.keyboard.press('Escape'); await useSemanticMirror(page, 'Focus Charm rack'); await expect(page.locator('main')).toHaveAttribute('data-camera', 'rack');
});

test('captures the coherent physical booth and every focused system', async ({ page }) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'COMBINADA' })).toBeVisible(); await expect(page.getByTestId('three-cabinet').locator('canvas')).toBeVisible(); await capture(page, 'run-select.png');
  await page.goto('/?autorun=safe&clock=instant&seed=VISUAL-FOUNDATION&blueprint=DRAW_ENGINE');
  await page.waitForFunction(() => Boolean(window.__COMBINADA_DIAGNOSTICS__));
  await capture(page, 'center.png');
  const centerDiagnostics = await page.evaluate(() => window.__COMBINADA_DIAGNOSTICS__!);
  await useSemanticMirror(page, 'Focus Market Values'); await capture(page, 'market-values-focus.png');
  await page.keyboard.press('Escape'); await useSemanticMirror(page, 'Focus Parlay Lines'); await capture(page, 'parlay-lines-focus.png');
  await page.keyboard.press('Escape'); await useSemanticMirror(page, 'Focus Reserve'); await capture(page, 'reserve-focus.png');
  await page.keyboard.press('Escape'); await useSemanticMirror(page, 'Focus Charm rack'); await capture(page, 'charm-rack-focus.png');
  await page.keyboard.press('Escape'); await enterShop(page); await capture(page, 'shop-focus.png');
  await page.getByRole('button', { name: 'Close Shop' }).click(); await expect(page.getByTestId('bookie-call')).toBeVisible(); await capture(page, 'phone-focus.png');
  await page.goto('/?autorun=safe&clock=instant&seed=VISUAL-BANK&blueprint=DRAW_ENGINE'); await selectTicket(page); await page.getByRole('button', { name: 'Kick off' }).click(); await expect(page.getByTestId('bank-decision')).toBeVisible(); await capture(page, 'bank-decision.png');
  expect(centerDiagnostics.calls).toBeLessThan(300); expect(centerDiagnostics.triangles).toBeLessThan(250_000); expect(centerDiagnostics.shadowLights).toBe(1); expect(centerDiagnostics.bufferWidth).toBeLessThanOrEqual(640); expect(centerDiagnostics.bufferHeight).toBeLessThanOrEqual(360);
  console.log(`Visual foundation profile: ${centerDiagnostics.calls} calls, ${centerDiagnostics.triangles} triangles, ${centerDiagnostics.textures} textures, ${centerDiagnostics.bufferWidth}x${centerDiagnostics.bufferHeight}`);
});

for (const viewport of [{ width: 1280, height: 720 }, { width: 1600, height: 900 }, { width: 1920, height: 1080 }]) {
  test(`keeps physical focus and semantic mirrors inside ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport); await page.goto('/?autorun=safe&clock=instant&seed=VISUAL-FIT&blueprint=HOLD_FORTRESS');
    for (const label of ['Focus Market Values', 'Focus Parlay Lines', 'Focus Reserve', 'Focus Charm rack']) {
      await useSemanticMirror(page, label);
      const fit = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, cw: document.documentElement.clientWidth, ch: document.documentElement.clientHeight }));
      expect(fit.sw).toBeLessThanOrEqual(fit.cw); expect(fit.sh).toBeLessThanOrEqual(fit.ch); await page.keyboard.press('Escape');
    }
  });
}
