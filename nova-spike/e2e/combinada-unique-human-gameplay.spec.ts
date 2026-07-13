import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const URL = '/?mode=unique&clock=instant&seed=HUMAN-GAMEPLAY-E2E';
const REPORT = 'reports/combinada-unica-human-gameplay';

async function realClick(page: Page, locator: Locator): Promise<void> {
  await expect(locator).toBeVisible(); await expect(locator).toBeEnabled();
  const box = await locator.boundingBox(); expect(box).not.toBeNull();
  const point = { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 };
  const owns = await locator.evaluate((element) => {
    const box = element.getBoundingClientRect(); const top = document.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)[0];
    return top === element || element.contains(top);
  });
  expect(owns).toBe(true); await page.mouse.move(point.x, point.y); await page.mouse.click(point.x, point.y);
}

async function shot(page: Page, name: string, settle = 800): Promise<void> {
  await page.waitForTimeout(settle);
  let previous = await page.screenshot({ animations: 'disabled' });
  for (let attempt = 0; attempt < 5; attempt += 1) {
    await page.waitForTimeout(60);
    const current = await page.screenshot({ animations: 'disabled' });
    if (current.equals(previous)) { await writeFile(`${REPORT}/${name}.png`, current); return; }
    previous = current;
  }
  await writeFile(`${REPORT}/${name}.png`, previous);
}

async function openHomeLab(page: Page): Promise<void> {
  await page.goto(URL);
  await realClick(page, page.getByRole('button', { name: /BUILD LAB/ }));
  await realClick(page, page.getByRole('button', { name: 'LOAD BUILD' }));
  await realClick(page, page.locator('.fixture-cartridge').first());
}

async function chooseHomeTicket(page: Page, result = 'HOME'): Promise<void> {
  const fields = page.locator('.prediction-console fieldset');
  await realClick(page, fields.nth(0).getByRole('button', { name: new RegExp(`^${result}`) }));
  await realClick(page, fields.nth(1).getByRole('button', { name: /^0–1/ }));
  await realClick(page, fields.nth(2).getByRole('button', { name: /^0–2/ }));
}

async function playOneAndOpenShop(page: Page): Promise<void> {
  await realClick(page, page.locator('.fixture-cartridge').first());
  for (const field of await page.locator('.prediction-console fieldset').all()) await realClick(page, field.getByRole('button').first());
  await realClick(page, page.getByRole('button', { name: /KICK OFF/ }));
  await expect.poll(() => page.locator('main').getAttribute('data-phase')).toMatch(/BANK_DECISION|SETTLED/);
  if ((await page.locator('main').getAttribute('data-phase')) === 'BANK_DECISION') await realClick(page, page.getByRole('button', { name: /BANK/ }));
  await realClick(page, page.getByRole('button', { name: 'CONTINUE' }));
  await realClick(page, page.getByRole('button', { name: /CLOSE MATCHDAY/ }));
  await realClick(page, page.getByRole('button', { name: 'OPEN PRINT SHOP' }));
}

test.beforeAll(async () => mkdir(REPORT, { recursive: true }));
test.beforeEach(async ({ page }) => page.setViewportSize({ width: 1600, height: 900 }));

test('primary season controls work from the keyboard', async ({ page }) => {
  await page.goto(URL);
  const newSeason = page.getByRole('button', { name: /NEW SEASON/ });
  await newSeason.focus();
  await expect(newSeason).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.fixture-cartridge')).toHaveCount(3);

  const firstFixture = page.locator('.fixture-cartridge').first();
  await firstFixture.focus();
  await expect(firstFixture).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.prediction-console')).toBeVisible();
});

