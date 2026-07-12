import { CHARM_BY_ID, charmStrength, findCharm, previewCharmEffect, type BuildDirection, type CharmId, type CharmRole } from '../core/charms';
import { outcomeFor } from '../core/reels';
import type { CharmOffer, ServiceOffer } from '../core/shop';
import { COMBINADA_TUNING } from '../core/tuning';
import { applyLineMultiplier, closestReachableLine, evaluateParlayLines, PARLAY_LINES, strongestCompletedLine, type ParlayLineId } from '../core/parlayLines';
import { REEL_IDS, type OutcomeId, type ReelId, type RunPhase, type TriggerEvent } from '../core/types';
import type { FinalRunResult, RunState, SafeInfo } from '../core/run';
import type { BookieOffer } from '../core/bookieCalls';
import { activeCharges, parlayCharmEffects, reserveInterestCap, type ActiveCharmId } from '../core/charmEngine';
import type { FusionRecipe } from '../core/fusion';

export interface ReelChoiceView {
  readonly id: OutcomeId;
  readonly label: string;
  readonly tokens: number;
  readonly value: number;
  readonly selected: boolean;
  readonly changes: readonly string[];
  readonly ticketBonus: number;
}

export interface ReelView {
  readonly id: ReelId;
  readonly label: string;
  readonly choices: readonly ReelChoiceView[];
  readonly revealed: boolean;
  readonly actual: OutcomeId | null;
  readonly hit: boolean | null;
  readonly totalTokens: number;
  readonly marketMultiplier: number;
}

export interface TicketLineView {
  readonly reel: ReelId;
  readonly selection: OutcomeId | null;
  readonly label: string;
  readonly tokens: number;
  readonly totalTokens: number;
  readonly value: number;
  readonly status: 'EMPTY' | 'LOCKED' | 'HIT' | 'MISS' | 'BANKED';
  readonly ticketBonus: number;
}

export interface CharmView {
  readonly id: CharmId;
  readonly name: string;
  readonly family: string;
  readonly rarity: string;
  readonly level: 1 | 2;
  readonly rule: string;
  readonly baseRule: string;
  readonly upgradedRule: string;
  readonly pool: 'STARTER' | 'ADVANCED';
  readonly currentState: string;
  readonly nextTrigger: string;
  readonly affectedSystem: string;
  readonly silhouette: string;
  readonly recentTrigger: string | null;
  readonly dormantThisPlay: string | null;
  readonly charges: number | null;
  readonly active: boolean;
  readonly buildDirection: BuildDirection;
  readonly roles: readonly CharmRole[];
  readonly conflicts: readonly string[];
  readonly art: { readonly material: string; readonly accent: string; readonly iconFallback: string; readonly animationCue: string };
}

export interface ShopOfferView {
  readonly charmId: CharmId;
  readonly name: string;
  readonly family: string;
  readonly rarity: string;
  readonly pool: 'STARTER' | 'ADVANCED';
  readonly rule: string;
  readonly silhouette: string;
  readonly kind: CharmOffer['kind'];
  readonly price: number;
  readonly affordable: boolean;
  readonly affordabilityReason: string | null;
  readonly changesNow: string;
  readonly nextTrigger: string;
  readonly worksWith: readonly string[];
  readonly upgrade: string;
  readonly currentConnection: string;
  readonly buildDirection: BuildDirection;
  readonly roles: readonly CharmRole[];
}

export interface ShopView {
  readonly offers: readonly ShopOfferView[];
  readonly rackExpansion: ServiceOffer | null;
  readonly rackExpansionAffordable: boolean;
  readonly rerollCost: number;
  readonly canReroll: boolean;
  readonly rerollReason: string | null;
  readonly fusion: FusionRecipe | null;
  readonly fusionAffordable: boolean;
}

