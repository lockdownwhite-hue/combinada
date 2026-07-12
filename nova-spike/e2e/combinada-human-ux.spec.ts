import { expect, test, type Locator, type Page } from '@playwright/test';

const SAFE_PICKS = ['DRAW', 'GOALS_2_3', 'CARDS_4_5'] as const;

async function clickCenter(page: Page, target: Locator): Promise<void> {
  const box = await target.boundingBox();
  expect(box).toBeTruthy();
  const x = box!.x + box!.width / 2;
  const y = box!.y + box!.height / 2;
  const ownsPoint = await target.evaluate((element, { x, y }) => {
    const top = document.elementsFromPoint(x, y)[0];
    return Boolean(top && (top === element || element.contains(top)));
  }, { x, y });
  expect(ownsPoint).toBe(true);
  await page.mouse.move(x, y);
  await page.mouse.click(x, y);
}

async function selectSafeTicket(page: Page): Promise<void> {
  for (const [index, reel] of ['result', 'goals', 'cards'].entries()) {
    await page.getByTestId(`reel-${reel}`).locator(`[data-outcome="${SAFE_PICKS[index]}"]`).click();
  }
}

async function selectHighestTokenTicket(page: Page): Promise<void> {
  for (const reel of ['result', 'goals', 'cards']) {
    const choices = page.getByTestId(`reel-${reel}`).locator('.outcome-key');
    let best = choices.first();
    let bestTokens = -1;
    for (let index = 0; index < await choices.count(); index += 1) {
      const candidate = choices.nth(index);
      const tokens = Number((await candidate.getAttribute('aria-label'))?.match(/: (\d) of 6/)?.[1] ?? 0);
      if (tokens > bestTokens) { best = candidate; bestTokens = tokens; }
    }
    await clickCenter(page, best);
  }
}

async function reachFirstShop(page: Page): Promise<void> {
  await selectSafeTicket(page);
  await page.getByRole('button', { name: 'Kick off' }).click();
  const bank = page.getByTestId('bank-decision');
  await expect(bank.or(page.getByTestId('play-settlement'))).toBeVisible();
  if (await bank.isVisible()) await bank.getByRole('button', { name: /^Bank now for/ }).click();
  await page.getByRole('button', { name: /Load next fixture|Close Matchday/ }).click();
  await page.getByRole('button', { name: /^CLOSE MATCHDAY/ }).click();
  await expect(page.getByTestId('shop')).toBeVisible();
}

test('Run Select opens with one primary run action and reveals Build Lab on demand', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'New Random Run' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Build Lab' })).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'Safe Run blueprint' })).toBeHidden();
  await page.getByRole('button', { name: 'Build Lab' }).click();
  await expect(page.getByRole('radiogroup', { name: 'Safe Run blueprint' })).toBeVisible();
});

test('all nine prediction buttons own their visible center and remain at least 44px tall', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?autorun=random&clock=instant&seed=HUMAN-POINTER-NINE');
  for (const reel of ['result', 'goals', 'cards']) {
    const choices = page.getByTestId(`reel-${reel}`).locator('.outcome-key');
    await expect(choices).toHaveCount(3);
    for (let index = 0; index < 3; index += 1) {
      const choice = choices.nth(index);
      const box = await choice.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
      await clickCenter(page, choice);
      await expect(choice).toHaveAttribute('aria-pressed', 'true');
    }
  }
  const kickoff = page.getByRole('button', { name: 'Kick off' });
  await expect(kickoff).toBeEnabled();
  await clickCenter(page, kickoff);
  await expect(page.getByTestId('bank-decision').or(page.getByTestId('play-settlement'))).toBeVisible();
});

