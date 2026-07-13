import { describe, expect, it } from 'vitest';
import { STAMP_BY_ID, type StampInstance } from './stamps';
import { generateShopOffers } from './shopLogic';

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
});
