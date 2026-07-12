import { hitValue } from './tuning';
import type { CardsOutcome, OutcomeId, ReelBag, ReelOutcome } from './types';

export type CharmFamily = 'FREQUENCY' | 'VALUE' | 'MULTIPLIER' | 'PARLAY' | 'PROTECTION' | 'ECONOMY' | 'ACTIVE';
export type CharmRarity = 'Common' | 'Uncommon' | 'Rare' | 'Cursed';
export type CharmPool = 'STARTER' | 'ADVANCED';
export type BuildDirection = 'HOME' | 'DRAW' | 'AWAY' | 'LOW_GOALS' | 'HIGH_GOALS' | 'LOW_CARDS' | 'HIGH_CARDS' | 'PARLAY_LINES' | 'PROTECTION' | 'ECONOMY';
export type CharmRole = 'SETTER' | 'SCALER' | 'PAYOFF';
export type CharmId =
  | 'DRAW_MAGNET' | 'DOUBLE_VISION' | 'SPLIT_TICKET'
  | 'GOAL_RUSH' | 'KEEPERS_GLOVE' | 'EXTRA_TIME'
  | 'LOOSE_REF' | 'GOLDEN_WHISTLE' | 'CLEAN_RECORD'
  | 'AWAY_STREAK' | 'ROAD_TRIP' | 'GIANT_KILLER'
  | 'SAFETY_PIN' | 'WILD_CARD' | 'SPARE_KEY'
  | 'STREAK_BOOK' | 'ECHO' | 'FREEZE_TAG'
  | 'LUCKY_DRAWER' | 'TWIN_HOOK' | 'BRASS_RAIL'
  | 'HOME_FORM' | 'HOME_ROAR' | 'DRAW_LEDGER' | 'CLEAN_SHEET' | 'FAIR_PLAY' | 'QUIET_STAND'
  | 'MIRROR_MAGNET' | 'GOAL_STORM' | 'ROAD_KING' | 'IRON_TICKET';

export interface CharmDefinition {
  readonly id: CharmId;
  readonly name: string;
  readonly family: CharmFamily;
  readonly rarity: CharmRarity;
  readonly pool: CharmPool;
  readonly effect: string;
  readonly upgrade: string;
  readonly silhouette: 'disc' | 'pin' | 'whistle' | 'book' | 'key' | 'hook' | 'rail' | 'glove' | 'card' | 'magnet' | 'coin' | 'stamp' | 'boot' | 'ball' | 'ticket';
  readonly strength: readonly [number, number];
  readonly buildDirection: BuildDirection;
  readonly roles: readonly CharmRole[];
  readonly conflicts: readonly CharmId[];
  readonly affectedSystem: string;
  readonly art: { readonly material: string; readonly accent: string; readonly iconFallback: string; readonly animationCue: string };
  readonly fusionOnly?: boolean;
}

export interface CharmInstance {
  readonly id: CharmId;
  readonly level: 1 | 2;
}

