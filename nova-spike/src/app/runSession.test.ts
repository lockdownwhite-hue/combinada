import { describe, expect, it } from 'vitest';
import { agenciaOffers } from '../core/cabalas';
import { createRunLedger, payFinalQuota, runLedgerReconciles } from '../core/run';
import { RUN_TUNING } from '../core/tuning';
import { createRunSession, type RunSession } from './runSession';

function reachOffer(run: RunSession): void {
  for (let guard = 0; guard < 10 && run.view().tele?.phase === 'RUNNING'; guard += 1) run.advanceTele();
  expect(run.view().tele?.phase).toBe('OFFER');
}

function cashOutFecha(run: RunSession, first: 'LOCAL' | 'EMPATE' = 'LOCAL'): void {
  const builder = run.view().builder!;
  run.toggleSelection(builder.fixtures[0]!.id, first);
  run.toggleSelection(builder.fixtures[1]!.id, 'EMPATE');
  run.confirmBoleto();
  expect(run.startTele()).toBe(true);
  reachOffer(run);
  run.acceptCashOut();
  run.skipToFinal();
  expect(run.view().tele?.phase).toBe('SETTLED');
  run.continueAfterSettlement();
}

describe('three-Fecha roguelite run', () => {
  it('visits Agencia twice, completes a two-slot build, and reaches final quota', () => {
    const run = createRunSession('three-fecha-flow');
    cashOutFecha(run);
    expect(run.view()).toMatchObject({ phase: 'AGENCIA', fecha: 1, agencia: { visit: 1, nextFecha: 2 } });
    const first = run.view().agencia!.offers[0]!;
    run.chooseCabala(first.id);
    expect(run.view()).toMatchObject({ phase: 'BUILDER', fecha: 2, hud: { activeCabalas: [{ id: first.id }] } });

    cashOutFecha(run);
    expect(run.view()).toMatchObject({ phase: 'AGENCIA', fecha: 2, agencia: { visit: 2, nextFecha: 3 } });
    expect(run.view().agencia!.offers[0]!.id).toBe(first.partnerId);
    run.chooseCabala(first.partnerId);
    expect(run.view().hud.synergy).not.toBeNull();

    cashOutFecha(run);
    expect(run.view().phase).toBe('FINAL');
    expect(run.view().final?.fechas).toHaveLength(3);
    expect(run.view().final?.activeCabalas).toHaveLength(2);
    expect(run.getAgenciaVisits()).toBe(2);
    expect(runLedgerReconciles(run.getLedger())).toBe(true);
  });

  it('fires every part of Doble Pulso visibly and only once', () => {
    const seed = Array.from({ length: 20 }, (_, index) => `double-pulse-${index}`).find((candidate) => (
      agenciaOffers(candidate, 1).some((offer) => offer.id === 'LA_X_MARCADA')
    ))!;
    const run = createRunSession(seed);
    cashOutFecha(run);
    run.chooseCabala('LA_X_MARCADA');
    cashOutFecha(run);
    expect(run.view().agencia!.offers[0]!.id).toBe('PULSO_FIRME');
    run.chooseCabala('PULSO_FIRME');

    const builder = run.view().builder!;
    run.toggleSelection(builder.fixtures[0]!.id, 'EMPATE');
    run.toggleSelection(builder.fixtures[1]!.id, 'LOCAL');
    run.confirmBoleto();
    run.startTele();
    reachOffer(run);
    const triggers = run.view().tele!.cabalaTriggers;
    expect(triggers.map((trigger) => trigger.cabalaName)).toEqual(['LA X MARCADA', 'PULSO FIRME', 'DOBLE PULSO']);
    const offer = run.view().tele!.cashOut!.amount;
    run.acceptCashOut();
    run.skipToFinal();
    expect(run.view().tele!.cabalaTriggers).toHaveLength(3);
    expect(run.view().tele!.settlement?.creditedAmount).toBe(offer);
  });

  it('debits a winning quota and reports an exact losing shortfall', () => {
    const winning = payFinalQuota(createRunLedger(RUN_TUNING.finalQuota + 9));
    const losing = payFinalQuota(createRunLedger(RUN_TUNING.finalQuota - 7));
    expect(winning).toMatchObject({ won: true, ledger: { saldo: 9 } });
    expect(winning.ledger.entries.at(-1)).toMatchObject({ kind: 'QUOTA_DEBIT', amount: -RUN_TUNING.finalQuota });
    expect(losing).toMatchObject({ won: false, shortfall: 7 });
  });

  it('replay clears both slots, results, visits, and ledger', () => {
    const run = createRunSession('fresh-replay');
    cashOutFecha(run);
    run.chooseCabala(run.view().agencia!.offers[0]!.id);
    run.replay();
    expect(run.view()).toMatchObject({ phase: 'BUILDER', fecha: 1, hud: { saldo: RUN_TUNING.startingSaldo, activeCabalas: [] } });
    expect(run.getAgenciaVisits()).toBe(0);
    expect(run.getLedger().entries).toHaveLength(1);
  });
});
