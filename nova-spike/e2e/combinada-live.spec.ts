import { expect, test, type Locator, type Page } from '@playwright/test';

async function chooseMax(page: Page): Promise<void> {
  for (const id of ['result', 'goals', 'cards']) {
    const choices = page.getByTestId(`reel-${id}`).locator('.outcome-key');
    let best: Locator = choices.first(); let tokens = -1;
    for (let index = 0; index < await choices.count(); index += 1) {
      const candidate = choices.nth(index);
      const count = Number((await candidate.getAttribute('aria-label'))?.match(/: (\d) of 6/)?.[1] ?? 0);
      if (count > tokens) { best = candidate; tokens = count; }
    }
    await best.click();
  }
}

test('plays one coherent football sequence into Bank Now and Let It Play', async ({ page }) => {
  test.setTimeout(45_000);
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?autorun=safe&seed=LIVE-CARD-STORM&blueprint=CARD_STORM');
  await page.getByRole('button', { name: 'Speed x1' }).click();
  await chooseMax(page);
  await page.getByRole('button', { name: 'Kick off' }).click();
  const stage = page.getByTestId('live-broadcast');
  await expect(stage).toBeVisible();
  await expect(stage.locator('.highlight-ticket li')).toHaveCount(3);

  const titles = new Set<string>(); const statuses = new Set<string>(); const scoreLabels = new Set<string>();
  const sampleUntil = Date.now() + 10_000;
  while (Date.now() < sampleUntil) {
    const sample = await page.evaluate(() => {
      const phase = document.querySelector('main')?.getAttribute('data-phase');
      const stage = document.querySelector('[data-testid="live-broadcast"]');
      return { phase, title: stage?.querySelector('.highlight-head b')?.textContent ?? '', statuses: [...(stage?.querySelectorAll('.highlight-ticket li strong') ?? [])].map((item) => item.textContent ?? ''), score: stage?.querySelector('.highlight-score')?.getAttribute('aria-label') ?? '' };
    });
    if (sample.phase !== 'reveal') break;
    titles.add(sample.title);
    for (const status of sample.statuses) statuses.add(status);
    scoreLabels.add(sample.score);
    await page.waitForTimeout(35);
  }

  expect([...titles].some((title) => title.includes('GOAL'))).toBe(true);
  expect([...titles].some((title) => title.includes('CARD'))).toBe(true);
  expect([...scoreLabels].some((label) => /Score .* \d+, .* \d+\. \d+ cards\./.test(label))).toBe(true);
  expect(statuses.has('LIVE')).toBe(true);
  expect(statuses.has('HIT')).toBe(true);

  const decision = page.getByTestId('bank-decision');
  await expect(decision).toContainText('BANK NOW');
  await expect(decision).toContainText('LET IT PLAY');
  await expect(decision).toContainText('CURRENT CARDS');
  await expect(decision).toContainText('UNRESOLVED');
  await decision.getByRole('button', { name: /^Let it play for/ }).click();
  await expect(page.getByTestId('live-broadcast')).toBeVisible();
  await expect(page.getByTestId('play-settlement')).toBeVisible({ timeout: 8_000 });
  await expect(page.getByTestId('play-settlement')).toContainText('PERFECT PARLAY');
  expect(errors).toEqual([]);
});

test('audio-unavailable and reduced-motion routes preserve semantic match completion', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'AudioContext', { configurable: true, value: undefined });
    Object.defineProperty(window, 'webkitAudioContext', { configurable: true, value: undefined });
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?autorun=safe&clock=instant&seed=LIVE-NO-AUDIO&blueprint=HOLD_FORTRESS');
  await chooseMax(page);
  await page.getByRole('button', { name: 'Kick off' }).click();
  const decision = page.getByTestId('bank-decision');
  await expect(decision.or(page.getByTestId('play-settlement'))).toBeVisible();
  if (await decision.isVisible()) await decision.getByRole('button', { name: /^Let it play for/ }).click();
  await expect(page.getByTestId('play-settlement')).toBeVisible();
});