export interface CombinadaView {
  readonly phase: RunPhase;
  readonly mode: 'RANDOM' | 'SAFE';
  readonly safe: SafeInfo | null;
  readonly seed: string;
  readonly hud: {
    readonly matchday: number;
    readonly play: number;
    readonly plays: number;
    readonly cash: number;
    readonly reserve: number;
    readonly tickets: number;
    readonly target: number;
    readonly nextTarget: number | null;
    readonly mandatoryPullCash: number;
    readonly spendableCash: number;
  };
  readonly budget: { readonly cash: number; readonly targetCoverage: number; readonly mandatoryPullCash: number; readonly freeCash: number };
  readonly fixture: null | {
    readonly id: string;
    readonly home: { readonly id: string; readonly name: string; readonly shortName: string; readonly crest: string; readonly power: number; readonly attack: number; readonly defense: number; readonly discipline: number; readonly homeAdvantage: number };
    readonly away: { readonly id: string; readonly name: string; readonly shortName: string; readonly crest: string; readonly power: number; readonly attack: number; readonly defense: number; readonly discipline: number; readonly homeAdvantage: number };
  };
  readonly reels: readonly ReelView[];
  readonly ticket: readonly TicketLineView[];
  readonly ticketBankPotential: number;
  readonly ticketPerfectPotential: number;
  readonly possibleLongshotTickets: number;
  readonly targetImpact: { readonly cashAfterPerfect: number; readonly targetGap: number; readonly covered: boolean };
  readonly parlayLines: readonly { readonly id: ParlayLineId; readonly name: string; readonly icon: string; readonly multiplier: number; readonly multiplierBps: number; readonly progress: number; readonly complete: boolean; readonly matched: Readonly<Record<ReelId, boolean>>; readonly requirements: Readonly<Record<ReelId, readonly OutcomeId[]>> }[];
  readonly activeParlayLine: null | { readonly id: ParlayLineId; readonly name: string; readonly multiplier: number; readonly multiplierBps: number };
  readonly currentPlan: null | { readonly id: ParlayLineId; readonly name: string; readonly progress: number; readonly complete: boolean; readonly multiplier: number; readonly nextReel: ReelId | null; readonly need: string };
  readonly pullCost: number;
  readonly canPull: boolean;
  readonly canUseWild: boolean;
  readonly wildArmed: boolean;
  readonly canUseSpareKey: boolean;
  readonly canSkipReveal: boolean;
  readonly bank: null | { readonly amount: number; readonly cashAfter: number; readonly targetGapAfter: number; readonly resultLabel: string; readonly goalsLabel: string; readonly cardsLabel: string; readonly cardsTokens: number; readonly cardsTicketBonus: number; readonly perfectPayout: number; readonly upside: number; readonly missPayout: number; readonly protection: string | null; readonly parlayLine: string | null; readonly parlayMultiplier: number };
  readonly settlement: RunState['settlement'];
  readonly targetPayment: null | { readonly amount: number; readonly canPay: boolean; readonly cashAfter: number };
  readonly matchdayDecision: null | { readonly unusedNormalPlays: number; readonly ticketBonus: number; readonly target: number; readonly cashAndReserve: number; readonly reserveInterest: number; readonly cashAfterClose: number; readonly playsRemaining: number; readonly remainingPullCost: number };
  readonly reserve: { readonly amount: number; readonly interest: number; readonly canDeposit: boolean; readonly maximumDeposit: number; readonly targetCovered: boolean };
  readonly momentum: { readonly value: number; readonly ready: boolean; readonly used: boolean };
  readonly marketMultipliers: Readonly<Record<ReelId, number>>;
  readonly globalParlayMultiplier: number;
  readonly parlayCharmLabels: readonly string[];
  readonly activeCharms: readonly { readonly id: ActiveCharmId; readonly name: string; readonly charges: number; readonly armed: boolean }[];
  readonly buildIdentity: string;
  readonly buildSummary: string;
  readonly buildSynergies: readonly { readonly direction: BuildDirection; readonly pieces: readonly string[]; readonly explanation: readonly string[] }[];
  readonly charms: readonly CharmView[];
  readonly rackCapacity: number;
  readonly shop: ShopView | null;
  readonly bookie: null | { readonly offer: BookieOffer; readonly affordable: boolean; readonly affordabilityReason: string | null; readonly cashAfter: number; readonly ticketAfter: number };
  readonly bookieHistory: RunState['bookieHistory'];
  readonly safeBuild: null | { readonly label: string; readonly status: 'STARTING' | 'SETTER ONLINE' | 'SCALER ONLINE' | 'PAYOFF ONLINE' | 'BROKEN'; readonly step: number; readonly totalSteps: number; readonly setter: string; readonly scaler: string; readonly payoff: string; readonly nextPurchase: string; readonly nextCall: string; readonly connection: string; readonly machineChanges: readonly string[]; readonly expectedBreakpoint: string };
  readonly triggers: readonly TriggerEvent[];
  readonly triggerHistory: readonly TriggerEvent[];
  readonly final: FinalRunResult | null;
  readonly history: RunState['history'];
}

function actualFor(state: RunState, reel: ReelId): OutcomeId | null {
  if (!state.lockedTruth || !state.revealed.includes(reel)) return null;
  return reel === 'RESULT' ? state.lockedTruth.result : reel === 'GOALS' ? state.lockedTruth.goals : state.lockedTruth.cards;
}