function buildContract(id: CharmId): { buildDirection: BuildDirection; roles: readonly CharmRole[]; conflicts: readonly CharmId[]; affectedSystem: string } {
  if (id === 'CLEAN_RECORD') return { buildDirection: 'HOME', roles: ['SETTER'], conflicts: ['DRAW_MAGNET'], affectedSystem: 'HOME tokens' };
  if (id === 'HOME_FORM') return { buildDirection: 'HOME', roles: ['SCALER'], conflicts: [], affectedSystem: 'HOME value' };
  if (id === 'HOME_ROAR') return { buildDirection: 'HOME', roles: ['PAYOFF'], conflicts: [], affectedSystem: 'HOME payout' };
  if (id === 'DRAW_MAGNET') return { buildDirection: 'DRAW', roles: ['SETTER'], conflicts: ['CLEAN_RECORD'], affectedSystem: 'DRAW tokens' };
  if (id === 'DRAW_LEDGER') return { buildDirection: 'DRAW', roles: ['SCALER'], conflicts: [], affectedSystem: 'DRAW value' };
  if (id === 'DOUBLE_VISION' || id === 'MIRROR_MAGNET') return { buildDirection: 'DRAW', roles: id === 'MIRROR_MAGNET' ? ['SETTER', 'PAYOFF'] : ['PAYOFF'], conflicts: [], affectedSystem: 'DRAW payout' };
  if (id === 'AWAY_STREAK') return { buildDirection: 'AWAY', roles: ['SETTER', 'SCALER', 'PAYOFF'], conflicts: [], affectedSystem: 'AWAY tokens, value and Tickets' };
  if (id === 'ROAD_KING') return { buildDirection: 'AWAY', roles: ['PAYOFF'], conflicts: [], affectedSystem: 'Tickets and AWAY payout' };
  if (id === 'GIANT_KILLER') return { buildDirection: 'ECONOMY', roles: ['SETTER'], conflicts: [], affectedSystem: 'Play-cost refund and close Tickets' };
  if (id === 'BRASS_RAIL') return { buildDirection: 'LOW_GOALS', roles: ['SETTER'], conflicts: ['GOAL_RUSH'], affectedSystem: '0–1 Goals tokens' };
  if (id === 'CLEAN_SHEET') return { buildDirection: 'LOW_GOALS', roles: ['SCALER'], conflicts: [], affectedSystem: '0–1 Goals value' };
  if (id === 'KEEPERS_GLOVE' || id === 'IRON_TICKET') return { buildDirection: 'LOW_GOALS', roles: ['PAYOFF'], conflicts: [], affectedSystem: 'Let It Play protection' };
  if (id === 'GOAL_RUSH') return { buildDirection: 'HIGH_GOALS', roles: ['SETTER'], conflicts: ['BRASS_RAIL'], affectedSystem: '4+ Goals tokens' };
  if (id === 'GOLDEN_WHISTLE') return { buildDirection: 'HIGH_GOALS', roles: ['SCALER', 'PAYOFF'], conflicts: [], affectedSystem: 'Goals repeat payout' };
  if (id === 'GOAL_STORM') return { buildDirection: 'HIGH_GOALS', roles: ['SETTER', 'PAYOFF'], conflicts: ['BRASS_RAIL'], affectedSystem: '4+ Goals and repeat payout' };
  if (id === 'TWIN_HOOK') return { buildDirection: 'LOW_CARDS', roles: ['SETTER'], conflicts: ['LOOSE_REF'], affectedSystem: '0–3 Cards tokens' };
  if (id === 'FAIR_PLAY') return { buildDirection: 'LOW_CARDS', roles: ['SCALER'], conflicts: [], affectedSystem: '0–3 Cards value' };
  if (id === 'QUIET_STAND') return { buildDirection: 'LOW_CARDS', roles: ['PAYOFF'], conflicts: [], affectedSystem: '0–3 Cards payout' };
  if (id === 'LOOSE_REF') return { buildDirection: 'HIGH_CARDS', roles: ['SETTER'], conflicts: ['TWIN_HOOK'], affectedSystem: '6+ Cards tokens' };
  if (id === 'LUCKY_DRAWER') return { buildDirection: 'HIGH_CARDS', roles: ['SCALER', 'PAYOFF'], conflicts: [], affectedSystem: 'CHAOS and Shop reroll' };
  if (id === 'SPLIT_TICKET') return { buildDirection: 'PARLAY_LINES', roles: ['SCALER'], conflicts: [], affectedSystem: 'Parlay Line multiplier' };
  if (id === 'ECHO' || id === 'ROAD_TRIP') return { buildDirection: 'PARLAY_LINES', roles: ['PAYOFF'], conflicts: [], affectedSystem: 'Parlay Line retrigger' };
  if (id === 'WILD_CARD' || id === 'SPARE_KEY') return { buildDirection: 'PARLAY_LINES', roles: ['SETTER'], conflicts: [], affectedSystem: 'Pre-lock token bag' };
  if (id === 'SAFETY_PIN') return { buildDirection: 'PROTECTION', roles: ['SETTER', 'SCALER'], conflicts: [], affectedSystem: 'Failed Let It Play payout' };
  if (id === 'FREEZE_TAG') return { buildDirection: 'PROTECTION', roles: ['PAYOFF'], conflicts: [], affectedSystem: 'Hit streak protection' };
  if (id === 'STREAK_BOOK') return { buildDirection: 'ECONOMY', roles: ['SCALER'], conflicts: [], affectedSystem: 'Hit value and Reserve interest' };
  if (id === 'EXTRA_TIME') return { buildDirection: 'ECONOMY', roles: ['PAYOFF'], conflicts: [], affectedSystem: 'Matchday Plays' };
  return { buildDirection: 'ECONOMY', roles: ['SETTER'], conflicts: [], affectedSystem: 'Tickets, Shop or rack' };
}

