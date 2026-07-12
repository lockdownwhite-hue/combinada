export const COMBINADA_TUNING = Object.freeze({
  version: 1,
  startingCash: 40,
  pullCost: 5,
  matchdayTargets: [7, 9, 11, 13, 17, 23] as const,
  playsPerMatchday: 3,
  matchdays: 6,
  perfectParlayMultiplier: 3,
  bankFairValuePercent: 100,
  cashRerollCost: 3,
  matchdayTicketReward: 2,
  perfectaTicketReward: 1,
  maxRackCapacity: 8,
  rackExpansionPrices: [4, 5, 6, 9, 13] as const,
  safeTestBoost: 100_000,
});

export function hitValue(tokens: number): number {
  if (!Number.isInteger(tokens) || tokens < 1 || tokens > 5) throw new RangeError('Tokens must be an integer from 1 to 5.');
  return ({ 1: 14, 2: 7, 3: 3, 4: 2, 5: 1 } as const)[tokens]!;
}