function charmViews(state: RunState): CharmView[] {
  const charges = activeCharges(state.charms, { WILD_CARD: state.charmRuntime.wildUses, SPARE_KEY: state.charmRuntime.spareKeyUses, FREEZE_TAG: state.charmRuntime.freezeUses });
  return state.charms.map((charm) => {
    const definition = CHARM_BY_ID.get(charm.id)!;
    const latest = [...state.triggerHistory].reverse().find((event) => event.charmId === charm.id)?.message ?? null;
    const currentState = charm.id === 'WILD_CARD' ? `Charges: ${charges.WILD_CARD} · ${state.wildArmed ? `armed on ${state.wildTarget ?? 'automatic target'}` : 'ready'}`
      : charm.id === 'SPARE_KEY' ? `Charges: ${charges.SPARE_KEY}`
      : charm.id === 'FREEZE_TAG' ? `Charges: ${charges.FREEZE_TAG} · ${state.freezeArmed ? 'armed' : 'ready'}`
      : charm.id === 'SPLIT_TICKET' ? `Line bonus: +${charmStrength(charm.id, charm.level) / 10_000}`
      : charm.id === 'ECHO' ? `Retriggers left: ${Math.max(0, charm.level - state.charmRuntime.doublePrintUses)}`
      : charm.id === 'ROAD_TRIP' ? `Previous line: ${state.previousParlayLineId ?? 'none'}`
      : charm.id === 'LUCKY_DRAWER' ? `CHAOS bonus: +${charmStrength(charm.id, charm.level) / 10_000} · Bank disabled`
      : charm.id === 'AWAY_STREAK' || charm.id === 'ROAD_KING' ? `Current bonus: +${state.charmRuntime.awayMisses * charmStrength(charm.id, charm.level)} Cash`
      : charm.id === 'LOOSE_REF' ? state.charmRuntime.looseRefOutcome ? `Cards token waiting: +${charmStrength(charm.id, charm.level)} to the missed band` : 'Cards token waiting: none'
      : charm.id === 'STREAK_BOOK' ? `Current hit streak: ${state.charmRuntime.hitStreak}`
      : charm.id === 'HOME_FORM' ? `Stored HOME value: +${state.charmRuntime.storedHomeValue}`
      : charm.id === 'DRAW_LEDGER' ? `Stored DRAW value: +${state.charmRuntime.storedDrawValue}`
      : charm.id === 'CLEAN_SHEET' ? `Stored 0–1 value: +${state.charmRuntime.storedLowGoalsValue}`
      : charm.id === 'FAIR_PLAY' ? `Stored 0–3 Cards value: +${state.charmRuntime.storedLowCardsValue}`
      : charm.id === 'HOME_ROAR' ? `Repeats left: ${Math.max(0, charmStrength(charm.id, charm.level) - state.charmRuntime.homeRoarUses)}`
      : charm.id === 'QUIET_STAND' ? `Repeats left: ${Math.max(0, charmStrength(charm.id, charm.level) - state.charmRuntime.quietStandUses)}`
      : charm.id === 'DOUBLE_VISION' ? `Copied Draw ready: ${state.charmRuntime.doubleDrawReady ? 'yes' : 'no'}`
      : charm.id === 'SAFETY_PIN' ? `Protection: ${state.charmRuntime.safetyPinMatchday === state.matchday ? 'used' : 'ready'}`
      : charm.id === 'EXTRA_TIME' ? `Extra Play: ${state.charmRuntime.extraTimeMatchday === state.matchday ? 'used' : 'ready'}`
      : charm.id === 'GOLDEN_WHISTLE' ? `Uses left: ${Math.max(0, charmStrength(charm.id, charm.level) - state.charmRuntime.goldenWhistleUses)}`
      : charm.id === 'BRASS_RAIL' ? `Tight Match shift: ${charmStrength(charm.id, charm.level)} Goals token${charmStrength(charm.id, charm.level) > 1 ? 's' : ''}`
      : charm.id === 'TWIN_HOOK' ? `Calm Ref shift: ${charmStrength(charm.id, charm.level)} Cards token${charmStrength(charm.id, charm.level) > 1 ? 's' : ''}`
      : 'Ready for its next valid trigger';
    const nextTrigger = charm.id === 'WILD_CARD' ? 'Select all outcomes, then spend a charge on one market.'
      : charm.id === 'SPARE_KEY' ? 'Select a market, then regenerate its public bag before KICK OFF.'
      : charm.id === 'FREEZE_TAG' ? 'Arm before KICK OFF; the next miss preserves the streak.'
      : charm.id === 'SPLIT_TICKET' ? 'Complete any Parlay Line.'
      : charm.id === 'ECHO' ? 'Complete the first available Parlay Line this Matchday.'
      : charm.id === 'ROAD_TRIP' ? 'Repeat the previous Play’s Parlay Line.'
      : charm.id === 'LUCKY_DRAWER' ? 'Complete CHAOS; the ticket must Let It Play.'
      : charm.id === 'AWAY_STREAK' || charm.id === 'ROAD_KING' ? 'Miss another AWAY pick to grow it; an AWAY hit cashes and resets it.'
      : charm.id === 'LOOSE_REF' ? 'Loads a visible token toward 6+ before the next Play.'
      : charm.id === 'SAFETY_PIN' ? 'Choose Hold and miss Cards while protection is ready.'
      : charm.id === 'GIANT_KILLER' ? 'Finish a Play with exactly two reel hits.'
      : charm.id === 'EXTRA_TIME' ? 'Land the first Perfect Parlay of this Matchday.'
      : charm.id === 'HOME_FORM' || charm.id === 'HOME_ROAR' ? 'Select HOME and hit the Result prediction.'
      : charm.id === 'DRAW_LEDGER' ? 'Select DRAW and hit the Result prediction.'
      : charm.id === 'CLEAN_SHEET' ? 'Select 0–1 Goals and hit the Goals prediction.'
      : charm.id === 'FAIR_PLAY' || charm.id === 'QUIET_STAND' ? 'Select 0–3 Cards and hit the Cards prediction.'
      : charm.id === 'BRASS_RAIL' || charm.id === 'TWIN_HOOK' || charm.id === 'DRAW_MAGNET' || charm.id === 'CLEAN_RECORD' || charm.id === 'GOAL_RUSH' ? 'Loads automatically before the next Play.'
      : `Meet this rule: ${definition.effect}`;
    const dormantThisPlay = charm.id === 'DOUBLE_VISION' && state.selections.RESULT && state.selections.RESULT !== 'DRAW' ? 'DORMANT THIS PLAY · needs DRAW'
      : charm.id === 'GOLDEN_WHISTLE' && state.selections.CARDS && state.selections.CARDS !== 'CARDS_6_PLUS' ? 'DORMANT THIS PLAY · needs 6+ Cards'
      : charm.id === 'AWAY_STREAK' && state.selections.RESULT && state.selections.RESULT !== 'AWAY' ? 'DORMANT THIS PLAY · needs AWAY'
      : charm.id === 'KEEPERS_GLOVE' && state.phase === 'BANK_DECISION' && !state.revealedHits.GOALS ? 'DORMANT THIS PLAY · Goals missed'
      : charm.id === 'HOME_FORM' || charm.id === 'HOME_ROAR' ? state.selections.RESULT && state.selections.RESULT !== 'HOME' ? 'DORMANT THIS PLAY · needs HOME' : null
      : charm.id === 'DRAW_LEDGER' ? state.selections.RESULT && state.selections.RESULT !== 'DRAW' ? 'DORMANT THIS PLAY · needs DRAW' : null
      : charm.id === 'CLEAN_SHEET' ? state.selections.GOALS && state.selections.GOALS !== 'GOALS_0_1' ? 'DORMANT THIS PLAY · needs 0–1 Goals' : null
      : charm.id === 'FAIR_PLAY' || charm.id === 'QUIET_STAND' ? state.selections.CARDS && state.selections.CARDS !== 'CARDS_0_3' ? 'DORMANT THIS PLAY · needs 0–3 Cards' : null
      : null;
    return {
      id: charm.id,
      name: definition.name,
      family: definition.family,
      rarity: definition.rarity,
      level: charm.level,
      rule: previewCharmEffect(charm.id, charm.level),
      baseRule: definition.effect,
      upgradedRule: definition.upgrade,
      pool: definition.pool,
      currentState,
      nextTrigger,
      affectedSystem: definition.affectedSystem,
      silhouette: definition.silhouette,
      recentTrigger: latest,
      dormantThisPlay,
      charges: charm.id === 'WILD_CARD' || charm.id === 'SPARE_KEY' || charm.id === 'FREEZE_TAG' ? charges[charm.id] : null,
      active: charm.id === 'WILD_CARD' || charm.id === 'SPARE_KEY' || charm.id === 'FREEZE_TAG',
      buildDirection: definition.buildDirection,
      roles: definition.roles,
      conflicts: definition.conflicts.map((id) => CHARM_BY_ID.get(id)?.name ?? id),
      art: definition.art,
    };
  });
}