function artContract(id: CharmId, silhouette: CharmDefinition['silhouette']): CharmDefinition['art'] {
  const material = silhouette === 'card' || silhouette === 'ticket' || silhouette === 'book' ? 'worn printed paper' : silhouette === 'coin' || silhouette === 'key' || silhouette === 'whistle' ? 'scratched brass' : 'chipped painted metal';
  const accent = id.includes('DRAW') || id === 'MIRROR_MAGNET' ? 'red and blue' : id.includes('GOAL') || id === 'CLEAN_SHEET' ? 'pitch green' : id.includes('CARD') || id === 'LOOSE_REF' || id === 'FAIR_PLAY' || id === 'QUIET_STAND' ? 'referee yellow' : id === 'LUCKY_DRAWER' ? 'cursed purple' : 'stadium white';
  return { material, accent, iconFallback: silhouette.replaceAll('_', ' ').toUpperCase(), animationCue: `${silhouette} reacts toward ${buildContract(id).affectedSystem}` };
}

const C = (id: CharmId, name: string, family: CharmFamily, rarity: CharmRarity, pool: CharmPool, effect: string, upgrade: string, silhouette: CharmDefinition['silhouette'], strength: readonly [number, number]): CharmDefinition => ({ id, name, family, rarity, pool, effect, upgrade, silhouette, strength, ...buildContract(id), art: artContract(id, silhouette) });

