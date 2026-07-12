export const OUTCOMES = ['LOCAL', 'EMPATE', 'VISITANTE'] as const;
export const FECHA_NUMBERS = [1, 2, 3] as const;

export type Outcome = (typeof OUTCOMES)[number];
export type FechaNumber = (typeof FECHA_NUMBERS)[number];
export type FormResult = -1 | 0 | 1;

export interface Team {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly fuerza: 1 | 2 | 3 | 4 | 5;
  readonly racha: readonly FormResult[];
  readonly localia: 1 | 2 | 3 | 4 | 5;
}

export type OutcomeValues = Readonly<Record<Outcome, number>>;

export interface Fixture {
  readonly id: string;
  readonly local: Team;
  readonly visitante: Team;
  readonly probabilities: OutcomeValues;
  readonly cuotas: OutcomeValues;
}

export interface Fecha {
  readonly id: string;
  readonly fixtures: readonly Fixture[];
}

export interface Selection {
  readonly fixtureId: string;
  readonly outcome: Outcome;
}

export interface DraftBoleto {
  readonly status: 'DRAFT';
  readonly selections: readonly Selection[];
  readonly stake: number;
  readonly combinedCuota: number;
  readonly potentialReturn: number;
}

export interface ConfirmedBoleto {
  readonly status: 'CONFIRMED';
  readonly selections: readonly Selection[];
  readonly stake: number;
  readonly combinedCuota: number;
  readonly potentialReturn: number;
}

export type Boleto = DraftBoleto | ConfirmedBoleto;

export type LedgerKind = 'STARTING_SALDO' | 'STAKE_DEBIT' | 'WIN_RETURN' | 'LOSS_RETURN' | 'CASH_OUT_RETURN' | 'CABALA_RETURN';

export interface LedgerEntry {
  readonly id: string;
  readonly kind: LedgerKind;
  readonly amount: number;
  readonly saldoAfter: number;
}

export interface Settlement {
  readonly outcome: 'WIN' | 'LOSS' | 'CASHED_OUT';
  readonly returnAmount: number;
}

export interface GameState {
  readonly schemaVersion: 1;
  readonly seed: string;
  readonly fecha: Fecha;
  readonly plannedResults: Readonly<Record<string, Outcome>>;
  readonly saldo: number;
  readonly ledger: readonly LedgerEntry[];
  readonly boleto: ConfirmedBoleto | null;
  readonly settlement: Settlement | null;
}