const OUTCOME_COPY: Readonly<Record<OutcomeId, string>> = {
  HOME: 'HOME', DRAW: 'DRAW', AWAY: 'AWAY',
  GOALS_0_1: '0–1 GOALS', GOALS_2_3: '2–3 GOALS', GOALS_4_PLUS: '4+ GOALS',
  CARDS_0_3: '0–3 CARDS', CARDS_4_5: '4–5 CARDS', CARDS_6_PLUS: '6+ CARDS',
};

const OFFER_TARGETS: Readonly<Partial<Record<CharmId, readonly [ReelId, OutcomeId]>>> = {
  CLEAN_RECORD: ['RESULT', 'HOME'], DRAW_MAGNET: ['RESULT', 'DRAW'], GOAL_RUSH: ['GOALS', 'GOALS_4_PLUS'],
  BRASS_RAIL: ['GOALS', 'GOALS_0_1'], LOOSE_REF: ['CARDS', 'CARDS_6_PLUS'], TWIN_HOOK: ['CARDS', 'CARDS_0_3'],
};

const SYNERGY: Readonly<Partial<Record<CharmId, readonly CharmId[]>>> = {
  DRAW_MAGNET: ['DOUBLE_VISION', 'STREAK_BOOK'], CLEAN_RECORD: ['BRASS_RAIL', 'SAFETY_PIN'], GOAL_RUSH: ['GOLDEN_WHISTLE', 'LOOSE_REF'],
  BRASS_RAIL: ['SAFETY_PIN', 'KEEPERS_GLOVE'], LOOSE_REF: ['GOLDEN_WHISTLE', 'GOAL_RUSH'], TWIN_HOOK: ['KEEPERS_GLOVE', 'STREAK_BOOK'],
  AWAY_STREAK: ['GIANT_KILLER', 'ROAD_TRIP'], SAFETY_PIN: ['KEEPERS_GLOVE', 'FREEZE_TAG'], GIANT_KILLER: ['SAFETY_PIN', 'STREAK_BOOK'],
  EXTRA_TIME: ['SPLIT_TICKET', 'ECHO'], GOLDEN_WHISTLE: ['GOAL_RUSH', 'LOOSE_REF'], STREAK_BOOK: ['FREEZE_TAG', 'ECHO'],
};

function offerChangesNow(state: RunState, id: CharmId): string {
  const target = OFFER_TARGETS[id];
  if (target && state.fixture) {
    const bag = state.fixture.bags.find((candidate) => candidate.id === target[0])!;
    const outcome = outcomeFor(bag, target[1]);
    const donor = [...bag.outcomes].filter((candidate) => candidate.id !== target[1]).sort((left, right) => right.tokens - left.tokens)[0]!;
    const definition = CHARM_BY_ID.get(id)!;
    const moved = Math.min(charmStrength(id, 1), Math.max(0, donor.tokens - 1));
    return moved > 0 ? `${OUTCOME_COPY[target[1]]}: ${outcome.tokens}/6 → ${outcome.tokens + moved}/6 next Play.` : `${OUTCOME_COPY[target[1]]} is already at its current token ceiling.`;
  }
  if (id === 'AWAY_STREAK') return `AWAY stored bonus is +${state.charmRuntime.awayMisses * charmStrength(id, 1)} Cash.`;
  if (id === 'SAFETY_PIN') return `First failed Let It Play can return ${charmStrength(id, 1)}% of Bank.`;
  if (id === 'GIANT_KILLER') return `Two hits would refund the ${COMBINADA_TUNING.pullCost}-Cash Play cost.`;
  if (id === 'EXTRA_TIME') return `The next Perfect can add ${charmStrength(id, 1)} Play this Matchday.`;
  if (id === 'GOLDEN_WHISTLE') return `A 6+ Cards hit would repeat the selected Goals value.`;
  if (id === 'STREAK_BOOK') return `Current hit streak is ${state.charmRuntime.hitStreak}; visible bonus caps at +${charmStrength(id, 1)}.`;
  if (id === 'HOME_FORM') return `HOME stored value: +${state.charmRuntime.storedHomeValue} → +${state.charmRuntime.storedHomeValue + charmStrength(id, 1)} on hit.`;
  if (id === 'DRAW_LEDGER') return `DRAW stored value: +${state.charmRuntime.storedDrawValue} → +${state.charmRuntime.storedDrawValue + charmStrength(id, 1)} on hit.`;
  if (id === 'CLEAN_SHEET') return `0–1 Goals stored value: +${state.charmRuntime.storedLowGoalsValue} → +${state.charmRuntime.storedLowGoalsValue + charmStrength(id, 1)} on hit.`;
  if (id === 'FAIR_PLAY') return `0–3 Cards stored value: +${state.charmRuntime.storedLowCardsValue} → +${state.charmRuntime.storedLowCardsValue + charmStrength(id, 1)} on hit.`;
  if (id === 'HOME_ROAR') return `Next HOME hit can repeat its full Result value once.`;
  if (id === 'QUIET_STAND') return `Next 0–3 Cards hit can repeat its full Cards value once.`;
  return `Changes ${CHARM_BY_ID.get(id)!.family.toLowerCase()} when its rule triggers in this run.`;
}

