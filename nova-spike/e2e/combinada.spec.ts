import { expect, test, type Locator, type Page } from '@playwright/test';

type Decision = 'bank' | 'hold';

function captureErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function openRun(page: Page, options: { mode?: 'random' | 'safe'; seed?: string; blueprint?: string } = {}): Promise<void> {
  const mode = options.mode ?? 'safe';
  const seed = options.seed ?? 'COM-E2E-SAFE';
  const blueprint = options.blueprint ? `&blueprint=${options.blueprint}` : '';
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/?mode=base&autorun=${mode}&clock=instant&seed=${encodeURIComponent(seed)}${blueprint}`);
  await expect(page).toHaveTitle('COMBINADA');
  await expect(page.getByTestId('three-cabinet')).toBeVisible();
}

async function chooseMaxTokens(page: Page): Promise<void> {
  for (const id of ['result', 'goals', 'cards']) {
    const reel = page.getByTestId(`reel-${id}`);
    const buttons = reel.locator('button.outcome-key');
    const count = await buttons.count();
    let best: Locator = buttons.first();
    let bestTokens = -1;
    for (let index = 0; index < count; index += 1) {
      const button = buttons.nth(index);
      const label = await button.getAttribute('aria-label');
      const tokens = Number(label?.match(/: (\d) of 6/)?.[1] ?? 0);
      if (tokens > bestTokens) { best = button; bestTokens = tokens; }
    }
    await best.click();
    await expect(best).toHaveAttribute('aria-pressed', 'true');
  }
  await expect(page.getByRole('button', { name: 'Kick off' })).toBeEnabled();
}

async function pullAndSettle(page: Page, decision: Decision): Promise<number> {
  await page.getByRole('button', { name: 'Kick off' }).click();
  const bank = page.getByTestId('bank-decision');
  const settlement = page.getByTestId('play-settlement');
  await expect(bank.or(settlement)).toBeVisible();
  if (await bank.isVisible()) {
    if (decision === 'bank') await bank.getByRole('button', { name: /^Bank now for/ }).click();
    else await bank.getByRole('button', { name: /^Let it play for/ }).click();
  }
  await expect(settlement).toBeVisible();
  const text = await settlement.getByRole('heading', { level: 2 }).innerText();
  return Number(text.replace(/[^0-9]/g, ''));
}

async function playMatchday(page: Page, decision: Decision): Promise<void> {
  let guard = 0;
  while (guard < 20) {
    guard += 1;
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'select') {
      await chooseMaxTokens(page);
      await pullAndSettle(page, decision);
    } else if (phase === 'settled') await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
    else if (phase === 'matchday_decision') await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click();
    else if (phase === 'target') { await page.getByRole('button', { name: /Pay \d+ Cash|Face collection/ }).click(); break; }
    else break;
  }
  expect(guard).toBeLessThan(20);
}

async function completeRun(page: Page, decision: Decision, shopAction: 'leave' | 'first' = 'leave'): Promise<void> {
  let guard = 0;
  while (await page.locator('main').getAttribute('data-phase') !== 'final' && guard < 80) {
    guard += 1;
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'select') {
      await chooseMaxTokens(page);
      await pullAndSettle(page, decision);
    } else if (phase === 'settled') await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
    else if (phase === 'matchday_decision') await page.getByRole('button', { name: /^KEEP PLAYING/ }).click();
    else if (phase === 'target') await page.getByRole('button', { name: /Pay \d+ Cash|Face collection/ }).click();
    else if (phase === 'shop') {
      if (shopAction === 'first') {
        const offer = page.getByTestId('shop').locator('.shop-charm').first();
        if (await offer.count()) { await offer.click(); const buy = page.locator('.shop-inspect__buy:enabled'); if (await buy.count()) await buy.click(); }
      }
      await page.getByRole('button', { name: 'Close Shop' }).click();
    } else if (phase === 'bookie_call') await page.getByRole('button', { name: 'Ignore Bookie Call' }).click();
  }
  expect(guard).toBeLessThan(80);
  await expect(page.getByTestId('run-final')).toBeVisible();
}

async function noOverflow(page: Page): Promise<void> {
  const dimensions = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth, height: document.documentElement.scrollHeight, clientHeight: document.documentElement.clientHeight }));
  expect(dimensions.width).toBeLessThanOrEqual(dimensions.clientWidth);
  expect(dimensions.height).toBeLessThanOrEqual(dimensions.clientHeight);
}

test('Run Select exposes honest Random and four scripted Safe blueprints', async ({ page }) => {
  await page.goto('/?mode=base');
  await expect(page.getByRole('heading', { name: 'COMBINADA' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'New Random Run' })).toBeVisible();
  await expect(page.getByRole('radio')).toHaveCount(0);
  await page.getByRole('button', { name: 'Build Lab' }).click();
  await expect(page.getByRole('radio')).toHaveCount(4);
  await expect(page.getByText(/records disabled/i)).toBeVisible();
});

test('completes an honest Random Run through victory or defeat and runs it back', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = captureErrors(page);
  await openRun(page, { mode: 'random', seed: 'COM-RANDOM-E2E' });
  await completeRun(page, 'bank');
  await expect(page.getByTestId('run-final').getByRole('heading', { level: 2 })).toHaveText(/RUN CLEARED|RUN OVER/);
  const oldSeed = await page.locator('.seed-display').getAttribute('title');
  await page.getByRole('button', { name: 'Run It Back' }).click();
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'select');
  expect(await page.locator('.seed-display').getAttribute('title')).not.toBe(oldSeed);
  expect(errors).toEqual([]);
});

test('completes Draw Engine Safe Run and produces a seven-digit broken payout', async ({ page }) => {
  test.setTimeout(120_000);
  const errors = captureErrors(page);
  await openRun(page, { mode: 'safe', seed: 'COM-SAFE-MILLION', blueprint: 'DRAW_ENGINE' });
  await completeRun(page, 'hold');
  await expect(page.getByTestId('run-final')).toContainText('Test Run · Records disabled');
  const exactCash = await page.getByTestId('run-final').locator('dd').first().getAttribute('aria-label');
  const cash = Number((exactCash ?? '').replace(/[^0-9]/g, ''));
  expect(cash).toBeGreaterThanOrEqual(1_000_000);
  expect(errors).toEqual([]);
});

test('makes Bank and Hold legible and deterministic', async ({ page }) => {
  await openRun(page, { mode: 'safe', seed: 'COM-BANK-HOLD', blueprint: 'HOLD_FORTRESS' });
  await chooseMaxTokens(page);
  await page.getByRole('button', { name: 'Kick off' }).click();
  const decision = page.getByTestId('bank-decision');
  await expect(decision).toContainText('TWO PREDICTIONS HIT');
  await expect(decision).toContainText('VISIBLE CHANCE');
  await expect(decision).toContainText(/RISK \d+ TO WIN \d+/);
  await decision.getByRole('button', { name: /^Bank now for/ }).click();
  await expect(page.getByTestId('play-settlement')).toContainText('BANKED');
});

test('supports keyboard selection and keyboard-equivalent kickoff', async ({ page }) => {
  await openRun(page, { mode: 'safe', seed: 'COM-KEYBOARD', blueprint: 'CARD_STORM' });
  for (const id of ['result', 'goals', 'cards']) {
    const button = page.getByTestId(`reel-${id}`).locator('button.outcome-key').first();
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  }
  const kickoff = page.getByRole('button', { name: 'Kick off' });
  await kickoff.focus();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('bank-decision').or(page.getByTestId('play-settlement'))).toBeVisible();
});

test('buys, inspects, upgrades, replaces and expands the Charm rack', async ({ page }) => {
  test.setTimeout(90_000);
  await openRun(page, { mode: 'safe', seed: 'COM-SHOP', blueprint: 'DRAW_ENGINE' });
  await playMatchday(page, 'bank');
  await expect(page.getByTestId('shop')).toBeVisible();
  const firstName = await page.getByTestId('shop').locator('.shop-charm strong').first().innerText();
  await page.getByRole('button', { name: `Select ${firstName}` }).click();
  await expect(page.locator('.shop-inspect')).toContainText(firstName);
  await expect(page.locator('.shop-inspect')).toContainText('WHAT IT DOES');
  await page.locator('.shop-inspect').getByRole('button', { name: 'Details' }).click();
  await expect(page.getByRole('complementary', { name: /details/ })).toContainText('NEXT TRIGGER');
  await page.getByRole('button', { name: 'Close Shop details' }).click();
  await page.locator('.shop-inspect__buy').click();
  await page.getByRole('button', { name: /Reroll Charms/ }).click();
  await expect(page.getByTestId('shop')).toContainText('Upgrade');
  await page.getByTestId('shop').locator('.shop-charm').first().click();
  await page.locator('.shop-inspect__buy').click();
  await page.getByTestId('shop').locator('.rack-offer').click();
  await expect(page.getByTestId('charm-rack')).toHaveAttribute('aria-label', /of 4 slots/);

  await page.getByRole('button', { name: 'Close Shop' }).click();
  await page.getByRole('button', { name: 'Ignore Bookie Call' }).click();
  await playMatchday(page, 'bank');
  const offers = page.getByTestId('shop').locator('.shop-charm');
  for (let index = 0; index < 3; index += 1) {
    const available = offers.filter({ visible: true });
    if (await available.count() === 0) break;
    if (await available.first().isEnabled()) { await available.first().click(); const buy = page.locator('.shop-inspect__buy:enabled'); if (await buy.count()) await buy.click(); }
  }
  await page.getByRole('button', { name: 'Close Shop' }).click();
  await page.getByRole('button', { name: 'Ignore Bookie Call' }).click();
  await playMatchday(page, 'bank');
  await page.getByTestId('shop').locator('.shop-charm').first().click();
  await page.locator('.shop-inspect__buy').click();
  const replacement = page.getByRole('dialog', { name: 'Choose a Charm to replace' });
  await expect(replacement).toBeVisible();
  await replacement.locator('button').first().click();
  await expect(replacement).toBeHidden();
});

test('same seed reproduces fixture and token bags', async ({ browser }) => {
  const read = async (): Promise<string> => {
    const page = await browser.newPage();
    await openRun(page, { mode: 'random', seed: 'COM-REPLAY' });
    const snapshot = await page.locator('.fixture-cartridge, .reel-console-bank').allTextContents();
    await page.close();
    return snapshot.join('|');
  };
  expect(await read()).toBe(await read());
});

test('x1, x2 and x4 settle the same locked pull', async ({ browser }) => {
  const settle = async (speed: 1 | 2 | 4): Promise<string> => {
    const page = await browser.newPage();
    await openRun(page, { mode: 'safe', seed: 'COM-SPEED', blueprint: 'CARD_STORM' });
    await page.getByRole('button', { name: `Speed x${speed}` }).click();
    await chooseMaxTokens(page);
    await pullAndSettle(page, 'hold');
    const text = await page.getByTestId('play-settlement').innerText();
    await page.close();
    return text.replace(/\s+/g, ' ');
  };
  expect(await settle(1)).toBe(await settle(2));
  expect(await settle(2)).toBe(await settle(4));
});

for (const viewport of [{ width: 1280, height: 720 }, { width: 1600, height: 900 }, { width: 1920, height: 1080 }]) {
  test(`keeps the cabinet readable at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    const errors = captureErrors(page);
    await page.setViewportSize(viewport);
    await openRun(page, { mode: 'safe', seed: `COM-VIEW-${viewport.width}`, blueprint: 'AWAY_SNOWBALL' });
    await noOverflow(page);
    await expect(page.getByTestId('three-cabinet')).toBeVisible();
    await expect(page.getByTestId('ticket')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Kick off' })).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test('mute and reduced motion remain semantic and usable', async ({ page }) => {
  await openRun(page);
  const mute = page.getByRole('button', { name: 'Audio mute' });
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  const motion = page.getByRole('button', { name: 'Reduced motion' });
  await motion.click();
  await expect(motion).toHaveAttribute('aria-pressed', 'false');
});

