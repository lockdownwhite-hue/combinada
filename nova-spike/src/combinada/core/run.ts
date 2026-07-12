import { CLUBS } from '../content/clubs';
import { applyPreLockCharmChanges, applyStoredCharmValues, CHARM_BY_ID, CHARM_CATALOG, charmStrength, findCharm, streakBookBonus, type CharmId, type CharmInstance, type CharmRarity } from './charms';
import { calculateBankOffer, calculateSettlement } from './payout';
import { BOOKIE_CALLS, generateBookieOffer, type BookieCallId, type BookieOffer } from './bookieCalls';
import { charmRerollCost, closeTicketReward, parlayCharmEffects, reserveInterestCap } from './charmEngine';
import { eligibleFusionRecipes, fuseCharms, type FusionRecipeId } from './fusion';
import { applyLineMultiplier, strongestCompletedLine, type ParlayLineId } from './parlayLines';
import { createFixture, generateBaseBags, outcomeFor } from './reels';
import { createRng, deriveSeed } from './rng';
import { generateShop, rackExpansionPrice, shopRerollCost, type CharmOffer, type ServiceOffer, type ShopState } from './shop';
import { COMBINADA_TUNING, hitValue } from './tuning';
import { CARDS_OUTCOMES, GOALS_OUTCOMES, REEL_IDS, RESULT_OUTCOMES, type CardsOutcome, type Fixture, type LedgerEntry, type MatchTruth, type OutcomeId, type PlayHistory, type PlaySettlement, type ReelBag, type ReelId, type ReelOutcome, type RunMode, type RunPhase, type SafeBlueprint, type Selections, type TriggerEvent } from './types';

export interface SafeInfo {
  readonly blueprint: SafeBlueprint;
  readonly label: string;
  readonly recommendedPurchases: readonly CharmId[];
  readonly expectedBreakpoint: string;
  readonly recordsDisabled: true;
}

interface CharmRuntime {
  goalRushReady: boolean;
  roadTripReady: boolean;
  looseRefOutcome: CardsOutcome | null;
  awayMisses: number;
  storedDrawValue: number;
  storedHomeValue: number;
  storedLowGoalsValue: number;
  storedLowCardsValue: number;
  homeRoarUses: number;
  quietStandUses: number;
  doubleDrawReady: boolean;
  hitStreak: number;
  streakProtection: number;
  consecutiveGoalsHits: number;
  extraTimeMatchday: number;
  freezeUses: number;
  goldenWhistleUses: number;
  echoUses: number;
  wildUses: number;
  spareKeyUses: number;
  temporaryDuplicate: CharmId | null;
  temporaryDuplicateUntil: number;
  safetyPinMatchday: number;
  doublePrintUses: number;
}

interface ServiceRuntime {
  bonusPlaysNext: number;
  reelServiceUses: number;
  debtDelay: number;
  deferredTarget: number;
  spotlight: boolean;
}

export interface FinalRunResult {
  readonly won: boolean;
  readonly title: 'RUN CLEARED' | 'RUN OVER';
  readonly reason: string;
  readonly cash: number;
  readonly tickets: number;
  readonly perfectParlays: number;
  readonly bestStreak: number;
  readonly recordsEligible: boolean;
}

export interface BookieHistoryEntry {
  readonly id: BookieCallId;
  readonly name: string;
  readonly effect: string;
  readonly market: ReelId | null;
  readonly matchday: number;
}

export interface RunState {
  version: 1;
  seed: string;
  mode: RunMode;
  safe: SafeInfo | null;
  phase: RunPhase;
  matchday: number;
  play: number;
  totalPlayIndex: number;
  playsThisMatchday: number;
  cash: number;
  reserve: number;
  tickets: number;
  startingCash: number;
  startingTickets: number;
  target: number;
  nextTarget: number | null;
  rackCapacity: number;
  charms: CharmInstance[];
  fixture: Fixture | null;
  selections: Partial<Record<ReelId, OutcomeId>>;
  lockedTruth: MatchTruth | null;
  revealed: ReelId[];
  revealedHits: Partial<Record<ReelId, boolean>>;
  values: Record<ReelId, number> | null;
  bankAmount: number;
  perfectPotential: number;
  parlayLineId: ParlayLineId | null;
  previousParlayLineId: ParlayLineId | null;
  parlayCharmLabels: string[];
  effectiveParlayLineMultiplierBps: number;
  playGlobalMultiplierBps: number;
  bankDisabled: boolean;
  holdChosen: boolean;
  wildArmed: boolean;
  wildTarget: ReelId | null;
  wildActive: boolean;
  freezeArmed: boolean;
  settlement: PlaySettlement | null;
  history: PlayHistory[];
  ledger: LedgerEntry[];
  recentTriggers: TriggerEvent[];
  triggerHistory: TriggerEvent[];
  shop: ShopState | null;
  bookieOffer: ServiceOffer | null;
  bookieCall: BookieOffer | null;
  bookieHistory: BookieHistoryEntry[];
  permanentBagShifts: { HOME: number; DRAW: number; GOALS_4_PLUS: number; CARDS_6_PLUS: number };
  marketMultipliers: Record<ReelId, number>;
  globalParlayMultiplierBps: number;
  freeCharmPurchases: number;
  nextTargetIncrease: number;
  momentum: 0 | 1 | 2 | 3;
  secondWindUsed: boolean;
  longshotRewarded: boolean;
  shopReroll: number;
  noRareShops: number;
  noBroadShops: number;
  perfectThisMatchday: number;
  perfectParlays: number;
  bestStreak: number;
  charmRuntime: CharmRuntime;
  serviceRuntime: ServiceRuntime;
  final: FinalRunResult | null;
}

export type RunCommand =
  | { readonly type: 'SELECT'; readonly reel: ReelId; readonly outcome: OutcomeId }
  | { readonly type: 'TOGGLE_WILD' }
  | { readonly type: 'USE_LUCKY_COIN'; readonly reel: ReelId }
  | { readonly type: 'DEPOSIT_RESERVE'; readonly amount: number }
  | { readonly type: 'USE_SECOND_WIND'; readonly reel: ReelId }
  | { readonly type: 'USE_SPARE_KEY'; readonly reel: ReelId }
  | { readonly type: 'ARM_FREEZE_TAG' }
  | { readonly type: 'LOCK_PULL' }
  | { readonly type: 'REVEAL_NEXT' }
  | { readonly type: 'BANK' }
  | { readonly type: 'HOLD' }
  | { readonly type: 'CONTINUE' }
  | { readonly type: 'CLOSE_MATCHDAY' }
  | { readonly type: 'KEEP_PLAYING' }
  | { readonly type: 'PAY_TARGET' }
  | { readonly type: 'BUY_CHARM'; readonly charmId: CharmId; readonly replaceIndex?: number }
  | { readonly type: 'BUY_SERVICE' }
  | { readonly type: 'FUSE_CHARMS'; readonly recipeId: FusionRecipeId }
  | { readonly type: 'ACCEPT_BOOKIE'; readonly market?: ReelId }
  | { readonly type: 'DECLINE_BOOKIE' }
  | { readonly type: 'REROLL_SHOP' }
  | { readonly type: 'LEAVE_SHOP' };

export type RunEvent =
  | { readonly type: 'SELECTION_CHANGED'; readonly reel: ReelId }
  | { readonly type: 'PULL_LOCKED' }
  | { readonly type: 'REEL_REVEALED'; readonly reel: ReelId; readonly hit: boolean }
  | { readonly type: 'BANK_OFFERED'; readonly amount: number }
  | { readonly type: 'PLAY_SETTLED'; readonly payout: number }
  | { readonly type: 'TARGET_PAID'; readonly amount: number }
  | { readonly type: 'SHOP_OPENED' }
  | { readonly type: 'CHARM_TRIGGERED'; readonly trigger: TriggerEvent }
  | { readonly type: 'RUN_ENDED'; readonly won: boolean };

export interface TransitionResult {
  readonly state: RunState;
  readonly events: readonly RunEvent[];
}

const SAFE_BLUEPRINTS: Readonly<Record<SafeBlueprint, SafeInfo>> = Object.freeze({
  DRAW_ENGINE: { blueprint: 'DRAW_ENGINE', label: 'Draw Engine', recommendedPurchases: ['DRAW_MAGNET', 'DRAW_LEDGER', 'DOUBLE_VISION', 'ECHO'], expectedBreakpoint: 'MATCHDAY 4', recordsDisabled: true },
  CARD_STORM: { blueprint: 'CARD_STORM', label: 'Card Storm', recommendedPurchases: ['GOAL_RUSH', 'GOLDEN_WHISTLE', 'GOAL_STORM', 'WILD_CARD'], expectedBreakpoint: 'MATCHDAY 4', recordsDisabled: true },
  AWAY_SNOWBALL: { blueprint: 'AWAY_SNOWBALL', label: 'Away Snowball', recommendedPurchases: ['AWAY_STREAK', 'GIANT_KILLER', 'ROAD_KING', 'SPARE_KEY'], expectedBreakpoint: 'MATCHDAY 4', recordsDisabled: true },
  HOLD_FORTRESS: { blueprint: 'HOLD_FORTRESS', label: 'Hold Fortress', recommendedPurchases: ['SAFETY_PIN', 'KEEPERS_GLOVE', 'IRON_TICKET', 'FREEZE_TAG'], expectedBreakpoint: 'MATCHDAY 4', recordsDisabled: true },
});