test('first Play teaches fictional fixtures, Chance, Public and the new Cards bands', async ({ page }) => {
  await page.goto(URL);
  await expect(page.getByTestId('unique-run-select')).toBeVisible();
  await shot(page, 'start');
  await realClick(page, page.getByRole('button', { name: /NEW SEASON/ }));
  await expect(page.locator('.fixture-cartridge')).toHaveCount(3);
  await expect(page.locator('.fixture-cartridge img')).toHaveCount(6);
  for (const image of await page.locator('.fixture-cartridge img').all()) await expect(image).toHaveAttribute('src', /^\/assets\/unique\/crests\/.+\.png$/);
  await expect(page.getByText('VALUE', { exact: true })).toHaveCount(3);
  await expect(page.getByText('MAX PERFECT', { exact: true })).toHaveCount(3);
  await expect(page.locator('body')).not.toContainText(/PT DISAGREEMENT|CEILING|MODEL|CROWD|THERMAL TICKET|NEXT DECISION|TOKEN/);
  await shot(page, 'fictional-fixtures');

  await realClick(page, page.locator('.fixture-cartridge').first());
  await expect(page.locator('.prediction-console')).not.toContainText('PIPS = CHANCE');
  await expect(page.locator('.prediction-console')).not.toContainText('PUBLIC = PAYOUT ONLY');
  await expect(page.locator('.prediction-console button')).toHaveCount(9);
  await expect(page.getByRole('group', { name: 'TOTAL CARDS' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^0–2/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^3–4/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^5\+/ })).toBeVisible();
  await expect(page.locator('.prediction-console')).toContainText('CHANCE');
  await expect(page.locator('.prediction-console')).not.toContainText(/PUBLIC \d+%/);
  await expect(page.locator('.prediction-console')).toContainText('PAYS');
  await shot(page, 'chance-public');
  for (const field of await page.locator('.prediction-console fieldset').all()) await realClick(page, field.getByRole('button').first());
  await shot(page, 'selected-ticket');
});

test('x1 KICK OFF reaches a readable Result beat', async ({ page }) => {
  await page.goto('/?mode=unique&seed=KICKOFF-EVIDENCE');
  await realClick(page, page.getByRole('button', { name: /BUILD LAB/ }));
  await realClick(page, page.getByRole('button', { name: 'LOAD BUILD' }));
  await expect(page.locator('.lab-strip')).toContainText('FIRST STAMP');
  await realClick(page, page.locator('.fixture-cartridge').first());
  await chooseHomeTicket(page);
  await realClick(page, page.getByRole('button', { name: /KICK OFF/ }));
  await expect(page.locator('.highlight-terminal[data-beat="RESULT"]')).toBeVisible({ timeout: 5_000 });
  await shot(page, 'kickoff-result', 240);
});

test('Bank available and skipped routes explain the score, Cards and every pick', async ({ page }) => {
  await openHomeLab(page); await chooseHomeTicket(page);
  await realClick(page, page.getByRole('button', { name: /KICK OFF/ }));
  await expect(page.getByText('BANK AVAILABLE', { exact: true })).toBeVisible();
  await expect(page.getByText(/CARDS PICK: 0–2 · CHANCE \d\/6/)).toBeVisible();
  await expect(page.getByRole('button', { name: /HIT: \d+ · MISS: \d+/ })).toBeVisible();
  await shot(page, 'bank-available');
  await realClick(page, page.getByRole('button', { name: /LET IT PLAY/ }));
  await expect(page.getByText('FINAL SCORE', { exact: true })).toBeVisible();
  await expect(page.locator('.settlement-score')).toContainText(/.+ \d+–\d+ .+/);
  await expect(page.locator('.settlement-score')).toContainText('TOTAL GOALS');
  await expect(page.locator('.settlement-score')).toContainText('TOTAL CARDS');
  await expect(page.locator('.prediction-explanations p')).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'CONTINUE' })).toBeVisible();
  await expect(page.locator('body')).not.toContainText('NEXT DECISION');

  await openHomeLab(page); await chooseHomeTicket(page, 'DRAW');
  await realClick(page, page.getByRole('button', { name: /KICK OFF/ }));
  await expect(page.getByText('BANK SKIPPED · RESULT MISSED', { exact: true })).toBeVisible();
  await expect(page.locator('.prediction-explanations')).toContainText('MISS — MATCH ENDED HOME WIN');
  await shot(page, 'bank-skipped');
});

