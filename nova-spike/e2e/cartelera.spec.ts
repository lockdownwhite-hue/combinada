import { expect, test, type Locator, type Page } from '@playwright/test';

type Outcome = 'LOCAL' | 'EMPATE' | 'VISITANTE';
type Decision = 'COBRAR' | 'SEGUIR';

const COMPLEMENTS: Readonly<Record<string, { partner: string; synergy: string }>> = {
  'TIZA BLANCA': { partner: 'BORDE ROJO', synergy: 'PIZARRA LIMPIA' },
  'LA X MARCADA': { partner: 'PULSO FIRME', synergy: 'DOBLE PULSO' },
  'CONTRA LA PIZARRA': { partner: 'MONEDA RAYADA', synergy: 'GOLPE LARGO' },
  'COMPROBANTE SELLADO': { partner: 'SAL NEGRA', synergy: 'RED DE SEGURIDAD' },
};

const CASH_OUT_SCENARIOS = {
  attractive: { seed: 'cashout-audit-7::fecha-2', outcomes: ['VISITANTE', 'VISITANTE'] as const, ratio: [0.4, 1] as const },
  hold: { seed: 'cashout-audit-1::fecha-1', outcomes: ['VISITANTE', 'VISITANTE'] as const, ratio: [0, 0.14] as const },
  ambiguous: { seed: 'cashout-audit-1::fecha-2', outcomes: ['VISITANTE', 'LOCAL'] as const, ratio: [0.18, 0.35] as const },
};

function market(page: Page, fixtureIndex: number, outcome: Outcome): Locator {
  return page.getByTestId('fixture').nth(fixtureIndex).locator(`button[data-outcome="${outcome}"]`);
}

async function useReducedMotion(page: Page): Promise<void> {
  const control = page.getByRole('button', { name: 'Movimiento reducido' });
  if (await control.getAttribute('aria-pressed') !== 'true') await control.click();
}

async function openBuilder(page: Page, seed = 'spike-cartelera-01', reducedMotion = true): Promise<void> {
  await page.goto(`/?mode=classic&clock=instant&seed=${encodeURIComponent(seed)}`);
  if (reducedMotion) await useReducedMotion(page);
  await expect(page.getByRole('heading', { name: 'CARTELERA' })).toBeVisible();
}

async function chooseTwoLegs(page: Page, outcomes: readonly [Outcome, Outcome] = ['LOCAL', 'EMPATE']): Promise<void> {
  await market(page, 0, outcomes[0]).click();
  await market(page, 1, outcomes[1]).click();
}

async function printAndStartTele(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'IMPRIMIR BOLETO' }).click();
  await page.getByRole('button', { name: 'ENCENDER LA TELE' }).click();
  await expect(page.getByRole('dialog', { name: 'CASH OUT' })).toBeVisible();
}

async function buildAndStartTele(
  page: Page,
  options: { seed?: string; outcomes?: readonly [Outcome, Outcome]; reducedMotion?: boolean } = {},
): Promise<void> {
  await openBuilder(page, options.seed, options.reducedMotion ?? true);
  await chooseTwoLegs(page, options.outcomes);
  await printAndStartTele(page);
}

function numberFrom(text: string): number {
  return Number(text.match(/\d+(?:[.,]\d+)?/)?.[0].replace(',', '.') ?? 0);
}

async function cashOutValues(page: Page): Promise<{ offer: number; payout: number }> {
  const cash = page.getByTestId('cash-out');
  return {
    offer: numberFrom(await cash.getByRole('button', { name: /COBRAR \d+ Saldo/ }).innerText()),
    payout: numberFrom(await cash.getByRole('button', { name: 'SEGUIR', exact: true }).innerText()),
  };
}

async function settleCurrentFecha(page: Page, decision: Decision): Promise<void> {
  if (decision === 'COBRAR') await page.getByRole('button', { name: /COBRAR \d+ Saldo/ }).click();
  else await page.getByRole('button', { name: 'SEGUIR', exact: true }).click();
  await expect(page.getByTestId('settlement')).toBeVisible();
  await expect(page.getByTestId('payout-cascade')).toBeVisible();
  await expect(page.getByTestId('payout-cascade')).toHaveAttribute('data-cascade-complete', 'true');
}

async function playCurrentFecha(page: Page, decision: Decision, outcomes: readonly [Outcome, Outcome] = ['LOCAL', 'EMPATE']): Promise<void> {
  await chooseTwoLegs(page, outcomes);
  await printAndStartTele(page);
  await settleCurrentFecha(page, decision);
}

