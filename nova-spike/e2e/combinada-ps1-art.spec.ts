import { expect, test, type Page } from '@playwright/test';
import { mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const OUTPUT = resolve('reports/combinada-ps1-final');
const PICKS = {
  DRAW_ENGINE: ['DRAW', 'GOALS_2_3', 'CARDS_4_5'],
  CARD_STORM: ['HOME', 'GOALS_4_PLUS', 'CARDS_6_PLUS'],
} as const;

test.describe.configure({ mode: 'serial' });
test.beforeAll(async () => {
  await rm(OUTPUT, { recursive: true, force: true });
  await mkdir(OUTPUT, { recursive: true });
});

async function capture(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: resolve(OUTPUT, name), animations: 'disabled' });
}

async function selectScript(page: Page, blueprint: keyof typeof PICKS): Promise<void> {
  for (const [index, reel] of ['result', 'goals', 'cards'].entries()) {
    await page.getByTestId(`reel-${reel}`).locator(`[data-outcome="${PICKS[blueprint][index]}"]`).click();
  }
}

async function settle(page: Page, blueprint: keyof typeof PICKS, hold = false): Promise<void> {
  await selectScript(page, blueprint);
  await page.getByRole('button', { name: 'Kick off' }).click();
  const bank = page.getByTestId('bank-decision');
  await expect(bank.or(page.getByTestId('play-settlement'))).toBeVisible({ timeout: 8_000 });
  if (await bank.isVisible()) {
    await bank.getByRole('button', { name: hold ? /^Let it play for/ : /^Bank now for/ }).click();
  }
  await expect(page.getByTestId('play-settlement')).toBeVisible({ timeout: 8_000 });
}

async function enterShop(page: Page, blueprint: keyof typeof PICKS): Promise<void> {
  await settle(page, blueprint);
  await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
  await expect(page.getByTestId('matchday-decision')).toBeVisible();
  await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click();
  await expect(page.getByTestId('shop')).toBeVisible();
}

async function buy(page: Page, name: string): Promise<void> {
  const offer = page.getByTestId('shop').locator('.shop-charm', { hasText: name });
  await offer.click();
  await page.locator('.shop-inspect__buy').click();
}

async function leaveShop(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Close Shop' }).click();
  if (await page.locator('main').getAttribute('data-phase') === 'bookie_call') {
    await page.getByRole('button', { name: 'Ignore Bookie Call' }).click();
  }
}

async function buySafeOffers(page: Page): Promise<void> {
  const shop = page.getByTestId('shop');
  const expansion = shop.locator('.rack-offer:enabled');
  if (await expansion.count()) await expansion.click();
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const offer = shop.locator('.shop-charm').first();
    if (!await offer.count()) break;
    await offer.click();
    const buyButton = shop.locator('.shop-inspect__buy:enabled');
    if (!await buyButton.count()) break;
    await buyButton.click();
    const replacement = page.getByRole('dialog', { name: 'Choose a Charm to replace' });
    if (await replacement.isVisible()) await replacement.locator('button').first().click();
  }
  await leaveShop(page);
}

test('captures the authored room, physical boards, Reserve, Shop and phone', async ({ page }) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'COMBINADA' })).toBeVisible();
  await capture(page, 'run-select.png');

  await page.goto('/?autorun=safe&clock=instant&seed=PS1-ROOM&blueprint=DRAW_ENGINE');
  await expect(page.getByTestId('fixture')).toBeVisible();
  await capture(page, 'center.png');
  const canvas = page.getByTestId('three-cabinet').locator('canvas');
  await expect(canvas).toBeVisible();
  expect(Number(await canvas.getAttribute('width'))).toBeLessThanOrEqual(640);
  expect(Number(await canvas.getAttribute('height'))).toBeLessThanOrEqual(360);
  await page.waitForFunction(() => Boolean(window.__COMBINADA_DIAGNOSTICS__));
  const diagnostics = await page.evaluate(() => window.__COMBINADA_DIAGNOSTICS__!);
  expect(diagnostics.calls).toBeLessThan(300);
  expect(diagnostics.triangles).toBeLessThan(250_000);
  expect(diagnostics.shadowLights).toBe(1);
  expect(diagnostics.postPasses).toBeLessThanOrEqual(2);
  expect(diagnostics.reservePhysical).toBe(true);
  expect(diagnostics.phonePhysical).toBe(true);
  console.log(`PS1 profile: ${diagnostics.calls} calls, ${diagnostics.triangles} triangles, ${diagnostics.textures} textures, ${diagnostics.bufferWidth}x${diagnostics.bufferHeight} buffer`);

  await page.getByRole('button', { name: 'Look left at Market Values' }).click();
  await expect(page.getByTestId('market-values')).toHaveClass(/focused/);
  await capture(page, 'market-values.png');
  const reserveFocus = page.getByRole('button', { name: 'Focus Reserve' }); await reserveFocus.focus(); await page.keyboard.press('Enter');
  await expect(page.locator('main')).toHaveAttribute('data-camera', 'reserve');
  await page.getByRole('button', { name: 'Deposit 5' }).click();
  await expect(page.getByTestId('reserve-atm')).toContainText('5 Cash');
  await capture(page, 'reserve.png');

  await page.keyboard.press('KeyD');
  await page.keyboard.press('KeyD');
  await expect(page.getByTestId('parlay-lines')).toHaveClass(/focused/);
  await capture(page, 'parlay-lines.png');
  await page.keyboard.press('KeyC');

  await enterShop(page, 'DRAW_ENGINE');
  await capture(page, 'charm-shop.png');
  await page.getByRole('button', { name: 'Close Shop' }).click();
  await expect(page.getByTestId('bookie-call')).toBeVisible();
  await capture(page, 'phone-call.png');
  await page.getByRole('button', { name: 'Ignore Bookie Call' }).click();

  await page.goto('/?autorun=safe&clock=instant&seed=PS1-AUDIO&blueprint=DRAW_ENGINE&audioDebug=1');
  const audio = page.getByTestId('audio-debug');
  await expect(audio).toContainText('OSC 0');
  await expect(audio).toContainText('LOOP 0');
  expect(errors).toEqual([]);
});