export const CHARM_CATALOG: readonly CharmDefinition[] = Object.freeze([
  C('CLEAN_RECORD', 'Home Crowd', 'FREQUENCY', 'Common', 'STARTER', 'Move one Result token toward HOME before every Play.', 'Moves two tokens when possible.', 'boot', [1, 2]),
  C('DRAW_MAGNET', 'Draw Magnet', 'FREQUENCY', 'Common', 'STARTER', 'Move one Result token toward DRAW before every Play.', 'Moves two tokens when possible.', 'magnet', [1, 2]),
  C('GOAL_RUSH', 'Open Game', 'FREQUENCY', 'Common', 'STARTER', 'Move one Goals token toward 4+ before every Play.', 'Moves two tokens when possible.', 'ball', [1, 2]),
  C('LOOSE_REF', 'Loose Ref', 'FREQUENCY', 'Common', 'STARTER', 'Move one Cards token toward 6+ before every Play.', 'Moves two tokens when possible.', 'whistle', [1, 2]),
  C('AWAY_STREAK', 'Away Momentum', 'VALUE', 'Common', 'STARTER', 'Each AWAY miss moves one token and stores +3 value; a one-token AWAY hit grants +1 Ticket.', 'Moves two tokens, stores +6 value and grants +2 Tickets.', 'boot', [3, 6]),
  C('SAFETY_PIN', 'Safety Pin', 'PROTECTION', 'Common', 'STARTER', 'The first failed Let It Play each Matchday returns half the displayed Bank.', 'Returns three quarters of the Bank.', 'pin', [50, 75]),
  C('WILD_CARD', 'Lucky Coin', 'ACTIVE', 'Uncommon', 'ADVANCED', 'Spend one charge to add one temporary Wild token to a selected outcome before KICK OFF.', 'Starts each Matchday with two charges.', 'coin', [1, 2]),
  C('GIANT_KILLER', 'Refund Stamp', 'ECONOMY', 'Common', 'STARTER', 'Two hits refund the Play cost; closing early upgrades the first unused Play to +2 Tickets.', 'Refunds twice the Play cost.', 'stamp', [1, 2]),
  C('EXTRA_TIME', 'Extra Time', 'ECONOMY', 'Uncommon', 'STARTER', 'The first Perfect Parlay each Matchday grants one extra Play.', 'Grants two extra Plays.', 'ball', [1, 2]),
  C('BRASS_RAIL', 'Tight Match', 'FREQUENCY', 'Common', 'STARTER', 'Move one Goals token toward 0–1 before every Play.', 'Moves two tokens when possible.', 'glove', [1, 2]),
  C('TWIN_HOOK', 'Calm Ref', 'FREQUENCY', 'Common', 'STARTER', 'Move one Cards token toward 0–3 before every Play.', 'Moves two tokens when possible.', 'card', [1, 2]),
  C('HOME_FORM', 'Home Form', 'VALUE', 'Uncommon', 'STARTER', 'Every HOME hit permanently adds +2 HOME value this run.', 'Adds +4 HOME value per hit.', 'boot', [2, 4]),
  C('HOME_ROAR', 'Home Roar', 'MULTIPLIER', 'Uncommon', 'STARTER', 'The first HOME hit each Matchday repeats its Result value once.', 'The first two HOME hits repeat.', 'whistle', [1, 2]),
  C('DRAW_LEDGER', 'Draw Ledger', 'VALUE', 'Uncommon', 'STARTER', 'Every DRAW hit permanently adds +2 DRAW value this run.', 'Adds +4 DRAW value per hit.', 'book', [2, 4]),
  C('CLEAN_SHEET', 'Clean Sheet', 'VALUE', 'Uncommon', 'STARTER', 'Every 0–1 Goals hit permanently adds +2 to its value this run.', 'Adds +4 value per hit.', 'glove', [2, 4]),
  C('FAIR_PLAY', 'Fair Play', 'VALUE', 'Uncommon', 'STARTER', 'Every 0–3 Cards hit permanently adds +2 to its value this run.', 'Adds +4 value per hit.', 'card', [2, 4]),
  C('QUIET_STAND', 'Quiet Stand', 'MULTIPLIER', 'Uncommon', 'STARTER', 'The first 0–3 Cards hit each Matchday repeats its Cards value once.', 'The first two 0–3 hits repeat.', 'whistle', [1, 2]),
  C('DOUBLE_VISION', 'Double Vision', 'VALUE', 'Rare', 'ADVANCED', 'After a DRAW hit, the next selected DRAW repeats its value once.', 'Repeats the copied DRAW value twice.', 'disc', [1, 2]),
  C('SPLIT_TICKET', 'Line Booster', 'PARLAY', 'Uncommon', 'ADVANCED', 'Completed Parlay Lines gain +0.5 multiplier.', 'Completed lines gain +1 multiplier.', 'card', [5_000, 10_000]),
  C('KEEPERS_GLOVE', "Keeper's Glove", 'PROTECTION', 'Uncommon', 'ADVANCED', 'A Goals hit remains paid if a later Let It Play fails.', 'Also preserves the Result hit value.', 'glove', [1, 2]),
  C('GOLDEN_WHISTLE', 'Golden Whistle', 'MULTIPLIER', 'Uncommon', 'STARTER', 'A 6+ Cards hit repeats the Goals hit value.', 'Repeats the Goals hit value twice.', 'whistle', [1, 2]),
  C('ROAD_TRIP', 'Copy Slip', 'PARLAY', 'Uncommon', 'ADVANCED', 'Repeat the previous Parlay Line for +1 Global Multiplier; rack expansions cost 2 fewer Tickets.', 'Adds +2 Global Multiplier.', 'disc', [10_000, 20_000]),
  C('SPARE_KEY', 'Spare Key', 'ACTIVE', 'Rare', 'ADVANCED', 'Spend one charge to regenerate one selected market bag before KICK OFF.', 'Starts each Matchday with two charges.', 'key', [1, 2]),
  C('STREAK_BOOK', 'Streak Book', 'VALUE', 'Uncommon', 'STARTER', 'Consecutive hits add visible value; at three hits the Reserve interest cap gains +3.', 'Raises the value cap from +2 to +3.', 'book', [2, 3]),
  C('ECHO', 'Double Print', 'PARLAY', 'Rare', 'ADVANCED', 'The first completed Parlay Line each Matchday triggers twice.', 'The first two completed lines each Matchday trigger twice.', 'disc', [1, 2]),
  C('FREEZE_TAG', 'Freeze Tag', 'ACTIVE', 'Rare', 'ADVANCED', 'Spend one charge so the next miss does not reset the hit streak.', 'Starts each Matchday with two charges.', 'pin', [1, 2]),
  C('LUCKY_DRAWER', 'Chaos Stamp', 'PARLAY', 'Cursed', 'ADVANCED', 'CHAOS gains +2 and disables Bank; the first Shop reroll each Matchday is free.', 'CHAOS gains +3 multiplier.', 'stamp', [20_000, 30_000]),
]);