function offerNextTrigger(id: CharmId): string {
  if (OFFER_TARGETS[id]) return 'Before the next fixture loads.';
  if (id === 'AWAY_STREAK') return 'Pick AWAY; a miss grows it and a hit collects it.';
  if (id === 'SAFETY_PIN') return 'Let It Play, then miss Cards while protection is ready.';
  if (id === 'GIANT_KILLER') return 'Finish a Play with exactly two prediction hits.';
  if (id === 'EXTRA_TIME') return 'Land the first Perfect Parlay this Matchday.';
  if (id === 'GOLDEN_WHISTLE') return 'Hit the selected 6+ Cards outcome.';
  if (id === 'HOME_FORM' || id === 'HOME_ROAR') return 'Hit a selected HOME Result.';
  if (id === 'DRAW_LEDGER') return 'Hit a selected DRAW Result.';
  if (id === 'CLEAN_SHEET') return 'Hit a selected 0–1 Goals prediction.';
  if (id === 'FAIR_PLAY' || id === 'QUIET_STAND') return 'Hit a selected 0–3 Cards prediction.';
  return CHARM_BY_ID.get(id)!.effect;
}

function offerWorksWith(state: RunState, id: CharmId, planName: string | null): readonly string[] {
  const owned = (SYNERGY[id] ?? []).filter((candidate) => findCharm(state.charms, candidate)).map((candidate) => CHARM_BY_ID.get(candidate)!.name).slice(0, 2);
  if (owned.length) return owned;
  if (planName && ['DRAW_MAGNET', 'GOAL_RUSH', 'BRASS_RAIL', 'LOOSE_REF', 'TWIN_HOOK', 'CLEAN_RECORD'].includes(id)) return [planName];
  return [CHARM_BY_ID.get(id)!.family === 'PROTECTION' ? 'Let It Play' : CHARM_BY_ID.get(id)!.family === 'ECONOMY' ? 'Matchday economy' : 'Market Values'];
}

function connectionPreview(state: RunState, id: CharmId): string {
  const definition = CHARM_BY_ID.get(id)!;
  const connected = state.charms.map((charm) => CHARM_BY_ID.get(charm.id)!).filter((owned) => owned.buildDirection === definition.buildDirection).slice(0, 2);
  if (connected.length) {
    const ownedRoles = new Set(connected.flatMap((owned) => owned.roles));
    const added = definition.roles.find((role) => !ownedRoles.has(role)) ?? definition.roles[0]!;
    return `CONNECTS WITH ${connected.map((owned) => owned.name.toUpperCase()).join(' + ')} · ADDS THE ${added} PIECE`;
  }
  if (definition.buildDirection === 'PROTECTION' || definition.buildDirection === 'ECONOMY') return `NO CURRENT CONNECTION · STANDALONE ${definition.buildDirection}`;
  return `STARTS A NEW ${definition.buildDirection.replace('_', '-')} BUILD`;
}

function buildSynergies(state: RunState): CombinadaView['buildSynergies'] {
  const directions = new Map<BuildDirection, { names: string[]; roles: Set<CharmRole> }>();
  for (const charm of state.charms) {
    const definition = CHARM_BY_ID.get(charm.id)!;
    const group = directions.get(definition.buildDirection) ?? { names: [], roles: new Set<CharmRole>() };
    group.names.push(definition.name); for (const role of definition.roles) group.roles.add(role); directions.set(definition.buildDirection, group);
  }
  return [...directions.entries()].filter(([, group]) => group.names.length >= 2 || group.roles.size >= 2).map(([direction, group]) => ({
    direction, pieces: group.names,
    explanation: [
      ...(group.roles.has('SETTER') ? [`${direction.replace('_', ' ')} IS MORE LIKELY`] : []),
      ...(group.roles.has('SCALER') ? [`${direction.replace('_', ' ')} VALUE GROWS`] : []),
      ...(group.roles.has('PAYOFF') ? [`${direction.replace('_', ' ')} PAYS AGAIN OR PROTECTS`] : []),
    ],
  }));
}

function directBuildSummary(state: RunState): string {
  const parts: string[] = [];
  const names = new Set(state.charms.map((charm) => charm.id));
  if (names.has('DRAW_MAGNET') || names.has('DOUBLE_VISION')) parts.push('MORE DRAWS');
  if (names.has('DRAW_LEDGER')) parts.push('DRAW VALUE GROWS');
  if (names.has('CLEAN_RECORD')) parts.push('MORE HOME');
  if (names.has('HOME_FORM') || names.has('HOME_ROAR')) parts.push('HOME VALUE REPEATS');
  if (names.has('AWAY_STREAK') || names.has('ROAD_TRIP')) parts.push('AWAY GROWTH');
  if (names.has('GIANT_KILLER') || names.has('SAFETY_PIN') || names.has('KEEPERS_GLOVE')) parts.push('REFUNDS');
  if (names.has('SPLIT_TICKET') || names.has('ECHO') || names.has('LUCKY_DRAWER')) parts.push('PARLAY LINES');
  if (names.has('CLEAN_SHEET')) parts.push('0–1 VALUE GROWS');
  if (names.has('FAIR_PLAY') || names.has('QUIET_STAND')) parts.push('0–3 CARDS PAY');
  for (const reel of REEL_IDS) if (state.marketMultipliers[reel] > 1) parts.push(`${reel} ×${state.marketMultipliers[reel]}`);
  return parts.slice(0, 3).join(' · ') || 'NO CHARM CHANGES YET';
}

