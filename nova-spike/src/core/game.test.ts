import { describe, expect, it } from 'vitest';
import {
  BoletoValidationError,
  CUOTA_BOUNDS,
  calculateCombinedCuota,
  confirmBoleto,
  createBoleto,
  deserializeGameState,
  generateFecha,
  generateGame,
  ledgerReconciles,
  placeBoleto,
  serializeGameState,
  settleBoleto,
  settleGame,
} from './game';
import type { Fecha, Outcome, Selection } from './types';

function selectionsFor(fecha: Fecha, count: 2 | 3): Selection[] {
  return fecha.fixtures.slice(0, count).map((fixture) => ({
    fixtureId: fixture.id,
    outcome: 'LOCAL',
  }));
}

function expectBoletoError(action: () => unknown, code: BoletoValidationError['code']): void {
  try {
    action();
    throw new Error(`Expected boleto error ${code}.`);
  } catch (error) {
    expect(error).toBeInstanceOf(BoletoValidationError);
    expect((error as BoletoValidationError).code).toBe(code);
  }
}

describe('deterministic Fecha generation', () => {
  it('creates identical fixtures from the same seed', () => {
    expect(generateFecha('fixed-seed')).toEqual(generateFecha('fixed-seed'));
  });

  it('can create different fixtures from different seeds', () => {
    expect(generateFecha('seed-alpha')).not.toEqual(generateFecha('seed-beta'));
  });

  it('normalizes every probability set', () => {
    for (const fixture of generateFecha('probabilities').fixtures) {
      const total = Object.values(fixture.probabilities).reduce((sum, value) => sum + value, 0);
      expect(total).toBeCloseTo(1, 10);
    }
  });

  it('keeps every cuota inside configured bounds', () => {
    for (const fixture of generateFecha('cuotas').fixtures) {
      for (const cuota of Object.values(fixture.cuotas)) {
        expect(cuota).toBeGreaterThanOrEqual(CUOTA_BOUNDS.minimum);
        expect(cuota).toBeLessThanOrEqual(CUOTA_BOUNDS.maximum);
      }
    }
  });
});

describe('classic boleto', () => {
  const fecha = generateFecha('boleto');

  it('rejects the same fixture twice', () => {
    const fixtureId = fecha.fixtures[0]!.id;
    expectBoletoError(
      () => createBoleto(fecha, [
        { fixtureId, outcome: 'LOCAL' },
        { fixtureId, outcome: 'LOCAL' },
      ], 10),
      'DUPLICATE_FIXTURE',
    );
  });

  it('rejects contradictory selections for one fixture', () => {
    const fixtureId = fecha.fixtures[0]!.id;
    expectBoletoError(
      () => createBoleto(fecha, [
        { fixtureId, outcome: 'LOCAL' },
        { fixtureId, outcome: 'VISITANTE' },
      ], 10),
      'CONTRADICTORY_SELECTION',
    );
  });

  it.each([1, 4])('rejects a %i-leg boleto', (count) => {
    const base = selectionsFor(fecha, 3);
    const selections = count === 1 ? base.slice(0, 1) : [...base, { ...base[0]! }];
    expectBoletoError(() => createBoleto(fecha, selections, 10), 'INVALID_LEG_COUNT');
  });

  it.each([2, 3] as const)('accepts a %i-leg boleto', (count) => {
    expect(createBoleto(fecha, selectionsFor(fecha, count), 10).selections).toHaveLength(count);
  });

  it('calculates the combined cuota and potential return with the central rounding policy', () => {
    const selections = selectionsFor(fecha, 2);
    const expected = Math.round(
      fecha.fixtures[0]!.cuotas.LOCAL * fecha.fixtures[1]!.cuotas.LOCAL * 100,
    ) / 100;
    expect(calculateCombinedCuota(fecha.fixtures, selections)).toBe(expected);
    expect(createBoleto(fecha, selections, 13).potentialReturn).toBe(Math.round(13 * expected));
  });

  it('freezes a confirmed boleto and rejects reconfirmation', () => {
    const boleto = confirmBoleto(createBoleto(fecha, selectionsFor(fecha, 2), 10));
    expect(Object.isFrozen(boleto)).toBe(true);
    expect(Object.isFrozen(boleto.selections)).toBe(true);
    expectBoletoError(() => confirmBoleto(boleto), 'IMMUTABLE_BOLETO');
  });

  it('settles a natural win for the full potential return', () => {
    const boleto = confirmBoleto(createBoleto(fecha, selectionsFor(fecha, 2), 10));
    const results = Object.fromEntries(boleto.selections.map((selection) => [selection.fixtureId, selection.outcome]));
    expect(settleBoleto(boleto, results)).toEqual({ outcome: 'WIN', returnAmount: boleto.potentialReturn });
  });

  it('settles any natural loss at zero', () => {
    const boleto = confirmBoleto(createBoleto(fecha, selectionsFor(fecha, 2), 10));
    const results: Record<string, Outcome> = Object.fromEntries(
      boleto.selections.map((selection) => [selection.fixtureId, selection.outcome]),
    );
    results[boleto.selections[0]!.fixtureId] = 'EMPATE';
    expect(settleBoleto(boleto, results)).toEqual({ outcome: 'LOSS', returnAmount: 0 });
  });
});

describe('state, ledger, and replay safety', () => {
  it('reconciles stake debit and settlement through the ledger', () => {
    const initial = generateGame('ledger', 100);
    const draft = createBoleto(initial.fecha, selectionsFor(initial.fecha, 2), 17);
    const settled = settleGame(placeBoleto(initial, draft));
    expect(ledgerReconciles(settled)).toBe(true);
    expect(settled.ledger.at(-1)!.amount).toBe(settled.settlement!.returnAmount);
  });

  it('round-trips game and boleto state through JSON', () => {
    const initial = generateGame('serialization', 100);
    const state = placeBoleto(initial, createBoleto(initial.fecha, selectionsFor(initial.fecha, 3), 12));
    const restored = deserializeGameState(serializeGameState(state));
    expect(restored).toEqual(state);
    expect(Object.isFrozen(restored.boleto)).toBe(true);
  });

  it('completes 100 seeded Fecha simulations without invalid values', () => {
    for (let index = 0; index < 100; index += 1) {
      const initial = generateGame(`simulation-${index}`, 100);
      const selections = initial.fecha.fixtures.slice(0, index % 2 === 0 ? 2 : 3).map((fixture) => ({
        fixtureId: fixture.id,
        outcome: initial.plannedResults[fixture.id]!,
      }));
      const state = settleGame(placeBoleto(initial, createBoleto(initial.fecha, selections, 10 + (index % 20))));
      expect(initial.fecha.fixtures).toHaveLength(3);
      expect(ledgerReconciles(state)).toBe(true);
      expect(Number.isSafeInteger(state.saldo)).toBe(true);
      expect(state.saldo).toBeGreaterThanOrEqual(0);
      for (const fixture of state.fecha.fixtures) {
        expect(Object.values(fixture.probabilities).every(Number.isFinite)).toBe(true);
        expect(Object.values(fixture.cuotas).every(Number.isFinite)).toBe(true);
      }
    }
  });
});
