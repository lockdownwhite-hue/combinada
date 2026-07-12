import { TEAMS } from '../content/teams';
import { createRng, deriveSeed, shuffled } from './rng';
import { OUTCOMES } from './types';
import type {
  Boleto,
  ConfirmedBoleto,
  DraftBoleto,
  FechaNumber,
  Fecha,
  Fixture,
  GameState,
  LedgerEntry,
  Outcome,
  OutcomeValues,
  Selection,
  Settlement,
  Team,
} from './types';

export const PROBABILITY_PRECISION = 10_000;
export const CUOTA_BOUNDS = Object.freeze({ minimum: 1.2, maximum: 8 });
export const DEFAULT_STARTING_SALDO = 100;

export type BoletoErrorCode =
  | 'INVALID_LEG_COUNT'
  | 'UNKNOWN_FIXTURE'
  | 'DUPLICATE_FIXTURE'
  | 'CONTRADICTORY_SELECTION'
  | 'INVALID_STAKE'
  | 'IMMUTABLE_BOLETO';

export class BoletoValidationError extends Error {
  constructor(readonly code: BoletoErrorCode, message: string) {
    super(message);
    this.name = 'BoletoValidationError';
  }
}

function roundTo(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function formValue(team: Team): number {
  return team.racha.reduce<number>((total, result) => total + result, 0);
}

export function calculateProbabilities(local: Team, visitante: Team): OutcomeValues {
  const localForm = formValue(local);
  const awayForm = formValue(visitante);
  const rawLocal = 1 + local.fuerza * 0.25 + localForm * 0.07 + local.localia * 0.06;
  const rawAway = 1 + visitante.fuerza * 0.25 + awayForm * 0.07;
  const rawDraw = 0.78 + (5 - Math.abs(local.fuerza - visitante.fuerza)) * 0.055 - Math.abs(localForm - awayForm) * 0.015;
  const total = rawLocal + rawDraw + rawAway;

  const localUnits = Math.round((rawLocal / total) * PROBABILITY_PRECISION);
  const drawUnits = Math.round((rawDraw / total) * PROBABILITY_PRECISION);
  const awayUnits = PROBABILITY_PRECISION - localUnits - drawUnits;

  return Object.freeze({
    LOCAL: localUnits / PROBABILITY_PRECISION,
    EMPATE: drawUnits / PROBABILITY_PRECISION,
    VISITANTE: awayUnits / PROBABILITY_PRECISION,
  });
}

function probabilityToCuota(probability: number): number {
  const bookmakerFactor = 0.94;
  return Math.min(CUOTA_BOUNDS.maximum, Math.max(CUOTA_BOUNDS.minimum, roundTo(bookmakerFactor / probability, 2)));
}

export function calculateCuotas(probabilities: OutcomeValues): OutcomeValues {
  return Object.freeze({
    LOCAL: probabilityToCuota(probabilities.LOCAL),
    EMPATE: probabilityToCuota(probabilities.EMPATE),
    VISITANTE: probabilityToCuota(probabilities.VISITANTE),
  });
}

export function generateFecha(seed: string, fechaNumber: FechaNumber = 1): Fecha {
  const rng = createRng(deriveSeed(seed, 'fixtures'));
  const teams = shuffled(TEAMS, rng);
  const fixtures: Fixture[] = [];

  for (let index = 0; index < teams.length; index += 2) {
    const local = teams[index]!;
    const visitante = teams[index + 1]!;
    const probabilities = calculateProbabilities(local, visitante);
    fixtures.push(Object.freeze({
      id: `fecha-${fechaNumber}-partido-${fixtures.length + 1}`,
      local,
      visitante,
      probabilities,
      cuotas: calculateCuotas(probabilities),
    }));
  }

  return Object.freeze({ id: `fecha-${fechaNumber}`, fixtures: Object.freeze(fixtures) });
}

export function planResults(seed: string, fecha: Fecha): Readonly<Record<string, Outcome>> {
  const rng = createRng(deriveSeed(seed, 'outcomes'));
  const results: Record<string, Outcome> = {};

  for (const fixture of fecha.fixtures) {
    const roll = rng.next();
    const outcome = roll < fixture.probabilities.LOCAL
      ? 'LOCAL'
      : roll < fixture.probabilities.LOCAL + fixture.probabilities.EMPATE
        ? 'EMPATE'
        : 'VISITANTE';
    results[fixture.id] = outcome;
  }

  return Object.freeze(results);
}

function validateSelections(fixtures: readonly Fixture[], selections: readonly Selection[]): void {
  if (selections.length < 2 || selections.length > 3) {
    throw new BoletoValidationError('INVALID_LEG_COUNT', 'El boleto debe tener dos o tres piernas.');
  }

  const fixtureIds = new Set(fixtures.map((fixture) => fixture.id));
  const selectedByFixture = new Map<string, Outcome>();
  for (const selection of selections) {
    if (!fixtureIds.has(selection.fixtureId)) {
      throw new BoletoValidationError('UNKNOWN_FIXTURE', 'El partido elegido no pertenece a esta Fecha.');
    }
    const previous = selectedByFixture.get(selection.fixtureId);
    if (previous === selection.outcome) {
      throw new BoletoValidationError('DUPLICATE_FIXTURE', 'Un partido no puede aparecer dos veces.');
    }
    if (previous !== undefined) {
      throw new BoletoValidationError('CONTRADICTORY_SELECTION', 'Un partido no puede tener dos pronósticos.');
    }
    selectedByFixture.set(selection.fixtureId, selection.outcome);
  }
}

export function calculateCombinedCuota(fixtures: readonly Fixture[], selections: readonly Selection[]): number {
  const fixturesById = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
  const combined = selections.reduce((total, selection) => {
    const fixture = fixturesById.get(selection.fixtureId);
    if (fixture === undefined) {
      throw new BoletoValidationError('UNKNOWN_FIXTURE', 'El partido elegido no pertenece a esta Fecha.');
    }
    return total * fixture.cuotas[selection.outcome];
  }, 1);
  return roundTo(combined, 2);
}

export function createBoleto(fecha: Fecha, selections: readonly Selection[], stake: number): DraftBoleto {
  validateSelections(fecha.fixtures, selections);
  if (!Number.isSafeInteger(stake) || stake <= 0) {
    throw new BoletoValidationError('INVALID_STAKE', 'La apuesta debe ser un entero positivo de Saldo.');
  }
  const combinedCuota = calculateCombinedCuota(fecha.fixtures, selections);
  return {
    status: 'DRAFT',
    selections: selections.map((selection) => ({ ...selection })),
    stake,
    combinedCuota,
    potentialReturn: Math.round(stake * combinedCuota),
  };
}

function freezeConfirmed(boleto: ConfirmedBoleto): ConfirmedBoleto {
  for (const selection of boleto.selections) {
    Object.freeze(selection);
  }
  Object.freeze(boleto.selections);
  return Object.freeze(boleto);
}

export function confirmBoleto(boleto: Boleto): ConfirmedBoleto {
  if (boleto.status === 'CONFIRMED') {
    throw new BoletoValidationError('IMMUTABLE_BOLETO', 'El boleto confirmado no puede modificarse.');
  }
  return freezeConfirmed({
    ...boleto,
    status: 'CONFIRMED',
    selections: boleto.selections.map((selection) => ({ ...selection })),
  });
}

export function settleBoleto(
  boleto: ConfirmedBoleto,
  results: Readonly<Record<string, Outcome>>,
): Settlement {
  const won = boleto.selections.every((selection) => results[selection.fixtureId] === selection.outcome);
  return Object.freeze({
    outcome: won ? 'WIN' : 'LOSS',
    returnAmount: won ? boleto.potentialReturn : 0,
  });
}

function ledgerEntry(id: string, kind: LedgerEntry['kind'], amount: number, previousSaldo: number): LedgerEntry {
  return Object.freeze({ id, kind, amount, saldoAfter: previousSaldo + amount });
}

export function generateGame(
  seed: string,
  startingSaldo = DEFAULT_STARTING_SALDO,
  fechaNumber: FechaNumber = 1,
): GameState {
  if (!Number.isSafeInteger(startingSaldo) || startingSaldo < 0) {
    throw new RangeError('El Saldo inicial debe ser un entero no negativo.');
  }
  const fecha = generateFecha(seed, fechaNumber);
  const opening = ledgerEntry('ledger-1', 'STARTING_SALDO', startingSaldo, 0);
  return {
    schemaVersion: 1,
    seed,
    fecha,
    plannedResults: planResults(seed, fecha),
    saldo: startingSaldo,
    ledger: [opening],
    boleto: null,
    settlement: null,
  };
}

export function placeBoleto(state: GameState, draft: DraftBoleto): GameState {
  if (state.boleto !== null) {
    throw new BoletoValidationError('IMMUTABLE_BOLETO', 'Esta Fecha ya tiene un boleto confirmado.');
  }
  if (draft.stake > state.saldo) {
    throw new BoletoValidationError('INVALID_STAKE', 'El Saldo no alcanza para esa apuesta.');
  }
  const boleto = confirmBoleto(draft);
  const debit = ledgerEntry(`ledger-${state.ledger.length + 1}`, 'STAKE_DEBIT', -boleto.stake, state.saldo);
  return { ...state, saldo: debit.saldoAfter, ledger: [...state.ledger, debit], boleto };
}

export function settleGame(state: GameState): GameState {
  if (state.boleto === null || state.settlement !== null) {
    throw new Error('El juego requiere un boleto confirmado y pendiente.');
  }
  const settlement = settleBoleto(state.boleto, state.plannedResults);
  const kind = settlement.outcome === 'WIN' ? 'WIN_RETURN' : 'LOSS_RETURN';
  const credit = ledgerEntry(`ledger-${state.ledger.length + 1}`, kind, settlement.returnAmount, state.saldo);
  return { ...state, saldo: credit.saldoAfter, ledger: [...state.ledger, credit], settlement };
}

export function cashOutGame(state: GameState, offer: number): GameState {
  if (state.boleto === null || state.settlement !== null) {
    throw new Error('El Cash Out requiere un boleto confirmado y pendiente.');
  }
  if (!Number.isSafeInteger(offer) || offer < 0 || offer > state.boleto.potentialReturn) {
    throw new RangeError('La oferta de Cash Out no es válida.');
  }
  const settlement: Settlement = Object.freeze({ outcome: 'CASHED_OUT', returnAmount: offer });
  const credit = ledgerEntry(`ledger-${state.ledger.length + 1}`, 'CASH_OUT_RETURN', offer, state.saldo);
  return { ...state, saldo: credit.saldoAfter, ledger: [...state.ledger, credit], settlement };
}

export function creditCabalaGame(state: GameState, amount: number): GameState {
  if (state.boleto === null || state.settlement === null) {
    throw new Error('El crédito de cábala requiere un boleto resuelto.');
  }
  if (!Number.isSafeInteger(amount)) throw new RangeError('Modificador de cábala inválido.');
  if (state.saldo + amount < 0) throw new RangeError('La cábala no puede dejar un Saldo negativo.');
  if (amount === 0) return state;
  const credit = ledgerEntry(`ledger-${state.ledger.length + 1}`, 'CABALA_RETURN', amount, state.saldo);
  return { ...state, saldo: credit.saldoAfter, ledger: [...state.ledger, credit] };
}

export function ledgerReconciles(state: GameState): boolean {
  let saldo = 0;
  for (const entry of state.ledger) {
    saldo += entry.amount;
    if (!Number.isSafeInteger(entry.amount) || entry.saldoAfter !== saldo) {
      return false;
    }
  }
  return saldo === state.saldo;
}

export function serializeGameState(state: GameState): string {
  return JSON.stringify(state);
}

export function deserializeGameState(json: string): GameState {
  const state = JSON.parse(json) as GameState;
  if (state.schemaVersion !== 1) {
    throw new Error('Versión de partida incompatible.');
  }
  return state.boleto === null
    ? state
    : { ...state, boleto: freezeConfirmed(state.boleto) };
}
