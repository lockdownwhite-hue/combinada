import { expect, test, type Locator, type Page } from '@playwright/test';

type Policy = 'HIGH' | 'CROWD' | 'BONUS' | 'STAMP' | 'BANK' | 'HOLD';

async function realClick(page: Page, locator: Locator): Promise<void> {
  await expect(locator).toBeVisible();
  await expect(locator).toBeEnabled();
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  const point = { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 };
  expect(point.x).toBeGreaterThanOrEqual(0); expect(point.x).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(point.y).toBeGreaterThanOrEqual(0); expect(point.y).toBeLessThanOrEqual(page.viewportSize()!.height);
  const centerOwner = await locator.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const top = document.elementsFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2)[0];
    return { owns: top === element || element.contains(top), top: top ? `${top.tagName}.${top.className}:${top.textContent?.trim().slice(0, 80)}` : 'NONE' };
  });
  expect(centerOwner, `center covered by ${centerOwner.top}`).toMatchObject({ owns: true });
  await page.mouse.move(point.x, point.y);
  await page.mouse.click(point.x, point.y);
}

async function choosePrediction(page: Page, policy: Policy): Promise<void> {
  const fields = page.locator('.prediction-console fieldset');
  for (let reel = 0; reel < 3; reel += 1) {
    const buttons = fields.nth(reel).locator('button');
    const count = await buttons.count();
    let selected = 0;
    if (policy === 'BONUS') selected = reel === 0 ? 0 : 0;
    else {
      let score = -Infinity;
      for (let index = 0; index < count; index += 1) {
        const tokens = await buttons.nth(index).locator('.pips i.on').count();
        const text = await buttons.nth(index).innerText();
        const crowd = Number(text.match(/CROWD (\d+)%/)?.[1] ?? 0);
        const cash = Number(text.match(/(\d+) CASH/)?.[1] ?? 0);
        const candidate = policy === 'HIGH' || policy === 'BANK' ? tokens * 100 + cash
          : policy === 'CROWD' ? cash * 10 - crowd
            : policy === 'STAMP' ? cash + tokens * 4
              : cash;
        if (candidate > score) { score = candidate; selected = index; }
      }
    }
    await realClick(page, buttons.nth(selected));
  }
}

async function buyFirstAffordableStamp(page: Page): Promise<void> {
  const offers = page.locator('.stamp-bays button');
  const tickets = Number(await page.locator('.unique-hud dd').nth(1).innerText());
  for (let index = 0; index < await offers.count(); index += 1) {
    const price = Number((await offers.nth(index).innerText()).match(/(\d+) TICKETS/)?.[1] ?? 999);
    if (price > tickets) continue;
    await realClick(page, offers.nth(index));
    const position = (await page.locator('.stamp-inspect > div > span').innerText()).split(' ')[0]!;
    await realClick(page, page.locator('.stamp-slots button').filter({ hasText: position }).first());
    const action = page.getByRole('button', { name: /BUY & PRESS|REPLACE & PRESS|UPGRADE STAMP/ });
    if (await action.count()) await realClick(page, action);
    break;
  }
}

async function buyNamedStamp(page: Page, name: string): Promise<void> {
  const offer = page.locator('.stamp-bays button').filter({ hasText: name });
  await realClick(page, offer);
  const position = (await page.locator('.stamp-inspect > div > span').innerText()).split(' ')[0]!;
  await realClick(page, page.locator('.stamp-slots button').filter({ hasText: position }).first());
  await realClick(page, page.getByRole('button', { name: /BUY & PRESS|REPLACE & PRESS|UPGRADE STAMP/ }));
}