test('captures highlight, Perfect Parlay and Matchday close impact', async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?autorun=safe&seed=PS1-HIGHLIGHT&blueprint=CARD_STORM');
  await page.getByRole('button', { name: 'Speed x4' }).click();
  await selectScript(page, 'CARD_STORM');
  await page.getByRole('button', { name: 'Kick off' }).click();
  await expect(page.getByTestId('live-broadcast')).toBeVisible();
  await capture(page, 'highlight.png');
  const bank = page.getByTestId('bank-decision');
  await expect(bank.or(page.getByTestId('play-settlement'))).toBeVisible({ timeout: 8_000 });
  if (await bank.isVisible()) await bank.getByRole('button', { name: /^Let it play for/ }).click();
  await expect(page.getByTestId('play-settlement')).toBeVisible({ timeout: 8_000 });
  const settlementBox = await page.getByTestId('play-settlement').boundingBox();
  expect(settlementBox!.width).toBeLessThanOrEqual(800);
  await capture(page, 'perfect-parlay.png');
  await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
  await expect(page.getByTestId('matchday-decision')).toBeVisible();
  await capture(page, 'matchday-close.png');
});

test('captures physical Fusion and the ordered broken Safe engine', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?autorun=safe&clock=instant&seed=PS1-FUSION&blueprint=DRAW_ENGINE');
  await enterShop(page, 'DRAW_ENGINE');
  await buy(page, 'Draw Magnet');
  await buy(page, 'Double Vision');
  await leaveShop(page);
  await enterShop(page, 'DRAW_ENGINE');
  await leaveShop(page);
  await enterShop(page, 'DRAW_ENGINE');
  const preview = page.locator('.fusion-preview');
  await expect(preview).toContainText('CREATES · Mirror Magnet');
  const press = preview.locator('.fusion-press');
  await expect(press).toBeVisible();
  await press.click();
  await expect(page.getByTestId('charm-rack')).toContainText('Mirror Magnet');
  await capture(page, 'fusion.png');

  await page.goto('/?autorun=safe&clock=instant&seed=PS1-BROKEN&blueprint=DRAW_ENGINE');
  let guard = 0;
  while (await page.getByTestId('safe-cheat').getAttribute('data-build-state') !== 'broken' && guard++ < 100) {
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'select') await settle(page, 'DRAW_ENGINE', true);
    else if (phase === 'settled') await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
    else if (phase === 'matchday_decision') await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click();
    else if (phase === 'target') await page.getByRole('button', { name: /Pay \d+ Cash|Face collection/ }).click();
    else if (phase === 'shop') await buySafeOffers(page);
    else if (phase === 'bookie_call') await page.getByRole('button', { name: 'Ignore Bookie Call' }).click();
  }
  expect(guard).toBeLessThan(100);
  await expect(page.getByTestId('safe-cheat')).toHaveAttribute('data-build-state', 'broken');
  await capture(page, 'safe-run-broken.png');
});

for (const viewport of [{ width: 1280, height: 720 }, { width: 1600, height: 900 }, { width: 1920, height: 1080 }]) {
  test(`keeps the physical composition inside ${viewport.width}x${viewport.height}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('/?autorun=safe&clock=instant&seed=PS1-FIT&blueprint=HOLD_FORTRESS');
    await expect(page.getByTestId('fixture')).toBeVisible();
    const fit = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      sh: document.documentElement.scrollHeight,
      cw: document.documentElement.clientWidth,
      ch: document.documentElement.clientHeight,
    }));
    expect(fit.sw).toBeLessThanOrEqual(fit.cw);
    expect(fit.sh).toBeLessThanOrEqual(fit.ch);
    await page.getByRole('button', { name: 'Look left at Market Values' }).click();
    await expect(page.getByTestId('market-values')).toBeInViewport();
    await page.keyboard.press('KeyD'); await page.keyboard.press('KeyD');
    await expect(page.getByTestId('parlay-lines')).toBeInViewport();
  });
}