function defaultCharmRuntime(): CharmRuntime {
  return { goalRushReady: false, roadTripReady: false, looseRefOutcome: null, awayMisses: 0, storedDrawValue: 0, storedHomeValue: 0, storedLowGoalsValue: 0, storedLowCardsValue: 0, homeRoarUses: 0, quietStandUses: 0, doubleDrawReady: false, hitStreak: 0, streakProtection: 0, consecutiveGoalsHits: 0, extraTimeMatchday: 0, freezeUses: 0, goldenWhistleUses: 0, echoUses: 0, wildUses: 0, spareKeyUses: 0, temporaryDuplicate: null, temporaryDuplicateUntil: 0, safetyPinMatchday: 0, doublePrintUses: 0 };
}

function defaultServiceRuntime(): ServiceRuntime {
  return { bonusPlaysNext: 0, reelServiceUses: 0, debtDelay: 0, deferredTarget: 0, spotlight: false };
}

function safeDesired(blueprint: SafeBlueprint): readonly [OutcomeId, OutcomeId, OutcomeId] {
  if (blueprint === 'DRAW_ENGINE') return ['DRAW', 'GOALS_2_3', 'CARDS_4_5'];
  if (blueprint === 'CARD_STORM') return ['HOME', 'GOALS_4_PLUS', 'CARDS_6_PLUS'];
  if (blueprint === 'AWAY_SNOWBALL') return ['AWAY', 'GOALS_2_3', 'CARDS_4_5'];
  return ['HOME', 'GOALS_2_3', 'CARDS_4_5'];
}

function curateBag(bag: ReelBag, desired: OutcomeId): ReelBag {
  const outcomes = bag.outcomes.map((outcome): ReelOutcome => {
    const tokens = outcome.id === desired ? 4 : 1;
    return { ...outcome, tokens, value: hitValue(tokens), changes: ['Safe Run script'] };
  }) as [ReelOutcome, ReelOutcome, ReelOutcome];
  return { ...bag, outcomes };
}

function safeTruth(blueprint: SafeBlueprint, index: number): MatchTruth {
  const [result, goals, cards] = safeDesired(blueprint) as [MatchTruth['result'], MatchTruth['goals'], MatchTruth['cards']];
  if (blueprint === 'HOLD_FORTRESS' && index % 3 === 2) return { result, goals, cards: 'CARDS_0_3', homeGoals: 2, awayGoals: 1, homeCards: 1, awayCards: 2 };
  if (result === 'DRAW') return { result, goals, cards, homeGoals: 1, awayGoals: 1, homeCards: 2, awayCards: cards === 'CARDS_6_PLUS' ? 5 : 3 };
  if (result === 'AWAY') return { result, goals, cards, homeGoals: 1, awayGoals: 2, homeCards: 2, awayCards: cards === 'CARDS_6_PLUS' ? 5 : 3 };
  return { result, goals, cards, homeGoals: goals === 'GOALS_4_PLUS' ? 3 : 2, awayGoals: 1, homeCards: 3, awayCards: cards === 'CARDS_6_PLUS' ? 5 : 2 };
}

function shiftToward(bag: ReelBag, outcomeId: OutcomeId, amount: number, source: string): ReelBag {
  const outcomes = bag.outcomes.map((outcome) => ({ ...outcome, changes: [...outcome.changes] })) as unknown as [ReelOutcome, ReelOutcome, ReelOutcome];
  for (let step = 0; step < amount; step += 1) {
    const targetIndex = outcomes.findIndex((outcome) => outcome.id === outcomeId);
    const sourceIndex = outcomes.map((outcome, index) => ({ outcome, index })).filter(({ index, outcome }) => index !== targetIndex && outcome.tokens > 1).sort((a, b) => b.outcome.tokens - a.outcome.tokens)[0]?.index;
    if (targetIndex < 0 || sourceIndex === undefined) break;
    const target = outcomes[targetIndex]!;
    const donor = outcomes[sourceIndex]!;
    outcomes[targetIndex] = { ...target, tokens: target.tokens + 1, value: hitValue(target.tokens + 1), changes: [...target.changes, `${source} +1`] };
    outcomes[sourceIndex] = { ...donor, tokens: donor.tokens - 1, value: hitValue(donor.tokens - 1), changes: [...donor.changes, `${source} −1`] };
  }
  return { ...bag, outcomes };
}

function fixtureFor(state: Pick<RunState, 'seed' | 'mode' | 'safe' | 'totalPlayIndex' | 'charms' | 'charmRuntime' | 'permanentBagShifts'>): Fixture {
  const rng = createRng(deriveSeed(state.seed, `fixture:${state.totalPlayIndex}`));
  const homeIndex = rng.integer(CLUBS.length);
  let awayIndex = rng.integer(CLUBS.length - 1);
  if (awayIndex >= homeIndex) awayIndex += 1;
  const home = CLUBS[homeIndex]!;
  const away = CLUBS[awayIndex]!;
  let bags = generateBaseBags(home, away);
  if (state.mode === 'SAFE' && state.safe) {
    const desired = safeDesired(state.safe.blueprint);
    bags = [curateBag(bags[0], desired[0]), curateBag(bags[1], desired[1]), curateBag(bags[2], desired[2])];
  }
  bags = [
    shiftToward(shiftToward(bags[0], 'HOME', state.permanentBagShifts.HOME, 'Home Advantage'), 'DRAW', state.permanentBagShifts.DRAW, 'Back the Draw'),
    shiftToward(bags[1], 'GOALS_4_PLUS', state.permanentBagShifts.GOALS_4_PLUS, 'Open League'),
    shiftToward(bags[2], 'CARDS_6_PLUS', state.permanentBagShifts.CARDS_6_PLUS, 'Loose League'),
  ];
  bags = applyPreLockCharmChanges(bags, state.charms, {
    goalRushReady: state.charmRuntime.goalRushReady,
    roadTripReady: state.charmRuntime.roadTripReady,
    looseRefOutcome: state.charmRuntime.looseRefOutcome,
    awayMisses: state.charmRuntime.awayMisses,
  });
  bags = applyStoredCharmValues(bags, state.charms, { home: state.charmRuntime.storedHomeValue, draw: state.charmRuntime.storedDrawValue, lowGoals: state.charmRuntime.storedLowGoalsValue, lowCards: state.charmRuntime.storedLowCardsValue });
  return createFixture(state.seed, state.totalPlayIndex, home, away, bags);
}

function truthOutcome(truth: MatchTruth, reel: ReelId): OutcomeId {
  return reel === 'RESULT' ? truth.result : reel === 'GOALS' ? truth.goals : truth.cards;
}

function fullSelections(state: RunState): Record<ReelId, OutcomeId> {
  const { RESULT, GOALS, CARDS } = state.selections;
  if (!RESULT || !GOALS || !CARDS) throw new Error('A legal ticket requires one selection per reel.');
  return { RESULT, GOALS, CARDS };
}

function addLedger(state: RunState, currency: LedgerEntry['currency'], amount: number, reason: string): void {
  if (!Number.isInteger(amount)) throw new RangeError('Ledger values must be integer Cash or Tickets.');
  const entry: LedgerEntry = { id: `${state.seed}:${state.ledger.length + 1}`, currency, amount, reason, matchday: state.matchday, play: state.play };
  state.ledger.push(entry);
  if (currency === 'CASH') state.cash += amount;
  else if (currency === 'TICKETS') state.tickets += amount;
  else state.reserve += amount;
}

function resetPlay(state: RunState): void {
  state.selections = {};
  state.lockedTruth = null;
  state.revealed = [];
  state.revealedHits = {};
  state.values = null;
  state.bankAmount = 0;
  state.perfectPotential = 0;
  state.parlayLineId = null;
  state.parlayCharmLabels = [];
  state.effectiveParlayLineMultiplierBps = 10_000;
  state.playGlobalMultiplierBps = state.globalParlayMultiplierBps;
  state.bankDisabled = false;
  state.holdChosen = false;
  state.wildArmed = false;
  state.wildTarget = null;
  state.wildActive = false;
  state.freezeArmed = false;
  state.settlement = null;
  state.longshotRewarded = false;
  state.secondWindUsed = false;
  state.recentTriggers = [];
  state.fixture = fixtureFor(state);
  recordPreLockChanges(state);
  state.phase = state.cash >= COMBINADA_TUNING.pullCost ? 'SELECT' : 'FINAL';
  if (state.phase === 'FINAL') endRun(state, false, 'Not enough Cash for the next mandatory pull.');
}

