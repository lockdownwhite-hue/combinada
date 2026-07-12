import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

type Outcome = 'LOCAL' | 'EMPATE' | 'VISITANTE';
type CabalaId = 'LA_X_MARCADA' | 'GUALICHO_VISITANTE' | 'PIZARRA_VIEJA' | 'BOLETO_GRAPADO' | 'PATA_DE_CONEJO' | 'DADO_MUFA';

const PERFECTA_SEED = 'decision-e2e-5';
const PERFECTA_PICKS = ['VISITANTE', 'EMPATE', 'LOCAL'] as const;
const GRAPADO_SEED = 'grapado-ui-3';
const THREE_LOCALS = ['LOCAL', 'LOCAL', 'LOCAL'] as const;
const REPORT_DIR = resolve('reports/pizarra-visual-rebase');

function market(page: Page, fixtureIndex: number, outcome: Outcome): Locator {
  return page
    .getByTestId('fixture-cartridge')
    .nth(fixtureIndex)
    .locator(`button[data-outcome="${outcome}"]`);
}

function captureErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function openPizarra(
  page: Page,
  seed = PERFECTA_SEED,
  options: { instant?: boolean; reducedMotion?: boolean } = {},
): Promise<void> {
  await page.emulateMedia({ reducedMotion: options.reducedMotion === false ? 'no-preference' : 'reduce' });
  const clock = options.instant === false ? '' : '&clock=instant';
  await page.goto(`/?mode=pizarra&seed=${encodeURIComponent(seed)}${clock}`);
  await expect(page).toHaveTitle('Combinada — La Pizarra');
  await expect(page.getByRole('heading', { name: 'CARTELERA' })).toBeVisible();
  await expect(page.getByTestId('fixture-cartridge')).toHaveCount(4);
  await expect(page.getByTestId('pattern-board')).toBeVisible();
  await expect(page.getByTestId('pizarra-ticket')).toBeVisible();
}

async function choose(page: Page, outcomes: readonly [Outcome, Outcome, Outcome]): Promise<void> {
  for (let index = 0; index < outcomes.length; index += 1) {
    await market(page, index, outcomes[index]!).click();
  }
  await expect(page.getByRole('button', { name: 'BLOQUEAR JUGADA' })).toBeEnabled();
}

async function lockAndSettleInstant(
  page: Page,
  decision: 'cash' | 'chase' = 'chase',
): Promise<void> {
  await page.getByRole('button', { name: 'BLOQUEAR JUGADA' }).click();
  const machine = page.getByRole('main', { name: /La Pizarra/ });
  await expect(machine).toHaveAttribute('data-phase', /cashout|jugada_result/);

  if (await page.getByTestId('pizarra-cashout').isVisible()) {
    if (decision === 'cash') await page.getByRole('button', { name: /^COBRAR \d+$/ }).click();
    else await page.getByRole('button', { name: /^AGUANTAR POR \d+$/ }).click();
  }

  await expect(page.getByTestId('jugada-result')).toBeVisible();
  await expect(machine).toHaveAttribute('data-phase', 'jugada_result');
}

async function reachCabalaDrawer(page: Page, seed = PERFECTA_SEED): Promise<void> {
  await openPizarra(page, seed);
  await choose(page, THREE_LOCALS);
  await lockAndSettleInstant(page);
  await page.getByRole('button', { name: 'ABRIR CAJÓN' }).click();
  await expect(page.getByTestId('cabala-drawer')).toBeVisible();
  await expect(page.getByTestId('cabala-offer')).toHaveCount(4);
}

async function equip(page: Page, name: string): Promise<void> {
  await page.getByRole('button', { name: new RegExp(`^Equipar ${name}`) }).click();
  await expect(page.getByTestId('cabala-drawer')).toBeHidden();
  await expect(page.getByRole('main', { name: /La Pizarra/ })).toHaveAttribute('data-phase', 'build');
}

async function expectNoOverflow(page: Page): Promise<void> {
  const dimensions = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    scrollHeight: document.documentElement.scrollHeight,
    clientHeight: document.documentElement.clientHeight,
  }));
  expect(dimensions.scrollWidth).toBeLessThanOrEqual(dimensions.clientWidth);
  expect(dimensions.scrollHeight).toBeLessThanOrEqual(dimensions.clientHeight);
}

