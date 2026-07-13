import type { OutcomeId, ReelBag, ReelId } from '../../core/types';
import { UNIQUE_OUTCOME_LABELS } from './marketBands';
import { STAMP_BY_ID, type StampId, type StampInstance } from './stamps';

export type StampLevel = 1 | 2 | 3;
export interface StampTelemetry { triggers: number; cash: number; storesConsumed: number }
export interface StampRuntimeState {
  telemetry: Record<StampId, StampTelemetry>;
  stores: { drawPotCash: number; awayStreakCash: number };
  charges: { holdProtection: number; freePlay: number; freeReroll: number; shopDiscount: number };
  usage: { homeHitMatchday: number; lowScoreMatchday: number; fewCardsMatchday: number; safetyMatchday: number; doubleBonusMatchday: number; accumulatorGraceMatchday: number; goalReplayHits: number; finalWhistleHits: number };
  accumulatorStreak: number;
  ticketMultiplierBps: number;
}

const RULES: Record<StampId, readonly [string, string, string]> = {
  HOME_INK: ['Home gains +1 Chance.', 'Home hits add +2 Cash.', 'First Home hit each Matchday adds +0.5 Ticket Multiplier.'],
  DRAW_INK: ['Draw misses store 2 Cash.', 'While the store is above zero, Draw gains +1 Chance.', 'A Draw hit pays the store twice, then resets it.'],
  AWAY_INK: ['Away gains +1 Chance.', 'Away misses store 3 Cash for the next Away hit.', 'An underbacked Away hit adds +0.75 Ticket Multiplier.'],
  TIGHT_GAME: ['0–1 Goals gains +1 Chance.', 'A 0–1 hit adds +3 Cash to Bank.', 'First 0–1 hit each Matchday grants one 50% Hold-protection charge.'],
  OPEN_GAME: ['4+ Goals gains +1 Chance.', 'A 4+ hit adds +0.5 Ticket Multiplier.', 'A 4+ hit repeats the Result hit value.'],
  GOAL_ECHO: ['First Goals hit each Matchday repeats its value.', 'First two Goals hits each Matchday repeat their value.', 'Every Goals hit repeats its value.'],
  CALM_REF: ['0–2 Cards gains +1 Chance.', 'A 0–2 hit refunds 2 Cash.', 'First 0–2 hit each Matchday makes the next Play free.'],
  LOOSE_REF: ['5+ Cards gains +1 Chance.', 'A 5+ hit adds +0.5 Ticket Multiplier.', 'A 5+ hit repeats the Goals hit value.'],
  GOLDEN_WHISTLE: ['First Cards hit each Matchday repeats its value.', 'Cards completing the Fixture Bonus grant +1 Ticket.', 'Cards completing the Fixture Bonus add +0.75 Ticket Multiplier.'],
  REFUND_STAMP: ['Two hits refund the Play cost.', 'Two hits also grant +1 Ticket.', 'Two hits also add +4 Cash.'],
  SAFETY_STAMP: ['First failed Hold each Matchday returns 50% of Bank.', 'First failed Hold returns 75% of Bank.', 'First failed Hold returns 100% of Bank.'],
  DOUBLE_PRINT: ['Fixture Bonus gains +0.5 multiplier.', 'Fixture Bonus gains +1.0 multiplier.', 'First completed Fixture Bonus each Matchday triggers twice.'],
  CROWD_FADE: ['Each underbacked hit adds +4 Cash.', 'Each underbacked hit adds +0.25 Ticket Multiplier.', 'Three underbacked hits double the Ticket Multiplier.'],
  FAN_FAVORITE: ['Each consecutive perfect ticket adds +0.25 starting Multiplier.', 'Each consecutive perfect ticket adds +0.5 starting Multiplier.', 'The streak survives one non-perfect ticket per Matchday.'],
  EARLY_CLOSE: ['Closing with an unused Play adds +1 Ticket.', 'Next Print Shop reroll is free.', 'Cheapest Stamp or upgrade in next Print Shop costs 1 less.'],
};

export function stampRuleAtLevel(id: StampId, level: StampLevel): string { return RULES[id][level - 1]!; }

