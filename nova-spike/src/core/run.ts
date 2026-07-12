import { RUN_TUNING } from './tuning';
import type { FechaNumber } from './types';

export type RunLedgerKind = 'STARTING_SALDO' | 'STAKE_DEBIT' | 'BASE_CREDIT' | 'CABALA_CREDIT' | 'QUOTA_DEBIT';

export interface RunLedgerEntry {
  readonly id: string;
  readonly kind: RunLedgerKind;
  readonly amount: number;
  readonly saldoAfter: number;
  readonly fecha: FechaNumber | null;
}

export interface RunLedger {
  readonly saldo: number;
  readonly entries: readonly RunLedgerEntry[];
}

export function createRunLedger(startingSaldo: number = RUN_TUNING.startingSaldo): RunLedger {
  const opening = Object.freeze({ id: 'run-ledger-1', kind: 'STARTING_SALDO' as const, amount: startingSaldo, saldoAfter: startingSaldo, fecha: null });
  return Object.freeze({ saldo: startingSaldo, entries: Object.freeze([opening]) });
}

export function appendRunLedger(
  ledger: RunLedger,
  kind: Exclude<RunLedgerKind, 'STARTING_SALDO'>,
  amount: number,
  fecha: FechaNumber | null,
): RunLedger {
  if (!Number.isSafeInteger(amount)) throw new RangeError('El movimiento de Saldo debe ser entero.');
  const entry = Object.freeze({
    id: `run-ledger-${ledger.entries.length + 1}`,
    kind,
    amount,
    saldoAfter: ledger.saldo + amount,
    fecha,
  });
  return Object.freeze({ saldo: entry.saldoAfter, entries: Object.freeze([...ledger.entries, entry]) });
}

export function payFinalQuota(ledger: RunLedger): { readonly ledger: RunLedger; readonly won: boolean; readonly shortfall: number } {
  if (ledger.saldo < RUN_TUNING.finalQuota) {
    return Object.freeze({ ledger, won: false, shortfall: RUN_TUNING.finalQuota - ledger.saldo });
  }
  return Object.freeze({
    ledger: appendRunLedger(ledger, 'QUOTA_DEBIT', -RUN_TUNING.finalQuota, null),
    won: true,
    shortfall: 0,
  });
}

export function runLedgerReconciles(ledger: RunLedger): boolean {
  let saldo = 0;
  for (const entry of ledger.entries) {
    saldo += entry.amount;
    if (entry.saldoAfter !== saldo) return false;
  }
  return saldo === ledger.saldo;
}
