import { describe, expect, it } from 'vitest';
import {
  CABALA_POOL,
  agenciaOffers,
  applyCashOutCabalas,
  applySettlementCabalas,
  cabalaById,
  cabalaSynergy,
  marketRole,
} from './cabalas';
import { generateGame } from './game';
import { createTimelinePlan } from './timeline';
import type { Outcome, Selection } from './types';

function outcomeForRole(fixture: ReturnType<typeof generateGame>['fecha']['fixtures'][number], role: 'FAVORITO' | 'SORPRESA'): Outcome {
  return (['LOCAL', 'EMPATE', 'VISITANTE'] as const).find((outcome) => marketRole(fixture, outcome) === role)!;
}

function contextFor(
  seed: string,
  selections: readonly Selection[],
  result: 'WIN' | 'LOSS',
  potentialReturn = 100,
  stake = 20,
) {
  const game = generateGame(seed);
  const finalResults = Object.fromEntries(selections.map((selection, index) => [
    selection.fixtureId,
    result === 'WIN' || index > 0 ? selection.outcome : selection.outcome === 'LOCAL' ? 'VISITANTE' : 'LOCAL',
  ])) as Readonly<Record<string, Outcome>>;
  return { result, stake, potentialReturn, selections, fixtures: game.fecha.fixtures, finalResults } as const;
}