export function createStampRuntime(): StampRuntimeState {
  const ids = Object.keys(RULES) as StampId[];
  return {
    telemetry: Object.fromEntries(ids.map((id) => [id, { triggers: 0, cash: 0, storesConsumed: 0 }])) as Record<StampId, StampTelemetry>,
    stores: { drawPotCash: 0, awayStreakCash: 0 }, charges: { holdProtection: 0, freePlay: 0, freeReroll: 0, shopDiscount: 0 },
    usage: { homeHitMatchday: 0, lowScoreMatchday: 0, fewCardsMatchday: 0, safetyMatchday: 0, doubleBonusMatchday: 0, accumulatorGraceMatchday: 0, goalReplayHits: 0, finalWhistleHits: 0 },
    accumulatorStreak: 0, ticketMultiplierBps: 10_000,
  };
}

export function stampUpgradePreview(id: StampId, level: number, runtime: StampRuntimeState): { fromLevel: number; toLevel: number; available: boolean; current: string; next: string; counter: string | null } {
  const fromLevel = Math.max(1, Math.min(3, level)) as StampLevel;
  const toLevel = Math.min(3, fromLevel + 1) as StampLevel;
  const counter = id === 'DRAW_INK' ? `STORE: ${runtime.stores.drawPotCash} CASH` : id === 'AWAY_INK' ? `STORE: ${runtime.stores.awayStreakCash} CASH` : id === 'FAN_FAVORITE' ? `ACCUMULATOR ×${(1 + runtime.accumulatorStreak * .5).toFixed(2)}` : null;
  return { fromLevel, toLevel, available: fromLevel < 3, current: stampRuleAtLevel(id, fromLevel), next: stampRuleAtLevel(id, toLevel), counter };
}

function cloneRuntime(runtime: StampRuntimeState): StampRuntimeState { return JSON.parse(JSON.stringify(runtime)) as StampRuntimeState; }
function movedBag(bag: ReelBag, target: OutcomeId, label: string): ReelBag {
  const outcomes = bag.outcomes.map((outcome) => ({ ...outcome, changes: [...outcome.changes] }));
  const targetIndex = outcomes.findIndex((outcome) => outcome.id === target);
  const sourceIndex = outcomes.map((outcome, index) => ({ index, tokens: outcome.tokens })).filter((entry) => entry.index !== targetIndex && entry.tokens > 1).sort((a, b) => b.tokens - a.tokens || a.index - b.index)[0]?.index;
  if (targetIndex < 0 || sourceIndex === undefined) return bag;
  outcomes[targetIndex] = { ...outcomes[targetIndex]!, tokens: outcomes[targetIndex]!.tokens + 1, changes: [...outcomes[targetIndex]!.changes, label] };
  outcomes[sourceIndex] = { ...outcomes[sourceIndex]!, tokens: outcomes[sourceIndex]!.tokens - 1 };
  return { ...bag, outcomes: outcomes as unknown as ReelBag['outcomes'] };
}

export function applyPreLockStampEffects(
  source: readonly [ReelBag, ReelBag, ReelBag], stamps: readonly StampInstance[], runtime: StampRuntimeState,
): { bags: readonly [ReelBag, ReelBag, ReelBag]; changes: readonly string[] } {
  const bags = JSON.parse(JSON.stringify(source)) as [ReelBag, ReelBag, ReelBag];
  const changes: string[] = [];
  const shifts: readonly [StampId, number, OutcomeId, boolean][] = [
    ['HOME_INK', 0, 'HOME', true], ['DRAW_INK', 0, 'DRAW', runtime.stores.drawPotCash > 0], ['AWAY_INK', 0, 'AWAY', true],
    ['TIGHT_GAME', 1, 'GOALS_0_1', true], ['OPEN_GAME', 1, 'GOALS_4_PLUS', true],
    ['CALM_REF', 2, 'CARDS_0_3', true], ['LOOSE_REF', 2, 'CARDS_6_PLUS', true],
  ];
  for (const [id, index, outcome, enabled] of shifts) {
    const stamp = stamps.find((entry) => entry.id === id);
    const requiredLevel = id === 'DRAW_INK' ? 2 : 1;
    if (!stamp || stamp.level < requiredLevel || !enabled) continue;
    const before = bags[index]!.outcomes.find((entry) => entry.id === outcome)!.tokens;
    bags[index] = movedBag(bags[index]!, outcome, STAMP_BY_ID.get(id)!.name);
    const after = bags[index]!.outcomes.find((entry) => entry.id === outcome)!.tokens;
    if (after !== before) changes.push(`${STAMP_BY_ID.get(id)!.name.toUpperCase()}: ${UNIQUE_OUTCOME_LABELS[outcome]} ${before}/6 → ${after}/6`);
  }
  return { bags, changes };
}

