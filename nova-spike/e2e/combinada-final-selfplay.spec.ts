import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

type UiPolicy = 'HIGH_TOKEN' | 'LOW_TOKEN' | 'MIXED' | 'PARLAY_LINE' | 'ECONOMY_RESERVE' | 'CHARM_AWARE' | 'ALWAYS_BANK' | 'ALWAYS_HOLD';
interface UiRecord {
  seed: string; policy: UiPolicy; result: string; finalCash: number; pulls: number; banks: number; holds: number;
  shops: number; purchases: number; reserveDeposits: number; earlyCloses: number; keeps: number; momentumUses: number;
  rerolls: number; bookieAccepts: number; activeUses: number; fusions: number; restarted: boolean; trace: string;
}

const OUTPUT = new URL('../reports/combinada-final/', import.meta.url);
const PARLAY_PICKS = ['DRAW', 'GOALS_2_3', 'CARDS_4_5'] as const;
const SAFE_PICKS = {
  DRAW_ENGINE: ['DRAW', 'GOALS_2_3', 'CARDS_4_5'], CARD_STORM: ['HOME', 'GOALS_4_PLUS', 'CARDS_6_PLUS'],
  AWAY_SNOWBALL: ['AWAY', 'GOALS_2_3', 'CARDS_4_5'], HOLD_FORTRESS: ['HOME', 'GOALS_2_3', 'CARDS_4_5'],
} as const;

function persist(name: string, records: readonly UiRecord[]): void {
  mkdirSync(OUTPUT, { recursive: true });
  writeFileSync(new URL(name, OUTPUT), `${JSON.stringify(records, null, 2)}\n`, 'utf8');
}
function tokens(label: string | null): number { return Number(label?.match(/: (\d) of 6/)?.[1] ?? 0); }

async function choose(page: Page, policy: UiPolicy, pull: number, safe?: keyof typeof SAFE_PICKS): Promise<void> {
  for (const [reelIndex, reel] of ['result', 'goals', 'cards'].entries()) {
    const reelControl = page.getByTestId(`reel-${reel}`);
    const buttons = reelControl.locator('.outcome-key');
    if (safe) { await reelControl.locator(`[data-outcome="${SAFE_PICKS[safe][reelIndex]}"]`).click(); continue; }
    if (policy === 'PARLAY_LINE') { await reelControl.locator(`[data-outcome="${PARLAY_PICKS[reelIndex]}"]`).click(); continue; }
    const entries: { button: Locator; tokens: number }[] = [];
    for (let index = 0; index < await buttons.count(); index += 1) entries.push({ button: buttons.nth(index), tokens: tokens(await buttons.nth(index).getAttribute('aria-label')) });
    const sorted = [...entries].sort((a, b) => a.tokens - b.tokens);
    const selected = policy === 'LOW_TOKEN' ? sorted[0] : policy === 'MIXED' || policy === 'CHARM_AWARE' ? sorted[1] : policy === 'ALWAYS_HOLD' && pull % 3 === reelIndex ? sorted[1] : sorted[2];
    await selected!.button.click();
  }
}

async function useReserve(page: Page, record: UiRecord): Promise<void> {
  await page.getByRole('button', { name: 'Look left at Market Values' }).click();
  const deposit = page.getByRole('button', { name: 'Deposit 5' });
  if (await deposit.isVisible() && await deposit.isEnabled()) { await deposit.click(); record.reserveDeposits += 1; }
  await page.keyboard.press('KeyC');
}

async function useActiveOrMomentum(page: Page, record: UiRecord): Promise<void> {
  const momentum = page.getByTestId('momentum').getByRole('button').first();
  if (await momentum.count() && await momentum.isEnabled()) { await momentum.click(); record.momentumUses += 1; }
  const active = page.getByTestId('active-charms');
  if (await active.isVisible()) {
    const action = active.getByRole('button').filter({ hasNotText: /CONFIRM|CANCEL/ }).first();
    if (await action.count() && await action.isEnabled()) {
      await action.click();
      const confirm = active.getByRole('button', { name: 'CONFIRM' });
      if (await confirm.isVisible()) { await confirm.click(); record.activeUses += 1; }
    }
  }
}