export const FUSED_CHARM_CATALOG: readonly CharmDefinition[] = Object.freeze([
  { ...C('MIRROR_MAGNET', 'Mirror Magnet', 'FREQUENCY', 'Rare', 'ADVANCED', 'DRAW gains one token and a DRAW hit repeats its value once.', 'DRAW moves two tokens and repeats twice.', 'magnet', [1, 2]), fusionOnly: true },
  { ...C('GOAL_STORM', 'Goal Storm', 'MULTIPLIER', 'Rare', 'ADVANCED', 'Move one Goals token toward 4+; a 6+ Cards hit repeats Goals value twice.', 'Moves two tokens and repeats Goals three times.', 'whistle', [2, 3]), fusionOnly: true },
  { ...C('ROAD_KING', 'Road King', 'VALUE', 'Rare', 'ADVANCED', 'AWAY miss growth persists; a one-token AWAY hit also grants +2 Tickets.', 'Grants +3 Tickets.', 'boot', [2, 3]), fusionOnly: true },
  { ...C('IRON_TICKET', 'Iron Ticket', 'PROTECTION', 'Rare', 'ADVANCED', 'First failed Let It Play preserves Goals value and returns half Bank.', 'Also preserves Result value.', 'ticket', [1, 2]), fusionOnly: true },
]);

export const CHARM_BY_ID: ReadonlyMap<CharmId, CharmDefinition> = new Map([...CHARM_CATALOG, ...FUSED_CHARM_CATALOG].map((charm) => [charm.id, charm]));

export function isBroadCharm(charm: CharmDefinition): boolean {
  return charm.roles.includes('SETTER') || charm.buildDirection === 'PROTECTION' || charm.buildDirection === 'ECONOMY';
}

export function charmStrength(id: CharmId, level: 1 | 2): number {
  const definition = CHARM_BY_ID.get(id);
  if (!definition) throw new RangeError(`Unknown Charm ${id}.`);
  return definition.strength[level - 1]!;
}

export function streakBookBonus(streak: number, level: 1 | 2): number {
  return Math.min(Math.max(0, streak), charmStrength('STREAK_BOOK', level));
}

export function previewCharmEffect(id: CharmId, level: 1 | 2): string {
  const definition = CHARM_BY_ID.get(id);
  if (!definition) throw new RangeError(`Unknown Charm ${id}.`);
  return level === 1 ? `L1 · ${definition.effect}` : `L2 · ${definition.upgrade}`;
}

export function findCharm(equipped: readonly CharmInstance[], id: CharmId): CharmInstance | undefined {
  return equipped.find((charm) => charm.id === id);
}

export interface PreLockFlags {
  readonly goalRushReady: boolean;
  readonly roadTripReady: boolean;
  readonly looseRefOutcome: CardsOutcome | null;
  readonly awayMisses: number;
}

function cloneBags(source: readonly ReelBag[]): [ReelBag, ReelBag, ReelBag] {
  return source.map((bag) => ({
    ...bag,
    outcomes: bag.outcomes.map((outcome) => ({ ...outcome, changes: [...outcome.changes] })) as unknown as [ReelOutcome, ReelOutcome, ReelOutcome],
  })) as unknown as [ReelBag, ReelBag, ReelBag];
}

export interface StoredCharmValues { readonly home: number; readonly draw: number; readonly lowGoals: number; readonly lowCards: number }

export function applyStoredCharmValues(source: readonly [ReelBag, ReelBag, ReelBag], equipped: readonly CharmInstance[], stored: StoredCharmValues): readonly [ReelBag, ReelBag, ReelBag] {
  const bags = cloneBags(source);
  const additions: readonly [0 | 1 | 2, OutcomeId, CharmId, number, string][] = [
    [0, 'HOME', 'HOME_FORM', stored.home, 'Home Form'], [0, 'DRAW', 'DRAW_LEDGER', stored.draw, 'Draw Ledger'],
    [1, 'GOALS_0_1', 'CLEAN_SHEET', stored.lowGoals, 'Clean Sheet'], [2, 'CARDS_0_3', 'FAIR_PLAY', stored.lowCards, 'Fair Play'],
  ];
  for (const [bagIndex, outcomeId, charmId, amount, label] of additions) {
    if (amount <= 0 || !findCharm(equipped, charmId)) continue;
    const bag = bags[bagIndex];
    const outcomes = bag.outcomes.map((outcome) => outcome.id === outcomeId ? { ...outcome, value: outcome.value + amount, changes: [...outcome.changes, `${label} +${amount}`] } : outcome) as [ReelOutcome, ReelOutcome, ReelOutcome];
    bags[bagIndex] = { ...bag, outcomes };
  }
  return bags;
}

