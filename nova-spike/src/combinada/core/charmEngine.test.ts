import { describe, expect, it } from 'vitest';
import { CHARM_CATALOG, type BuildDirection, type CharmFamily, type CharmInstance, type CharmRole } from './charms';
import { activeCharges, charmRerollCost, closeTicketReward, parlayCharmEffects, rackExpansionDiscount, reserveInterestCap } from './charmEngine';

describe('visible Charm engines', () => {
  it('keeps every build direction supplied with a Setter, Scaler and Payoff', () => {
    const families: readonly CharmFamily[] = ['FREQUENCY', 'VALUE', 'MULTIPLIER', 'PARLAY', 'PROTECTION', 'ECONOMY', 'ACTIVE'];
    const directions: readonly BuildDirection[] = ['HOME', 'DRAW', 'AWAY', 'LOW_GOALS', 'HIGH_GOALS', 'LOW_CARDS', 'HIGH_CARDS', 'PARLAY_LINES', 'PROTECTION', 'ECONOMY'];
    const roles: readonly CharmRole[] = ['SETTER', 'SCALER', 'PAYOFF'];
    expect(CHARM_CATALOG).toHaveLength(27);
    expect(CHARM_CATALOG.filter((charm) => charm.pool === 'STARTER').length).toBeGreaterThanOrEqual(12);
    expect(CHARM_CATALOG.filter((charm) => charm.pool === 'ADVANCED')).toHaveLength(9);
    expect(new Set(CHARM_CATALOG.map((charm) => charm.family))).toEqual(new Set(families));
    expect(CHARM_CATALOG.filter((charm) => charm.affectedSystem.length > 4).length / CHARM_CATALOG.length).toBeGreaterThanOrEqual(.75);
    for (const direction of directions) for (const role of roles) expect(CHARM_CATALOG.some((charm) => charm.buildDirection === direction && charm.roles.includes(role))).toBe(true);
  });

  it('reports active charges and economy modifications explicitly', () => {
    const charms: CharmInstance[] = [{ id: 'WILD_CARD', level: 1 }, { id: 'SPARE_KEY', level: 2 }, { id: 'FREEZE_TAG', level: 1 }, { id: 'GIANT_KILLER', level: 2 }, { id: 'EXTRA_TIME', level: 1 }, { id: 'ROAD_TRIP', level: 1 }];
    expect(activeCharges(charms, { WILD_CARD: 0, SPARE_KEY: 1, FREEZE_TAG: 1 })).toEqual({ WILD_CARD: 1, SPARE_KEY: 1, FREEZE_TAG: 0 });
    expect(closeTicketReward(2, charms)).toBe(3);
    expect(rackExpansionDiscount(charms)).toBe(2);
    expect(reserveInterestCap(charms)).toBeGreaterThanOrEqual(5);
    expect(charmRerollCost(3, 0, [{ id: 'LUCKY_DRAWER', level: 1 }])).toBe(0);
  });

  it('previews all four Parlay engines before lock', () => {
    const picks = { RESULT: 'DRAW', GOALS: 'GOALS_4_PLUS', CARDS: 'CARDS_6_PLUS' } as const;
    const charms: CharmInstance[] = [
      { id: 'SPLIT_TICKET', level: 1 }, { id: 'ECHO', level: 1 },
      { id: 'ROAD_TRIP', level: 1 }, { id: 'LUCKY_DRAWER', level: 1 },
    ];
    const effects = parlayCharmEffects(charms, picks, 'CHAOS', true);
    expect(effects.lineBoostBps).toBe(5_000);
    expect(effects.retriggerCount).toBe(1);
    expect(effects.globalBonusBps).toBe(10_000);
    expect(effects.bankDisabled).toBe(true);
    expect(effects.labels).toEqual(expect.arrayContaining(['LINE BOOSTER +0.5', 'DOUBLE PRINT ×2', 'COPY SLIP GLOBAL +1', 'CHAOS STAMP BANK OFF']));
  });
});