async function expectInsideViewport(page: Page, locator: Locator): Promise<void> {
  const box = await locator.boundingBox();
  const viewport = page.viewportSize();
  expect(box).not.toBeNull();
  expect(viewport).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport!.width);
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport!.height);
}

test('completes one ordinary three-Jugada Fecha and restarts cleanly', async ({ page }) => {
  const errors = captureErrors(page);
  await openPizarra(page);

  await choose(page, THREE_LOCALS);
  await lockAndSettleInstant(page);
  await page.getByRole('button', { name: 'ABRIR CAJÓN' }).click();
  await equip(page, 'LA X MARCADA');

  await choose(page, ['LOCAL', 'EMPATE', 'VISITANTE']);
  await lockAndSettleInstant(page, 'cash');
  await page.getByRole('button', { name: 'ARMAR JUGADA 3' }).click();

  await choose(page, THREE_LOCALS);
  await lockAndSettleInstant(page, 'chase');
  await page.getByRole('button', { name: 'CERRAR FECHA' }).click();

  await expect(page.getByTestId('pizarra-final')).toBeVisible();
  await expect(page.getByTestId('jugada-history')).toHaveCount(3);
  await page.getByRole('button', { name: 'OTRA PIZARRA' }).click();
  await expect(page.getByRole('main', { name: /La Pizarra/ })).toHaveAttribute('data-phase', 'build');
  await expect(page.getByTestId('fecha-score')).toHaveText('0');
  await expect(page.getByLabel('Jugada 1 de 3')).toBeVisible();
  expect(errors).toEqual([]);
});

test('banks the exact first-two-leg value at Cash Out', async ({ page }) => {
  const errors = captureErrors(page);
  await openPizarra(page);
  await choose(page, PERFECTA_PICKS);
  await page.getByRole('button', { name: 'BLOQUEAR JUGADA' }).click();

  const decision = page.getByTestId('pizarra-cashout');
  await expect(decision).toBeVisible();
  await expect(decision).toContainText('DOS BANCADAS · FALTA UNA');
  const cashButton = page.getByRole('button', { name: /^COBRAR \d+$/ });
  const banked = Number((await cashButton.innerText()).match(/\d+/)?.[0] ?? 0);
  expect(banked).toBe(35);
  await cashButton.click();

  const result = page.getByTestId('jugada-result');
  await expect(result).toContainText('JUGADA COBRADA');
  await expect(result.locator('.pizarra-result__score')).toHaveText(`+${banked}`);
  await expect(page.getByTestId('fecha-score')).toHaveText(String(banked));
  await expect(result).toContainText('NO REVELADA');
  expect(errors).toEqual([]);
});

test('chases and lands a deterministic ESCALERA Perfecta', async ({ page }) => {
  const errors = captureErrors(page);
  await openPizarra(page);
  await choose(page, PERFECTA_PICKS);
  await expect(page.getByTestId('active-pattern')).toContainText('ESCALERA DE CUOTA');
  await page.getByRole('button', { name: 'BLOQUEAR JUGADA' }).click();
  await expect(page.getByTestId('pizarra-cashout')).toBeVisible();
  await page.getByRole('button', { name: /^AGUANTAR POR \d+$/ }).click();

  const result = page.getByTestId('jugada-result');
  await expect(result).toContainText('PERFECTA');
  await expect(result.locator('.pizarra-result__score')).toHaveText('+216');
  await expect(result.getByText('PEGÓ', { exact: true })).toHaveCount(3);
  await expect(page.getByTestId('fecha-score')).toHaveText('216');
  expect(errors).toEqual([]);
});

test('stamps each revealed leg before La Tele advances', async ({ page }) => {
  const errors = captureErrors(page);
  await openPizarra(page, PERFECTA_SEED, { instant: false });
  await choose(page, PERFECTA_PICKS);
  await page.getByRole('button', { name: 'BLOQUEAR JUGADA' }).click();

  const impact = page.locator('.leg-impact');
  await expect(impact).toBeVisible({ timeout: 3_900 });
  await expect(impact).toContainText('FOCO · PATA 1/3');
  await expect(impact).toContainText('PEGÓ');
  await expect(impact).toContainText('VALOR BANCADO +4');
  await expect(page.getByTestId('pizarra-ticket')).toContainText('PEGÓ');
  expect(errors).toEqual([]);
});