function trigger(state: RunState, charmId: CharmId, message: string, before?: number, after?: number): TriggerEvent {
  const definition = CHARM_BY_ID.get(charmId)!;
  const event: TriggerEvent = { charmId, name: definition.name, message, ...(before === undefined ? {} : { before }), ...(after === undefined ? {} : { after }) };
  state.recentTriggers.push(event);
  state.triggerHistory.push(event);
  return event;
}

function recordPreLockChanges(state: RunState): void {
  if (!state.fixture) return;
  const byName = new Map(state.charms.map((owned) => [CHARM_BY_ID.get(owned.id)!.name, owned.id]));
  for (const bag of state.fixture.bags) for (const outcome of bag.outcomes) {
    for (const change of outcome.changes) {
      const entry = [...byName.entries()].find(([name]) => change.startsWith(name));
      if (!entry || change.includes('−')) continue;
      const amount = Number(change.match(/\+(\d+)/)?.[1] ?? 0);
      const isValue = entry[1] === 'AWAY_STREAK';
      const before = outcome[isValue ? 'value' : 'tokens'] - amount;
      const unit = isValue ? 'VALUE' : 'TOKENS';
      const event = { charmId: entry[1], name: entry[0], message: `${bag.label} ${outcome.label} ${unit}: ${before} → ${before + amount}`, before, after: before + amount };
      state.recentTriggers.push(event);
      state.triggerHistory.push(event);
    }
  }
}

function applyLuckyCoin(state: RunState): void {
  if (!state.wildArmed || !state.fixture) return;
  const selected = fullSelections(state);
  const candidates = state.fixture.bags.map((bag) => ({ bag, outcome: outcomeFor(bag, selected[bag.id]) })).filter(({ bag }) => !state.wildTarget || bag.id === state.wildTarget).sort((a, b) => a.outcome.tokens - b.outcome.tokens || REEL_IDS.indexOf(a.bag.id) - REEL_IDS.indexOf(b.bag.id));
  const target = candidates[0]!;
  const targetIndex = target.bag.outcomes.findIndex((outcome) => outcome.id === target.outcome.id);
  const outcomes = target.bag.outcomes.map((outcome) => ({ ...outcome, changes: [...outcome.changes] })) as unknown as [ReelOutcome, ReelOutcome, ReelOutcome];
  const chosen = outcomes[targetIndex]!;
  outcomes[targetIndex] = { ...chosen, tokens: chosen.tokens + 1, value: hitValue(chosen.tokens + 1), changes: [...chosen.changes, 'Lucky Coin +1'] };
  const bags = [...state.fixture.bags] as [ReelBag, ReelBag, ReelBag];
  bags[REEL_IDS.indexOf(target.bag.id)] = { ...target.bag, outcomes };
  state.fixture = { ...state.fixture, bags };
  trigger(state, 'WILD_CARD', `${target.bag.label} ${chosen.label} TOKENS: ${chosen.tokens} → ${chosen.tokens + 1}`, chosen.tokens, chosen.tokens + 1);
}

function effectiveLevel(state: RunState, id: CharmId): 0 | 1 | 2 {
  const fused: Partial<Record<CharmId, CharmId>> = {
    DRAW_MAGNET: 'MIRROR_MAGNET', DOUBLE_VISION: 'MIRROR_MAGNET',
    GOAL_RUSH: 'GOAL_STORM', GOLDEN_WHISTLE: 'GOAL_STORM',
    AWAY_STREAK: 'ROAD_KING', GIANT_KILLER: 'ROAD_KING',
    SAFETY_PIN: 'IRON_TICKET', KEEPERS_GLOVE: 'IRON_TICKET',
  };
  const owned = findCharm(state.charms, id) ?? (fused[id] ? findCharm(state.charms, fused[id]!) : undefined);
  if (!owned) return 0;
  if (state.charmRuntime.temporaryDuplicate === id && state.matchday <= state.charmRuntime.temporaryDuplicateUntil) return 2;
  return owned.level;
}

