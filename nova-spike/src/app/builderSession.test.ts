import { describe, expect, it } from 'vitest';
import { createBuilderSession } from './builderSession';

describe('builder session', () => {
  it('replaces a same-fixture selection without adding another leg', () => {
    const session = createBuilderSession('replace');
    const fixture = session.view().fixtures[0]!;
    session.toggleSelection(fixture.id, 'LOCAL');
    session.toggleSelection(fixture.id, 'VISITANTE');

    const selected = session.view().fixtures[0]!.markets.filter((market) => market.isSelected);
    expect(session.view().ticket.legs).toHaveLength(1);
    expect(selected).toEqual([expect.objectContaining({ outcome: 'VISITANTE' })]);
  });

  it('locks the confirmed ticket through the core and ignores further edits', () => {
    const session = createBuilderSession('lock');
    const [first, second] = session.view().fixtures;
    session.toggleSelection(first!.id, 'LOCAL');
    session.toggleSelection(second!.id, 'EMPATE');
    session.confirm();
    const printed = session.view();

    session.toggleSelection(first!.id, 'VISITANTE');
    session.adjustStake(5);
    expect(session.view()).toMatchObject({
      isPrinted: true,
      stake: printed.stake,
      ticket: { legs: printed.ticket.legs, potentialReturn: printed.ticket.potentialReturn },
    });
  });

  it('resets to a fresh editable boleto', () => {
    const session = createBuilderSession('reset');
    const fixture = session.view().fixtures[0]!;
    session.toggleSelection(fixture.id, 'LOCAL');
    session.reset();

    expect(session.view()).toMatchObject({
      isPrinted: false,
      ticket: { state: 'EMPTY', legs: [] },
      actionMessage: 'ELEGÍ 2 O 3 RESULTADOS',
    });
  });

  it('uses core-derived boleto totals and remaining Saldo', () => {
    const session = createBuilderSession('totals');
    const [first, second] = session.view().fixtures;
    session.toggleSelection(first!.id, 'LOCAL');
    session.toggleSelection(second!.id, 'VISITANTE');
    const view = session.view();
    const cuota = Number(first!.markets[0]!.cuota) * Number(second!.markets[2]!.cuota);

    expect(view.ticket.combinedCuota).toBe((Math.round(cuota * 100) / 100).toFixed(2));
    expect(view.ticket.potentialReturn).toBe(Math.round(view.stake * Number(view.ticket.combinedCuota)));
    expect(view.ticket.remainingSaldo).toBe(view.saldo - view.stake);
  });
});
