import type { ReelId } from '../../core/types';

export type StampPosition = ReelId | 'SPECIAL';
export type StampId =
  | 'HOME_INK' | 'DRAW_INK' | 'AWAY_INK'
  | 'TIGHT_GAME' | 'OPEN_GAME' | 'GOAL_ECHO'
  | 'CALM_REF' | 'LOOSE_REF' | 'GOLDEN_WHISTLE'
  | 'CROWD_FADE' | 'REFUND_STAMP' | 'SAFETY_STAMP' | 'DOUBLE_PRINT' | 'EARLY_CLOSE' | 'FAN_FAVORITE';
export type StampRarity = 'COMMON' | 'UNCOMMON' | 'RARE';

export interface StampDefinition {
  readonly id: StampId;
  readonly name: string;
  readonly position: StampPosition;
  readonly object: string;
  readonly rarity: StampRarity;
  readonly sentence: string;
  readonly buildLine: string;
  readonly basePrice: number;
}

export interface StampInstance { id: StampId; level: number }

export const STAMPS: readonly StampDefinition[] = Object.freeze([
  { id: 'HOME_INK', name: 'Home Bias', position: 'RESULT', object: 'Blue result stamp', rarity: 'COMMON', sentence: 'Home becomes one step more likely.', buildLine: 'MORE HOME WINS', basePrice: 2 },
  { id: 'DRAW_INK', name: 'Draw Pot', position: 'RESULT', object: 'White result stamp', rarity: 'COMMON', sentence: 'Draw misses store Cash for a future hit.', buildLine: 'DRAW MISSES STORE CASH', basePrice: 2 },
  { id: 'AWAY_INK', name: 'Away Streak', position: 'RESULT', object: 'Red result stamp', rarity: 'COMMON', sentence: 'Away gains Chance and misses feed the next hit.', buildLine: 'AWAY CHANCE +1', basePrice: 2 },
  { id: 'TIGHT_GAME', name: 'Low Score', position: 'GOALS', object: 'Low-score stamp', rarity: 'COMMON', sentence: '0–1 goals becomes one step more likely.', buildLine: 'LOW SCORING', basePrice: 2 },
  { id: 'OPEN_GAME', name: 'High Score', position: 'GOALS', object: 'High-score stamp', rarity: 'COMMON', sentence: '4+ goals becomes one step more likely.', buildLine: 'HIGH SCORING', basePrice: 2 },
  { id: 'GOAL_ECHO', name: 'Goal Replay', position: 'GOALS', object: 'Replay stamp', rarity: 'UNCOMMON', sentence: 'The first Goals hit each Matchday pays twice.', buildLine: 'FIRST GOALS HIT PAYS TWICE', basePrice: 3 },
  { id: 'CALM_REF', name: 'Few Cards', position: 'CARDS', object: 'Green cards stamp', rarity: 'COMMON', sentence: '0–2 cards becomes one step more likely.', buildLine: 'FEWER CARDS', basePrice: 2 },
  { id: 'LOOSE_REF', name: 'Many Cards', position: 'CARDS', object: 'Red cards stamp', rarity: 'COMMON', sentence: '5+ cards becomes one step more likely.', buildLine: 'MORE CARDS', basePrice: 2 },
  { id: 'GOLDEN_WHISTLE', name: 'Final Whistle', position: 'CARDS', object: 'Whistle stamp', rarity: 'UNCOMMON', sentence: 'Cards hits repeat value and can finish the Fixture Bonus.', buildLine: 'FIRST CARDS HIT REPEATS VALUE', basePrice: 3 },
  { id: 'CROWD_FADE', name: 'Against the Public', position: 'SPECIAL', object: 'Contrarian stamp', rarity: 'UNCOMMON', sentence: 'When Chance beats Public by 15 points, add 4 Cash on hit.', buildLine: 'LOW-PUBLIC HITS ADD 4 CASH', basePrice: 3 },
  { id: 'REFUND_STAMP', name: 'Refund', position: 'SPECIAL', object: 'Refund stamp', rarity: 'COMMON', sentence: 'Two hits return the Play cost.', buildLine: 'REFUND ON TWO HITS', basePrice: 2 },
  { id: 'SAFETY_STAMP', name: 'Safety Net', position: 'SPECIAL', object: 'Safety stamp', rarity: 'RARE', sentence: 'The first failed Let It Play returns half of the Bank.', buildLine: 'FIRST HOLD MISS RETURNS HALF', basePrice: 3 },
  { id: 'DOUBLE_PRINT', name: 'Double Bonus', position: 'SPECIAL', object: 'Gold bonus stamp', rarity: 'RARE', sentence: 'The first completed Perfect Bonus each Matchday pays twice.', buildLine: 'FIRST PERFECT BONUS PAYS TWICE', basePrice: 4 },
  { id: 'EARLY_CLOSE', name: 'Early Close', position: 'SPECIAL', object: 'Close stamp', rarity: 'UNCOMMON', sentence: 'The first unused normal Play grants one extra Ticket.', buildLine: 'EARLY CLOSE ADDS A TICKET', basePrice: 3 },
  { id: 'FAN_FAVORITE', name: 'Accumulator', position: 'SPECIAL', object: 'Accumulator stamp', rarity: 'UNCOMMON', sentence: 'Consecutive perfect tickets raise the next starting Multiplier.', buildLine: 'PERFECT STREAK BUILDS MULTIPLIER', basePrice: 3 },
]);

export const STAMP_BY_ID = new Map(STAMPS.map((stamp) => [stamp.id, stamp]));

export function summarizeBuild(stamps: readonly StampInstance[]): readonly string[] {
  const order: readonly StampPosition[] = ['RESULT', 'GOALS', 'CARDS', 'SPECIAL'];
  return order.flatMap((position) => {
    const equipped = stamps.find((stamp) => STAMP_BY_ID.get(stamp.id)?.position === position);
    return equipped ? [STAMP_BY_ID.get(equipped.id)!.buildLine] : [];
  });
}
