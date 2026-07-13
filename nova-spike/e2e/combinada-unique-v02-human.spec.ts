import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const REPORT = 'reports/combinada-unica-v02-human';
const PICKS = {
  'HOME CONTROL': ['HOME', '0–1', '0–2'],
  'DRAW POT': ['DRAW', '4+', '5+'],
  'MULTIPLIER CHAOS': ['DRAW', '4+', '5+'],
} as const;

async function realClick(page: Page, locator: Locator): Promise<void> {
  await expect(locator).toHaveCount(1);
  await expect(locator).toBeVisible();
  await expect(locator).toBeEnabled();
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;
  await page.mouse.move(x, y, { steps: 5 });
  await page.mouse.click(x, y);
}

async function screenshot(page: Page, name: string): Promise<void> {
  await page.screenshot({ path: `${REPORT}/${name}`, animations: 'disabled' });
}

async function expectNoOverflow(page: Page): Promise<void> {
  expect(await page.evaluate(() => ({
    horizontal: document.documentElement.scrollWidth > innerWidth,
    vertical: document.documentElement.scrollHeight > innerHeight,
  }))).toEqual({ horizontal: false, vertical: false });
}

async function startLab(page: Page, name: keyof typeof PICKS, seed: string, instant = true): Promise<void> {
  await page.goto(`/?mode=unique&seed=${seed}${instant ? '&clock=instant' : ''}`);
  await realClick(page, page.locator('.secondary-machine'));
  const labs = page.locator('.lab-cartridges > button:not(.lab-start)');
  await expect(labs).toHaveCount(4);
  await realClick(page, labs.filter({ hasText: name }));
  await realClick(page, page.locator('.lab-start'));
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'FIXTURE_CHOICE');
}

async function chooseFixture(page: Page, route: keyof typeof PICKS): Promise<void> {
  const cards = page.locator('.fixture-cartridge');
  await expect(cards).toHaveCount(3);
  const texts = await cards.allInnerTexts();
  const target = route === 'HOME CONTROL' ? 'HOME' : 'DRAW';
  const index = Math.max(0, texts.findIndex((text) => text.includes('FIXTURE BONUS') && text.includes(target)));
  await realClick(page, cards.nth(index));
}

async function selectTicket(page: Page, route: keyof typeof PICKS): Promise<void> {
  const fields = page.locator('.prediction-console fieldset');
  await expect(fields).toHaveCount(3);
  for (let index = 0; index < 3; index += 1) {
    const buttons = fields.nth(index).locator('button');
    await expect(buttons).toHaveCount(3);
    const labels = await buttons.allInnerTexts();
    const wanted = PICKS[route][index];
    const pick = labels.findIndex((label) => label.trim().startsWith(wanted));
    expect(pick).toBeGreaterThanOrEqual(0);
    await realClick(page, buttons.nth(pick));
  }
}

async function play(page: Page, route: keyof typeof PICKS, choice: 'BANK' | 'HOLD'): Promise<string[]> {
  await chooseFixture(page, route);
  await selectTicket(page, route);
  await realClick(page, page.locator('.kickoff'));
  await expect.poll(() => page.locator('main').getAttribute('data-phase')).toMatch(/BANK_DECISION|SETTLED/);
  if (await page.locator('main').getAttribute('data-phase') === 'BANK_DECISION') {
    const actions = page.locator('.bank-actions button');
    await expect(actions).toHaveCount(2);
    if (choice === 'BANK') await screenshot(page, 'bank.png');
    await realClick(page, choice === 'BANK' ? actions.filter({ hasText: /^BANK / }) : actions.filter({ hasText: 'LET IT PLAY' }));
  }
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'SETTLED');
  return page.locator('.breakdown span').allInnerTexts();
}

async function closeToShop(page: Page): Promise<void> {
  await realClick(page, page.locator('.settlement > button'));
  await realClick(page, page.locator('.close-decision button').filter({ hasText: 'CLOSE MATCHDAY' }));
  await realClick(page, page.locator('.headline-event button'));
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'PRINT_SHOP');
}