async function openCashOutScenario(
  page: Page,
  scenario: (typeof CASH_OUT_SCENARIOS)[keyof typeof CASH_OUT_SCENARIOS],
): Promise<{ offer: number; payout: number }> {
  await buildAndStartTele(page, { seed: scenario.seed, outcomes: scenario.outcomes });
  const values = await cashOutValues(page);
  expect(values.offer / values.payout).toBeGreaterThanOrEqual(scenario.ratio[0]);
  expect(values.offer / values.payout).toBeLessThanOrEqual(scenario.ratio[1]);
  await expect(page.getByTestId('cash-out')).toContainText(/ALCANZA LA CUOTA|TODAVÍA FALTAN \d+/);
  return values;
}

async function expectNoPageOverflow(page: Page): Promise<void> {
  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
    height: document.documentElement.scrollHeight,
    viewportHeight: window.innerHeight,
  }));
  expect(dimensions.width).toBeLessThanOrEqual(dimensions.viewportWidth);
  expect(dimensions.height).toBeLessThanOrEqual(dimensions.viewportHeight);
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

function captureErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

test('starts with a readable three-fixture board and disabled print action', async ({ page }) => {
  await openBuilder(page);
  await expect(page.getByRole('main', { name: /corrida de tres Fechas/ })).toBeVisible();
  await expect(page.getByTestId('fixture')).toHaveCount(3);
  for (let index = 0; index < 3; index += 1) {
    await expect(market(page, index, 'LOCAL')).toHaveAttribute('aria-pressed', 'false');
    await expect(market(page, index, 'EMPATE')).toHaveAttribute('aria-label', /: X, cuota/);
    await expect(market(page, index, 'VISITANTE')).toHaveAttribute('aria-pressed', 'false');
  }
  await expect(page.getByTestId('boleto')).toContainText('BOLETO VACÍO');
  await expect(page.getByRole('button', { name: 'IMPRIMIR BOLETO' })).toBeDisabled();
});

test('builds, prints, animates, and locks a two-leg boleto', async ({ page }) => {
  await openBuilder(page);
  await chooseTwoLegs(page);
  await expect(page.getByTestId('boleto')).toContainText('CUOTA COMBINADA');
  await expect(page.getByTestId('boleto')).toContainText('POSIBLE COBRO');
  await page.getByRole('button', { name: 'IMPRIMIR BOLETO' }).click();
  await expect(page.getByTestId('boleto')).toContainText('BOLETO IMPRESO');
  await expect(page.getByTestId('boleto')).toHaveAttribute('data-feed-complete', 'true');
  await expect(page.getByTestId('fixture').locator('button[aria-pressed="true"]')).toHaveCount(2);
  expect(await page.getByTestId('fixture').locator('button[data-outcome]').evaluateAll((buttons) => (
    buttons.every((button) => button instanceof HTMLButtonElement && button.disabled)
  ))).toBe(true);
});

test('replaces and removes a same-fixture selection', async ({ page }) => {
  await openBuilder(page);
  const local = market(page, 0, 'LOCAL');
  const visitante = market(page, 0, 'VISITANTE');
  await local.click();
  await visitante.click();
  await expect(local).toHaveAttribute('aria-pressed', 'false');
  await expect(visitante).toHaveAttribute('aria-pressed', 'true');
  await visitante.click();
  await expect(visitante).toHaveAttribute('aria-pressed', 'false');
  await expect(page.getByTestId('boleto')).toContainText('BOLETO VACÍO');
  await expect(page.getByRole('button', { name: 'IMPRIMIR BOLETO' })).toBeDisabled();
});

test('supports keyboard-only selection and printing with visible semantic state', async ({ page }) => {
  await openBuilder(page);
  const first = market(page, 0, 'LOCAL');
  const second = market(page, 1, 'EMPATE');
  await first.focus();
  await page.keyboard.press('Enter');
  await second.focus();
  await page.keyboard.press('Space');
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(second).toHaveAttribute('aria-pressed', 'true');
  const print = page.getByRole('button', { name: 'IMPRIMIR BOLETO' });
  await print.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('boleto')).toContainText('BOLETO IMPRESO');
});

test('holds through a focused Cash Out decision and explains every leg', async ({ page }) => {
  await buildAndStartTele(page);
  const dialog = page.getByRole('dialog', { name: 'CASH OUT' });
  await expect(dialog).toBeFocused();
  const offerMinute = Number(await page.getByRole('progressbar', { name: 'Progreso del partido' }).getAttribute('aria-valuenow'));
  expect(offerMinute).toBeGreaterThanOrEqual(50);
  expect(offerMinute).toBeLessThanOrEqual(73);
  await settleCurrentFecha(page, 'SEGUIR');
  await expect(page.getByTestId('overall-result')).toHaveText(/PEGÓ|CAYÓ/);
  await expect(page.getByTestId('settlement-leg')).toHaveCount(2);
  expect(await page.getByTestId('settlement-leg').evaluateAll((legs) => legs.every((leg) => (
    /PEGÓ|CAYÓ/.test(leg.textContent ?? '') && /\d+–\d+/.test(leg.textContent ?? '')
  )))).toBe(true);
});

