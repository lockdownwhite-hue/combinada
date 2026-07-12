import { expect, test, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const ARTIFACTS = 'reports/combinada-unica';
const RELEASE_ARTIFACTS = `${ARTIFACTS}/release`;
const URL = '/?mode=unique&clock=instant&seed=COMBINADA-E2E';

async function clickCenter(page: Page, locator: ReturnType<Page['locator']>): Promise<void> {
  await expect(locator).toBeVisible();
  const box = await locator.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x + box!.width / 2).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height / 2).toBeGreaterThanOrEqual(0);
  const centerOwner = await locator.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const top = document.elementsFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height / 2)[0];
    return { owns: top === element || element.contains(top), top: top ? `${top.tagName}.${top.className}:${top.textContent?.trim().slice(0, 80)}` : 'NONE' };
  });
  expect(centerOwner, `center covered by ${centerOwner.top}`).toMatchObject({ owns: true });
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
}

async function chooseFixture(page: Page): Promise<void> {
  const choices = page.locator('.fixture-cartridge');
  await expect(choices).toHaveCount(3);
  await clickCenter(page, choices.nth(0));
  await expect(page.locator('.prediction-console')).toBeVisible();
}

async function chooseTicket(page: Page, result: string, goals: string, cards: string): Promise<void> {
  const fields = page.locator('.prediction-console fieldset');
  await expect(fields).toHaveCount(3);
  await clickCenter(page, fields.nth(0).getByRole('button', { name: new RegExp(`^${result}`) }));
  await clickCenter(page, fields.nth(1).getByRole('button', { name: new RegExp(`^${goals.replace('+', '\\+')}`) }));
  await clickCenter(page, fields.nth(2).getByRole('button', { name: new RegExp(`^${cards.replace('+', '\\+')}`) }));
}

async function completeHomeControlMatchday(page: Page, matchday: number): Promise<void> {
  await chooseFixture(page);
  await chooseTicket(page, 'HOME', '0–1', '0–3');
  await clickCenter(page, page.getByRole('button', { name: /KICK OFF/ }));
  await expect(page.getByRole('button', { name: /LET IT PLAY/ })).toBeVisible();
  await clickCenter(page, page.getByRole('button', { name: /LET IT PLAY/ }));
  await expect(page.getByRole('button', { name: 'NEXT DECISION' })).toBeVisible();
  if (matchday === 1) await page.screenshot({ path: `${RELEASE_ARTIFACTS}/perfect-ticket.png` });
  if (matchday === 4) await page.screenshot({ path: `${RELEASE_ARTIFACTS}/build-lab.png` });
  await clickCenter(page, page.getByRole('button', { name: 'NEXT DECISION' }));
  await expect(page.getByRole('button', { name: /CLOSE MATCHDAY/ })).toBeVisible();
  await clickCenter(page, page.getByRole('button', { name: /CLOSE MATCHDAY/ }));
  await expect(page.getByText(new RegExp(`MATCHDAY ${matchday} COMPLETE`))).toBeVisible();
  if (matchday === 1) { await page.screenshot({ path: `${ARTIFACTS}/matchday-headline.png` }); await page.screenshot({ path: `${RELEASE_ARTIFACTS}/league-after-matchday.png` }); }
  await clickCenter(page, page.getByRole('button', { name: matchday === 6 ? 'YOUR SEASON' : 'OPEN PRINT SHOP' }));
  if (matchday < 6) {
    await expect(page.locator('.stamp-bays button')).toHaveCount(5);
    if (matchday === 1) { await page.screenshot({ path: `${ARTIFACTS}/print-shop.png` }); await page.screenshot({ path: `${RELEASE_ARTIFACTS}/print-shop.png` }); }
    const planned = matchday === 1 ? { offer: /Tight Game/, slot: /GOALS EMPTY/ }
      : matchday === 2 ? { offer: /Calm Ref/, slot: /CARDS EMPTY/ }
        : matchday === 3 ? { offer: /Double Print/, slot: /SPECIAL EMPTY/ }
          : null;
    if (planned) {
      await clickCenter(page, page.locator('.stamp-bays button').filter({ hasText: planned.offer }));
      await page.mouse.move(10, 10);
      await clickCenter(page, page.getByRole('button', { name: planned.slot }));
      await clickCenter(page, page.getByRole('button', { name: /BUY & PRESS|REPLACE & PRESS|UPGRADE STAMP/ }));
    }
    await clickCenter(page, page.getByRole('button', { name: 'LEAVE SHOP' }));
  }
}

test.beforeEach(async ({ page }) => {
  await mkdir(ARTIFACTS, { recursive: true });
  await mkdir(RELEASE_ARTIFACTS, { recursive: true });
  await page.goto(URL);
  await expect(page.getByTestId('unique-run-select')).toBeVisible();
});