const immediateCabalaCases: readonly {
  id: Exclude<CabalaId, 'BOLETO_GRAPADO'>;
  name: string;
  seed: string;
  verify: (page: Page) => Promise<void>;
}[] = [
  {
    id: 'LA_X_MARCADA',
    name: 'LA X MARCADA',
    seed: 'pizarra-rebase-01',
    verify: async (page) => {
      await expect(page.getByText('CÁBALA · RUEDA MODIFICADA')).toHaveCount(1);
      await expect(page.locator('.fixture-cartridge__market-cabala')).toHaveCount(1);
      await expect(page.getByTestId('pattern-board')).toContainText(/X \d → \d FICHAS/);
    },
  },
  {
    id: 'GUALICHO_VISITANTE',
    name: 'GUALICHO VISITANTE',
    seed: 'pizarra-rebase-01',
    verify: async (page) => {
      await expect(page.getByTestId('pattern-board')).toContainText(/VALORES GANAN \+5/);
      expect(await page.locator('.fixture-cartridge__market-cabala').count()).toBeGreaterThan(0);
    },
  },
  {
    id: 'PIZARRA_VIEJA',
    name: 'PIZARRA VIEJA',
    seed: 'pizarra-rebase-01',
    verify: async (page) => {
      await expect(page.locator('[data-pattern-id="TRIDENTE"]')).toContainText('x3');
      await expect(page.getByTestId('pattern-board')).toContainText('TRIDENTE x2 → x3');
    },
  },
  {
    id: 'PATA_DE_CONEJO',
    name: 'PATA DE CONEJO',
    seed: PERFECTA_SEED,
    verify: async (page) => {
      await expect(page.getByTestId('pattern-board')).toContainText('ANCLAS GANAN +6');
      expect(await page.locator('.fixture-cartridge__market-cabala').count()).toBeGreaterThan(0);
    },
  },
  {
    id: 'DADO_MUFA',
    name: 'DADO MUFA',
    seed: PERFECTA_SEED,
    verify: async (page) => {
      await expect(page.getByTestId('pattern-board')).toContainText('BOMBAS GANAN +6');
      expect(await page.locator('.fixture-cartridge__market-cabala').count()).toBeGreaterThan(0);
    },
  },
];

for (const cabala of immediateCabalaCases) {
  test(`${cabala.name} visibly changes the next build`, async ({ page }) => {
    const errors = captureErrors(page);
    await reachCabalaDrawer(page, cabala.seed);
    await equip(page, cabala.name);
    await expect(page.getByLabel(cabala.name, { exact: true })).toBeVisible();
    await cabala.verify(page);
    expect(errors).toEqual([]);
  });
}

test('BOLETO GRAPADO visibly preserves half a pattern on its one-miss seed', async ({ page }) => {
  const errors = captureErrors(page);
  await reachCabalaDrawer(page, GRAPADO_SEED);
  await equip(page, 'BOLETO GRAPADO');

  // Jugada 2 truth for this seed is LOCAL / EMPATE / LOCAL. Three LOCAL
  // picks therefore produce exactly one miss and activate the scoring hook.
  await choose(page, THREE_LOCALS);
  await lockAndSettleInstant(page);
  const result = page.getByTestId('jugada-result');
  await expect(result).toContainText('GRAPADO');
  await expect(result).toContainText('BOLETO GRAPADO');
  await expect(result).toContainText('PATRÓN 5 → 2.5');
  expect(errors).toEqual([]);
});

test('supports the critical Perfecta route from the keyboard', async ({ page }) => {
  await openPizarra(page);
  for (const [index, outcome] of PERFECTA_PICKS.entries()) {
    const button = market(page, index, outcome);
    await button.focus();
    await page.keyboard.press(index === 1 ? 'Space' : 'Enter');
    await expect(button).toHaveAttribute('aria-pressed', 'true');
  }

  const lock = page.getByRole('button', { name: 'BLOQUEAR JUGADA' });
  await lock.focus();
  await page.keyboard.press('Enter');
  const cash = page.getByRole('button', { name: /^COBRAR \d+$/ });
  await expect(cash).toBeFocused();
  await page.keyboard.press('Tab');
  const chase = page.getByRole('button', { name: /^AGUANTAR POR \d+$/ });
  await expect(chase).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('jugada-result')).toContainText('PERFECTA');
});

