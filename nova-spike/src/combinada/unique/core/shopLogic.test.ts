import { describe, expect, it } from 'vitest';
import { STAMP_BY_ID, type StampInstance } from './stamps';
import { generateShopOffers, selectFixtureOffers, type FixtureOfferCandidate } from './shopLogic';

describe('diversified Print Shop', () => {
  it('reproduces five distinct offers with a duplicate and an outside-build option', () => {
    const owned: StampInstance[] = [{ id: 'HOME_INK', level: 1 }, { id: 'TIGHT_GAME', level: 1 }];
    const input = { seed: 'SHOP-V3', matchday: 2, reroll: 0, stamps: owned } as const;
    const offers = generateShopOffers(input);
    expect(generateShopOffers(input)).toEqual(offers);
    expect(offers).toHaveLength(5);
    expect(new Set(offers.map((offer) => offer.stampId)).size).toBe(5);
    expect(offers.some((offer) => offer.kind === 'UPGRADE' && owned.some((stamp) => stamp.id === offer.stampId))).toBe(true);
    expect(offers.some((offer) => STAMP_BY_ID.get(offer.stampId)!.position === 'SPECIAL')).toBe(true);
    expect(offers.some((offer) => !['HOME_INK', 'TIGHT_GAME', 'CALM_REF', 'REFUND_STAMP'].includes(offer.stampId))).toBe(true);
  });

  it('deduplicates fit, ceiling and value fixtures', () => {
    const candidates: FixtureOfferCandidate[] = [
      { id: 'fit', fitScore: 90, bonusCeiling: 15, valueScore: 1, resultTarget: 'HOME', riskTier: 1 },
      { id: 'bonus', fitScore: 10, bonusCeiling: 50, valueScore: 2, resultTarget: 'DRAW', riskTier: 3 },
      { id: 'value', fitScore: 20, bonusCeiling: 20, valueScore: 30, resultTarget: 'AWAY', riskTier: 2 },
      { id: 'other', fitScore: 1, bonusCeiling: 10, valueScore: 1, resultTarget: 'HOME', riskTier: 1 },
    ];
    expect(selectFixtureOffers({ seed: 'OFFERS', matchday: 2, play: 1, stamps: [{ id: 'HOME_INK', level: 1 }], candidates })).toEqual(['fit', 'bonus', 'value']);
  });

  it('gives unequipped runs different Result targets and risk tiers', () => {
    const candidates: FixtureOfferCandidate[] = [
      { id: 'home-low', fitScore: 3, bonusCeiling: 15, valueScore: 4, resultTarget: 'HOME', riskTier: 1 },
      { id: 'draw-high', fitScore: 2, bonusCeiling: 50, valueScore: 3, resultTarget: 'DRAW', riskTier: 3 },
      { id: 'away-mid', fitScore: 1, bonusCeiling: 20, valueScore: 9, resultTarget: 'AWAY', riskTier: 2 },
      { id: 'home-mid', fitScore: 4, bonusCeiling: 20, valueScore: 2, resultTarget: 'HOME', riskTier: 2 },
    ];
    const ids = selectFixtureOffers({ seed: 'NO-STAMPS', matchday: 1, play: 1, stamps: [], candidates });
    const chosen = candidates.filter((candidate) => ids.includes(candidate.id));
    expect(new Set(chosen.map((candidate) => candidate.resultTarget)).size).toBe(3);
    expect(new Set(chosen.map((candidate) => candidate.riskTier)).size).toBe(3);
  });
});
