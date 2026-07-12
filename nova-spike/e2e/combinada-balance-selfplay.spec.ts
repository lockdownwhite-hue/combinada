import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

type UiPolicy = 'HIGH_HOLD' | 'LOW_HOLD' | 'MIXED_BANK' | 'RANDOM_BEGINNER';

interface UiRunRecord {
  seed: string;
  policy: UiPolicy;
  result: string;
  finalCash: number;
  pulls: number;
  bankOffers: number;
  banks: number;
  holds: number;
  shops: number;
  purchases: number;
  expansions: number;
  restarted: boolean;
  trace: string;
}

const QA_REPORT_DIR = new URL('../reports/combinada-balance/', import.meta.url);
function persistRecords(name: string, records: readonly UiRunRecord[]): void {
  mkdirSync(QA_REPORT_DIR, { recursive: true });
  writeFileSync(new URL(name, QA_REPORT_DIR), `${JSON.stringify(records, null, 2)}\n`, 'utf8');
}

function tokensOf(label: string | null): number { return Number(label?.match(/: (\d) of 6/)?.[1] ?? 0); }

async function pickFor(buttons: Locator, policy: UiPolicy, reelIndex: number, pull: number): Promise<Locator> {
  const entries: { button: Locator; tokens: number }[] = [];
  for (let index = 0; index < await buttons.count(); index += 1) {
    const button = buttons.nth(index);
    entries.push({ button, tokens: tokensOf(await button.getAttribute('aria-label')) });
  }
  if (policy === 'RANDOM_BEGINNER') return entries[(pull + reelIndex) % entries.length]!.button;
  if (policy === 'HIGH_HOLD') return [...entries].sort((a, b) => b.tokens - a.tokens)[0]!.button;
  if (policy === 'LOW_HOLD') return [...entries].sort((a, b) => a.tokens - b.tokens)[0]!.button;
  return [...entries].sort((a, b) => Math.abs(a.tokens - 2) - Math.abs(b.tokens - 2))[0]!.button;
}

async function chooseTicket(page: Page, policy: UiPolicy, pull: number, trace: string[]): Promise<void> {
  for (const [index, id] of ['result', 'goals', 'cards'].entries()) {
    const button = await pickFor(page.getByTestId(`reel-${id}`).locator('button.outcome-key'), policy, index, pull);
    trace.push((await button.getAttribute('aria-label')) ?? id);
    await button.click();
  }
}

async function shopRandom(page: Page, runIndex: number, record: UiRunRecord): Promise<void> {
  record.shops += 1;
  const shop = page.getByTestId('shop');
  if (await shop.locator('.rack-offer').count()) {
    const service = shop.locator('.rack-offer');
    if (await service.isEnabled()) { await service.click(); record.expansions += 1; }
  }
  const offer = shop.locator('.shop-charm:enabled').first();
  if (await offer.count()) {
    await offer.click();
    const buy = shop.locator('.shop-inspect__buy:enabled');
    if (await buy.count()) await buy.click();
    const replacement = page.getByRole('dialog', { name: 'Choose a Charm to replace' });
    if (await replacement.isVisible()) await replacement.locator('button').first().click();
    record.purchases += 1;
  }
  const reroll = page.getByRole('button', { name: /Reroll Charms/ });
  if (runIndex % 5 === 0 && await reroll.isEnabled()) await reroll.click();
  await page.getByRole('button', { name: 'Close Shop' }).click();
}

async function shopSafe(page: Page, record: UiRunRecord): Promise<void> {
  record.shops += 1;
  const shop = page.getByTestId('shop');
  const service = shop.locator('.rack-offer');
  if (await service.count() && await service.isEnabled()) { await service.click(); record.expansions += 1; }
  const buyAll = async (): Promise<void> => {
    while (true) {
      const offer = shop.locator('.shop-charm:enabled').first();
      if (!await offer.count()) break;
      await offer.click();
      const buy = shop.locator('.shop-inspect__buy:enabled');
      if (!await buy.count()) break;
      await buy.click();
      const replacement = page.getByRole('dialog', { name: 'Choose a Charm to replace' });
      if (await replacement.isVisible()) { await replacement.getByRole('button', { name: 'Cancel' }).click(); break; }
      record.purchases += 1;
    }
  };
  await buyAll();
  const reroll = page.getByRole('button', { name: /Reroll Charms/ });
  if (await reroll.isEnabled()) { await reroll.click(); await buyAll(); }
  await page.getByRole('button', { name: 'Close Shop' }).click();
}