async function buy(page: Page, name: string, upgrade?: string): Promise<void> {
  const offer = page.locator('.stamp-bays button').filter({ hasText: name });
  await expect(offer).toHaveCount(1);
  if (upgrade) await expect(offer).toContainText('UPGRADE AVAILABLE');
  await realClick(page, offer);
  const action = page.locator('.stamp-inspect > button:last-child');
  if (upgrade) await expect(action).toHaveText(upgrade);
  await realClick(page, action);
  await expect(page.locator('.stamp-slots button.pressed')).toHaveCount(1);
}

async function leaveShop(page: Page): Promise<void> {
  await realClick(page, page.locator('.print-shop > footer button:last-child'));
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'FIXTURE_CHOICE');
}

test.beforeAll(async () => mkdir(REPORT, { recursive: true }));
test.beforeEach(async ({ page }) => page.setViewportSize({ width: 1600, height: 900 }));

test('fixture choice, duplicate upgrade, Bank/Hold, cascade and finale converge', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));

  await startLab(page, 'HOME CONTROL', 'V02-HUMAN-HOME');
  await expect(page.locator('.fixture-cartridge')).toHaveCount(3);
  await expect(page.getByText('MAX PERFECT', { exact: true })).toHaveCount(3);
  await expect(page.locator('.fixture-stamp-fit')).toHaveCount(3);
  await expect(page.locator('.fixture-stamp-fit').first()).toContainText(/HOME BIAS: HOME \d\/6 → \d\/6/);
  await expect(page.locator('body')).not.toContainText(/PIPS = CHANCE|PUBLIC = PAYOUT ONLY|MAX PAYOUT|LIVE TABLE/);
  await screenshot(page, 'fixture-choice.png');
  await expectNoOverflow(page);

  await play(page, 'HOME CONTROL', 'BANK');
  await closeToShop(page);
  const duplicate = page.locator('.stamp-bays button').filter({ hasText: 'Home Bias' });
  await realClick(page, duplicate);
  await expect(page.locator('.stamp-inspect')).toContainText('LV1 → LV2');
  await expect(page.locator('.stamp-inspect')).toContainText('Home hits add +2 Cash.');
  await screenshot(page, 'stamp-upgrade.png');
  await realClick(page, page.locator('.stamp-inspect > button:last-child'));
  await expect(page.locator('.stamp-slots button.pressed')).toHaveCount(1);
  await buy(page, 'Low Score');
  await leaveShop(page);
  await screenshot(page, 'fixture-fit.png');

  const second = await play(page, 'HOME CONTROL', 'HOLD');
  expect(second).toEqual(expect.arrayContaining([expect.stringMatching(/^HIT VALUES/), 'PERFECT TICKET ×3', expect.stringMatching(/^FINAL CASH/)]));
  await screenshot(page, 'payout-cascade.png');
  await closeToShop(page);

  const plans = [
    ['Home Bias', 'Low Score', 'Few Cards'],
    ['Low Score', 'Few Cards', 'Double Bonus'],
    ['Few Cards', 'Double Bonus'],
    ['Double Bonus'],
  ];
  for (let matchday = 3; matchday <= 6; matchday += 1) {
    for (const name of plans[matchday - 3]!) {
      const offer = page.locator('.stamp-bays button').filter({ hasText: name });
      if (await offer.count()) {
        await realClick(page, offer);
        const action = page.locator('.stamp-inspect > button:last-child');
        if (await action.isEnabled()) await realClick(page, action);
      }
    }
    await leaveShop(page);
    if (matchday === 6) break;
    await play(page, 'HOME CONTROL', 'HOLD');
    await realClick(page, page.locator('.settlement > button'));
    await realClick(page, page.locator('.close-decision button').filter({ hasText: 'CLOSE MATCHDAY' }));
    await realClick(page, page.locator('.headline-event button'));
  }

  await expect(page.locator('.phase-heading')).toContainText('FINAL MATCHDAY · TARGET');
  await screenshot(page, 'final-matchday.png');
  await play(page, 'HOME CONTROL', 'HOLD');
  await realClick(page, page.locator('.settlement > button'));
  await realClick(page, page.locator('.close-decision button').filter({ hasText: 'CLOSE MATCHDAY' }));
  await expect(page.locator('.headline-event')).toContainText('FINAL MATCHDAY COMPLETE');
  await realClick(page, page.locator('.headline-event button'));
  await expect(page.locator('.season-story li')).toHaveCount(5);
  await screenshot(page, 'season-story.png');
  await expectNoOverflow(page);
  expect(errors).toEqual([]);
});