export function toView(state: RunState): CombinadaView {
  const reels: ReelView[] = (state.fixture?.bags ?? []).map((bag) => ({
    id: bag.id,
    label: bag.label,
    choices: bag.outcomes.map((outcome) => ({ ...outcome, selected: state.selections[bag.id] === outcome.id, ticketBonus: outcome.tokens === 1 ? 1 : 0 })),
    revealed: state.revealed.includes(bag.id),
    actual: actualFor(state, bag.id),
    hit: state.revealedHits[bag.id] ?? null,
    totalTokens: bag.outcomes.reduce((sum, outcome) => sum + outcome.tokens, 0),
    marketMultiplier: state.marketMultipliers[bag.id],
  }));
  const ticket: TicketLineView[] = REEL_IDS.map((reel, index) => {
    const selection = state.selections[reel] ?? null;
    const bag = state.fixture?.bags[index];
    const outcome = selection && bag ? outcomeFor(bag, selection) : null;
    const hit = state.revealedHits[reel];
    return {
      reel,
      selection,
      label: outcome?.label ?? 'SELECT OUTCOME',
      tokens: outcome?.tokens ?? 0,
      totalTokens: bag?.outcomes.reduce((sum, candidate) => sum + candidate.tokens, 0) ?? 6,
      value: outcome?.value ?? 0,
      status: state.settlement?.kind === 'BANKED' && (reel === 'RESULT' || reel === 'GOALS') ? 'BANKED' : hit === true ? 'HIT' : hit === false ? 'MISS' : state.lockedTruth ? 'LOCKED' : 'EMPTY',
      ticketBonus: outcome?.tokens === 1 ? 1 : 0,
    };
  });
  const cardsSelection = state.selections.CARDS;
  const cardsOutcome = cardsSelection && state.fixture ? outcomeFor(state.fixture.bags[2], cardsSelection) : null;
  const safety = findCharm(state.charms, 'SAFETY_PIN');
  const glove = findCharm(state.charms, 'KEEPERS_GLOVE');
  const iron = findCharm(state.charms, 'IRON_TICKET');
  const protection = safety ? `Safety Pin returns ${charmStrength(safety.id, safety.level)}% of Bank on its first failed Hold.` : glove ? "Keeper's Glove can preserve a Goals hit." : null;
  const lockedLine = state.parlayLineId ? PARLAY_LINES.find((line) => line.id === state.parlayLineId) ?? null : null;
  const planPreview = closestReachableLine(state.selections);
  const safetyReturn = safety ? Math.floor(state.bankAmount * charmStrength(safety.id, safety.level) / 100) : 0;
  const keptGoals = (glove || iron) ? ticket[1]!.value * state.marketMultipliers.GOALS : 0;
  const keptResult = glove?.level === 2 || iron?.level === 2 ? ticket[0]!.value * state.marketMultipliers.RESULT : 0;
  const failedHoldPayout = iron ? safetyReturn + keptGoals + keptResult : Math.max(safetyReturn, keptGoals + keptResult);
  const bank = state.phase === 'BANK_DECISION' && cardsOutcome ? {
    amount: state.bankAmount,
    cashAfter: state.cash + state.bankAmount,
    targetGapAfter: Math.max(0, state.target - (state.cash + state.bankAmount)),
    resultLabel: ticket[0]!.label,
    goalsLabel: ticket[1]!.label,
    cardsLabel: cardsOutcome.label,
    cardsTokens: cardsOutcome.tokens,
    cardsTicketBonus: cardsOutcome.tokens === 1 ? 1 : 0,
    perfectPayout: state.perfectPotential,
    upside: Math.max(0, state.perfectPotential - state.bankAmount),
    missPayout: failedHoldPayout,
    protection,
    parlayLine: lockedLine?.name ?? null,
    parlayMultiplier: (lockedLine?.multiplierBps ?? 10_000) / 10_000,
  } : null;
  const shop = state.shop ? {
    offers: state.shop.offers.map((offer) => {
      const definition = CHARM_BY_ID.get(offer.charmId)!;
      const price = state.freeCharmPurchases > 0 ? 0 : offer.ticketPrice;
      const affordable = state.tickets >= price;
      return { charmId: offer.charmId, name: definition.name, family: definition.family, rarity: definition.rarity, pool: definition.pool, rule: definition.effect, silhouette: definition.silhouette, kind: offer.kind, price, affordable, affordabilityReason: affordable ? null : `NEEDS ${price - state.tickets} MORE TICKET${price - state.tickets === 1 ? '' : 'S'}`, changesNow: offerChangesNow(state, offer.charmId), nextTrigger: offerNextTrigger(offer.charmId), worksWith: offerWorksWith(state, offer.charmId, planPreview?.name ?? null), upgrade: definition.upgrade, currentConnection: connectionPreview(state, offer.charmId), buildDirection: definition.buildDirection, roles: definition.roles };
    }),
    rackExpansion: state.shop.service.id === 'RACK_EXPANSION' && state.shop.service.description !== 'SOLD' ? state.shop.service : null,
    rackExpansionAffordable: state.shop.service.id === 'RACK_EXPANSION' && state.tickets >= state.shop.service.price,
    rerollCost: state.shop.rerollCost,
    canReroll: false,
    rerollReason: null,
    fusion: state.shop.fusion,
    fusionAffordable: Boolean(state.shop.fusion && state.tickets >= state.shop.fusion.ticketPrice),
  } : null;
  const mandatoryPullCash = state.phase === 'SHOP' || state.phase === 'BOOKIE_CALL'
    ? (COMBINADA_TUNING.playsPerMatchday + state.serviceRuntime.bonusPlaysNext) * COMBINADA_TUNING.pullCost
    : state.phase === 'FINAL' ? 0 : Math.max(0, state.playsThisMatchday - state.play + (state.phase === 'SELECT' ? 1 : 0)) * COMBINADA_TUNING.pullCost;
  const reserveTarget = state.phase === 'SHOP' || state.phase === 'BOOKIE_CALL' ? state.nextTarget ?? 0 : state.phase === 'FINAL' ? 0 : state.target;
  const freeCash = Math.max(0, state.cash - reserveTarget - mandatoryPullCash);
  const shopWithBudget = shop ? { ...shop, canReroll: freeCash >= shop.rerollCost, rerollReason: freeCash >= shop.rerollCost ? null : `NEEDS ${shop.rerollCost - freeCash} FREE CASH · TARGET AND PULL COSTS ARE PROTECTED` } : null;
  const ticketBankPotential = ticket[0]!.value * state.marketMultipliers.RESULT + ticket[1]!.value * state.marketMultipliers.GOALS;
  const linePreviews = evaluateParlayLines(state.selections);
  const activeLine = strongestCompletedLine(state.selections);
  const parlayEffects = parlayCharmEffects(state.charms, state.selections, state.previousParlayLineId, state.charmRuntime.doublePrintUses < (findCharm(state.charms, 'ECHO')?.level ?? 0), activeLine?.id ?? null);
  let effectiveLineBps = (activeLine?.multiplierBps ?? 10_000) + parlayEffects.lineBoostBps + parlayEffects.chaosBonusBps;
  if (parlayEffects.retriggerCount > 0) effectiveLineBps = Math.floor(effectiveLineBps * effectiveLineBps / 10_000);
  const effectiveGlobalBps = state.globalParlayMultiplierBps + parlayEffects.globalBonusBps;
  const marketTotal = ticket.reduce((sum, line) => sum + line.value * state.marketMultipliers[line.reel], 0);
  const ticketPerfectPotential = applyLineMultiplier(applyLineMultiplier(marketTotal * COMBINADA_TUNING.perfectParlayMultiplier, activeLine ? effectiveLineBps : undefined), effectiveGlobalBps) * (state.mode === 'SAFE' && state.matchday >= 4 ? COMBINADA_TUNING.safeTestBoost : 1);
  const possibleLongshotTickets = ticket.some((line) => line.ticketBonus > 0) ? 1 : 0;
  const cashAfterPerfect = state.cash - (state.phase === 'SELECT' ? COMBINADA_TUNING.pullCost : 0) + ticketPerfectPotential;
  const targetGap = Math.max(0, reserveTarget - cashAfterPerfect);
  const ownedRecommended = state.safe ? state.safe.recommendedPurchases.filter((id) => findCharm(state.charms, id)).length : 0;
  const safePieces = state.safe ? ({
    DRAW_ENGINE: { setter: 'Draw Magnet', scaler: 'Draw Ledger', payoff: 'Double Vision' },
    CARD_STORM: { setter: 'Open Game', scaler: 'Golden Whistle', payoff: 'Goal Storm' },
    AWAY_SNOWBALL: { setter: 'Away Momentum', scaler: 'Stored AWAY value', payoff: 'Road King' },
    HOLD_FORTRESS: { setter: "Keeper's Glove", scaler: 'Safety Pin', payoff: 'Iron Ticket' },
  } as const)[state.safe.blueprint] : null;
  const ownsNamed = (name: string): boolean => state.charms.some((charm) => CHARM_BY_ID.get(charm.id)?.name === name) || (name === 'Stored AWAY value' && Boolean(findCharm(state.charms, 'AWAY_STREAK')));
  const safeStatus = !state.safe || !safePieces ? null : state.matchday >= 4 && ownsNamed(safePieces.payoff) ? 'BROKEN' as const : ownsNamed(safePieces.payoff) ? 'PAYOFF ONLINE' as const : ownsNamed(safePieces.scaler) ? 'SCALER ONLINE' as const : ownsNamed(safePieces.setter) ? 'SETTER ONLINE' as const : 'STARTING' as const;
  const nextSafeId = state.safe?.recommendedPurchases.find((id) => !findCharm(state.charms, id));
  const lastOwnedSafe = state.safe ? [...state.safe.recommendedPurchases].reverse().find((id) => findCharm(state.charms, id)) : undefined;
  const safeCalls = { DRAW_ENGINE: 'BACK THE DRAW', CARD_STORM: 'LOOSE LEAGUE', AWAY_SNOWBALL: 'MARKET BOOST · RESULT', HOLD_FORTRESS: 'RECHARGE' } as const;
  const safeBuild = state.safe && safeStatus && safePieces ? { label: state.safe.label, status: safeStatus, step: Math.min(state.safe.recommendedPurchases.length, ownedRecommended + 1), totalSteps: state.safe.recommendedPurchases.length, setter: safePieces.setter, scaler: safePieces.scaler, payoff: safePieces.payoff, nextPurchase: nextSafeId ? CHARM_BY_ID.get(nextSafeId)!.name : 'Build complete', nextCall: safeCalls[state.safe.blueprint], connection: lastOwnedSafe ? `Connects with ${CHARM_BY_ID.get(lastOwnedSafe)!.name}.` : 'Starts the engine.', machineChanges: state.charms.filter((charm) => state.safe!.recommendedPurchases.includes(charm.id)).map((charm) => `${CHARM_BY_ID.get(charm.id)!.name}: ${CHARM_BY_ID.get(charm.id)!.affectedSystem}`), expectedBreakpoint: state.safe.expectedBreakpoint } : null;
  return {
    phase: state.phase,
    mode: state.mode,
    safe: state.safe,
    seed: state.seed,
    hud: { matchday: state.matchday, play: state.play, plays: state.playsThisMatchday, cash: state.cash, reserve: state.reserve, tickets: state.tickets, target: reserveTarget, nextTarget: state.nextTarget, mandatoryPullCash, spendableCash: Math.max(0, state.cash - reserveTarget - mandatoryPullCash) },
    budget: { cash: state.cash, targetCoverage: reserveTarget, mandatoryPullCash, freeCash },
    fixture: state.fixture ? { id: state.fixture.id, home: { id: state.fixture.home.id, name: state.fixture.home.name, shortName: state.fixture.home.shortName, crest: state.fixture.home.crest256, power: state.fixture.home.power, attack: state.fixture.home.attack, defense: state.fixture.home.defense, discipline: state.fixture.home.discipline, homeAdvantage: state.fixture.home.home }, away: { id: state.fixture.away.id, name: state.fixture.away.name, shortName: state.fixture.away.shortName, crest: state.fixture.away.crest256, power: state.fixture.away.power, attack: state.fixture.away.attack, defense: state.fixture.away.defense, discipline: state.fixture.away.discipline, homeAdvantage: state.fixture.away.home } } : null,
    reels,
    ticket,
    ticketBankPotential,
    ticketPerfectPotential,
    possibleLongshotTickets,
    targetImpact: { cashAfterPerfect, targetGap, covered: targetGap === 0 },
    parlayLines: linePreviews.map((line) => { const bps = line.multiplierBps + parlayEffects.lineBoostBps + (line.id === 'CHAOS' ? parlayEffects.chaosBonusBps : 0); return { id: line.id, name: line.name, icon: line.icon, multiplier: bps / 10_000, multiplierBps: bps, progress: line.progress, complete: line.complete, matched: line.matched, requirements: line.requirements }; }),
    activeParlayLine: activeLine ? { id: activeLine.id, name: activeLine.name, multiplier: effectiveLineBps / 10_000, multiplierBps: effectiveLineBps } : null,
    currentPlan: planPreview ? { id: planPreview.id, name: planPreview.name, progress: planPreview.progress, complete: planPreview.complete, multiplier: (planPreview.multiplierBps + parlayEffects.lineBoostBps + (planPreview.id === 'CHAOS' ? parlayEffects.chaosBonusBps : 0)) / 10_000, nextReel: planPreview.nextReel, need: planPreview.nextOutcomes.map((outcome) => OUTCOME_COPY[outcome]).join(' OR ') } : null,
    pullCost: COMBINADA_TUNING.pullCost,
    canPull: state.phase === 'SELECT' && REEL_IDS.every((reel) => state.selections[reel] !== undefined) && state.cash >= COMBINADA_TUNING.pullCost,
    canUseWild: state.phase === 'SELECT' && findCharm(state.charms, 'WILD_CARD') !== undefined,
    wildArmed: state.wildArmed,
    canUseSpareKey: state.phase === 'SELECT' && (findCharm(state.charms, 'SPARE_KEY') !== undefined || state.serviceRuntime.reelServiceUses > 0),
    canSkipReveal: state.phase === 'REVEAL' && state.revealed.length >= 2 && (state.holdChosen || state.revealedHits.RESULT === false || state.revealedHits.GOALS === false),
    bank,
    settlement: state.settlement,
    targetPayment: state.phase === 'TARGET' ? { amount: state.target, canPay: state.cash + state.reserve >= state.target, cashAfter: state.cash + state.reserve + Math.min(5, Math.floor(state.reserve * 0.10)) - state.target } : null,
    matchdayDecision: state.phase === 'MATCHDAY_DECISION' ? { unusedNormalPlays: Math.max(0, COMBINADA_TUNING.playsPerMatchday - state.play), ticketBonus: Math.max(0, COMBINADA_TUNING.playsPerMatchday - state.play), target: state.target, cashAndReserve: state.cash + state.reserve, reserveInterest: Math.min(reserveInterestCap(state.charms), Math.floor(state.reserve * 0.10)), cashAfterClose: state.cash + state.reserve + Math.min(reserveInterestCap(state.charms), Math.floor(state.reserve * 0.10)) - state.target, playsRemaining: Math.max(0, state.playsThisMatchday - state.play), remainingPullCost: Math.max(0, state.playsThisMatchday - state.play) * COMBINADA_TUNING.pullCost } : null,
    reserve: { amount: state.reserve, interest: Math.min(reserveInterestCap(state.charms), Math.floor(state.reserve * 0.10)), canDeposit: state.phase === 'SELECT' && state.cash > COMBINADA_TUNING.pullCost, maximumDeposit: Math.max(0, state.cash - COMBINADA_TUNING.pullCost), targetCovered: state.cash + state.reserve >= state.target },
    momentum: { value: state.momentum, ready: state.momentum === 3, used: state.secondWindUsed },
    marketMultipliers: state.marketMultipliers,
    globalParlayMultiplier: effectiveGlobalBps / 10_000,
    parlayCharmLabels: parlayEffects.labels,
    activeCharms: (['WILD_CARD', 'SPARE_KEY', 'FREEZE_TAG'] as const).filter((id) => findCharm(state.charms, id)).map((id) => ({ id, name: CHARM_BY_ID.get(id)!.name, charges: activeCharges(state.charms, { WILD_CARD: state.charmRuntime.wildUses, SPARE_KEY: state.charmRuntime.spareKeyUses, FREEZE_TAG: state.charmRuntime.freezeUses })[id], armed: id === 'WILD_CARD' ? state.wildArmed : id === 'FREEZE_TAG' ? state.freezeArmed : false })),
    buildIdentity: directBuildSummary(state),
    buildSummary: directBuildSummary(state),
    buildSynergies: buildSynergies(state),
    charms: charmViews(state),
    rackCapacity: state.rackCapacity,
    shop: shopWithBudget,
    bookie: state.phase === 'BOOKIE_CALL' && state.bookieCall ? { offer: state.bookieCall, affordable: freeCash >= state.bookieCall.definition.cashCost, affordabilityReason: freeCash >= state.bookieCall.definition.cashCost ? null : `NEEDS ${state.bookieCall.definition.cashCost - freeCash} FREE CASH · TARGET AND PULL COSTS ARE PROTECTED`, cashAfter: state.cash - state.bookieCall.definition.cashCost, ticketAfter: state.bookieCall.definition.id === 'FREE_STOCK' ? 0 : state.bookieCall.definition.id === 'ALL_IN' ? state.tickets * 2 : state.tickets } : null,
    bookieHistory: state.bookieHistory,
    safeBuild,
    triggers: state.recentTriggers,
    triggerHistory: state.triggerHistory,
    final: state.final,
    history: state.history,
  };
}