test('credits the displayed Cash Out offer exactly once', async ({ page }) => {
  await buildAndStartTele(page);
  const { offer } = await cashOutValues(page);
  const displayedSaldo = Number(await page.getByTestId('cashout-saldo-after').innerText());
  await settleCurrentFecha(page, 'COBRAR');
  await expect(page.getByTestId('boleto')).toContainText('BOLETO COBRADO');
  await expect(page.getByTestId('credited-amount')).toHaveText(`${offer} Saldo`);
  const before = Number(await page.getByTestId('saldo-before').innerText());
  const after = Number(await page.getByTestId('saldo-after').innerText());
  expect(after).toBe(displayedSaldo);
  expect(after - before).toBe(offer);
});

test('keeps the featured event context and every live leg readable in semantic DOM', async ({ page }) => {
  await buildAndStartTele(page);
  await expect(page.getByTestId('tele')).toHaveAttribute('data-event', /INICIO|OCASIÓN|GOL|TARJETA|VAR|DESCANSO|FINAL/);
  await expect(page.getByText(/^EN FOCO ·/)).toBeVisible();
  await expect(page.getByTestId('live-match')).toHaveCount(2);
  expect(await page.getByTestId('live-match').evaluateAll((matches) => matches.every((match) => (
    /ABIERTA|A FAVOR|EN RIESGO|PEGÓ|CAYÓ/.test(match.textContent ?? '')
      && /necesita|gana|empate/.test((match.textContent ?? '').toLowerCase())
  )))).toBe(true);
});

test('can skip the payout cascade without changing its exact settlement', async ({ page }) => {
  await buildAndStartTele(page, { reducedMotion: false });
  const { offer } = await cashOutValues(page);
  await page.getByRole('button', { name: /COBRAR \d+ Saldo/ }).click();
  const cascade = page.getByTestId('payout-cascade');
  await expect(cascade).toBeVisible();
  await page.getByRole('button', { name: 'SALTAR CONTEO' }).click();
  await expect(cascade).toHaveAttribute('data-cascade-complete', 'true');
  await expect(page.getByTestId('credited-amount')).toHaveText(`${offer} Saldo`);
});

