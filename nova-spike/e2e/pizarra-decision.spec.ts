import { expect, test, type Locator, type Page } from '@playwright/test';

type VisibleRole = 'ANCLA' | 'NEXO' | 'BOMBA';

interface RoleMarket {
  readonly button: Locator;
  readonly fixtureId: string;
}

function captureErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function marketForRole(
  page: Page,
  role: VisibleRole,
  excludedFixtures: ReadonlySet<string> = new Set(),
): Promise<RoleMarket> {
  const candidates = page.getByRole('button', { name: new RegExp(`${role}:`) });
  for (let index = 0; index < await candidates.count(); index += 1) {
    const button = candidates.nth(index);
    const fixtureId = await button.evaluate((element) =>
      element.closest<HTMLElement>('[data-fixture-id]')?.dataset.fixtureId ?? '',
    );
    if (fixtureId !== '' && !excludedFixtures.has(fixtureId)) return { button, fixtureId };
  }
  throw new Error(`No ${role} market remains outside the excluded fixtures.`);
}

async function expectVisibleDecisionLanguage(market: Locator, role: VisibleRole): Promise<void> {
  await expect(market).toBeVisible();
  await expect(market).toContainText(role);
  await expect(market).toContainText(/\b[1-4]\/6\b/);
  await expect(market).toContainText('SI PEGA');
  await expect(market.locator('.fixture-cartridge__pattern-cue')).toHaveText(
    /FORTÍN|TRIDENTE|ESCALERA|CONTRA LA CASA|MUFA TOTAL|VALOR PURO/,
  );
}

test('makes the rebalanced build readable, editable, patterned, and keyboard-operable', async ({ page }) => {
  const errors = captureErrors(page);
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?mode=pizarra&seed=decision-loop-e2e&clock=instant');

  await expect(page).toHaveTitle('Combinada — La Pizarra');
  await expect(page.getByTestId('fixture-cartridge')).toHaveCount(4);

  const anchor = await marketForRole(page, 'ANCLA');
  const link = await marketForRole(page, 'NEXO', new Set([anchor.fixtureId]));
  const blast = await marketForRole(
    page,
    'BOMBA',
    new Set([anchor.fixtureId, link.fixtureId]),
  );

  await expectVisibleDecisionLanguage(anchor.button, 'ANCLA');
  await expectVisibleDecisionLanguage(link.button, 'NEXO');
  await expectVisibleDecisionLanguage(blast.button, 'BOMBA');

  await anchor.button.focus();
  await page.keyboard.press('Enter');
  await expect(anchor.button).toHaveAttribute('aria-pressed', 'true');

  await link.button.focus();
  await page.keyboard.press('Space');
  await expect(link.button).toHaveAttribute('aria-pressed', 'true');

  await expect(blast.button.locator('.fixture-cartridge__pattern-cue')).toContainText(
    'ENCIENDE ESCALERA DE CUOTA x3',
  );
  await blast.button.click();
  await expect(blast.button).toHaveAttribute('aria-pressed', 'true');

  const escalera = page.locator('[data-pattern-id="ESCALERA_DE_CUOTA"]');
  await expect(escalera).toContainText('ACTIVO');
  await expect(page.getByTestId('active-pattern')).toContainText('ESCALERA DE CUOTA');

  const ticket = page.getByTestId('pizarra-ticket');
  await expect(ticket).toContainText('1 ANCLA · 1 NEXO · 1 BOMBA');
  await expect(ticket).toContainText('TECHO PERFECTA');
  await expect(ticket.locator('.ticket-tray__perfecta dd')).toHaveText(/^\d+$/);
  await expect(ticket.locator('.ticket-tray__pace')).toContainText(
    /NECESITÁS \d+ ESTA JUGADA/,
  );
  await expect(ticket.locator('.ticket-tray__pace')).toContainText('SUPERA EL RITMO');

  const blastCartridge = page.locator(`[data-fixture-id="${blast.fixtureId}"]`);
  const linkReplacement = blastCartridge.getByRole('button', { name: /NEXO:/ }).first();
  const anchorReplacement = blastCartridge.getByRole('button', { name: /ANCLA:/ }).first();
  const replacement = await linkReplacement.count() > 0 ? linkReplacement : anchorReplacement;
  await expect(replacement).toBeVisible();
  await replacement.click();

  await expect(blast.button).toHaveAttribute('aria-pressed', 'false');
  await expect(replacement).toHaveAttribute('aria-pressed', 'true');
  await expect(escalera).not.toContainText('ACTIVO');
  await expect(page.getByTestId('active-pattern')).not.toContainText('ESCALERA DE CUOTA');

  await blast.button.focus();
  await page.keyboard.press('Enter');
  await expect(blast.button).toHaveAttribute('aria-pressed', 'true');
  await expect(replacement).toHaveAttribute('aria-pressed', 'false');
  await expect(escalera).toContainText('ACTIVO');
  await expect(ticket).toContainText('1 ANCLA · 1 NEXO · 1 BOMBA');

  const dimensions = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: document.documentElement.clientWidth,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: document.documentElement.clientHeight,
    bodyWidth: document.body.scrollWidth,
    bodyHeight: document.body.scrollHeight,
  }));
  expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  expect(dimensions.bodyWidth).toBeLessThanOrEqual(dimensions.viewportWidth);
  expect(dimensions.documentHeight).toBeLessThanOrEqual(dimensions.viewportHeight);
  expect(dimensions.bodyHeight).toBeLessThanOrEqual(dimensions.viewportHeight);
  expect(errors).toEqual([]);
});