function settleWithCharms(state: RunState, decision: 'NONE' | 'BANK' | 'HOLD'): PlaySettlement {
  const truth = state.lockedTruth!;
  const selections = fullSelections(state);
  const baseValues = state.values!;
  const hits = {
    RESULT: state.revealed.includes('RESULT') && truth.result === selections.RESULT,
    GOALS: state.revealed.includes('GOALS') && truth.goals === selections.GOALS,
    CARDS: state.revealed.includes('CARDS') && truth.cards === selections.CARDS,
  };
  const values = { ...baseValues };
  // Keep pre-lock and reveal-time changes in the same readable Play trigger queue.
  const startingStreak = state.charmRuntime.hitStreak;
  let streak = startingStreak;
  let stored = state.charmRuntime.storedDrawValue;

  for (const reel of state.revealed) {
    const hit = hits[reel];
    if (hit) {
      const streakLevel = effectiveLevel(state, 'STREAK_BOOK');
      if (streakLevel > 0 && streak > 0) {
        const before = values[reel];
        values[reel] += streakBookBonus(streak, streakLevel as 1 | 2);
        trigger(state, 'STREAK_BOOK', `${reel} HIT VALUE ${before} → ${values[reel]}`, before, values[reel]);
      }
      streak += 1;
    } else {
      if (state.charmRuntime.streakProtection > 0) state.charmRuntime.streakProtection -= 1;
      else {
        if (state.freezeArmed) {
          state.freezeArmed = false;
          trigger(state, 'FREEZE_TAG', 'MISS DID NOT RESET THE HIT STREAK');
        } else streak = 0;
      }
    }
  }

  const drawHit = hits.RESULT && selections.RESULT === 'DRAW';
  const doubleVision = effectiveLevel(state, 'DOUBLE_VISION');
  const mirror = findCharm(state.charms, 'MIRROR_MAGNET');
  if (drawHit && doubleVision > 0 && (state.charmRuntime.doubleDrawReady || mirror)) {
    const before = values.RESULT;
    values.RESULT += baseValues.RESULT * charmStrength('DOUBLE_VISION', doubleVision as 1 | 2);
    trigger(state, 'DOUBLE_VISION', `DRAW VALUE ${before} → ${values.RESULT}`, before, values.RESULT);
    state.charmRuntime.doubleDrawReady = false;
  }
  if (drawHit && doubleVision > 0) state.charmRuntime.doubleDrawReady = true;
  state.charmRuntime.storedDrawValue = stored;

  const growValue = (id: CharmId, hit: boolean, current: number, set: (value: number) => void, label: string): void => {
    const charm = findCharm(state.charms, id);
    if (!charm || !hit) return;
    const after = current + charmStrength(id, charm.level);
    set(after);
    trigger(state, id, `${label} STORED VALUE: +${current} → +${after} NEXT PLAY`, current, after);
  };
  growValue('HOME_FORM', hits.RESULT && selections.RESULT === 'HOME', state.charmRuntime.storedHomeValue, (value) => state.charmRuntime.storedHomeValue = value, 'HOME');
  growValue('DRAW_LEDGER', drawHit, state.charmRuntime.storedDrawValue, (value) => state.charmRuntime.storedDrawValue = value, 'DRAW');
  growValue('CLEAN_SHEET', hits.GOALS && selections.GOALS === 'GOALS_0_1', state.charmRuntime.storedLowGoalsValue, (value) => state.charmRuntime.storedLowGoalsValue = value, '0–1 GOALS');
  growValue('FAIR_PLAY', hits.CARDS && selections.CARDS === 'CARDS_0_3', state.charmRuntime.storedLowCardsValue, (value) => state.charmRuntime.storedLowCardsValue = value, '0–3 CARDS');

  const homeRoar = findCharm(state.charms, 'HOME_ROAR');
  if (homeRoar && hits.RESULT && selections.RESULT === 'HOME' && state.charmRuntime.homeRoarUses < charmStrength(homeRoar.id, homeRoar.level)) {
    const before = values.RESULT; values.RESULT += baseValues.RESULT; state.charmRuntime.homeRoarUses += 1;
    trigger(state, 'HOME_ROAR', `HOME RESULT VALUE REPEATED: ${before} → ${values.RESULT}`, before, values.RESULT);
  }
  const quietStand = findCharm(state.charms, 'QUIET_STAND');
  if (quietStand && hits.CARDS && selections.CARDS === 'CARDS_0_3' && state.charmRuntime.quietStandUses < charmStrength(quietStand.id, quietStand.level)) {
    const before = values.CARDS; values.CARDS += baseValues.CARDS; state.charmRuntime.quietStandUses += 1;
    trigger(state, 'QUIET_STAND', `0–3 CARDS VALUE REPEATED: ${before} → ${values.CARDS}`, before, values.CARDS);
  }

  const goalsHit = hits.GOALS;
  state.charmRuntime.goalRushReady = false;
  state.charmRuntime.consecutiveGoalsHits = goalsHit ? state.charmRuntime.consecutiveGoalsHits + 1 : 0;
  state.charmRuntime.looseRefOutcome = !hits.CARDS && state.revealed.includes('CARDS') ? selections.CARDS as CardsOutcome : null;

  const awaySelected = selections.RESULT === 'AWAY';
  if (awaySelected && hits.RESULT) {
    state.charmRuntime.roadTripReady = true;
    state.charmRuntime.awayMisses = 0;
  } else {
    state.charmRuntime.roadTripReady = false;
    if (awaySelected && state.revealed.includes('RESULT')) state.charmRuntime.awayMisses += 1;
  }

  const golden = effectiveLevel(state, 'GOLDEN_WHISTLE');
  if (golden > 0 && hits.CARDS && selections.CARDS === 'CARDS_6_PLUS' && state.charmRuntime.goldenWhistleUses < charmStrength('GOLDEN_WHISTLE', golden as 1 | 2)) {
    const before = values.CARDS;
    const repeats = findCharm(state.charms, 'GOAL_STORM') ? charmStrength('GOAL_STORM', findCharm(state.charms, 'GOAL_STORM')!.level) : 1;
    values.CARDS += hits.GOALS ? values.GOALS * repeats : 0;
    state.charmRuntime.goldenWhistleUses += 1;
    trigger(state, findCharm(state.charms, 'GOAL_STORM') ? 'GOAL_STORM' : 'GOLDEN_WHISTLE', `GOALS VALUE REPEATED: ${before} → ${values.CARDS}`, before, values.CARDS);
  }

  let protection = 0;
  if (decision === 'HOLD' && !hits.CARDS) {
    const safety = effectiveLevel(state, 'SAFETY_PIN');
    if (safety > 0 && state.charmRuntime.safetyPinMatchday !== state.matchday) {
      protection = Math.floor(state.bankAmount * charmStrength('SAFETY_PIN', safety as 1 | 2) / 100);
      state.charmRuntime.safetyPinMatchday = state.matchday;
      trigger(state, 'SAFETY_PIN', `FAILED HOLD RETURNS ${protection} CASH`, 0, protection);
    }
    const glove = effectiveLevel(state, 'KEEPERS_GLOVE');
    if (glove > 0 && hits.GOALS) {
      const kept = values.GOALS + (glove === 2 && hits.RESULT ? values.RESULT : 0);
      protection = findCharm(state.charms, 'IRON_TICKET') ? protection + kept : Math.max(protection, kept);
      trigger(state, findCharm(state.charms, 'IRON_TICKET') ? 'IRON_TICKET' : 'KEEPERS_GLOVE', `GOALS HIT PRESERVED ${kept} CASH`, 0, protection);
    }
  }

  const allHit = hits.RESULT && hits.GOALS && hits.CARDS;
  const settlementDecision = decision;
  const selectedCards = outcomeFor(state.fixture!.bags[2], selections.CARDS);
  const multipliedValues = {
    RESULT: values.RESULT * state.marketMultipliers.RESULT,
    GOALS: values.GOALS * state.marketMultipliers.GOALS,
    CARDS: values.CARDS * state.marketMultipliers.CARDS,
  };
  const bankOffer = settlementDecision === 'BANK' ? calculateBankOffer({
    resultValue: multipliedValues.RESULT,
    goalsValue: multipliedValues.GOALS,
    cardsValue: multipliedValues.CARDS,
    cardsTokens: selectedCards.tokens,
  }) : undefined;
  const completedLine = strongestCompletedLine(selections);
  let settlement = calculateSettlement({ hits, values, marketMultipliers: state.marketMultipliers, decision: settlementDecision, protection, globalParlayMultiplierBps: state.playGlobalMultiplierBps, ...(completedLine ? { parlayLineMultiplierBps: state.effectiveParlayLineMultiplierBps } : {}), ...(bankOffer === undefined ? {} : { bankOffer }) });
  const refund = effectiveLevel(state, 'GIANT_KILLER');
  const hitCount = Object.values(hits).filter(Boolean).length;
  if (refund > 0 && state.revealed.includes('CARDS') && hitCount === 2) {
    const amount = COMBINADA_TUNING.pullCost * charmStrength('GIANT_KILLER', refund as 1 | 2);
    const before = settlement.payout;
    settlement = { ...settlement, payout: before + amount };
    trigger(state, 'GIANT_KILLER', `TWO HITS REFUND: ${before} → ${before + amount} CASH`, before, before + amount);
  }
  if (settlement.perfecta && completedLine) {
    const base = values.RESULT + values.GOALS + values.CARDS;
    const before = base * COMBINADA_TUNING.perfectParlayMultiplier;
    state.recentTriggers.push({ charmId: 'PARLAY_LINE', name: completedLine.name, message: `PERFECT PARLAY LINE: ${before} → ${settlement.payout} CASH`, before, after: settlement.payout });
  }
  const extra = effectiveLevel(state, 'EXTRA_TIME');
  if (settlement.perfecta && extra > 0 && state.charmRuntime.extraTimeMatchday !== state.matchday) {
    const added = charmStrength('EXTRA_TIME', extra as 1 | 2);
    state.playsThisMatchday += added;
    state.charmRuntime.extraTimeMatchday = state.matchday;
    trigger(state, 'EXTRA_TIME', `MATCHDAY PLAYS: ${state.playsThisMatchday - added} → ${state.playsThisMatchday}`, state.playsThisMatchday - added, state.playsThisMatchday);
  }
  if (settlement.perfecta && state.mode === 'SAFE' && state.matchday >= 4) {
    const before = settlement.payout;
    settlement = { ...settlement, payout: before * COMBINADA_TUNING.safeTestBoost };
    state.recentTriggers.push({ charmId: 'SAFE_TEST_BOOST', name: 'Safe Run Test Boost', message: `BROKEN PAYOUT ${before} → ${settlement.payout}`, before, after: settlement.payout });
  }
  if (state.longshotRewarded && !state.recentTriggers.some((event) => event.charmId === 'LONGSHOT_HIT')) state.recentTriggers.unshift({ charmId: 'LONGSHOT_HIT', name: 'Longshot Hit', message: 'ONE-TOKEN HIT · +1 TICKET', before: 0, after: 1 });
  settlement = { ...settlement, triggers: [...state.recentTriggers] };
  state.charmRuntime.hitStreak = streak;
  state.bestStreak = Math.max(state.bestStreak, streak);
  return settlement;
}

function recordSettlement(state: RunState, settlement: PlaySettlement): void {
  state.settlement = settlement;
  addLedger(state, 'CASH', settlement.payout, settlement.kind);
  if (settlement.perfecta) {
    const ticketReward = COMBINADA_TUNING.perfectaTicketReward + (state.serviceRuntime.spotlight ? 2 : 0);
    addLedger(state, 'TICKETS', ticketReward, 'PERFECT_PARLAY');
    state.serviceRuntime.spotlight = false;
    state.perfectThisMatchday += 1;
    state.perfectParlays += 1;
  }
  state.history.push({ matchday: state.matchday, play: state.play, fixtureId: state.fixture!.id, selections: fullSelections(state), truth: state.lockedTruth!, settlement });
  state.previousParlayLineId = state.parlayLineId;
  if (state.momentum !== 3) state.momentum = settlement.payout === 0 ? Math.min(3, state.momentum + 1) as 0 | 1 | 2 | 3 : Math.max(0, state.momentum - 1) as 0 | 1 | 2 | 3;
  state.phase = 'SETTLED';
}

function previewBank(state: RunState): number {
  const clone = structuredClone(state);
  return settleWithCharms(clone, 'BANK').payout;
}

