import { createRng, deriveSeed } from './rng';
import type { ReelId, RunMode } from './types';

export type BookieCallId = 'HOME_ADVANTAGE' | 'BACK_DRAW' | 'OPEN_LEAGUE' | 'LOOSE_LEAGUE' | 'SHARP_LINES' | 'MARKET_BOOST' | 'FREE_STOCK' | 'ALL_IN' | 'RECHARGE';

export interface BookieCallDefinition {
  readonly id: BookieCallId;
  readonly name: string;
  readonly benefit: string;
  readonly downside: string;
  readonly cashCost: number;
  readonly requiresMarket?: boolean;
}

export interface BookieOffer {
  readonly definition: BookieCallDefinition;
  readonly market: ReelId | null;
}

export const BOOKIE_CALLS: readonly BookieCallDefinition[] = Object.freeze([
  { id: 'HOME_ADVANTAGE', name: 'Home Advantage', benefit: 'Future Result bags move one token toward HOME.', downside: 'Costs 5 Cash now.', cashCost: 5 },
  { id: 'BACK_DRAW', name: 'Back the Draw', benefit: 'Future Result bags move one token toward DRAW.', downside: 'Costs 5 Cash now.', cashCost: 5 },
  { id: 'OPEN_LEAGUE', name: 'Open League', benefit: 'Future Goals bags move one token toward 4+.', downside: 'Costs 5 Cash now.', cashCost: 5 },
  { id: 'LOOSE_LEAGUE', name: 'Loose League', benefit: 'Future Cards bags move one token toward 6+.', downside: 'Costs 5 Cash now.', cashCost: 5 },
  { id: 'SHARP_LINES', name: 'Sharp Lines', benefit: 'Global Parlay Multiplier gains +0.25.', downside: 'Costs 6 Cash now.', cashCost: 6 },
  { id: 'MARKET_BOOST', name: 'Market Boost', benefit: 'A chosen Market Multiplier gains +1.', downside: 'The next target increases by 4 Cash.', cashCost: 0, requiresMarket: true },
  { id: 'FREE_STOCK', name: 'Free Stock', benefit: 'The next two Charm purchases cost 0 Tickets.', downside: 'Lose all current Tickets.', cashCost: 0 },
  { id: 'ALL_IN', name: 'All In', benefit: 'Double current Tickets.', downside: 'Cash falls to the next target coverage floor.', cashCost: 0 },
  { id: 'RECHARGE', name: 'Recharge', benefit: 'Restore one charge to every Active Charm.', downside: 'The next target increases by 3 Cash.', cashCost: 0 },
]);

export function generateBookieOffer(seed: string, matchday: number, mode: RunMode): BookieOffer {
  const rng = createRng(deriveSeed(seed, `bookie:${matchday}`));
  const definition = mode === 'SAFE' ? BOOKIE_CALLS[(matchday - 1) % BOOKIE_CALLS.length]! : BOOKIE_CALLS[rng.integer(BOOKIE_CALLS.length)]!;
  const markets: readonly ReelId[] = ['RESULT', 'GOALS', 'CARDS'];
  return { definition, market: definition.requiresMarket ? markets[rng.integer(markets.length)]! : null };
}