async function shop(page: Page, record: UiRecord, aggressive: boolean): Promise<void> {
  record.shops += 1;
  const drawer = page.getByTestId('shop');
  const expansion = drawer.locator('.rack-offer:enabled');
  if (aggressive && await expansion.count()) await expansion.click();
  for (let attempt = 0; attempt < (aggressive ? 3 : 1); attempt += 1) {
    const offer = drawer.locator('.shop-charm').first(); if (!await offer.count()) break;
    await offer.click(); const buy = drawer.locator('.shop-inspect__buy:enabled'); if (!await buy.count()) break;
    await buy.click(); const replacement = page.getByRole('dialog', { name: 'Choose a Charm to replace' });
    if (await replacement.isVisible()) await replacement.locator('button').first().click();
    record.purchases += 1;
  }
  const fusion = drawer.getByRole('button', { name: /FUSION PRESS/ });
  if (aggressive && await fusion.count() && await fusion.isEnabled()) { await fusion.click(); record.fusions += 1; }
  const reroll = drawer.getByRole('button', { name: /Reroll Charms/ });
  if (aggressive && await reroll.isEnabled()) { await reroll.click(); record.rerolls += 1; }
  await page.getByRole('button', { name: 'Close Shop' }).click();
}

async function resolveBookie(page: Page, record: UiRecord, accept: boolean): Promise<void> {
  if (!accept) { await page.getByRole('button', { name: 'Ignore Bookie Call' }).click(); return; }
  await page.getByRole('button', { name: 'ANSWER' }).click();
  const acceptButton = page.getByRole('button', { name: 'Accept offer' });
  if (await acceptButton.isEnabled()) { await acceptButton.click(); record.bookieAccepts += 1; }
  else await page.getByRole('button', { name: 'Decline call' }).click();
}

async function playRun(page: Page, seed: string, policy: UiPolicy, safe?: keyof typeof SAFE_PICKS): Promise<UiRecord> {
  await page.goto(`/?autorun=${safe ? 'safe' : 'random'}&clock=instant&seed=${seed}${safe ? `&blueprint=${safe}` : ''}`);
  const record: UiRecord = { seed, policy, result: '', finalCash: 0, pulls: 0, banks: 0, holds: 0, shops: 0, purchases: 0, reserveDeposits: 0, earlyCloses: 0, keeps: 0, momentumUses: 0, rerolls: 0, bookieAccepts: 0, activeUses: 0, fusions: 0, restarted: false, trace: '' };
  const trace: string[] = []; let guard = 0;
  while (await page.locator('main').getAttribute('data-phase') !== 'final' && guard++ < 220) {
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'select') {
      if (policy === 'ECONOMY_RESERVE' && record.pulls % 3 === 0) await useReserve(page, record);
      await choose(page, policy, record.pulls, safe);
      await useActiveOrMomentum(page, record);
      if (!await page.getByRole('button', { name: 'Kick off' }).isEnabled()) await choose(page, policy, record.pulls, safe);
      await page.getByRole('button', { name: 'Kick off' }).click(); record.pulls += 1;
      await expect(page.getByTestId('bank-decision').or(page.getByTestId('play-settlement'))).toBeVisible();
      const bank = page.getByTestId('bank-decision');
      if (await bank.isVisible()) {
        const bankIt = policy === 'ALWAYS_BANK' || policy === 'ECONOMY_RESERVE' || (policy === 'MIXED' && record.pulls % 2 === 0);
        if (bankIt) { await bank.getByRole('button', { name: /^Bank now for/ }).click(); record.banks += 1; }
        else { await bank.getByRole('button', { name: /^Let it play for/ }).click(); record.holds += 1; }
      }
      await expect(page.getByTestId('play-settlement')).toBeVisible();
      trace.push((await page.getByTestId('play-settlement').innerText()).replace(/\s+/g, ' '));
    } else if (phase === 'settled') await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
    else if (phase === 'matchday_decision') {
      const close = Boolean(safe) || policy === 'ECONOMY_RESERVE' || policy === 'HIGH_TOKEN' || (policy === 'MIXED' && record.pulls % 2 === 0);
      if (close) { await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click(); record.earlyCloses += 1; }
      else { await page.getByRole('button', { name: /^KEEP PLAYING/ }).click(); record.keeps += 1; }
    } else if (phase === 'target') await page.getByRole('button', { name: /Pay \d+ Cash|Face collection/ }).click();
    else if (phase === 'shop') await shop(page, record, Boolean(safe) || policy === 'CHARM_AWARE');
    else if (phase === 'bookie_call') await resolveBookie(page, record, Boolean(safe) || policy === 'CHARM_AWARE' || policy === 'PARLAY_LINE');
  }
  expect(guard).toBeLessThan(220);
  const final = page.getByTestId('run-final'); record.result = await final.getByRole('heading', { level: 2 }).innerText();
  record.finalCash = Number(((await final.locator('dd').first().getAttribute('aria-label')) ?? '0').replace(/[^0-9]/g, ''));
  record.trace = trace.join('|'); const oldSeed = await page.locator('.seed-display').getAttribute('title');
  await page.getByRole('button', { name: 'Run It Back' }).click();
  record.restarted = await page.locator('main').getAttribute('data-phase') === 'select' && await page.locator('.seed-display').getAttribute('title') !== oldSeed;
  return record;
}