test('keeps classic mode available for comparison', async ({ page }) => {
  const errors = captureErrors(page);
  await page.goto('/?mode=classic&clock=instant&seed=pizarra-classic-smoke');
  await expect(page).toHaveTitle(/Combinada/);
  await expect(page.getByRole('heading', { name: 'CARTELERA' })).toBeVisible();
  await expect(page.getByTestId('fixture')).toHaveCount(3);
  expect(errors).toEqual([]);
});

for (const viewport of [
  { width: 1280, height: 720 },
  { width: 1600, height: 900 },
  { width: 1920, height: 1080 },
] as const) {
  test(`fits the complete machine at ${viewport.width}×${viewport.height}`, async ({ page }) => {
    const errors = captureErrors(page);
    await page.setViewportSize(viewport);
    await openPizarra(page);
    await expectNoOverflow(page);
    await expectInsideViewport(page, page.getByTestId('pattern-board'));
    await expectInsideViewport(page, page.getByTestId('pizarra-ticket'));
    await expectInsideViewport(page, page.getByRole('button', { name: 'BLOQUEAR JUGADA' }));
    expect(errors).toEqual([]);
  });
}

test('regenerates the seven-frame visual rebase comparison set', async ({ page }) => {
  test.slow();
  await mkdir(REPORT_DIR, { recursive: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await openPizarra(page, PERFECTA_SEED, { instant: false, reducedMotion: false });

  await page.screenshot({ path: resolve(REPORT_DIR, 'board-empty.png') });
  await choose(page, PERFECTA_PICKS);
  await expect(page.getByTestId('active-pattern')).toContainText('ESCALERA DE CUOTA');
  await page.screenshot({ path: resolve(REPORT_DIR, 'pattern-active.png') });

  await page.getByRole('button', { name: 'Velocidad x2' }).click();
  await page.getByRole('button', { name: 'BLOQUEAR JUGADA' }).click();
  await expect(page.getByRole('main', { name: /La Pizarra/ })).toHaveAttribute('data-phase', 'reveal');
  await page.waitForTimeout(680);
  await page.screenshot({ path: resolve(REPORT_DIR, 'reveal.png') });
  await page.getByRole('button', { name: 'Velocidad x4' }).click();

  await expect(page.getByTestId('pizarra-cashout')).toBeVisible({ timeout: 3_000 });
  await page.waitForTimeout(360);
  await page.screenshot({ path: resolve(REPORT_DIR, 'cashout.png') });
  await page.getByRole('button', { name: /^AGUANTAR POR \d+$/ }).click();
  await expect(page.getByTestId('jugada-result')).toContainText('PERFECTA', { timeout: 2_000 });
  await page.waitForTimeout(550);
  await page.screenshot({ path: resolve(REPORT_DIR, 'perfecta.png') });

  await page.getByRole('button', { name: 'ABRIR CAJÓN' }).click();
  await equip(page, 'PIZARRA VIEJA');
  await page.screenshot({ path: resolve(REPORT_DIR, 'cabala-chosen.png') });

  await choose(page, THREE_LOCALS);
  await page.getByRole('button', { name: 'BLOQUEAR JUGADA' }).click();
  await expect(page.getByRole('button', { name: 'SALTAR REVELACIÓN' })).toBeVisible({ timeout: 1_500 });
  await page.getByRole('button', { name: 'SALTAR REVELACIÓN' }).click();
  await expect(page.getByTestId('jugada-result')).toBeVisible();
  await page.getByRole('button', { name: 'ARMAR JUGADA 3' }).click();

  await choose(page, THREE_LOCALS);
  await page.getByRole('button', { name: 'BLOQUEAR JUGADA' }).click();
  await expect(page.getByRole('button', { name: 'SALTAR REVELACIÓN' })).toBeVisible({ timeout: 1_500 });
  await page.getByRole('button', { name: 'SALTAR REVELACIÓN' }).click();
  await expect(page.getByTestId('jugada-result')).toBeVisible();
  await page.getByRole('button', { name: 'CERRAR FECHA' }).click();
  await expect(page.getByTestId('pizarra-final')).toBeVisible();
  await page.screenshot({ path: resolve(REPORT_DIR, 'fecha-result.png') });
});