async function playSeason(page: Page, seed: string, policy: Policy, keepFirst = false): Promise<{ won: boolean; facts: string[] }> {
  await page.goto(`/?mode=unique&clock=instant&seed=${seed}`);
  await realClick(page, page.getByRole('button', { name: /NEW SEASON/ }));
  for (let guard = 0; guard < 240; guard += 1) {
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'FINAL') break;
    if (phase === 'FIXTURE_CHOICE') {
      const fixtures = page.locator('.fixture-cartridge');
      const index = policy === 'CROWD' ? Math.min(1, await fixtures.count() - 1) : policy === 'BONUS' ? Math.min(2, await fixtures.count() - 1) : 0;
      await realClick(page, fixtures.nth(index));
    } else if (phase === 'SELECT') {
      await choosePrediction(page, policy);
      await realClick(page, page.getByRole('button', { name: /KICK OFF/ }));
    } else if (phase === 'BANK_DECISION') {
      await realClick(page, page.getByRole('button', { name: policy === 'BANK' ? /BANK/ : /LET IT PLAY/ }));
    } else if (phase === 'SETTLED') await realClick(page, page.getByRole('button', { name: 'NEXT DECISION' }));
    else if (phase === 'MATCHDAY_DECISION') {
      const keep = keepFirst && (await page.locator('.unique-hud dd').nth(3).innerText()).startsWith('1/');
      await realClick(page, page.getByRole('button', { name: keep ? /KEEP PLAYING/ : /CLOSE MATCHDAY/ }));
    } else if (phase === 'HEADLINE') await realClick(page, page.getByRole('button', { name: /OPEN PRINT SHOP|YOUR SEASON/ }));
    else if (phase === 'PRINT_SHOP') { await buyFirstAffordableStamp(page); await realClick(page, page.getByRole('button', { name: 'LEAVE SHOP' })); }
    await page.waitForTimeout(5);
  }
  await expect(page.getByRole('heading', { name: 'YOUR SEASON' })).toBeVisible();
  return { won: await page.getByText('SEASON SURVIVED').count() > 0, facts: await page.locator('.season-story li').allInnerTexts() };
}

async function completeLab(page: Page, name: 'HOME CONTROL' | 'AWAY HEIST' | 'CHAOS PRESS'): Promise<void> {
  const choices = name === 'HOME CONTROL' ? ['HOME', '0–1', '0–3'] : name === 'AWAY HEIST' ? ['AWAY', '2–3', '4–5'] : ['DRAW', '4+', '6+'];
  await page.goto(`/?mode=unique&clock=instant&seed=LAB-${name.replace(' ', '-')}`);
  await realClick(page, page.getByRole('button', { name: /BUILD LAB/ }));
  if (name !== 'HOME CONTROL') await realClick(page, page.getByRole('button', { name: new RegExp(name, 'i') }));
  await realClick(page, page.getByRole('button', { name: new RegExp(`LOAD ${name}`, 'i') }));
  for (let guard = 0; guard < 180; guard += 1) {
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'FINAL') break;
    if (phase === 'FIXTURE_CHOICE') await realClick(page, page.locator('.fixture-cartridge').first());
    else if (phase === 'SELECT') {
      const fields = page.locator('.prediction-console fieldset');
      for (let index = 0; index < 3; index += 1) await realClick(page, fields.nth(index).getByRole('button', { name: new RegExp(`^${choices[index]!.replace('+', '\\+')}`) }));
      await realClick(page, page.getByRole('button', { name: /KICK OFF/ }));
    } else if (phase === 'BANK_DECISION') await realClick(page, page.getByRole('button', { name: /LET IT PLAY/ }));
    else if (phase === 'SETTLED') await realClick(page, page.getByRole('button', { name: 'NEXT DECISION' }));
    else if (phase === 'MATCHDAY_DECISION') await realClick(page, page.getByRole('button', { name: /CLOSE MATCHDAY/ }));
    else if (phase === 'HEADLINE') await realClick(page, page.getByRole('button', { name: /OPEN PRINT SHOP|YOUR SEASON/ }));
    else if (phase === 'PRINT_SHOP') {
      const matchday = Number((await page.locator('.unique-hud dd').nth(3).innerText()).split('/')[0]);
      const paths = {
        'HOME CONTROL': ['Tight Game', 'Calm Ref', 'Double Print'],
        'AWAY HEIST': ['Goal Echo', 'Calm Ref', 'Crowd Fade'],
        'CHAOS PRESS': ['Open Game', 'Loose Ref', 'Double Print'],
      } as const;
      const next = paths[name][matchday - 1];
      if (next) await buyNamedStamp(page, next);
      await realClick(page, page.getByRole('button', { name: 'LEAVE SHOP' }));
    }
    await page.waitForTimeout(5);
  }
  await expect(page.getByRole('heading', { name: 'YOUR SEASON' })).toBeVisible();
  await expect(page.getByText('SEASON SURVIVED')).toBeVisible();
  const largest = (await page.getByText(/YOUR LARGEST PAYOUT WAS/).innerText()).match(/(\d+) CASH/)?.[1];
  expect(Number(largest)).toBeGreaterThan(10_000);
}