test('Unique start, fixture choice, Model/Crowd and all nine predictions use real pointers', async ({ page }) => {
  await page.screenshot({ path: `${ARTIFACTS}/run-select.png` });
  await page.screenshot({ path: `${RELEASE_ARTIFACTS}/start.png` });
  await clickCenter(page, page.getByRole('button', { name: /NEW SEASON/ }));
  await expect(page.locator('.fixture-cartridge')).toHaveCount(3);
  await page.screenshot({ path: `${ARTIFACTS}/fixture-choice.png` });
  await page.screenshot({ path: `${RELEASE_ARTIFACTS}/fixture-choice.png` });
  await page.screenshot({ path: `${ARTIFACTS}/league-table.png` });
  await chooseFixture(page);
  await expect(page.locator('.prediction-console button')).toHaveCount(9);
  for (let index = 0; index < 9; index += 1) {
    const button = page.locator('.prediction-console button').nth(index);
    await expect(button).toBeVisible();
    expect(await button.boundingBox()).not.toBeNull();
  }
  await page.screenshot({ path: `${ARTIFACTS}/selected-fixture.png` });
  await page.screenshot({ path: `${ARTIFACTS}/model-vs-crowd.png` });
  await page.screenshot({ path: `${RELEASE_ARTIFACTS}/model-crowd-decision.png` });
  await chooseTicket(page, 'HOME', '2–3', '6+');
  await expect(page.getByRole('button', { name: /KICK OFF/ })).toBeEnabled();
  await page.screenshot({ path: `${ARTIFACTS}/stamped-ticket.png` });
  await page.screenshot({ path: `${RELEASE_ARTIFACTS}/stamped-ticket.png` });
});

test('Home Control Build Lab completes six Matchdays, Shops, headlines and story', async ({ page }) => {
  test.setTimeout(60_000);
  await clickCenter(page, page.getByRole('button', { name: /BUILD LAB/ }));
  await clickCenter(page, page.getByRole('button', { name: /LOAD HOME CONTROL/ }));
  for (let matchday = 1; matchday <= 6; matchday += 1) await completeHomeControlMatchday(page, matchday);
  await expect(page.getByRole('heading', { name: 'YOUR SEASON' })).toBeVisible();
  await expect(page.locator('.season-story li')).toHaveCount(5);
  await expect(page.getByText(/YOUR BEST READ.+% CROWD/)).toBeVisible();
  await page.screenshot({ path: `${ARTIFACTS}/build-lab-broken.png` });
  await page.screenshot({ path: `${ARTIFACTS}/run-story-win.png` });
  await page.screenshot({ path: `${RELEASE_ARTIFACTS}/season-story.png` });
  await clickCenter(page, page.getByRole('button', { name: 'RUN IT BACK' }));
  await expect(page.locator('.fixture-cartridge')).toHaveCount(3);
});

test('Bank decision exposes unresolved Cards and Base Mode remains launchable', async ({ page }) => {
  await clickCenter(page, page.getByRole('button', { name: /BUILD LAB/ }));
  await clickCenter(page, page.getByRole('button', { name: /LOAD HOME CONTROL/ }));
  await chooseFixture(page); await chooseTicket(page, 'HOME', '0–1', '0–3');
  await clickCenter(page, page.getByRole('button', { name: /KICK OFF/ }));
  await expect(page.getByText('CARDS STILL UNRESOLVED')).toBeVisible();
  await expect(page.getByText(/MODEL TOKENS/)).toBeVisible();
  await page.screenshot({ path: `${ARTIFACTS}/bank-decision.png` });
  await page.screenshot({ path: `${RELEASE_ARTIFACTS}/bank.png` });
  await clickCenter(page, page.getByRole('button', { name: /BANK/ }));
  await expect(page.getByText(/TICKET PAID/)).toBeVisible();
  await page.goto('/?mode=base&clock=instant&seed=BASE-REGRESSION');
  await expect(page.getByRole('heading', { name: 'COMBINADA' })).toBeVisible();
  await expect(page.getByRole('button', { name: /NEW RANDOM RUN/ })).toBeVisible();
});

test('all Build Lab cartridges load their defining Stamp and no Base-only systems appear', async ({ page }) => {
  for (const [name, stamp] of [['HOME CONTROL', 'Home Ink'], ['AWAY HEIST', 'Away Ink'], ['CHAOS PRESS', 'Draw Ink']] as const) {
    await page.goto(URL); await clickCenter(page, page.getByRole('button', { name: /BUILD LAB/ }));
    const cartridge = page.getByRole('button', { name: new RegExp(name, 'i') });
    if (name !== 'HOME CONTROL') await clickCenter(page, cartridge);
    await clickCenter(page, page.getByRole('button', { name: new RegExp(`LOAD ${name}`, 'i') }));
    await expect(page.getByText(stamp, { exact: true })).toBeVisible();
    await expect(page.getByText(/CHARM|PARLAY LINES|RESERVE|MOMENTUM|BOOKIE CALL/i)).toHaveCount(0);
  }
});