test('persists audio level and reduced motion preserves completion', async ({ page }) => {
  await openBuilder(page);
  await page.getByRole('button', { name: 'Audio alto' }).click();
  await expect(page.getByRole('button', { name: 'Audio alto' })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Audio alto' })).toHaveAttribute('aria-pressed', 'true');
  await useReducedMotion(page);
  await chooseTwoLegs(page);
  await printAndStartTele(page);
  await settleCurrentFecha(page, 'SEGUIR');
});

test('accepts an attractive audited offer using displayed values', async ({ page }) => {
  const errors = captureErrors(page);
  const { offer } = await openCashOutScenario(page, CASH_OUT_SCENARIOS.attractive);
  const displayedSaldo = Number(await page.getByTestId('cashout-saldo-after').innerText());
  await settleCurrentFecha(page, 'COBRAR');
  expect(Number(await page.getByTestId('saldo-after').innerText())).toBe(displayedSaldo);
  await expect(page.getByTestId('credited-amount')).toHaveText(`${offer} Saldo`);
  expect(errors).toEqual([]);
});

test('rejects a hold-attractive audited offer without changing match truth', async ({ page }) => {
  const errors = captureErrors(page);
  await openCashOutScenario(page, CASH_OUT_SCENARIOS.hold);
  await settleCurrentFecha(page, 'SEGUIR');
  await expect(page.getByTestId('overall-result')).toHaveText(/PEGÓ|CAYÓ/);
  expect(errors).toEqual([]);
});

test('supports both decisions in the ambiguous audited scenario', async ({ page }) => {
  const errors = captureErrors(page);
  await openCashOutScenario(page, CASH_OUT_SCENARIOS.ambiguous);
  await settleCurrentFecha(page, 'COBRAR');
  await expect(page.getByTestId('overall-result')).toHaveText('COBRADO');
  await openCashOutScenario(page, CASH_OUT_SCENARIOS.ambiguous);
  await settleCurrentFecha(page, 'SEGUIR');
  await expect(page.getByTestId('overall-result')).toHaveText(/PEGÓ|CAYÓ/);
  expect(errors).toEqual([]);
});

test('completes three Fechas, equips the guaranteed pair, shows synergy, and resets', async ({ page }) => {
  const errors = captureErrors(page);
  await openBuilder(page, 'e2e-three-fecha-synergy');

  await playCurrentFecha(page, 'COBRAR');
  await page.getByRole('button', { name: 'IR A LA AGENCIA' }).click();
  await expect(page.getByRole('heading', { name: 'AGENCIA 1/2' })).toBeVisible();
  await expect(page.getByTestId('agencia-offer')).toHaveCount(3);
  const firstName = (await page.getByTestId('agencia-offer').first().getByRole('heading', { level: 3 }).innerText()).trim();
  const pair = COMPLEMENTS[firstName];
  expect(pair).toBeDefined();
  await page.getByRole('button', { name: `EQUIPAR ${firstName}` }).click();
  const fechaTwoSlots = page.getByTestId('boleto').getByTestId('cabala-slot');
  await expect(fechaTwoSlots).toHaveCount(2);
  await expect(fechaTwoSlots.first()).toContainText(firstName);

  await playCurrentFecha(page, 'COBRAR');
  await page.getByRole('button', { name: 'IR A LA AGENCIA' }).click();
  await expect(page.getByRole('heading', { name: 'AGENCIA 2/2' })).toBeVisible();
  await expect(page.getByTestId('agencia-offer').first().getByRole('heading', { level: 3 })).toHaveText(pair!.partner);
  await page.getByRole('button', { name: `EQUIPAR ${pair!.partner}` }).click();
  const fechaThreeTicket = page.getByTestId('boleto');
  await expect(fechaThreeTicket.getByTestId('active-synergy')).toHaveText(pair!.synergy);
  await expect(fechaThreeTicket.getByTestId('cabala-slot')).toHaveCount(2);
  await expect(fechaThreeTicket.getByTestId('cabala-slot').nth(1)).toContainText(pair!.partner);

  await playCurrentFecha(page, 'COBRAR');
  await expect(page.getByTestId('boleto').getByTestId('active-synergy')).toHaveText(pair!.synergy);
  await page.getByRole('button', { name: 'VER CUOTA FINAL' }).click();
  await expect(page.getByTestId('run-final')).toBeVisible();
  await expect(page.getByTestId('run-final').getByRole('heading', { level: 2 })).toHaveText(/NIVEL SUPERADO|LA CASA COBRA/);
  await expect(page.getByTestId('fecha-recap')).toHaveCount(3);
  await expect(page.getByTestId('run-final').getByTestId('active-synergy')).toHaveText(pair!.synergy);

  await page.getByRole('button', { name: 'OTRA CORRIDA' }).click();
  await expect(page.getByRole('heading', { name: 'CARTELERA' })).toBeVisible();
  await expect(page.getByTestId('boleto')).toContainText('BOLETO VACÍO');
  await expect(page.getByTestId('active-synergy')).toHaveCount(0);
  await expect(page.getByTestId('cabala-slot')).toHaveCount(2);
  await expect(page.getByTestId('cabala-slot').first()).toContainText('ESPACIO 1');
  await expect(page.getByTestId('cabala-slot').nth(1)).toContainText('ESPACIO 2');
  await expect(page.getByRole('button', { name: 'IMPRIMIR BOLETO' })).toBeDisabled();
  expect(errors).toEqual([]);
});

for (const viewport of [{ width: 1280, height: 720 }, { width: 960, height: 540 }]) {
  test(`keeps builder, Cash Out, and settlement inside ${viewport.width}×${viewport.height}`, async ({ page }) => {
    const errors = captureErrors(page);
    await page.setViewportSize(viewport);
    await openBuilder(page);
    await expectNoPageOverflow(page);
    await expectInsideViewport(page, page.getByRole('heading', { name: 'CARTELERA' }));
    await expectInsideViewport(page, page.getByTestId('boleto'));
    await expectInsideViewport(page, page.getByRole('button', { name: 'IMPRIMIR BOLETO' }));

    await chooseTwoLegs(page);
    await printAndStartTele(page);
    await expectNoPageOverflow(page);
    await expectInsideViewport(page, page.getByTestId('tele'));
    await expectInsideViewport(page, page.getByTestId('boleto'));
    await expectInsideViewport(page, page.getByRole('dialog', { name: 'CASH OUT' }));
    await expectInsideViewport(page, page.getByRole('button', { name: 'SEGUIR', exact: true }));

    await settleCurrentFecha(page, 'SEGUIR');
    await expectNoPageOverflow(page);
    await expectInsideViewport(page, page.getByTestId('settlement'));
    await expectInsideViewport(page, page.getByTestId('payout-cascade'));
    expect(errors).toEqual([]);
  });
}