function safeShop(state: RunState): ShopState {
  const pools: Readonly<Record<SafeBlueprint, readonly (readonly [CharmId, CharmId, CharmId, CharmId, CharmId])[]>> = {
    DRAW_ENGINE: [['DRAW_MAGNET', 'DRAW_LEDGER', 'DOUBLE_VISION', 'BRASS_RAIL', 'SAFETY_PIN'], ['SPLIT_TICKET', 'ECHO', 'WILD_CARD', 'GIANT_KILLER', 'STREAK_BOOK'], ['SPARE_KEY', 'CLEAN_RECORD', 'FREEZE_TAG', 'GOAL_RUSH', 'TWIN_HOOK'], ['EXTRA_TIME', 'KEEPERS_GLOVE', 'LUCKY_DRAWER', 'LOOSE_REF', 'ROAD_TRIP'], ['GOAL_RUSH', 'GOLDEN_WHISTLE', 'BRASS_RAIL', 'DRAW_MAGNET', 'STREAK_BOOK']],
    CARD_STORM: [['GOAL_RUSH', 'GOLDEN_WHISTLE', 'LOOSE_REF', 'TWIN_HOOK', 'STREAK_BOOK'], ['WILD_CARD', 'EXTRA_TIME', 'STREAK_BOOK', 'SAFETY_PIN', 'GIANT_KILLER'], ['ECHO', 'LUCKY_DRAWER', 'SPARE_KEY', 'SPLIT_TICKET', 'BRASS_RAIL'], ['FREEZE_TAG', 'SAFETY_PIN', 'CLEAN_RECORD', 'KEEPERS_GLOVE', 'ROAD_TRIP'], ['DRAW_MAGNET', 'DOUBLE_VISION', 'TWIN_HOOK', 'GOAL_RUSH', 'LOOSE_REF']],
    AWAY_SNOWBALL: [['AWAY_STREAK', 'GIANT_KILLER', 'STREAK_BOOK', 'SAFETY_PIN', 'BRASS_RAIL'], ['SPARE_KEY', 'ROAD_TRIP', 'ECHO', 'DRAW_MAGNET', 'CLEAN_RECORD'], ['WILD_CARD', 'FREEZE_TAG', 'SPLIT_TICKET', 'EXTRA_TIME', 'KEEPERS_GLOVE'], ['CLEAN_RECORD', 'LOOSE_REF', 'GOLDEN_WHISTLE', 'GOAL_RUSH', 'TWIN_HOOK'], ['EXTRA_TIME', 'LUCKY_DRAWER', 'TWIN_HOOK', 'AWAY_STREAK', 'GIANT_KILLER']],
    HOLD_FORTRESS: [['SAFETY_PIN', 'KEEPERS_GLOVE', 'FREEZE_TAG', 'STREAK_BOOK', 'GIANT_KILLER'], ['SPARE_KEY', 'STREAK_BOOK', 'WILD_CARD', 'BRASS_RAIL', 'CLEAN_RECORD'], ['ECHO', 'SPLIT_TICKET', 'BRASS_RAIL', 'EXTRA_TIME', 'DRAW_MAGNET'], ['LOOSE_REF', 'GOLDEN_WHISTLE', 'EXTRA_TIME', 'TWIN_HOOK', 'GOAL_RUSH'], ['LUCKY_DRAWER', 'TWIN_HOOK', 'DRAW_MAGNET', 'SAFETY_PIN', 'KEEPERS_GLOVE']],
  };
  const rows = pools[state.safe!.blueprint];
  const ids = rows[Math.min(rows.length - 1, state.matchday - 1)]!;
  const offers: CharmOffer[] = ids.map((id) => {
    const definition = CHARM_BY_ID.get(id)!;
    const owned = findCharm(state.charms, id);
    return { charmId: id, rarity: definition.rarity, kind: owned ? 'UPGRADE' : 'BUY', ticketPrice: owned ? 1 : 1 };
  });
  const service: ServiceOffer = state.rackCapacity < 8
    ? { id: 'RACK_EXPANSION', name: 'Rack Expansion', description: 'Safe script adds one permanent socket.', currency: 'TICKETS', price: 1 }
    : { id: 'TICKET_SPOTLIGHT', name: 'Ticket Spotlight', description: 'Next Perfect Parlay earns two extra Tickets.', currency: 'CASH', price: 1 };
  return { offers, service, rerollCost: charmRerollCost(shopRerollCost(state.shopReroll), state.shopReroll, state.charms), rerolled: state.shopReroll > 0, rackExpansionPrice: rackExpansionPrice(state.rackCapacity), containsRare: true, containsBroad: true, fusion: state.matchday >= 3 ? eligibleFusionRecipes(state.charms)[0] ?? null : null };
}

function openShop(state: RunState): void {
  state.recentTriggers = [];
  state.shopReroll = 0;
  state.shop = state.mode === 'SAFE' ? safeShop(state) : generateShop({ seed: state.seed, matchday: state.matchday, reroll: 0, noRareShops: state.noRareShops, noBroadShops: state.noBroadShops, owned: state.charms, rackCapacity: state.rackCapacity });
  if (state.shop) state.shop = { ...state.shop, rerollCost: charmRerollCost(state.shop.rerollCost, 0, state.charms) };
  state.noRareShops = state.shop.containsRare ? 0 : state.noRareShops + 1;
  state.noBroadShops = state.shop.containsBroad ? 0 : state.noBroadShops + 1;
  state.phase = 'SHOP';
}

function endRun(state: RunState, won: boolean, reason: string): void {
  state.phase = 'FINAL';
  state.fixture = null;
  state.shop = null;
  state.final = { won, title: won ? 'RUN CLEARED' : 'RUN OVER', reason, cash: state.cash, tickets: state.tickets, perfectParlays: state.perfectParlays, bestStreak: state.bestStreak, recordsEligible: state.mode === 'RANDOM' };
}

function applyService(state: RunState, service: ServiceOffer): boolean {
  if ((service.currency === 'CASH' ? state.cash : state.tickets) < service.price || service.description === 'SOLD') return false;
  addLedger(state, service.currency, -service.price, `SERVICE_${service.id}`);
  if (service.id === 'RACK_EXPANSION') state.rackCapacity = Math.min(8, state.rackCapacity + 1);
  if (service.id === 'EXTRA_PULL') state.serviceRuntime.bonusPlaysNext += 1;
  if (service.id === 'REEL_SERVICE') state.serviceRuntime.reelServiceUses += 1;
  if (service.id === 'DEBT_DELAY') state.serviceRuntime.debtDelay += 1;
  if (service.id === 'TICKET_SPOTLIGHT') state.serviceRuntime.spotlight = true;
  return true;
}

function beginNextMatchday(state: RunState): void {
  state.matchday += 1;
  state.play = 1;
  state.totalPlayIndex += 1;
  state.target = COMBINADA_TUNING.matchdayTargets[state.matchday - 1]! + state.serviceRuntime.deferredTarget + state.nextTargetIncrease;
  state.nextTargetIncrease = 0;
  state.serviceRuntime.deferredTarget = 0;
  state.nextTarget = COMBINADA_TUNING.matchdayTargets[state.matchday] ?? null;
  state.playsThisMatchday = COMBINADA_TUNING.playsPerMatchday + state.serviceRuntime.bonusPlaysNext;
  state.serviceRuntime.bonusPlaysNext = 0;
  state.perfectThisMatchday = 0;
  state.charmRuntime.goldenWhistleUses = 0;
  state.charmRuntime.homeRoarUses = 0;
  state.charmRuntime.quietStandUses = 0;
  state.charmRuntime.echoUses = 0;
  state.charmRuntime.wildUses = 0;
  state.charmRuntime.spareKeyUses = 0;
  state.charmRuntime.extraTimeMatchday = 0;
  state.charmRuntime.freezeUses = 0;
  state.charmRuntime.doublePrintUses = 0;
  state.bookieOffer = null;
  state.bookieCall = null;
  state.shop = null;
  resetPlay(state);
}

function closeMatchday(state: RunState, events: RunEvent[], unusedNormalPlays: number): void {
  if (state.cash + state.reserve < state.target) {
    endRun(state, false, `Needed ${state.target} Cash for the Matchday target.`);
    events.push({ type: 'RUN_ENDED', won: false });
    return;
  }
  const held = state.reserve;
  const interest = Math.min(reserveInterestCap(state.charms), Math.floor(held * 0.10));
  if (held > 0) {
    addLedger(state, 'RESERVE', -held, 'RESERVE_RELEASE');
    addLedger(state, 'CASH', held, 'RESERVE_RELEASE');
  }
  if (interest > 0) addLedger(state, 'CASH', interest, 'RESERVE_INTEREST');
  addLedger(state, 'CASH', -state.target, 'MATCHDAY_TARGET');
  addLedger(state, 'TICKETS', COMBINADA_TUNING.matchdayTicketReward, 'MATCHDAY_CLEAR');
  const closeReward = closeTicketReward(unusedNormalPlays, state.charms);
  if (closeReward > 0) addLedger(state, 'TICKETS', closeReward, 'UNUSED_PLAY_BONUS');
  if (state.perfectThisMatchday > 0) addLedger(state, 'TICKETS', 1, 'MATCHDAY_MILESTONE');
  events.push({ type: 'TARGET_PAID', amount: state.target });
  if (state.matchday === COMBINADA_TUNING.matchdays) {
    endRun(state, true, 'All six Matchday targets were paid.');
    events.push({ type: 'RUN_ENDED', won: true });
  } else {
    openShop(state);
    events.push({ type: 'SHOP_OPENED' });
  }
}