test('buying into an empty Stamp position installs automatically', async ({ page }) => {
  await openHomeLab(page); await chooseHomeTicket(page);
  await realClick(page, page.getByRole('button', { name: /KICK OFF/ }));
  await realClick(page, page.getByRole('button', { name: /LET IT PLAY/ }));
  await realClick(page, page.getByRole('button', { name: 'CONTINUE' }));
  await realClick(page, page.getByRole('button', { name: /CLOSE MATCHDAY/ }));
  await shot(page, 'league-update');
  await realClick(page, page.getByRole('button', { name: 'OPEN PRINT SHOP' }));
  await shot(page, 'print-shop');
  await realClick(page, page.locator('.stamp-bays button').filter({ hasText: 'Low Score' }));
  await expect(page.getByRole('button', { name: 'BUY' })).toBeEnabled();
  await realClick(page, page.getByRole('button', { name: 'BUY' }));
  await expect(page.getByRole('button', { name: /GOALS Low Score LEVEL 1/ })).toBeVisible();
  await expect(page.getByText(/STAMP PRESSED · LOW SCORE/)).toBeVisible();
  await shot(page, 'installed-stamps');
});

test('an occupied position compares replacement and an owned Stamp upgrades', async ({ page }) => {
  await page.goto('/?mode=unique&clock=instant&seed=REPLACE-8');
  await realClick(page, page.getByRole('button', { name: /NEW SEASON/ }));
  await playOneAndOpenShop(page);

  await realClick(page, page.locator('.stamp-bays button').filter({ hasText: 'Draw Bias' }));
  await realClick(page, page.getByRole('button', { name: 'BUY' }));
  await expect(page.getByRole('button', { name: /RESULT Draw Bias LEVEL 1/ })).toBeVisible();
  await realClick(page, page.locator('.stamp-bays button').filter({ hasText: 'Home Bias' }));
  await realClick(page, page.getByRole('button', { name: 'COMPARE' }));
  await expect(page.getByRole('region', { name: 'Replace Stamp' })).toContainText('CURRENT RULE');
  await expect(page.getByRole('region', { name: 'Replace Stamp' })).toContainText('NEW RULE');
  await realClick(page, page.getByRole('button', { name: 'REPLACE' }));
  await expect(page.getByRole('button', { name: /RESULT Home Bias LEVEL 1/ })).toBeVisible();
  await realClick(page, page.getByRole('button', { name: 'LEAVE SHOP' }));

  await playOneAndOpenShop(page);
  await realClick(page, page.locator('.stamp-bays button').filter({ hasText: 'Home Bias' }));
  await realClick(page, page.getByRole('button', { name: 'UPGRADE' }));
  await expect(page.getByRole('button', { name: /RESULT Home Bias LEVEL 2/ })).toBeVisible();
});

test('Home Build Lab reaches a visible broken ticket and final season story', async ({ page }) => {
  test.setTimeout(120_000);
  await openHomeLab(page);
  let sawMechanicalConsequence = false;
  for (let matchday = 1; matchday <= 6; matchday += 1) {
    if (matchday > 1) await realClick(page, page.locator('.fixture-cartridge').first());
    await chooseHomeTicket(page);
    await realClick(page, page.getByRole('button', { name: /KICK OFF/ }));
    await realClick(page, page.getByRole('button', { name: /LET IT PLAY/ }));
    await expect(page.getByRole('button', { name: 'CONTINUE' })).toBeVisible();
    if (matchday === 4) await shot(page, 'build-lab-broken');
    await realClick(page, page.getByRole('button', { name: 'CONTINUE' }));
    await realClick(page, page.getByRole('button', { name: /CLOSE MATCHDAY/ }));
    if (await page.locator('.headline-consequence').count()) sawMechanicalConsequence = true;
    await realClick(page, page.getByRole('button', { name: matchday === 6 ? 'YOUR SEASON' : 'OPEN PRINT SHOP' }));
    if (matchday < 6) {
      const next = matchday === 1 ? 'Low Score' : matchday === 2 ? 'Few Cards' : matchday === 3 ? 'Double Bonus' : null;
      if (next) { await realClick(page, page.locator('.stamp-bays button').filter({ hasText: next })); await realClick(page, page.getByRole('button', { name: 'BUY' })); }
      await realClick(page, page.getByRole('button', { name: 'LEAVE SHOP' }));
    }
  }
  expect(sawMechanicalConsequence).toBe(true);
  await expect(page.getByRole('heading', { name: 'YOUR SEASON' })).toBeVisible();
  await shot(page, 'season-story');
});