function moveTokens(bag: ReelBag, fromIndex: number, toIndex: number, amount: number, label: string): ReelBag {
  const outcomes = bag.outcomes.map((outcome) => ({ ...outcome, changes: [...outcome.changes] })) as unknown as [ReelOutcome, ReelOutcome, ReelOutcome];
  const movable = Math.max(0, Math.min(amount, outcomes[fromIndex]!.tokens - 1));
  if (movable === 0 || fromIndex === toIndex) return bag;
  const source = outcomes[fromIndex]!;
  const target = outcomes[toIndex]!;
  outcomes[fromIndex] = { ...source, tokens: source.tokens - movable, value: hitValue(source.tokens - movable), changes: [...source.changes, `${label} −${movable}`] };
  outcomes[toIndex] = { ...target, tokens: target.tokens + movable, value: hitValue(target.tokens + movable), changes: [...target.changes, `${label} +${movable}`] };
  return { ...bag, outcomes };
}

export function applyPreLockCharmChanges(source: readonly [ReelBag, ReelBag, ReelBag], equipped: readonly CharmInstance[], flags: PreLockFlags): readonly [ReelBag, ReelBag, ReelBag] {
  const bags = cloneBags(source);
  const draw = findCharm(equipped, 'DRAW_MAGNET') ?? findCharm(equipped, 'MIRROR_MAGNET');
  if (draw) {
    const result = bags[0];
    const sourceIndex = result.outcomes[0].tokens >= result.outcomes[2].tokens ? 0 : 2;
    bags[0] = moveTokens(result, sourceIndex, 1, charmStrength(draw.id, draw.level), draw.id === 'MIRROR_MAGNET' ? 'Mirror Magnet' : 'Draw Magnet');
  }
  const home = findCharm(equipped, 'CLEAN_RECORD');
  if (home) {
    const result = bags[0];
    const sourceIndex = result.outcomes[1].tokens >= result.outcomes[2].tokens ? 1 : 2;
    bags[0] = moveTokens(result, sourceIndex, 0, charmStrength(home.id, home.level), 'Home Crowd');
  }
  const rush = findCharm(equipped, 'GOAL_RUSH') ?? findCharm(equipped, 'GOAL_STORM');
  if (rush) {
    const sourceIndex = bags[1].outcomes[0].tokens >= bags[1].outcomes[1].tokens ? 0 : 1;
    bags[1] = moveTokens(bags[1], sourceIndex, 2, charmStrength(rush.id, rush.level), rush.id === 'GOAL_STORM' ? 'Goal Storm' : 'Open Game');
  }
  const tight = findCharm(equipped, 'BRASS_RAIL');
  if (tight) {
    const sourceIndex = bags[1].outcomes[1].tokens >= bags[1].outcomes[2].tokens ? 1 : 2;
    bags[1] = moveTokens(bags[1], sourceIndex, 0, charmStrength(tight.id, tight.level), 'Tight Match');
  }
  const calm = findCharm(equipped, 'TWIN_HOOK');
  if (calm) {
    const sourceIndex = bags[2].outcomes[1].tokens >= bags[2].outcomes[2].tokens ? 1 : 2;
    bags[2] = moveTokens(bags[2], sourceIndex, 0, charmStrength(calm.id, calm.level), 'Calm Ref');
  }
  const loose = findCharm(equipped, 'LOOSE_REF');
  if (loose) {
    const targetIndex = 2;
    const candidateIndices = [0, 1, 2].filter((index) => index !== targetIndex);
    const sourceIndex = candidateIndices.sort((a, b) => bags[2].outcomes[b]!.tokens - bags[2].outcomes[a]!.tokens)[0]!;
    bags[2] = moveTokens(bags[2], sourceIndex, targetIndex, charmStrength(loose.id, loose.level), 'Loose Ref');
  }
  const away = findCharm(equipped, 'AWAY_STREAK') ?? findCharm(equipped, 'ROAD_KING');
  if (away && flags.awayMisses > 0) {
    const result = bags[0];
    const sourceIndex = result.outcomes[0].tokens >= result.outcomes[1].tokens ? 0 : 1;
    bags[0] = moveTokens(result, sourceIndex, 2, away.level, away.id === 'ROAD_KING' ? 'Road King' : 'Away Momentum');
    const outcomes = bags[0].outcomes.map((outcome) => outcome.id === 'AWAY'
      ? { ...outcome, value: outcome.value + flags.awayMisses * charmStrength(away.id, away.level), changes: [...outcome.changes, `${away.id === 'ROAD_KING' ? 'Road King' : 'Away Momentum'} +${flags.awayMisses * charmStrength(away.id, away.level)}`] }
      : outcome) as [ReelOutcome, ReelOutcome, ReelOutcome];
    bags[0] = { ...bags[0], outcomes };
  }
  return bags;
}
