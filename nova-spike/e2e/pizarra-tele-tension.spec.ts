import { expect, test, type Page } from '@playwright/test';

const SEED = 'decision-e2e-5';
const PICKS = ['VISITANTE', 'EMPATE', 'LOCAL'] as const;

function errorsFrom(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function buildPerfectaRoute(page: Page, instant = false): Promise<void> {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/?mode=pizarra&seed=${SEED}${instant ? '&clock=instant' : ''}`);
  for (const [index, outcome] of PICKS.entries()) {
    await page.getByTestId('fixture-cartridge').nth(index).locator(`button[data-outcome="${outcome}"]`).click();
  }
  await expect(page.getByRole('button', { name: 'BLOQUEAR JUGADA' })).toBeEnabled();
}

test('turns the first two reveals into a readable pressure ramp and real Cash Out trade', async ({ page }) => {
  const errors = errorsFrom(page);
  await buildPerfectaRoute(page);
  await page.getByRole('button', { name: 'Velocidad x2' }).click();
  await page.getByRole('button', { name: 'BLOQUEAR JUGADA' }).click();

  const strip = page.getByTestId('tele-leg-strip');
  await expect(strip).toBeVisible();
  await expect(strip.locator('li')).toHaveCount(3);
  await expect(strip).toContainText('EN JUEGO');
  await expect(strip).toContainText('NECESITA VISITANTE');

  const event = page.getByTestId('tele-event');
  await expect(event).toHaveAttribute('data-beat', 'PELIGRO', { timeout: 1_600 });
  await expect(event).toContainText('PERFECTA VIVA');
  await expect(event).toContainText('DEFINICIÓN');

  const cashOut = page.getByTestId('pizarra-cashout');
  await expect(cashOut).toBeVisible({ timeout: 5_500 });
  const offer = Number(await cashOut.getAttribute('data-offer'));
  const miss = Number(await cashOut.getAttribute('data-miss'));
  const full = Number(await cashOut.getAttribute('data-full'));
  const premium = Number(await cashOut.getAttribute('data-premium'));
  const upside = Number(await cashOut.getAttribute('data-upside'));

  expect(offer).toBeGreaterThan(miss);
  expect(full).toBeGreaterThan(offer);
  expect(premium).toBe(offer - miss);
  expect(upside).toBe(full - offer);
  await expect(cashOut).toContainText(`COBRAR COMPRA +${premium} DE SEGURIDAD`);
  await expect(cashOut).toContainText(`AGUANTAR BUSCA +${upside} MÁS`);
  await expect(cashOut).toContainText(`Si falla: +${miss}`);

  const dimensions = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    height: document.documentElement.scrollHeight,
    clientHeight: document.documentElement.clientHeight,
  }));
  expect(dimensions.width).toBeLessThanOrEqual(dimensions.clientWidth);
  expect(dimensions.height).toBeLessThanOrEqual(dimensions.clientHeight);

  await page.getByRole('button', { name: `COBRAR ${offer}` }).click();
  await expect(page.getByTestId('jugada-result')).toContainText('JUGADA COBRADA');
  await expect(page.getByTestId('jugada-result')).toContainText('FUTURO VENDIDO');
  await expect(page.getByTestId('jugada-result').locator('.pizarra-result__equation')).toContainText(`+${premium}`);
  await expect(page.getByTestId('fecha-score')).toHaveText(String(offer));
  expect(errors).toEqual([]);
});

test('frames holding as one final focused pata before the Perfecta', async ({ page }) => {
  const errors = errorsFrom(page);
  await buildPerfectaRoute(page);
  await page.getByRole('button', { name: 'Velocidad x4' }).click();
  await page.getByRole('button', { name: 'BLOQUEAR JUGADA' }).click();
  await expect(page.getByTestId('pizarra-cashout')).toBeVisible({ timeout: 3_500 });
  await page.getByRole('button', { name: /^AGUANTAR POR \d+$/ }).click();

  const event = page.getByTestId('tele-event');
  await expect(event).toContainText('DOS BANCADAS · TODO EN ESTA PATA');
  await expect(page.getByTestId('tele-leg-strip').locator('.tele-leg-strip__leg--active')).toContainText('PATA 3');
  await expect(page.getByTestId('jugada-result')).toContainText('PERFECTA', { timeout: 2_500 });
  expect(errors).toEqual([]);
});

test('keeps the Cash Out dilemma readable at 960×540', async ({ page }) => {
  const errors = errorsFrom(page);
  await page.setViewportSize({ width: 960, height: 540 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`/?mode=pizarra&seed=${SEED}&clock=instant`);
  for (const [index, outcome] of PICKS.entries()) {
    await page.getByTestId('fixture-cartridge').nth(index).locator(`button[data-outcome="${outcome}"]`).click();
  }
  await page.getByRole('button', { name: 'BLOQUEAR JUGADA' }).click();

  const dialog = page.getByTestId('pizarra-cashout');
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('button', { name: /^COBRAR \d+$/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /^AGUANTAR POR \d+$/ })).toBeVisible();
  const box = await dialog.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(960);
  expect(box!.y + box!.height).toBeLessThanOrEqual(540);
  const overflow = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    height: document.documentElement.scrollHeight - document.documentElement.clientHeight,
  }));
  expect(overflow).toEqual({ width: 0, height: 0 });
  expect(errors).toEqual([]);
});