test('supported viewports have no document overflow or console errors', async ({ page }) => {
  const errors: string[] = []; page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  for (const viewport of [{ width: 1280, height: 720 }, { width: 1600, height: 900 }, { width: 1920, height: 1080 }]) {
    await page.setViewportSize(viewport); await page.goto(URL); await clickCenter(page, page.getByRole('button', { name: /NEW SEASON/ }));
    const overflow = await page.evaluate(() => ({ x: document.documentElement.scrollWidth - document.documentElement.clientWidth, y: document.documentElement.scrollHeight - document.documentElement.clientHeight }));
    expect(overflow).toEqual({ x: 0, y: 0 });
  }
  expect(errors).toEqual([]);
});

test('a deterministic Random season reaches a specific loss story', async ({ page }) => {
  test.setTimeout(180_000);
  await page.goto('/?mode=unique&clock=instant&seed=POINTER-LOSS-1');
  await clickCenter(page, page.getByRole('button', { name: /NEW SEASON/ }));
  for (let guard = 0; guard < 160; guard += 1) {
    const phase = await page.locator('main').getAttribute('data-phase');
    if (phase === 'FINAL') break;
    if (phase === 'FIXTURE_CHOICE') await clickCenter(page, page.locator('.fixture-cartridge').nth(0));
    else if (phase === 'SELECT') {
      const fields = page.locator('.prediction-console fieldset');
      for (let reel = 0; reel < 3; reel += 1) {
        const buttons = fields.nth(reel).locator('button');
        const count = await buttons.count(); let best = 0; let bestTokens = -1;
        for (let index = 0; index < count; index += 1) { const tokens = await buttons.nth(index).locator('.pips i.on').count(); if (tokens > bestTokens) { bestTokens = tokens; best = index; } }
        await clickCenter(page, buttons.nth(best));
      }
      await clickCenter(page, page.getByRole('button', { name: /KICK OFF/ }));
    } else if (phase === 'BANK_DECISION') await clickCenter(page, page.getByRole('button', { name: /LET IT PLAY/ }));
    else if (phase === 'SETTLED') await clickCenter(page, page.getByRole('button', { name: 'NEXT DECISION' }));
    else if (phase === 'MATCHDAY_DECISION') await clickCenter(page, page.getByRole('button', { name: /KEEP PLAYING/ }));
    else if (phase === 'HEADLINE') {
      const season = page.getByRole('button', { name: 'YOUR SEASON' });
      if (await season.count()) await clickCenter(page, season); else await clickCenter(page, page.getByRole('button', { name: 'OPEN PRINT SHOP' }));
    } else if (phase === 'PRINT_SHOP') await clickCenter(page, page.getByRole('button', { name: 'LEAVE SHOP' }));
    await page.waitForTimeout(5);
  }
  await expect(page.getByText('RUN OVER')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'YOUR SEASON' })).toBeVisible();
  await page.screenshot({ path: `${ARTIFACTS}/run-story-loss.png` });
});

test('a selected Shop Stamp is pressed through its physical ticket slot', async ({ page }) => {
  await clickCenter(page, page.getByRole('button', { name: /BUILD LAB/ }));
  await clickCenter(page, page.getByRole('button', { name: /LOAD HOME CONTROL/ }));
  await chooseFixture(page);
  await chooseTicket(page, 'HOME', '0–1', '0–3');
  await clickCenter(page, page.getByRole('button', { name: /KICK OFF/ }));
  await clickCenter(page, page.getByRole('button', { name: /LET IT PLAY/ }));
  await clickCenter(page, page.getByRole('button', { name: 'NEXT DECISION' }));
  await clickCenter(page, page.getByRole('button', { name: /CLOSE MATCHDAY/ }));
  await clickCenter(page, page.getByRole('button', { name: 'OPEN PRINT SHOP' }));

  await clickCenter(page, page.getByRole('button', { name: /Tight Game 2 TICKETS/ }));
  const goalsSlot = page.getByRole('button', { name: /GOALS EMPTY/ });
  await expect(goalsSlot).toBeEnabled();
  await clickCenter(page, goalsSlot);
  await expect(page.getByText('GOALS SLOT READY')).toBeVisible();
  await clickCenter(page, page.getByRole('button', { name: 'BUY & PRESS' }));
  await expect(page.getByText(/STAMP PRESSED · TIGHT GAME/i)).toBeVisible();
  await expect(page.getByRole('button', { name: /GOALS Tight Game LV 1/ })).toBeVisible();
});

test('Unique is the default route while Base remains an explicit regression route', async ({ page }) => {
  await page.goto('/?clock=instant&seed=DEFAULT-ROUTE');
  await expect(page.getByTestId('unique-run-select')).toBeVisible();
  await page.goto('/?mode=base&clock=instant&seed=BASE-ROUTE');
  await expect(page.getByRole('button', { name: /NEW RANDOM RUN/ })).toBeVisible();
});
