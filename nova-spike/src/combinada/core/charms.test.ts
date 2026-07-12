import { describe, expect, it } from 'vitest';
import { CLUBS } from '../content/clubs';
import { applyPreLockCharmChanges, applyStoredCharmValues, CHARM_CATALOG, CHARM_BY_ID, charmStrength, isBroadCharm, previewCharmEffect, streakBookBonus, type CharmInstance } from './charms';
import { createFixture } from './reels';
import { generateShop } from './shop';

describe('Combinada Charm catalog and Shop', () => {
  it('defines 27 unique, serializable, visibly upgradeable Charms with build and art contracts', () => {
    expect(CHARM_CATALOG).toHaveLength(27);
    expect(new Set(CHARM_CATALOG.map((charm) => charm.id)).size).toBe(27);
    for (const charm of CHARM_CATALOG) {
      expect(charm.name).toMatch(/^[A-Z][A-Za-z' ]+$/);
      expect(charm.effect.endsWith('.')).toBe(true);
      expect(previewCharmEffect(charm.id, 1)).not.toBe(previewCharmEffect(charm.id, 2));
      expect(charmStrength(charm.id, 2)).toBeGreaterThan(charmStrength(charm.id, 1));
      expect(charm.buildDirection).toBeTruthy();
      expect(charm.roles.length).toBeGreaterThan(0);
      expect(charm.art.material).toBeTruthy();
      expect(charm.art.accent).toBeTruthy();
      expect(charm.art.iconFallback).toBeTruthy();
      expect(charm.art.animationCue).toBeTruthy();
      expect(JSON.parse(JSON.stringify(charm))).toEqual(charm);
    }
  });

  it('applies four persistent outcome-value Scalers visibly without changing token totals', () => {
    const fixture = createFixture('stored-scalers', 0, CLUBS[3]!, CLUBS[14]!);
    const changed = applyStoredCharmValues(fixture.bags, [
      { id: 'HOME_FORM', level: 1 }, { id: 'DRAW_LEDGER', level: 1 }, { id: 'CLEAN_SHEET', level: 1 }, { id: 'FAIR_PLAY', level: 1 },
    ], { home: 4, draw: 6, lowGoals: 8, lowCards: 10 });
    expect(changed[0].outcomes.find((outcome) => outcome.id === 'HOME')!.value).toBe(fixture.bags[0].outcomes.find((outcome) => outcome.id === 'HOME')!.value + 4);
    expect(changed[0].outcomes.find((outcome) => outcome.id === 'DRAW')!.value).toBe(fixture.bags[0].outcomes.find((outcome) => outcome.id === 'DRAW')!.value + 6);
    expect(changed[1].outcomes.find((outcome) => outcome.id === 'GOALS_0_1')!.changes.at(-1)).toContain('Clean Sheet +8');
    expect(changed[2].outcomes.find((outcome) => outcome.id === 'CARDS_0_3')!.changes.at(-1)).toContain('Fair Play +10');
    for (const bag of changed) expect(bag.outcomes.reduce((sum, outcome) => sum + outcome.tokens, 0)).toBe(6);
  });

  it('applies visible future-bag mutations without changing a locked fixture source', () => {
    const fixture = createFixture('charms', 0, CLUBS[10]!, CLUBS[11]!);
    const original = structuredClone(fixture.bags);
    const equipped: readonly CharmInstance[] = [
      { id: 'DRAW_MAGNET', level: 1 },
      { id: 'GOAL_RUSH', level: 1 },
      { id: 'ROAD_TRIP', level: 1 },
      { id: 'LOOSE_REF', level: 1 },
    ];
    const changed = applyPreLockCharmChanges(fixture.bags, equipped, {
      goalRushReady: true,
      roadTripReady: true,
      looseRefOutcome: 'CARDS_6_PLUS',
      awayMisses: 0,
    });
    expect(fixture.bags).toEqual(original);
    for (const bag of changed) expect(bag.outcomes.reduce((sum, outcome) => sum + outcome.tokens, 0)).toBe(6);
    expect(changed.flatMap((bag) => bag.outcomes).some((outcome) => outcome.changes.length > 0)).toBe(true);
  });

  it('makes the broad automatic Starter Charms alter visible six-token bags', () => {
    const fixture = createFixture('broad-starters', 0, CLUBS[4]!, CLUBS[15]!);
    const changed = applyPreLockCharmChanges(fixture.bags, [
      { id: 'CLEAN_RECORD', level: 1 },
      { id: 'DRAW_MAGNET', level: 1 },
      { id: 'BRASS_RAIL', level: 1 },
      { id: 'GOAL_RUSH', level: 1 },
      { id: 'TWIN_HOOK', level: 1 },
    ], { goalRushReady: false, roadTripReady: false, looseRefOutcome: null, awayMisses: 0 });
    for (const bag of changed) {
      expect(bag.outcomes.reduce((sum, outcome) => sum + outcome.tokens, 0)).toBe(6);
      expect(bag.outcomes.every((outcome) => outcome.tokens >= 1)).toBe(true);
    }
    const changes = changed.flatMap((bag) => bag.outcomes.flatMap((outcome) => outcome.changes));
    expect(changes.join('|')).toMatch(/Home Crowd|Draw Magnet/);
    expect(changes.join('|')).toMatch(/Tight Match|Open Game/);
    expect(changes.join('|')).toContain('Calm Ref');
  });

  it('generates deterministic rarity-aware Shops with duplicate protection and pity', () => {
    const owned: readonly CharmInstance[] = [{ id: 'DRAW_MAGNET', level: 1 }];
    const first = generateShop({ seed: 'shop-seed', matchday: 3, reroll: 0, noRareShops: 2, owned, rackCapacity: 3 });
    const second = generateShop({ seed: 'shop-seed', matchday: 3, reroll: 0, noRareShops: 2, owned, rackCapacity: 3 });
    expect(second).toEqual(first);
    expect(first.offers).toHaveLength(5);
    expect(first.offers.some((offer) => offer.rarity === 'Rare')).toBe(true);
    expect(first.offers.filter((offer) => offer.rarity === 'Cursed')).toHaveLength(0);
    expect(new Set(first.offers.map((offer) => offer.charmId)).size).toBe(5);
  });

  it('pities a broadly applicable offer after two narrow Shops without inspecting truth', () => {
    const shop = generateShop({ seed: 'broad-pity', matchday: 4, reroll: 0, noRareShops: 0, noBroadShops: 2, owned: [], rackCapacity: 3 });
    expect(shop.offers.some((offer) => isBroadCharm(CHARM_BY_ID.get(offer.charmId)!))).toBe(true);
    expect(shop.containsBroad).toBe(true);
  });

  it('uses the broad starter pool first and introduces advanced Charms later', () => {
    const first = generateShop({ seed: 'discovery', matchday: 1, reroll: 0, noRareShops: 0, owned: [], rackCapacity: 3 });
    const earlyShops = Array.from({ length: 80 }, (_, index) => generateShop({ seed: `early-${index}`, matchday: index % 2 + 1, reroll: 0, noRareShops: 0, owned: [], rackCapacity: 3 }));
    const weightedSlots = earlyShops.flatMap((shop) => shop.offers.slice(0, 3));
    const openSlots = earlyShops.flatMap((shop) => shop.offers.slice(3));
    const starterShare = (offers: typeof weightedSlots) => offers.filter((offer) => CHARM_CATALOG.find((charm) => charm.id === offer.charmId)?.pool === 'STARTER').length / offers.length;
    expect(first.offers).toHaveLength(5);
    expect(starterShare(weightedSlots)).toBeGreaterThan(starterShare(openSlots));
    expect(starterShare(weightedSlots)).toBeGreaterThan(0.7);
    expect(openSlots.some((offer) => CHARM_CATALOG.find((charm) => charm.id === offer.charmId)?.pool === 'ADVANCED')).toBe(true);
    const laterOffers = Array.from({ length: 20 }, (_, index) => generateShop({ seed: `discovery-${index}`, matchday: 4, reroll: 0, noRareShops: 0, owned: [], rackCapacity: 3 }).offers).flat();
    expect(laterOffers.some((offer) => CHARM_CATALOG.find((charm) => charm.id === offer.charmId)?.pool === 'ADVANCED')).toBe(true);
  });

  it('supports rack capacities from three through eight with escalating prices', () => {
    const prices = [3, 4, 5, 6, 7].map((capacity) => generateShop({ seed: `rack-${capacity}`, matchday: 5, reroll: 0, noRareShops: 0, owned: [], rackCapacity: capacity }).rackExpansionPrice);
    expect(prices).toEqual([4, 5, 6, 9, 13]);
  });

  it('delays the first rack expansion opportunity until Matchday 3', () => {
    const services = (matchday: number) => Array.from({ length: 120 }, (_, index) => generateShop({ seed: `expansion-${matchday}-${index}`, matchday, reroll: 0, noRareShops: 0, owned: [], rackCapacity: 3 }).service.id);
    expect(services(1)).not.toContain('RACK_EXPANSION');
    expect(services(2)).not.toContain('RACK_EXPANSION');
    expect(services(3)).toContain('RACK_EXPANSION');
  });

  it('caps Streak Book growth while preserving a stronger upgraded ceiling', () => {
    expect(streakBookBonus(2, 1)).toBe(2);
    expect(streakBookBonus(20, 1)).toBe(2);
    expect(streakBookBonus(20, 2)).toBe(3);
  });
});