export interface ResolveStampPlayInput {
  readonly stamps: readonly StampInstance[];
  readonly runtime: StampRuntimeState;
  readonly matchday: number;
  readonly playCost: number;
  readonly bank: number;
  readonly selections: Record<ReelId, OutcomeId>;
  readonly hits: Record<ReelId, boolean>;
  readonly values: Record<ReelId, number>;
  readonly underbacked: Record<ReelId, boolean>;
  readonly fixtureBonusCompleted: boolean;
  readonly held: boolean;
  readonly closingWithUnused?: boolean;
}
export interface ResolveStampPlayResult {
  readonly input: ResolveStampPlayInput;
  readonly runtime: StampRuntimeState;
  readonly directCash: number;
  readonly repeatedCash: number;
  readonly bankBonus: number;
  readonly ticketGain: number;
  readonly ticketMultiplierDeltaBps: number;
  readonly startingMultiplierBps: number;
  readonly fixtureMultiplierDeltaBps: number;
  readonly fixtureBonusRepeats: number;
  readonly doubleTicketMultiplier: boolean;
  readonly holdProtectionCash: number;
  readonly grantedHoldProtection: number;
  readonly grantedFreePlays: number;
  readonly grantedFreeRerolls: number;
  readonly grantedShopDiscount: number;
  readonly unusedPlayTickets: number;
  readonly events: readonly string[];
}