function applyBookieCall(state: RunState, offer: BookieOffer, market?: ReelId): boolean {
  const call = offer.definition;
  if (state.cash < call.cashCost) return false;
  if (call.cashCost > 0) addLedger(state, 'CASH', -call.cashCost, `BOOKIE_${call.id}`);
  let appliedMarket = offer.market;
  if (call.id === 'HOME_ADVANTAGE') state.permanentBagShifts.HOME += 1;
  if (call.id === 'BACK_DRAW') state.permanentBagShifts.DRAW += 1;
  if (call.id === 'OPEN_LEAGUE') state.permanentBagShifts.GOALS_4_PLUS += 1;
  if (call.id === 'LOOSE_LEAGUE') state.permanentBagShifts.CARDS_6_PLUS += 1;
  if (call.id === 'SHARP_LINES') state.globalParlayMultiplierBps += 2_500;
  if (call.id === 'MARKET_BOOST') {
    appliedMarket = market ?? offer.market ?? 'RESULT';
    state.marketMultipliers[appliedMarket] += 1;
    state.nextTargetIncrease += 4;
  }
  if (call.id === 'FREE_STOCK') {
    if (state.tickets > 0) addLedger(state, 'TICKETS', -state.tickets, 'BOOKIE_FREE_STOCK_COST');
    state.freeCharmPurchases += 2;
  }
  if (call.id === 'ALL_IN') {
    if (state.tickets > 0) addLedger(state, 'TICKETS', state.tickets, 'BOOKIE_ALL_IN_DOUBLE');
    const floor = state.nextTarget ?? state.target;
    if (state.cash > floor) addLedger(state, 'CASH', floor - state.cash, 'BOOKIE_ALL_IN_FLOOR');
  }
  if (call.id === 'RECHARGE') {
    state.charmRuntime.wildUses = Math.max(0, state.charmRuntime.wildUses - 1);
    state.charmRuntime.spareKeyUses = Math.max(0, state.charmRuntime.spareKeyUses - 1);
    state.charmRuntime.freezeUses = Math.max(0, state.charmRuntime.freezeUses - 1);
    state.nextTargetIncrease += 3;
    state.target += 3;
  }
  state.bookieHistory.push({ id: call.id, name: call.name, effect: call.benefit, market: appliedMarket, matchday: state.matchday });
  return true;
}

function freeCashAfterNextCommitments(state: RunState): number {
  const target = state.nextTarget ?? 0;
  const pulls = (COMBINADA_TUNING.playsPerMatchday + state.serviceRuntime.bonusPlaysNext) * COMBINADA_TUNING.pullCost;
  return Math.max(0, state.cash - target - pulls);
}

export function createRun(input: { readonly mode: RunMode; readonly seed: string; readonly blueprint?: SafeBlueprint }): RunState {
  const seed = input.seed.trim() || `COM-${Date.now().toString(36).toUpperCase()}`;
  const safe = input.mode === 'SAFE' ? SAFE_BLUEPRINTS[input.blueprint ?? 'DRAW_ENGINE'] : null;
  const startingCash = input.mode === 'SAFE' ? 5_000 : COMBINADA_TUNING.startingCash;
  const startingTickets = input.mode === 'SAFE' ? 30 : 0;
  const state: RunState = {
    version: 1, seed, mode: input.mode, safe, phase: 'SELECT', matchday: 1, play: 1, totalPlayIndex: 0,
    playsThisMatchday: COMBINADA_TUNING.playsPerMatchday, cash: startingCash, reserve: 0, tickets: startingTickets, startingCash, startingTickets,
    target: COMBINADA_TUNING.matchdayTargets[0], nextTarget: COMBINADA_TUNING.matchdayTargets[1], rackCapacity: 3, charms: [], fixture: null,
    selections: {}, lockedTruth: null, revealed: [], revealedHits: {}, values: null, bankAmount: 0, perfectPotential: 0, parlayLineId: null, previousParlayLineId: null, parlayCharmLabels: [], effectiveParlayLineMultiplierBps: 10_000, playGlobalMultiplierBps: 10_000, bankDisabled: false, holdChosen: false,
    wildArmed: false, wildTarget: null, wildActive: false, freezeArmed: false, settlement: null, history: [], ledger: [], recentTriggers: [], triggerHistory: [], shop: null, bookieOffer: null, bookieCall: null, bookieHistory: [], permanentBagShifts: { HOME: 0, DRAW: 0, GOALS_4_PLUS: 0, CARDS_6_PLUS: 0 }, marketMultipliers: { RESULT: 1, GOALS: 1, CARDS: 1 }, globalParlayMultiplierBps: 10_000, freeCharmPurchases: 0, nextTargetIncrease: 0, momentum: 0, secondWindUsed: false, longshotRewarded: false, shopReroll: 0,
    noRareShops: 0, noBroadShops: 0, perfectThisMatchday: 0, perfectParlays: 0, bestStreak: 0, charmRuntime: defaultCharmRuntime(),
    serviceRuntime: defaultServiceRuntime(), final: null,
  };
  state.fixture = fixtureFor(state);
  return state;
}

export function serializeRun(state: RunState): string {
  return JSON.stringify(state);
}

export function parseRun(serialized: string): RunState {
  const state = JSON.parse(serialized) as RunState;
  if (state.version !== 1) throw new Error('Unsupported Combinada save version.');
  return state;
}