test('Draw Pot store and Accumulator streak are visible engines', async ({ page }) => {
  test.setTimeout(120_000);
  await startLab(page, 'DRAW POT', 'V02-HUMAN-DRAW');
  const miss = await play(page, 'DRAW POT', 'HOLD');
  expect(miss).toContain('DRAW POT: STORE 2 CASH');
  await expect(page.locator('.build-summary')).toContainText('DRAW POT 2 CASH');
  await screenshot(page, 'draw-pot.png');

  await startLab(page, 'MULTIPLIER CHAOS', 'V02-HUMAN-MULTIPLIER');
  for (let matchday = 1; matchday <= 4; matchday += 1) {
    const cascade = await play(page, 'MULTIPLIER CHAOS', 'HOLD');
    if (matchday >= 3) expect(cascade.join(' ')).toMatch(/FINAL WHISTLE|ACCUMULATOR/);
    await closeToShop(page);
    const plan = matchday === 1 ? ['Draw Pot', 'High Score']
      : matchday === 2 ? ['Draw Pot', 'High Score', 'Final Whistle']
      : matchday === 3 ? ['High Score', 'Final Whistle', 'Accumulator']
      : ['Final Whistle', 'Accumulator'];
    for (const name of plan) {
      const offer = page.locator('.stamp-bays button').filter({ hasText: name });
      if (await offer.count()) {
        await realClick(page, offer);
        await realClick(page, page.locator('.stamp-inspect > button:last-child'));
      }
    }
    await leaveShop(page);
  }
  await expect(page.locator('.build-summary')).toContainText(/ACCUMULATOR ×/);
});

test('same seed replays exactly, Base launches, and the focused route has no errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));

  const runOne = async (): Promise<string> => {
    await startLab(page, 'HOME CONTROL', 'V02-EXACT-REPLAY');
    const breakdown = await play(page, 'HOME CONTROL', 'HOLD');
    const score = await page.locator('.settlement-score').innerText();
    return JSON.stringify({ breakdown, score });
  };
  expect(await runOne()).toBe(await runOne());

  await page.goto('/?mode=base');
  await expect(page.locator('body')).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Internal Server Error');
  await expectNoOverflow(page);
  expect(errors).toEqual([]);
});

test('perfect payout causes reveal sequentially at x4', async ({ page }) => {
  await startLab(page, 'HOME CONTROL', 'V02-CASCADE-SEQUENCE', false);
  await realClick(page, page.locator('.system-strip button').filter({ hasText: '×4' }));
  await chooseFixture(page, 'HOME CONTROL');
  await selectTicket(page, 'HOME CONTROL');
  await realClick(page, page.locator('.kickoff'));
  await expect(page.locator('main')).toHaveAttribute('data-phase', 'BANK_DECISION', { timeout: 10_000 });
  await realClick(page, page.locator('.bank-actions button').filter({ hasText: 'LET IT PLAY' }));
  await page.waitForFunction(() => document.querySelector('main')?.getAttribute('data-phase') === 'SETTLED', undefined, { polling: 'raf' });
  const firstBeat = await page.locator('.breakdown span').count();
  expect(firstBeat).toBeGreaterThanOrEqual(1);
  await expect.poll(() => page.locator('.breakdown span').count()).toBeGreaterThan(firstBeat);
  await expect(page.locator('.breakdown span').last()).toContainText('FINAL CASH');
});