export function resolveStampPlay(input: ResolveStampPlayInput): ResolveStampPlayResult {
  const runtime = cloneRuntime(input.runtime); const events: string[] = [];
  let directCash = 0; let repeatedCash = 0; let bankBonus = 0; let ticketGain = 0; let ticketMultiplierDeltaBps = 0;
  let fixtureMultiplierDeltaBps = 0; let fixtureBonusRepeats = 1; let doubleTicketMultiplier = false; let holdProtectionCash = 0;
  let grantedHoldProtection = 0; let grantedFreePlays = 0; let grantedFreeRerolls = 0; let grantedShopDiscount = 0; let unusedPlayTickets = 0;
  const level = (id: StampId): number => input.stamps.find((stamp) => stamp.id === id)?.level ?? 0;
  const trigger = (id: StampId, event: string, cash = 0): void => { runtime.telemetry[id].triggers += 1; runtime.telemetry[id].cash += cash; events.push(`${STAMP_BY_ID.get(id)!.name.toUpperCase()}: ${event}`); };
  const isHit = (reel: ReelId, outcome: OutcomeId): boolean => input.selections[reel] === outcome && input.hits[reel];
  const isMiss = (reel: ReelId, outcome: OutcomeId): boolean => input.selections[reel] === outcome && !input.hits[reel];
  const perfect = input.hits.RESULT && input.hits.GOALS && input.hits.CARDS;
  const hitCount = Object.values(input.hits).filter(Boolean).length;

  const accumulator = level('FAN_FAVORITE');
  const startingMultiplierBps = 10_000 + runtime.accumulatorStreak * (accumulator >= 2 ? 5_000 : accumulator ? 2_500 : 0);

  if (level('HOME_INK') >= 2 && isHit('RESULT', 'HOME')) { directCash += 2; trigger('HOME_INK', '+2 CASH', 2); }
  if (level('HOME_INK') >= 3 && isHit('RESULT', 'HOME') && runtime.usage.homeHitMatchday !== input.matchday) { ticketMultiplierDeltaBps += 5_000; runtime.usage.homeHitMatchday = input.matchday; trigger('HOME_INK', 'TICKET MULTIPLIER +0.5'); }

  if (level('DRAW_INK') && isMiss('RESULT', 'DRAW')) { runtime.stores.drawPotCash += 2; trigger('DRAW_INK', `STORE ${runtime.stores.drawPotCash} CASH`); }
  if (level('DRAW_INK') >= 3 && isHit('RESULT', 'DRAW') && runtime.stores.drawPotCash > 0) { const cash = runtime.stores.drawPotCash * 2; directCash += cash; runtime.stores.drawPotCash = 0; runtime.telemetry.DRAW_INK.storesConsumed += 1; trigger('DRAW_INK', `STORE PAID TWICE +${cash}`, cash); }

  if (level('AWAY_INK') >= 2 && isMiss('RESULT', 'AWAY')) { runtime.stores.awayStreakCash += 3; trigger('AWAY_INK', `STORE ${runtime.stores.awayStreakCash} CASH`); }
  if (level('AWAY_INK') >= 2 && isHit('RESULT', 'AWAY') && runtime.stores.awayStreakCash > 0) { const cash = runtime.stores.awayStreakCash; directCash += cash; runtime.stores.awayStreakCash = 0; runtime.telemetry.AWAY_INK.storesConsumed += 1; trigger('AWAY_INK', `STREAK PAID +${cash}`, cash); }
  if (level('AWAY_INK') >= 3 && isHit('RESULT', 'AWAY') && input.underbacked.RESULT) { ticketMultiplierDeltaBps += 7_500; trigger('AWAY_INK', 'TICKET MULTIPLIER +0.75'); }

  if (level('TIGHT_GAME') >= 2 && isHit('GOALS', 'GOALS_0_1')) { bankBonus += 3; trigger('TIGHT_GAME', 'BANK +3'); }
  if (level('TIGHT_GAME') >= 3 && isHit('GOALS', 'GOALS_0_1') && runtime.usage.lowScoreMatchday !== input.matchday) { grantedHoldProtection = 1; runtime.charges.holdProtection += 1; runtime.usage.lowScoreMatchday = input.matchday; trigger('TIGHT_GAME', '50% HOLD PROTECTION READY'); }

  if (level('OPEN_GAME') >= 2 && isHit('GOALS', 'GOALS_4_PLUS')) { ticketMultiplierDeltaBps += 5_000; trigger('OPEN_GAME', 'TICKET MULTIPLIER +0.5'); }
  if (level('OPEN_GAME') >= 3 && isHit('GOALS', 'GOALS_4_PLUS') && input.hits.RESULT) { repeatedCash += input.values.RESULT; trigger('OPEN_GAME', `RESULT REPLAY +${input.values.RESULT}`, input.values.RESULT); }

  if (level('GOAL_ECHO') && input.hits.GOALS) { const cap = level('GOAL_ECHO') === 1 ? 1 : level('GOAL_ECHO') === 2 ? 2 : Infinity; if (runtime.usage.goalReplayHits < cap) { runtime.usage.goalReplayHits += 1; repeatedCash += input.values.GOALS; trigger('GOAL_ECHO', `GOALS REPLAY +${input.values.GOALS}`, input.values.GOALS); } }

  if (level('CALM_REF') >= 2 && isHit('CARDS', 'CARDS_0_3')) { directCash += 2; trigger('CALM_REF', '+2 CASH', 2); }
  if (level('CALM_REF') >= 3 && isHit('CARDS', 'CARDS_0_3') && runtime.usage.fewCardsMatchday !== input.matchday) { grantedFreePlays = 1; runtime.charges.freePlay += 1; runtime.usage.fewCardsMatchday = input.matchday; trigger('CALM_REF', 'FREE PLAY READY'); }

  if (level('LOOSE_REF') >= 2 && isHit('CARDS', 'CARDS_6_PLUS')) { ticketMultiplierDeltaBps += 5_000; trigger('LOOSE_REF', 'TICKET MULTIPLIER +0.5'); }
  if (level('LOOSE_REF') >= 3 && isHit('CARDS', 'CARDS_6_PLUS') && input.hits.GOALS) { repeatedCash += input.values.GOALS; trigger('LOOSE_REF', `GOALS REPLAY +${input.values.GOALS}`, input.values.GOALS); }

  if (level('GOLDEN_WHISTLE') && input.hits.CARDS) { const cap = level('GOLDEN_WHISTLE') >= 1 ? 1 : 0; if (runtime.usage.finalWhistleHits < cap) { runtime.usage.finalWhistleHits += 1; repeatedCash += input.values.CARDS; trigger('GOLDEN_WHISTLE', `CARDS REPLAY +${input.values.CARDS}`, input.values.CARDS); } }
  if (level('GOLDEN_WHISTLE') >= 2 && input.fixtureBonusCompleted && input.hits.CARDS) { ticketGain += 1; trigger('GOLDEN_WHISTLE', '+1 TICKET'); }
  if (level('GOLDEN_WHISTLE') >= 3 && input.fixtureBonusCompleted && input.hits.CARDS) { ticketMultiplierDeltaBps += 7_500; trigger('GOLDEN_WHISTLE', 'TICKET MULTIPLIER +0.75'); }

  if (level('REFUND_STAMP') && hitCount >= 2) { directCash += input.playCost; if (level('REFUND_STAMP') >= 2) ticketGain += 1; if (level('REFUND_STAMP') >= 3) directCash += 4; trigger('REFUND_STAMP', `REFUND +${input.playCost}${level('REFUND_STAMP') >= 3 ? ' · +4 CASH' : ''}`, input.playCost + (level('REFUND_STAMP') >= 3 ? 4 : 0)); }
  if (level('SAFETY_STAMP') && input.held && !input.hits.CARDS && runtime.usage.safetyMatchday !== input.matchday) { const rate = level('SAFETY_STAMP') === 1 ? .5 : level('SAFETY_STAMP') === 2 ? .75 : 1; holdProtectionCash = Math.floor(input.bank * rate); runtime.usage.safetyMatchday = input.matchday; trigger('SAFETY_STAMP', `RETURN +${holdProtectionCash}`, holdProtectionCash); }
  if (level('DOUBLE_PRINT') && input.fixtureBonusCompleted) { fixtureMultiplierDeltaBps = level('DOUBLE_PRINT') >= 2 ? 10_000 : 5_000; if (level('DOUBLE_PRINT') >= 3 && runtime.usage.doubleBonusMatchday !== input.matchday) { fixtureBonusRepeats = 2; runtime.usage.doubleBonusMatchday = input.matchday; } trigger('DOUBLE_PRINT', fixtureBonusRepeats === 2 ? 'FIXTURE BONUS TRIGGERS TWICE' : `FIXTURE BONUS +${fixtureMultiplierDeltaBps / 10_000}`); }
  const underbackedHits = (['RESULT', 'GOALS', 'CARDS'] as const).filter((reel) => input.hits[reel] && input.underbacked[reel]).length;
  if (level('CROWD_FADE') && underbackedHits) { const cash = underbackedHits * 4; directCash += cash; if (level('CROWD_FADE') >= 2) ticketMultiplierDeltaBps += underbackedHits * 2_500; if (level('CROWD_FADE') >= 3 && underbackedHits === 3) doubleTicketMultiplier = true; trigger('CROWD_FADE', `${underbackedHits} UNDERBACKED HIT${underbackedHits === 1 ? '' : 'S'} +${cash}`, cash); }

  if (accumulator) { if (perfect) { runtime.accumulatorStreak += 1; trigger('FAN_FAVORITE', `STREAK ${runtime.accumulatorStreak}`); } else if (accumulator >= 3 && runtime.accumulatorStreak > 0 && runtime.usage.accumulatorGraceMatchday !== input.matchday) { runtime.usage.accumulatorGraceMatchday = input.matchday; trigger('FAN_FAVORITE', 'STREAK HELD'); } else runtime.accumulatorStreak = 0; }
  if (level('EARLY_CLOSE') && input.closingWithUnused) { unusedPlayTickets = 1; if (level('EARLY_CLOSE') >= 2) { grantedFreeRerolls = 1; runtime.charges.freeReroll += 1; } if (level('EARLY_CLOSE') >= 3) { grantedShopDiscount = 1; runtime.charges.shopDiscount += 1; } trigger('EARLY_CLOSE', 'EARLY CLOSE REWARD'); }

  runtime.ticketMultiplierBps = doubleTicketMultiplier ? (startingMultiplierBps + ticketMultiplierDeltaBps) * 2 : startingMultiplierBps + ticketMultiplierDeltaBps;
  return { input, runtime, directCash, repeatedCash, bankBonus, ticketGain, ticketMultiplierDeltaBps, startingMultiplierBps, fixtureMultiplierDeltaBps, fixtureBonusRepeats, doubleTicketMultiplier, holdProtectionCash, grantedHoldProtection, grantedFreePlays, grantedFreeRerolls, grantedShopDiscount, unusedPlayTickets, events };
}