export function transition(source: RunState, command: RunCommand): TransitionResult {
  const state = structuredClone(source);
  const events: RunEvent[] = [];
  if (state.phase === 'FINAL') return { state, events };

  if (command.type === 'SELECT' && state.phase === 'SELECT') {
    const bag = state.fixture?.bags.find((candidate) => candidate.id === command.reel);
    if (!bag?.outcomes.some((outcome) => outcome.id === command.outcome)) return { state, events };
    state.selections[command.reel] = command.outcome;
    events.push({ type: 'SELECTION_CHANGED', reel: command.reel });
  } else if (command.type === 'DEPOSIT_RESERVE' && state.phase === 'SELECT') {
    const amount = command.amount;
    if (!Number.isInteger(amount) || amount <= 0 || state.cash - amount < COMBINADA_TUNING.pullCost) return { state, events };
    addLedger(state, 'CASH', -amount, 'RESERVE_DEPOSIT');
    addLedger(state, 'RESERVE', amount, 'RESERVE_DEPOSIT');
  } else if (command.type === 'USE_SECOND_WIND' && state.phase === 'SELECT' && state.momentum === 3 && !state.secondWindUsed && state.fixture) {
    const selected = state.selections[command.reel];
    const bagIndex = REEL_IDS.indexOf(command.reel);
    const bag = state.fixture.bags[bagIndex];
    if (!selected || !bag) return { state, events };
    const before = outcomeFor(bag, selected).tokens;
    const shifted = shiftToward(bag, selected, 1, 'Second Wind');
    if (outcomeFor(shifted, selected).tokens === before) return { state, events };
    const bags = [...state.fixture.bags] as [ReelBag, ReelBag, ReelBag];
    bags[bagIndex] = shifted;
    state.fixture = { ...state.fixture, bags };
    state.momentum = 0;
    state.secondWindUsed = true;
    state.recentTriggers.push({ charmId: 'SECOND_WIND', name: 'Second Wind', message: `${command.reel} ${outcomeFor(shifted, selected).label}: ${before}/6 → ${before + 1}/6`, before, after: before + 1 });
  } else if (command.type === 'TOGGLE_WILD' && state.phase === 'SELECT' && effectiveLevel(state, 'WILD_CARD') > 0 && state.charmRuntime.wildUses < charmStrength('WILD_CARD', effectiveLevel(state, 'WILD_CARD') as 1 | 2)) {
    state.wildArmed = !state.wildArmed;
    state.wildTarget = null;
  } else if (command.type === 'USE_LUCKY_COIN' && state.phase === 'SELECT' && state.selections[command.reel] && effectiveLevel(state, 'WILD_CARD') > 0 && state.charmRuntime.wildUses < charmStrength('WILD_CARD', effectiveLevel(state, 'WILD_CARD') as 1 | 2)) {
    state.wildArmed = true;
    state.wildTarget = command.reel;
  } else if (command.type === 'ARM_FREEZE_TAG' && state.phase === 'SELECT' && effectiveLevel(state, 'FREEZE_TAG') > 0 && !state.freezeArmed && state.charmRuntime.freezeUses < charmStrength('FREEZE_TAG', effectiveLevel(state, 'FREEZE_TAG') as 1 | 2)) {
    state.freezeArmed = true;
    state.charmRuntime.freezeUses += 1;
    trigger(state, 'FREEZE_TAG', `CHARGE ARMED: ${state.charmRuntime.freezeUses - 1} → ${state.charmRuntime.freezeUses}`, state.charmRuntime.freezeUses - 1, state.charmRuntime.freezeUses);
  } else if (command.type === 'USE_SPARE_KEY' && state.phase === 'SELECT') {
    const level = effectiveLevel(state, 'SPARE_KEY');
    const available = level > 0 ? charmStrength('SPARE_KEY', level as 1 | 2) + state.serviceRuntime.reelServiceUses : state.serviceRuntime.reelServiceUses;
    if (state.charmRuntime.spareKeyUses < available && state.fixture) {
      const bagIndex = REEL_IDS.indexOf(command.reel);
      const fixture = state.fixture;
      const fresh = generateBaseBags(fixture.home, fixture.away)[bagIndex]!;
      const rerollRng = createRng(deriveSeed(state.seed, `spare:${state.totalPlayIndex}:${command.reel}:${state.charmRuntime.spareKeyUses}`));
      const outcomes = fresh.outcomes.map((outcome) => ({ ...outcome, changes: [...outcome.changes] })) as unknown as [ReelOutcome, ReelOutcome, ReelOutcome];
      const maximum = Math.max(...outcomes.map((outcome) => outcome.tokens));
      const sources = outcomes.map((outcome, index) => ({ outcome, index })).filter(({ outcome }) => outcome.tokens === maximum && outcome.tokens > 1);
      const sourceIndex = sources[Math.floor(rerollRng.next() * sources.length)]!.index;
      const targets = outcomes.map((outcome, index) => ({ outcome, index })).filter(({ index }) => index !== sourceIndex).sort((a, b) => a.outcome.tokens - b.outcome.tokens);
      const targetIndex = targets[Math.floor(rerollRng.next() * Math.min(2, targets.length))]!.index;
      const source = outcomes[sourceIndex]!;
      const target = outcomes[targetIndex]!;
      outcomes[sourceIndex] = { ...source, tokens: source.tokens - 1, value: hitValue(source.tokens - 1), changes: [...source.changes, 'Spare Key −1'] };
      outcomes[targetIndex] = { ...target, tokens: target.tokens + 1, value: hitValue(target.tokens + 1), changes: [...target.changes, 'Spare Key +1'] };
      const bags = [...fixture.bags] as [ReelBag, ReelBag, ReelBag];
      bags[bagIndex] = { ...fresh, outcomes };
      state.fixture = { ...fixture, bags };
      state.charmRuntime.spareKeyUses += 1;
      if (level > 0) trigger(state, 'SPARE_KEY', `${command.reel} ${target.label} TOKENS: ${target.tokens} → ${target.tokens + 1}`, target.tokens, target.tokens + 1);
      delete state.selections[command.reel];
    }
  } else if (command.type === 'LOCK_PULL' && state.phase === 'SELECT') {
    if (!state.fixture || !state.selections.RESULT || !state.selections.GOALS || !state.selections.CARDS) return { state, events };
    if (state.cash < COMBINADA_TUNING.pullCost) {
      endRun(state, false, 'Not enough Cash to fund the mandatory pull.');
      events.push({ type: 'RUN_ENDED', won: false });
      return { state, events };
    }
    addLedger(state, 'CASH', -COMBINADA_TUNING.pullCost, 'PULL_COST');
    applyLuckyCoin(state);
    state.lockedTruth = state.mode === 'SAFE' && state.safe ? safeTruth(state.safe.blueprint, state.totalPlayIndex) : planTruthForRun(state);
    const selections = fullSelections(state);
    state.values = {
      RESULT: outcomeFor(state.fixture.bags[0], selections.RESULT).value,
      GOALS: outcomeFor(state.fixture.bags[1], selections.GOALS).value,
      CARDS: outcomeFor(state.fixture.bags[2], selections.CARDS).value,
    };
    state.bankAmount = state.values.RESULT * state.marketMultipliers.RESULT + state.values.GOALS * state.marketMultipliers.GOALS;
    const line = strongestCompletedLine(selections);
    state.parlayLineId = line?.id ?? null;
    const parlayEffects = parlayCharmEffects(state.charms, selections, state.previousParlayLineId, state.charmRuntime.doublePrintUses < (effectiveLevel(state, 'ECHO') || 0), line?.id ?? null);
    let lineBps = (line?.multiplierBps ?? 10_000) + parlayEffects.lineBoostBps + parlayEffects.chaosBonusBps;
    if (parlayEffects.retriggerCount > 0) {
      lineBps = Math.floor(lineBps * lineBps / 10_000);
      state.charmRuntime.doublePrintUses += 1;
    }
    state.effectiveParlayLineMultiplierBps = lineBps;
    state.playGlobalMultiplierBps = state.globalParlayMultiplierBps + parlayEffects.globalBonusBps;
    state.bankDisabled = parlayEffects.bankDisabled;
    state.parlayCharmLabels = [...parlayEffects.labels];
    for (const label of parlayEffects.labels) {
      const charmId: CharmId = label.startsWith('LINE') ? 'SPLIT_TICKET' : label.startsWith('DOUBLE') ? 'ECHO' : label.startsWith('COPY') ? 'ROAD_TRIP' : 'LUCKY_DRAWER';
      trigger(state, charmId, label, line?.multiplierBps ?? 10_000, state.effectiveParlayLineMultiplierBps);
    }
    const marketTotal = state.values.RESULT * state.marketMultipliers.RESULT + state.values.GOALS * state.marketMultipliers.GOALS + state.values.CARDS * state.marketMultipliers.CARDS;
    state.perfectPotential = applyLineMultiplier(applyLineMultiplier(marketTotal * COMBINADA_TUNING.perfectParlayMultiplier, line ? state.effectiveParlayLineMultiplierBps : undefined), state.playGlobalMultiplierBps) * (state.mode === 'SAFE' && state.matchday >= 4 ? COMBINADA_TUNING.safeTestBoost : 1);
    state.wildActive = state.wildArmed;
    if (state.wildActive) state.charmRuntime.wildUses += 1;
    state.phase = 'REVEAL';
    events.push({ type: 'PULL_LOCKED' });
  } else if (command.type === 'REVEAL_NEXT' && state.phase === 'REVEAL' && state.lockedTruth) {
    const reel = REEL_IDS[state.revealed.length];
    if (!reel) return { state, events };
    state.revealed.push(reel);
    const hit = truthOutcome(state.lockedTruth, reel) === state.selections[reel];
    state.revealedHits[reel] = hit;
    events.push({ type: 'REEL_REVEALED', reel, hit });
    if (hit && !state.longshotRewarded && state.fixture && state.selections[reel] && outcomeFor(state.fixture.bags[REEL_IDS.indexOf(reel)]!, state.selections[reel]!).tokens === 1) {
      addLedger(state, 'TICKETS', 1, 'LONGSHOT_HIT');
      state.longshotRewarded = true;
      const longshot: TriggerEvent = { charmId: 'LONGSHOT_HIT', name: 'Longshot Hit', message: `${reel} ONE-TOKEN HIT · +1 TICKET`, before: 0, after: 1 };
      state.recentTriggers.push(longshot);
      state.triggerHistory.push(longshot);
      events.push({ type: 'CHARM_TRIGGERED', trigger: longshot });
      if (reel === 'RESULT' && state.selections.RESULT === 'AWAY' && findCharm(state.charms, 'ROAD_KING')) {
        const bonus = charmStrength('ROAD_KING', findCharm(state.charms, 'ROAD_KING')!.level);
        addLedger(state, 'TICKETS', bonus, 'ROAD_KING_LONGSHOT');
        const roadKing = trigger(state, 'ROAD_KING', `ONE-TOKEN AWAY HIT: +${bonus} TICKETS`, 0, bonus);
        events.push({ type: 'CHARM_TRIGGERED', trigger: roadKing });
      }
    }
    if (reel === 'GOALS' && state.revealedHits.RESULT && hit && !state.bankDisabled) {
      state.bankAmount = previewBank(state);
      state.phase = 'BANK_DECISION';
      events.push({ type: 'BANK_OFFERED', amount: state.bankAmount });
    } else if (reel === 'GOALS' && state.revealedHits.RESULT && hit && state.bankDisabled) {
      state.holdChosen = true;
    } else if (reel === 'CARDS') {
      const settlement = settleWithCharms(state, state.holdChosen ? 'HOLD' : 'NONE');
      recordSettlement(state, settlement);
      for (const event of settlement.triggers) events.push({ type: 'CHARM_TRIGGERED', trigger: event });
      events.push({ type: 'PLAY_SETTLED', payout: settlement.payout });
    }
  } else if (command.type === 'BANK' && state.phase === 'BANK_DECISION') {
    const settlement = settleWithCharms(state, 'BANK');
    recordSettlement(state, settlement);
    for (const event of settlement.triggers) events.push({ type: 'CHARM_TRIGGERED', trigger: event });
    events.push({ type: 'PLAY_SETTLED', payout: settlement.payout });
  } else if (command.type === 'HOLD' && state.phase === 'BANK_DECISION') {
    state.holdChosen = true;
    state.phase = 'REVEAL';
  } else if (command.type === 'CONTINUE' && state.phase === 'SETTLED') {
    if (state.play < state.playsThisMatchday && state.cash + state.reserve >= state.target) state.phase = 'MATCHDAY_DECISION';
    else if (state.play < state.playsThisMatchday) {
      state.play += 1;
      state.totalPlayIndex += 1;
      resetPlay(state);
    } else state.phase = 'TARGET';
  } else if ((command.type === 'KEEP_PLAYING' || command.type === 'CONTINUE') && state.phase === 'MATCHDAY_DECISION') {
    state.play += 1;
    state.totalPlayIndex += 1;
    resetPlay(state);
  } else if (command.type === 'CLOSE_MATCHDAY' && state.phase === 'MATCHDAY_DECISION') {
    closeMatchday(state, events, Math.max(0, COMBINADA_TUNING.playsPerMatchday - state.play));
  } else if (command.type === 'PAY_TARGET' && state.phase === 'TARGET') {
    let due = state.target;
    if (state.serviceRuntime.debtDelay > 0 && state.matchday < 6) {
      const delayed = Math.floor(due / 2);
      due -= delayed;
      state.serviceRuntime.deferredTarget += delayed;
      state.serviceRuntime.debtDelay = 0;
    }
    if (due !== state.target) state.target = due;
    closeMatchday(state, events, 0);
  } else if (command.type === 'REROLL_SHOP' && state.phase === 'SHOP' && state.shop && freeCashAfterNextCommitments(state) >= state.shop.rerollCost) {
    const preservedService = state.shop.service;
    addLedger(state, 'CASH', -state.shop.rerollCost, 'SHOP_REROLL');
    state.shopReroll += 1;
    state.shop = state.mode === 'SAFE' ? safeShop(state) : generateShop({ seed: state.seed, matchday: state.matchday, reroll: state.shopReroll, noRareShops: state.noRareShops, noBroadShops: state.noBroadShops, owned: state.charms, rackCapacity: state.rackCapacity });
    state.shop = { ...state.shop, rerollCost: charmRerollCost(state.shop.rerollCost, state.shopReroll, state.charms) };
    state.shop = { ...state.shop, service: preservedService };
  } else if (command.type === 'BUY_CHARM' && state.phase === 'SHOP' && state.shop) {
    const offer = state.shop.offers.find((candidate) => candidate.charmId === command.charmId);
    const ticketPrice = state.freeCharmPurchases > 0 ? 0 : offer?.ticketPrice ?? 0;
    if (!offer || state.tickets < ticketPrice) return { state, events };
    const existingIndex = state.charms.findIndex((charm) => charm.id === offer.charmId);
    if (offer.kind === 'UPGRADE' && existingIndex >= 0) state.charms[existingIndex] = { ...state.charms[existingIndex]!, level: 2 };
    else {
      if (state.charms.length >= state.rackCapacity) {
        if (command.replaceIndex === undefined || command.replaceIndex < 0 || command.replaceIndex >= state.charms.length) return { state, events };
        state.charms.splice(command.replaceIndex, 1, { id: offer.charmId, level: 1 });
      } else state.charms.push({ id: offer.charmId, level: 1 });
    }
    if (ticketPrice > 0) addLedger(state, 'TICKETS', -ticketPrice, offer.kind === 'UPGRADE' ? 'CHARM_UPGRADE' : 'CHARM_BUY');
    else if (state.freeCharmPurchases > 0) state.freeCharmPurchases -= 1;
    state.shop = { ...state.shop, offers: state.shop.offers.filter((candidate) => candidate.charmId !== offer.charmId), fusion: state.matchday >= 3 ? eligibleFusionRecipes(state.charms)[0] ?? null : null };
  } else if (command.type === 'BUY_SERVICE' && state.phase === 'SHOP' && state.shop && state.shop.service.id === 'RACK_EXPANSION') {
    const service = state.shop.service;
    if (!applyService(state, service)) return { state, events };
    state.shop = { ...state.shop, service: { ...service, price: 9_999_999, description: 'SOLD' } };
  } else if (command.type === 'FUSE_CHARMS' && state.phase === 'SHOP' && state.matchday >= 3) {
    const recipe = eligibleFusionRecipes(state.charms).find((candidate) => candidate.id === command.recipeId);
    if (!recipe || state.tickets < recipe.ticketPrice) return { state, events };
    state.charms = fuseCharms(state.charms, recipe.id);
    addLedger(state, 'TICKETS', -recipe.ticketPrice, 'FUSION_PRESS');
    const fusionTrigger = { charmId: recipe.result, name: recipe.name, message: `${recipe.inputs.map((id) => CHARM_BY_ID.get(id)!.name).join(' + ')} → ${recipe.name}` };
    state.recentTriggers.push(fusionTrigger);
    state.triggerHistory.push(fusionTrigger);
    if (state.shop) state.shop = { ...state.shop, fusion: eligibleFusionRecipes(state.charms)[0] ?? null };
  } else if (command.type === 'LEAVE_SHOP' && state.phase === 'SHOP') {
    if (state.mode === 'SAFE' && state.safe) {
      const ids: Readonly<Record<SafeBlueprint, BookieCallId>> = { DRAW_ENGINE: 'BACK_DRAW', CARD_STORM: 'LOOSE_LEAGUE', AWAY_SNOWBALL: 'MARKET_BOOST', HOLD_FORTRESS: 'RECHARGE' };
      const definition = BOOKIE_CALLS.find((call) => call.id === ids[state.safe!.blueprint])!;
      state.bookieCall = { definition, market: definition.id === 'MARKET_BOOST' ? 'RESULT' : null };
    } else state.bookieCall = generateBookieOffer(state.seed, state.matchday, state.mode);
    state.bookieOffer = null;
    state.shop = null;
    state.phase = 'BOOKIE_CALL';
  } else if (command.type === 'ACCEPT_BOOKIE' && state.phase === 'BOOKIE_CALL' && state.bookieCall) {
    if (applyBookieCall(state, state.bookieCall, command.market)) beginNextMatchday(state);
  } else if (command.type === 'DECLINE_BOOKIE' && state.phase === 'BOOKIE_CALL') {
    beginNextMatchday(state);
  }
  return { state, events };
}