test('self-plays 12 distinct Random Runs and two exact seed replays', async ({ page }, testInfo) => {
  test.setTimeout(1_800_000); page.setDefaultTimeout(10_000); await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = []; page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); }); page.on('pageerror', (error) => errors.push(error.message));
  const policies: readonly UiPolicy[] = ['HIGH_TOKEN', 'LOW_TOKEN', 'MIXED', 'PARLAY_LINE', 'ECONOMY_RESERVE', 'CHARM_AWARE', 'ALWAYS_BANK', 'ALWAYS_HOLD'];
  const records: UiRecord[] = [];
  for (let index = 0; index < 12; index += 1) records.push(await playRun(page, `FINAL-UI-${index}`, policies[index % policies.length]!));
  const replays = [await playRun(page, records[0]!.seed, records[0]!.policy), await playRun(page, records[1]!.seed, records[1]!.policy)];
  expect(replays[0]!.trace).toBe(records[0]!.trace); expect(replays[1]!.trace).toBe(records[1]!.trace);
  expect(replays[0]!.finalCash).toBe(records[0]!.finalCash); expect(replays[1]!.finalCash).toBe(records[1]!.finalCash);
  expect(records.every((record) => record.restarted)).toBe(true);
  expect(records.some((record) => record.banks > 0)).toBe(true); expect(records.some((record) => record.holds > 0)).toBe(true);
  expect(records.some((record) => record.earlyCloses > 0)).toBe(true); expect(records.some((record) => record.keeps > 0)).toBe(true);
  expect(errors).toEqual([]); persist('ui-random.json', [...records, ...replays]);
  await testInfo.attach('ui-random.json', { body: JSON.stringify([...records, ...replays], null, 2), contentType: 'application/json' });
});

test('self-plays all four Safe blueprints through assembled broken builds', async ({ page }, testInfo) => {
  test.setTimeout(1_200_000); page.setDefaultTimeout(10_000); await page.emulateMedia({ reducedMotion: 'reduce' });
  const records: UiRecord[] = [];
  for (const blueprint of Object.keys(SAFE_PICKS) as (keyof typeof SAFE_PICKS)[]) records.push(await playRun(page, `FINAL-SAFE-${blueprint}`, 'CHARM_AWARE', blueprint));
  expect(records.every((record) => record.result === 'RUN CLEARED')).toBe(true);
  expect(records.every((record) => record.finalCash >= 1_000_000)).toBe(true);
  expect(records.every((record) => record.purchases > 0 && record.earlyCloses > 0)).toBe(true);
  persist('ui-safe.json', records); await testInfo.attach('ui-safe.json', { body: JSON.stringify(records, null, 2), contentType: 'application/json' });
});
