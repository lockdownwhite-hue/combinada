import { describe, expect, it } from 'vitest';
import {
  applyCabala,
  generatePizarraBoard,
  planJugadaTruth,
  type JugadaNumber,
  type PizarraBoard,
} from '../core';
import { createPizarraSession, type PizarraSession } from './pizarraSession';

function chooseTruth(session: PizarraSession, board: PizarraBoard, number: JugadaNumber): void {
  const truth = planJugadaTruth(board, number);
  for (const result of truth.results.slice(0, 3)) session.toggleSelection(result.fixtureId, result.outcome);
}

function finishPerfecta(session: PizarraSession): void {
  session.lockJugada();
  session.resolveActiveLeg();
  session.resolveActiveLeg();
  expect(session.view().phase).toBe('CASHOUT');
  session.chasePerfecta();
  session.resolveActiveLeg();
  expect(session.view().phase).toBe('JUGADA_RESULT');
}

describe('Pizarra application session', () => {
  it('replaces and removes a fixture outcome while keeping a three-leg lock gate', () => {
    const session = createPizarraSession('session-toggle');
    const [first, second, third] = session.view().fixtures;
    session.toggleSelection(first!.id, 'LOCAL');
    session.toggleSelection(first!.id, 'VISITANTE');
    expect(session.view().ticket.legs).toHaveLength(1);
    expect(session.view().ticket.legs[0]!.outcome).toBe('VISITANTE');
    session.toggleSelection(first!.id, 'VISITANTE');
    expect(session.view().ticket.legs).toHaveLength(0);
    session.toggleSelection(first!.id, 'LOCAL');
    session.toggleSelection(second!.id, 'EMPATE');
    expect(session.view().canLock).toBe(false);
    session.toggleSelection(third!.id, 'VISITANTE');
    expect(session.view().canLock).toBe(true);
  });

  it('pauses after two hits, credits Cash Out once, and never reveals the third leg', () => {
    const seed = 'session-cashout';
    const board = generatePizarraBoard(seed);
    const session = createPizarraSession(seed);
    chooseTruth(session, board, 1);
    session.lockJugada();
    session.resolveActiveLeg();
    session.resolveActiveLeg();
    const cashOutView = session.view();
    const offer = cashOutView.cashOut!.bankedNow;
    expect(offer).toBeGreaterThan(cashOutView.cashOut!.missScore);
    expect(offer).toBeLessThan(cashOutView.cashOut!.chasePotentialScore);
    expect(cashOutView.cashOut!.futureValueSold).toBe(offer - cashOutView.cashOut!.missScore);
    expect(cashOutView.cashOut!.upsideOverOffer).toBe(cashOutView.cashOut!.chasePotentialScore - offer);
    expect(cashOutView.scene.highlight).toBe('idle');
    expect(cashOutView.scene.activeLegIndex).toBeNull();
    session.acceptCashOut();
    expect(session.view().score).toBe(offer);
    expect(session.view().lastResult?.legs[2]!.state).toBe('NO REVELADA');
    expect(session.view().lastResult).toMatchObject({
      cashOutFloor: cashOutView.cashOut!.missScore,
      cashOutPremium: cashOutView.cashOut!.futureValueSold,
      score: offer,
    });
    expect(session.view().lastResult?.breakdown).toContain(`FUTURO VENDIDO +${cashOutView.cashOut!.futureValueSold}`);
    expect(session.view().scene.outcome).toBe('pending');
    session.acceptCashOut();
    expect(session.view().score).toBe(offer);
  });

  it('stages every reveal through readable tension beats and public momentum', () => {
    const seed = 'session-tele-beats';
    const board = generatePizarraBoard(seed);
    const session = createPizarraSession(seed);
    chooseTruth(session, board, 1);
    session.lockJugada();

    expect(session.view(0).reveal).toMatchObject({
      beat: 'ENCUADRE',
      beatIndex: 0,
      momentumLabel: 'PERFECTA VIVA · TRES PATAS',
      progressPercent: 0,
    });
    expect(session.view(0.3).reveal).toMatchObject({ beat: 'ATAQUE', beatIndex: 1, progressPercent: 30 });
    expect(session.view(0.7).reveal).toMatchObject({ beat: 'PELIGRO', beatIndex: 2, progressPercent: 70 });
    expect(session.view(0.9).reveal).toMatchObject({ beat: 'DEFINICIÓN', beatIndex: 3, progressPercent: 90 });
    expect(session.view(0.9).reveal?.needText).toMatch(/^NECESITA (LOCAL|X|VISITANTE)$/);
    expect(session.view(0.9).ticket.legs.every((leg) => leg.actualOutcomeLabel === null)).toBe(true);

    session.resolveActiveLeg();
    expect(session.view(0).reveal?.momentumLabel).toBe('UNA BANCADA · FALTAN DOS');
  });

  it('requires one cábala after Jugada 1 and completes a three-Jugada Fecha', () => {
    const seed = 'session-three-jugadas';
    let board = generatePizarraBoard(seed);
    const session = createPizarraSession(seed);

    chooseTruth(session, board, 1);
    finishPerfecta(session);
    session.continueAfterJugada();
    expect(session.view().phase).toBe('CABALA');
    session.chooseCabala('PIZARRA_VIEJA');
    board = applyCabala(board, 'PIZARRA_VIEJA').board;
    expect(session.view()).toMatchObject({ phase: 'BUILD', jugada: 2 });
    expect(session.view().cabalaTrigger?.message).toContain('TRIDENTE');

    chooseTruth(session, board, 2);
    finishPerfecta(session);
    session.continueAfterJugada();
    expect(session.view()).toMatchObject({ phase: 'BUILD', jugada: 3 });

    chooseTruth(session, board, 3);
    finishPerfecta(session);
    session.continueAfterJugada();
    const final = session.view();
    expect(final.phase).toBe('FECHA_RESULT');
    expect(final.history).toHaveLength(3);
    expect(final.final?.score).toBe(final.score);
    expect(final.final?.activeCabala?.id).toBe('PIZARRA_VIEJA');

    session.restart();
    expect(session.view()).toMatchObject({ phase: 'BUILD', jugada: 1, score: 0 });
    expect(session.view().activeCabala).toBeNull();
  });

  it('projects the permanent X mutation visibly without exposing future truth', () => {
    const seed = 'session-public-isolation';
    const board = generatePizarraBoard(seed);
    const session = createPizarraSession(seed);
    chooseTruth(session, board, 1);
    finishPerfecta(session);
    session.continueAfterJugada();
    session.chooseCabala('LA_X_MARCADA');
    const view = session.view();
    const changed = view.fixtures.find((fixture) => fixture.changedByCabala)!;
    expect(changed.markets.reduce((sum, market) => sum + market.tokens, 0)).toBe(6);
    expect(changed.markets.find((market) => market.outcome === 'EMPATE')?.cabalaChanged).toBe(true);
    const serialized = JSON.stringify(view);
    expect(serialized).not.toContain('plannedResults');
    expect(serialized).not.toContain('truthPlan');
    expect(view.ticket.legs.every((leg) => leg.actualOutcomeLabel === null)).toBe(true);
  });
});