test('side-board and center navigation use unobstructed pointer targets', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?autorun=random&clock=instant&seed=HUMAN-POINTER-ROOM');
  await clickCenter(page, page.getByRole('button', { name: 'Look left at Market Values' }));
  await expect(page.locator('main')).toHaveAttribute('data-camera', 'left');
  await clickCenter(page, page.getByRole('button', { name: /BACK/ }));
  await expect(page.locator('main')).toHaveAttribute('data-camera', 'center');
  await clickCenter(page, page.getByRole('button', { name: 'Look right at Parlay Lines' }));
  await expect(page.locator('main')).toHaveAttribute('data-camera', 'right');
  await clickCenter(page, page.getByRole('button', { name: /BACK/ }));
  await expect(page.locator('main')).toHaveAttribute('data-camera', 'center');
});

test('Shop selection is click-stable while the pointer crosses another offer to Buy', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?autorun=safe&clock=instant&seed=HUMAN-SHOP-STABLE&blueprint=DRAW_ENGINE');
  await reachFirstShop(page);
  const offers = page.getByTestId('shop').locator('.shop-charm');
  await expect(offers).toHaveCount(5);
  await offers.nth(0).click();
  const selectedName = (await offers.nth(0).locator('strong').innerText()).trim();
  await expect(page.getByTestId('shop').locator('.shop-inspect h3')).toHaveText(selectedName);
  const second = await offers.nth(1).boundingBox();
  await page.mouse.move(second!.x + second!.width / 2, second!.y + second!.height / 2);
  await expect(page.getByTestId('shop').locator('.shop-inspect h3')).toHaveText(selectedName);
  const buy = page.getByTestId('shop').locator('.shop-inspect__buy');
  await clickCenter(page, buy);
  await expect(page.getByTestId('charm-rack')).toContainText(selectedName);
  const equipped = page.getByTestId('charm-rack').getByRole('button', { name: `Inspect ${selectedName}` });
  await clickCenter(page, equipped);
  await expect(page.getByTestId('charm-inspector')).toContainText(selectedName);
  await clickCenter(page, page.getByRole('button', { name: 'Close Charm details' }));
});

test('Bank and Let It Play remain real pointer actions with the unresolved leg visible', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?autorun=safe&clock=instant&seed=HUMAN-BANK-POINTER&blueprint=HOLD_FORTRESS');
  await selectHighestTokenTicket(page);
  await clickCenter(page, page.getByRole('button', { name: 'Kick off' }));
  const decision = page.getByTestId('bank-decision');
  await expect(decision).toContainText('UNRESOLVED');
  await expect(decision).toContainText(/CARDS:/);
  await clickCenter(page, decision.getByRole('button', { name: /^Let it play for/ }));
  await expect(page.getByTestId('play-settlement')).toBeVisible();
});

test('Charm details are progressive, fit the viewport and avoid internal role terms', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await page.goto('/?autorun=safe&clock=instant&seed=HUMAN-DETAILS&blueprint=DRAW_ENGINE');
  await reachFirstShop(page);
  await page.getByTestId('shop').locator('.shop-charm').first().click();
  await expect(page.getByTestId('shop')).not.toContainText(/SETTER|SCALER|PAYOFF|ENGINE/i);
  await expect(page.getByTestId('shop').getByRole('button', { name: 'Details' })).toBeVisible();
  await page.getByTestId('shop').getByRole('button', { name: 'Details' }).click();
  const details = page.getByTestId('shop').locator('.shop-details');
  await expect(details).toBeVisible();
  const box = await details.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(1600);
  expect(box!.y + box!.height).toBeLessThanOrEqual(900);
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();
});

test('UX debug mode exposes ownership and focus diagnostics without shipping by default', async ({ page }) => {
  await page.goto('/?autorun=random&clock=instant&seed=HUMAN-DEBUG&uxDebug=1');
  await expect(page.getByTestId('ux-debug')).toContainText('TOPMOST');
  await expect(page.getByTestId('ux-debug')).toContainText('FOCUS');
  await page.goto('/?autorun=random&clock=instant&seed=HUMAN-NO-DEBUG');
  await expect(page.getByTestId('ux-debug')).toHaveCount(0);
});