describe('cábala ecosystem', () => {
  it('draws deterministic visit-specific offers and includes the equipped complement on visit two', () => {
    const first = agenciaOffers('agencia-seed', 1);
    expect(first).toEqual(agenciaOffers('agencia-seed', 1));
    expect(first).toHaveLength(3);
    expect(new Set(first.map((offer) => offer.id)).size).toBe(3);
    const equipped = first[0]!;
    const second = agenciaOffers('agencia-seed', 2, [equipped.id]);
    expect(second[0]!.id).toBe(equipped.partnerId);
    expect(second.some((offer) => offer.id === equipped.id)).toBe(false);
  });

  it('is pure serializable data with three visible rarities', () => {
    expect(JSON.parse(JSON.stringify(CABALA_POOL))).toEqual(CABALA_POOL);
    expect(CABALA_POOL).toHaveLength(8);
    expect(new Set(CABALA_POOL.map((cabala) => cabala.rarity))).toEqual(new Set(['Común', 'Rara', 'Maldita']));
  });

  it('stacks Doble Pulso in stable order and lists every modifier separately', () => {
    const selections: Selection[] = [{ fixtureId: 'a', outcome: 'EMPATE' }, { fixtureId: 'b', outcome: 'LOCAL' }];
    const loadout = [cabalaById('LA_X_MARCADA'), cabalaById('PULSO_FIRME')];
    const forward = applyCashOutCabalas(loadout, 18, 100, selections);
    const reverse = applyCashOutCabalas([...loadout].reverse(), 18, 100, selections);
    expect(forward).toEqual(reverse);
    expect(forward.amount).toBe(23);
    expect(forward.triggers).toHaveLength(3);
    expect(forward.triggers.at(-1)).toMatchObject({ cabalaName: 'DOBLE PULSO', isSynergy: true });
  });

  it('forms Pizarra Limpia for a natural two-Favoritos win', () => {
    const game = generateGame('pizarra');
    const selections = game.fecha.fixtures.slice(0, 2).map((fixture) => ({ fixtureId: fixture.id, outcome: outcomeForRole(fixture, 'FAVORITO') }));
    const effect = applySettlementCabalas([cabalaById('BORDE_ROJO'), cabalaById('TIZA_BLANCA')], {
      result: 'WIN', stake: 10, potentialReturn: 100, selections, fixtures: game.fecha.fixtures,
      finalResults: Object.fromEntries(selections.map((selection) => [selection.fixtureId, selection.outcome])),
    });
    expect(effect.bonus).toBe(22);
    expect(effect.triggers.map((item) => item.cabalaName)).toEqual(['TIZA BLANCA', 'BORDE ROJO', 'PIZARRA LIMPIA']);
  });

  it('forms Golpe Largo and visibly rewards a winning Sorpresa', () => {
    const game = generateGame('golpe');
    const selections = game.fecha.fixtures.slice(0, 2).map((fixture, index) => ({
      fixtureId: fixture.id,
      outcome: index === 0 ? outcomeForRole(fixture, 'SORPRESA') : outcomeForRole(fixture, 'FAVORITO'),
    }));
    const effect = applySettlementCabalas([cabalaById('CONTRA_LA_PIZARRA'), cabalaById('MONEDA_RAYADA')], {
      result: 'WIN', stake: 10, potentialReturn: 100, selections, fixtures: game.fecha.fixtures,
      finalResults: Object.fromEntries(selections.map((selection) => [selection.fixtureId, selection.outcome])),
    });
    expect(effect.bonus).toBe(28);
    expect(effect.triggers.at(-1)).toMatchObject({ cabalaName: 'GOLPE LARGO', isSynergy: true });
  });

  it('forms Red de Seguridad and applies only the strongest base refund', () => {
    const game = generateGame('red');
    const selections = game.fecha.fixtures.slice(0, 2).map((fixture) => ({ fixtureId: fixture.id, outcome: 'LOCAL' as const }));
    const effect = applySettlementCabalas([cabalaById('COMPROBANTE_SELLADO'), cabalaById('SAL_NEGRA')], contextFor('red', selections, 'LOSS'));
    expect(effect.bonus).toBe(8);
    expect(effect.triggers.map((item) => item.cabalaName)).toEqual(['SAL NEGRA', 'RED DE SEGURIDAD']);
  });

  it('lets Golpe Largo turn a hit inside a lost ticket into visible run value', () => {
    const game = generateGame('golpe-rescate');
    const fixtures = game.fecha.fixtures.slice(0, 2);
    const selections = fixtures.map((fixture) => ({
      fixtureId: fixture.id,
      outcome: outcomeForRole(fixture, 'SORPRESA'),
    }));
    const finalResults = {
      [selections[0]!.fixtureId]: selections[0]!.outcome,
      [selections[1]!.fixtureId]: outcomeForRole(fixtures[1]!, 'FAVORITO'),
    } as Readonly<Record<string, Outcome>>;
    const effect = applySettlementCabalas(
      [cabalaById('CONTRA_LA_PIZARRA'), cabalaById('MONEDA_RAYADA')],
      { result: 'LOSS', stake: 5, potentialReturn: 100, selections, fixtures: game.fecha.fixtures, finalResults },
    );
    expect(effect.bonus).toBe(13);
    expect(effect.triggers.map((item) => item.cabalaName)).toEqual(['CONTRA LA PIZARRA', 'GOLPE LARGO']);
  });

  it('detects every named pair without depending on slot order', () => {
    const pair = [cabalaById('MONEDA_RAYADA'), cabalaById('CONTRA_LA_PIZARRA')];
    expect(cabalaSynergy(pair)?.name).toBe('GOLPE LARGO');
    expect(cabalaSynergy([...pair].reverse())).toEqual(cabalaSynergy(pair));
  });

  it('never changes the immutable match plan', () => {
    const game = generateGame('cabala-truth');
    const before = createTimelinePlan(game.seed, game.fecha, game.plannedResults);
    applyCashOutCabalas([cabalaById('LA_X_MARCADA'), cabalaById('PULSO_FIRME')], 20, 100, [
      { fixtureId: game.fecha.fixtures[0]!.id, outcome: 'LOCAL' },
      { fixtureId: game.fecha.fixtures[1]!.id, outcome: 'EMPATE' },
    ]);
    expect(createTimelinePlan(game.seed, game.fecha, game.plannedResults)).toEqual(before);
  });
});
