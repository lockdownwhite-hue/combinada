import type { OutcomeId, ReelId } from '../../core/types';

export type TicketBonusId = 'CONTROLLED_WIN' | 'AWAY_HEIST' | 'CHAOS';
export interface TicketBonus {
  readonly id: TicketBonusId;
  readonly name: 'PERFECT BONUS';
  readonly multiplierBps: number;
  readonly recipe: readonly [string, string, string];
}

export const TICKET_BONUSES: readonly TicketBonus[] = Object.freeze([
  { id: 'CONTROLLED_WIN', name: 'PERFECT BONUS', multiplierBps: 17_500, recipe: ['HOME', '0–1 GOALS', '0–2 CARDS'] },
  { id: 'AWAY_HEIST', name: 'PERFECT BONUS', multiplierBps: 30_000, recipe: ['AWAY', '0–1 OR 2–3 GOALS', '0–2 OR 3–4 CARDS'] },
  { id: 'CHAOS', name: 'PERFECT BONUS', multiplierBps: 60_000, recipe: ['DRAW', '4+ GOALS', '5+ CARDS'] },
]);

const BONUS_RULES = [
  { bonus: TICKET_BONUSES[0]!, entries: [
    { reel: 'RESULT', allowed: ['HOME'], label: 'HOME' },
    { reel: 'GOALS', allowed: ['GOALS_0_1'], label: '0–1 GOALS' },
    { reel: 'CARDS', allowed: ['CARDS_0_3'], label: '0–2 CARDS' },
  ] },
  { bonus: TICKET_BONUSES[1]!, entries: [
    { reel: 'RESULT', allowed: ['AWAY'], label: 'AWAY' },
    { reel: 'GOALS', allowed: ['GOALS_0_1', 'GOALS_2_3'], label: '0–1 OR 2–3 GOALS' },
    { reel: 'CARDS', allowed: ['CARDS_0_3', 'CARDS_4_5'], label: '0–2 OR 3–4 CARDS' },
  ] },
  { bonus: TICKET_BONUSES[2]!, entries: [
    { reel: 'RESULT', allowed: ['DRAW'], label: 'DRAW' },
    { reel: 'GOALS', allowed: ['GOALS_4_PLUS'], label: '4+ GOALS' },
    { reel: 'CARDS', allowed: ['CARDS_6_PLUS'], label: '5+ CARDS' },
  ] },
] as const;

export interface TicketBonusProgress {
  readonly bonusId: TicketBonusId | null;
  readonly multiplier: number | null;
  readonly progress: number;
  readonly complete: boolean;
  readonly recipe: readonly { readonly label: string; readonly matched: boolean }[];
  readonly need: string;
}

export function ticketBonusProgress(selections: Partial<Record<ReelId, OutcomeId>>): TicketBonusProgress {
  const candidates = BONUS_RULES.flatMap((rule) => {
    let incompatible = false; let progress = 0;
    const recipe = rule.entries.map((entry) => {
      const selected = selections[entry.reel];
      const matched = selected !== undefined && (entry.allowed as readonly OutcomeId[]).includes(selected);
      if (selected !== undefined && !matched) incompatible = true;
      if (matched) progress += 1;
      return { label: entry.label, matched };
    });
    return incompatible ? [] : [{ rule, recipe, progress }];
  }).sort((left, right) => right.progress - left.progress);
  const best = candidates[0];
  if (!best) return { bonusId: null, multiplier: null, progress: 0, complete: false, recipe: [], need: 'NO PERFECT BONUS' };
  const missing = best.recipe.find((line) => !line.matched)?.label;
  return {
    bonusId: best.rule.bonus.id,
    multiplier: best.rule.bonus.multiplierBps / 10_000,
    progress: best.progress,
    complete: best.progress === 3,
    recipe: best.recipe,
    need: missing ? `NEEDS ${missing}` : 'PERFECT BONUS READY',
  };
}

export function detectTicketBonus(selections: Partial<Record<ReelId, OutcomeId>>): TicketBonus | null {
  if (selections.RESULT === 'DRAW' && selections.GOALS === 'GOALS_4_PLUS' && selections.CARDS === 'CARDS_6_PLUS') return TICKET_BONUSES[2]!;
  if (selections.RESULT === 'AWAY' && (selections.GOALS === 'GOALS_0_1' || selections.GOALS === 'GOALS_2_3') && (selections.CARDS === 'CARDS_0_3' || selections.CARDS === 'CARDS_4_5')) return TICKET_BONUSES[1]!;
  if (selections.RESULT === 'HOME' && selections.GOALS === 'GOALS_0_1' && selections.CARDS === 'CARDS_0_3') return TICKET_BONUSES[0]!;
  return null;
}