test('copies the visible seed and persists reduced motion locally', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/?mode=base&seed=COM-DESKTOP-REPLAY');
  await page.getByRole('button', { name: 'Copy seed' }).click();
  await expect(page.getByRole('status')).toHaveText('Seed copied.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('COM-DESKTOP-REPLAY');

  await openRun(page, { mode: 'random', seed: 'COM-DESKTOP-MOTION' });
  const motion = page.getByRole('button', { name: 'Reduced motion' });
  await motion.click();
  const selected = await motion.getAttribute('aria-pressed');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Reduced motion' })).toHaveAttribute('aria-pressed', selected!);
});

test('desktop Alt shortcuts complete the critical Safe pull and Bank route', async ({ page }) => {
  await page.goto('/?mode=base&clock=instant&seed=COM-DESKTOP-SHORTCUTS');
  await expect(page.getByRole('heading', { name: 'COMBINADA' })).toBeVisible();
  await page.keyboard.press('Alt+KeyS');
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'select');
  await page.keyboard.press('Alt+KeyD');
  await page.keyboard.press('Alt+Digit2');
  await page.keyboard.press('Alt+Digit5');
  await expect(page.getByRole('button', { name: 'Kick off' })).toBeEnabled();
  await page.keyboard.press('Alt+KeyK');
  await expect(page.getByTestId('bank-decision')).toBeVisible();
  await page.keyboard.press('Alt+KeyB');
  await expect(page.getByTestId('play-settlement')).toContainText('BANKED');
});