test('ten human-like New Seasons cover policies, outcomes, early close and Keep Playing', async ({ page }) => {
  test.setTimeout(600_000);
  const policies: Policy[] = ['HIGH', 'CROWD', 'BONUS', 'STAMP', 'BANK', 'HOLD', 'HIGH', 'CROWD', 'BONUS', 'STAMP'];
  const outcomes: boolean[] = [];
  for (let index = 0; index < policies.length; index += 1) outcomes.push((await playSeason(page, index === 0 ? 'UI-LOSS-0' : `HUMAN-SEASON-${index}`, policies[index]!, index === 6)).won);
  expect(outcomes).toContain(true);
  expect(outcomes).toContain(false);
});

test('all three Build Lab paths reach a completed season through the real UI', async ({ page }) => {
  test.setTimeout(180_000);
  for (const name of ['HOME CONTROL', 'AWAY HEIST', 'CHAOS PRESS'] as const) await completeLab(page, name);
});

test('two exact seed replays reproduce the same final story', async ({ page }) => {
  test.setTimeout(180_000);
  for (const seed of ['REPLAY-PROOF-A', 'REPLAY-PROOF-B']) {
    const first = await playSeason(page, seed, 'HIGH');
    const second = await playSeason(page, seed, 'HIGH');
    expect(second).toEqual(first);
  }
});

test('two x1 Matchdays resolve without skipping their reveal cadence', async ({ page }) => {
  test.setTimeout(90_000);
  for (const seed of ['X1-OBSERVE-A', 'X1-OBSERVE-B']) {
    await page.goto(`/?mode=unique&seed=${seed}`);
    await realClick(page, page.getByRole('button', { name: /BUILD LAB/ }));
    await realClick(page, page.getByRole('button', { name: /LOAD HOME CONTROL/ }));
    await realClick(page, page.locator('.fixture-cartridge').first());
    for (const choice of ['HOME', '0–1', '0–3']) await realClick(page, page.getByRole('button', { name: new RegExp(`^${choice}`) }));
    await realClick(page, page.getByRole('button', { name: /KICK OFF/ }));
    await expect(page.locator('.highlight-terminal')).toBeVisible();
    await expect(page.getByRole('button', { name: /LET IT PLAY/ })).toBeVisible({ timeout: 8_000 });
    await realClick(page, page.getByRole('button', { name: /LET IT PLAY/ }));
    await expect(page.getByRole('button', { name: 'NEXT DECISION' })).toBeVisible({ timeout: 5_000 });
    await realClick(page, page.getByRole('button', { name: 'NEXT DECISION' }));
    await realClick(page, page.getByRole('button', { name: /CLOSE MATCHDAY/ }));
    await expect(page.getByText('MATCHDAY 1 COMPLETE')).toBeVisible();
  }
});

test('Unique audio debug reports no stale sources after mute and phase cleanup', async ({ page }) => {
  await page.goto('/?mode=unique&audioDebug=1&clock=instant&seed=AUDIO-CLEANUP');
  await realClick(page, page.getByRole('button', { name: /NEW SEASON/ }));
  await realClick(page, page.locator('.fixture-cartridge').first());
  await page.waitForTimeout(1_200);
  const settled = await page.evaluate(() => (window as Window & { __COMBINADA_UNIQUE_AUDIO__?: { activeSources: number; activeOscillators: number; continuousSources: number } }).__COMBINADA_UNIQUE_AUDIO__);
  expect(settled).toMatchObject({ activeSources: 0, activeOscillators: 0, continuousSources: 0 });
  const audioButton = page.locator('.system-strip button').nth(3);
  for (let guard = 0; guard < 3 && (await audioButton.innerText()) !== 'MUTE'; guard += 1) await realClick(page, audioButton);
  const muted = await page.evaluate(() => (window as Window & { __COMBINADA_UNIQUE_AUDIO__?: { activeSources: number; activeOscillators: number; continuousSources: number } }).__COMBINADA_UNIQUE_AUDIO__);
  expect(muted).toMatchObject({ activeSources: 0, activeOscillators: 0, continuousSources: 0 });
});