function planTruthForRun(state: RunState): MatchTruth {
  const fixture = state.fixture!;
  const rng = createRng(deriveSeed(state.seed, `truth:${state.totalPlayIndex}:${fixture.home.id}:${fixture.away.id}`));
  const draw = (bag: ReelBag): OutcomeId => {
    let index = rng.integer(bag.outcomes.reduce((sum, outcome) => sum + outcome.tokens, 0));
    for (const outcome of bag.outcomes) {
      if (index < outcome.tokens) return outcome.id;
      index -= outcome.tokens;
    }
    return bag.outcomes[2].id;
  };
  const result = draw(fixture.bags[0]) as MatchTruth['result'];
  const goals = draw(fixture.bags[1]) as MatchTruth['goals'];
  const cards = draw(fixture.bags[2]) as MatchTruth['cards'];
  let totalGoals = goals === 'GOALS_0_1' ? (result === 'DRAW' ? 0 : 1) : goals === 'GOALS_2_3' ? (result === 'DRAW' ? 2 : 2 + rng.integer(2)) : result === 'DRAW' ? (rng.integer(2) ? 6 : 4) : 4 + rng.integer(4);
  if (result === 'DRAW' && totalGoals % 2 !== 0) totalGoals -= 1;
  let homeGoals: number;
  let awayGoals: number;
  if (result === 'DRAW') homeGoals = awayGoals = totalGoals / 2;
  else {
    const loser = Math.floor((totalGoals - 1) / 2) > 0 ? rng.integer(Math.floor((totalGoals - 1) / 2) + 1) : 0;
    const winner = totalGoals - loser;
    [homeGoals, awayGoals] = result === 'HOME' ? [winner, loser] : [loser, winner];
  }
  const totalCards = cards === 'CARDS_0_3' ? rng.integer(4) : cards === 'CARDS_4_5' ? 4 + rng.integer(2) : 6 + rng.integer(4);
  const homeShare = (101 - fixture.home.discipline) / ((101 - fixture.home.discipline) + (101 - fixture.away.discipline));
  const homeCards = Math.max(0, Math.min(totalCards, Math.round(totalCards * (homeShare + (rng.next() - 0.5) * 0.25))));
  return { result, goals, cards, homeGoals, awayGoals, homeCards, awayCards: totalCards - homeCards };
}
