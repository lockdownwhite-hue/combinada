import { createRng, deriveSeed, shuffled } from '../../core/rng';
import { STAMPS, STAMP_BY_ID, type StampId, type StampInstance } from './stamps';

export type ShopOfferKind = 'CONNECT' | 'UPGRADE' | 'ECONOMY' | 'RANDOM' | 'OUTSIDE';
export interface GeneratedStampOffer { offerId: string; stampId: StampId; price: number; kind: ShopOfferKind }
export interface ShopGenerationInput { seed: string; matchday: number; reroll: number; stamps: readonly StampInstance[] }
export interface FixtureOfferCandidate { id: string; fitScore: number; bonusCeiling: number; valueScore: number; resultTarget: string; riskTier: number }

const CONNECTIONS: Readonly<Record<StampId, readonly StampId[]>> = {
  HOME_INK: ['TIGHT_GAME', 'CALM_REF', 'REFUND_STAMP'], DRAW_INK: ['OPEN_GAME', 'LOOSE_REF', 'DOUBLE_PRINT'], AWAY_INK: ['GOAL_ECHO', 'CROWD_FADE', 'CALM_REF'],
  TIGHT_GAME: ['HOME_INK', 'CALM_REF', 'SAFETY_STAMP'], OPEN_GAME: ['DRAW_INK', 'LOOSE_REF', 'GOLDEN_WHISTLE'], GOAL_ECHO: ['AWAY_INK', 'GOLDEN_WHISTLE', 'CROWD_FADE'],
  CALM_REF: ['TIGHT_GAME', 'HOME_INK', 'REFUND_STAMP'], LOOSE_REF: ['OPEN_GAME', 'DRAW_INK', 'DOUBLE_PRINT'], GOLDEN_WHISTLE: ['GOAL_ECHO', 'OPEN_GAME', 'CROWD_FADE'],
  CROWD_FADE: ['AWAY_INK', 'GOAL_ECHO', 'LOOSE_REF'], REFUND_STAMP: ['HOME_INK', 'TIGHT_GAME', 'CALM_REF'], SAFETY_STAMP: ['TIGHT_GAME', 'CALM_REF', 'EARLY_CLOSE'],
  DOUBLE_PRINT: ['DRAW_INK', 'OPEN_GAME', 'LOOSE_REF'], EARLY_CLOSE: ['REFUND_STAMP', 'SAFETY_STAMP', 'FAN_FAVORITE'], FAN_FAVORITE: ['CROWD_FADE', 'EARLY_CLOSE', 'GOAL_ECHO'],
};
const ECONOMY: readonly StampId[] = ['REFUND_STAMP', 'SAFETY_STAMP', 'EARLY_CLOSE', 'FAN_FAVORITE'];

export function generateShopOffers(input: ShopGenerationInput): GeneratedStampOffer[] {
  const rng = createRng(deriveSeed(input.seed, `shop-v3:${input.matchday}:${input.reroll}`));
  const all = shuffled(STAMPS.map((stamp) => stamp.id), rng);
  const ownedIds = input.stamps.map((stamp) => stamp.id);
  const connected = [...new Set(input.stamps.flatMap((stamp) => CONNECTIONS[stamp.id]))];
  const path = new Set([...ownedIds, ...connected]);
  const eligibleUpgrade = shuffled(input.stamps.filter((stamp) => stamp.level < 3).map((stamp) => stamp.id), rng)[0];
  const roles: readonly [ShopOfferKind, StampId | undefined][] = [
    ['CONNECT', shuffled(connected.filter((id) => !ownedIds.includes(id)), rng)[0] ?? all[0]],
    ['UPGRADE', eligibleUpgrade ?? shuffled(connected, rng)[0]],
    ['ECONOMY', shuffled(ECONOMY, rng)[0]],
    ['RANDOM', all[0]],
    ['OUTSIDE', shuffled(all.filter((id) => !path.has(id)), rng)[0]],
  ];
  const used = new Set<StampId>();
  return roles.map(([kind, preferred], index) => {
    const stampId = [preferred, ...all].find((id): id is StampId => Boolean(id) && !used.has(id!))!;
    used.add(stampId);
    const definition = STAMP_BY_ID.get(stampId)!;
    const owned = input.stamps.find((stamp) => stamp.id === stampId);
    return { offerId: `md${input.matchday}-r${input.reroll}-${index}-${stampId}`, stampId, price: definition.basePrice + (owned?.level ?? 0), kind: owned && owned.level < 3 ? 'UPGRADE' : kind };
  });
}

export function selectFixtureOffers(input: { seed: string; matchday: number; play: number; stamps: readonly StampInstance[]; candidates: readonly FixtureOfferCandidate[] }): string[] {
  const rng = createRng(deriveSeed(input.seed, `fixture-offers-v3:${input.matchday}:${input.play}`));
  const tie = new Map(shuffled(input.candidates.map((candidate) => candidate.id), rng).map((id, index) => [id, index]));
  const sortBy = (score: (candidate: FixtureOfferCandidate) => number): FixtureOfferCandidate[] => [...input.candidates].sort((a, b) => score(b) - score(a) || tie.get(a.id)! - tie.get(b.id)!);
  const selected: FixtureOfferCandidate[] = [];
  const add = (candidate: FixtureOfferCandidate | undefined): void => { if (candidate && !selected.some((item) => item.id === candidate.id)) selected.push(candidate); };
  if (input.stamps.length) {
    add(sortBy((candidate) => candidate.fitScore)[0]);
    add(sortBy((candidate) => candidate.bonusCeiling)[0]);
    add(sortBy((candidate) => candidate.valueScore)[0]);
  } else {
    add(sortBy((candidate) => candidate.bonusCeiling)[0]);
    add(sortBy((candidate) => candidate.valueScore).find((candidate) => candidate.resultTarget !== selected[0]?.resultTarget));
    const ordered = sortBy((candidate) => candidate.fitScore);
    add(ordered.find((candidate) => !selected.some((item) => item.resultTarget === candidate.resultTarget) && !selected.some((item) => item.riskTier === candidate.riskTier))
      ?? ordered.find((candidate) => !selected.some((item) => item.resultTarget === candidate.resultTarget) || !selected.some((item) => item.riskTier === candidate.riskTier)));
  }
  for (const candidate of sortBy((entry) => entry.fitScore + entry.bonusCeiling + entry.valueScore)) { add(candidate); if (selected.length === 3) break; }
  return selected.slice(0, 3).map((candidate) => candidate.id);
}