async function playUiRun(page: Page, seed: string, policy: UiPolicy, runIndex: number, safeBlueprint?: string): Promise<UiRunRecord> {
  const safe = Boolean(safeBlueprint);
  await page.goto(`/?autorun=${safe ? 'safe' : 'random'}&clock=instant&seed=${seed}${safeBlueprint ? `&blueprint=${safeBlueprint}` : ''}`);
  const record: UiRunRecord = { seed, policy, result: '', finalCash: 0, pulls: 0, bankOffers: 0, banks: 0, holds: 0, shops: 0, purchases: 0, expansions: 0, restarted: false, trace: '' };
  const trace: string[] = [];
  let guard = 0;
  while (await page.locator('main').getAttribute('data-phase') !== 'final' && guard < 180) {
    guard += 1;
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'select') {
      await chooseTicket(page, policy, record.pulls, trace);
      const lever = page.getByRole('button', { name: 'Kick off' });
      if ((runIndex + record.pulls) % 2 === 0) await lever.click();
      else { await lever.focus(); await page.keyboard.press('Space'); }
      record.pulls += 1;
      await expect(page.getByTestId('bank-decision').or(page.getByTestId('play-settlement'))).toBeVisible();
      const bank = page.getByTestId('bank-decision');
      if (await bank.isVisible()) {
        record.bankOffers += 1;
        const shouldBank = policy === 'MIXED_BANK' || (policy === 'RANDOM_BEGINNER' && record.pulls % 2 === 0);
        if (shouldBank) { await bank.getByRole('button', { name: /^Bank now for/ }).click(); record.banks += 1; }
        else { await bank.getByRole('button', { name: /^Let it play for/ }).click(); record.holds += 1; }
      }
      await expect(page.getByTestId('play-settlement')).toBeVisible();
      trace.push((await page.getByTestId('play-settlement').innerText()).replace(/\s+/g, ' '));
    } else if (phase === 'settled') await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
    else if (phase === 'target') await page.getByRole('button', { name: /Pay \d+ Cash|Face collection/ }).click();
    else if (phase === 'shop') {
      if (safe) await shopSafe(page, record); else await shopRandom(page, runIndex, record);
    } else if (phase === 'bookie_call') await page.getByRole('button', { name: 'Decline call' }).click();
  }
  expect(guard).toBeLessThan(180);
  const final = page.getByTestId('run-final');
  record.result = await final.getByRole('heading', { level: 2 }).innerText();
  record.finalCash = Number(((await final.locator('dd').first().getAttribute('aria-label')) ?? '0').replace(/[^0-9]/g, ''));
  record.trace = trace.join('|');
  const oldSeed = await page.locator('.seed-display').getAttribute('title');
  await page.getByRole('button', { name: 'Run It Back' }).click();
  record.restarted = await page.locator('main').getAttribute('data-phase') === 'select' && await page.locator('.seed-display').getAttribute('title') !== oldSeed;
  return record;
}

test('self-plays 20 complete Random Runs with three exact seed replays', async ({ page }, testInfo) => {
  test.setTimeout(1_800_000);
  page.setDefaultTimeout(10_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  const policies: readonly UiPolicy[] = ['HIGH_HOLD', 'LOW_HOLD', 'MIXED_BANK', 'RANDOM_BEGINNER'];
  const seeds = [...Array.from({ length: 17 }, (_, index) => `COM-UI-BAL-${index}`), 'COM-UI-BAL-0', 'COM-UI-BAL-1', 'COM-UI-BAL-2'];
  const records: UiRunRecord[] = [];
  for (const [index, seed] of seeds.entries()) {
    const actionIndex = index < 17 ? index : index - 17;
    records.push(await playUiRun(page, seed, policies[actionIndex % policies.length]!, actionIndex));
  }
  expect(records).toHaveLength(20);
  for (const record of records) expect(record.restarted).toBe(true);
  for (let replay = 0; replay < 3; replay += 1) {
    expect(records[17 + replay]!.trace).toBe(records[replay]!.trace);
    expect(records[17 + replay]!.finalCash).toBe(records[replay]!.finalCash);
  }
  expect(records.some((record) => record.result === 'RUN CLEARED')).toBe(true);
  expect(records.some((record) => record.result === 'RUN OVER')).toBe(true);
  expect(records.some((record) => record.banks > 0)).toBe(true);
  expect(records.some((record) => record.holds > 0)).toBe(true);
  expect(errors).toEqual([]);
  persistRecords('ui-random-selfplay.json', records);
  await testInfo.attach('ui-random-selfplay.json', { body: JSON.stringify(records, null, 2), contentType: 'application/json' });
  console.log(`UI_RANDOM_SELFPLAY ${JSON.stringify(records)}`);
});

test('self-plays all four Safe Run blueprints through their broken payoff', async ({ page }, testInfo) => {
  test.setTimeout(900_000);
  page.setDefaultTimeout(10_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const records: UiRunRecord[] = [];
  for (const [index, blueprint] of ['DRAW_ENGINE', 'CARD_STORM', 'AWAY_SNOWBALL', 'HOLD_FORTRESS'].entries()) {
    records.push(await playUiRun(page, `COM-UI-SAFE-${blueprint}`, 'HIGH_HOLD', 40 + index, blueprint));
  }
  expect(records.every((record) => record.result === 'RUN CLEARED')).toBe(true);
  expect(records.every((record) => record.finalCash >= 1_000_000)).toBe(true);
  expect(records.every((record) => record.expansions === 5)).toBe(true);
  persistRecords('ui-safe-selfplay.json', records);
  await testInfo.attach('ui-safe-selfplay.json', { body: JSON.stringify(records, null, 2), contentType: 'application/json' });
  console.log(`UI_SAFE_SELFPLAY ${JSON.stringify(records)}`);
});
