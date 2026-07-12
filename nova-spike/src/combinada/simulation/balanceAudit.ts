import { CHARM_BY_ID, CHARM_CATALOG, type CharmFamily, type CharmId } from '../core/charms';
import { createRng, deriveSeed, type SeededRng } from '../core/rng';
import { createRun, transition, type RunCommand, type RunEvent, type RunState } from '../core/run';
import { COMBINADA_TUNING } from '../core/tuning';
import type { CharmRarity } from '../core/charms';
import type { OutcomeId, ReelBag, ReelId } from '../core/types';
import { PARLAY_LINES, strongestCompletedLine } from '../core/parlayLines';
import { mkdirSync, writeFileSync } from 'node:fs';

export const BALANCE_POLICY_IDS = [
  'HIGH_TOKEN', 'LOW_TOKEN', 'MIXED_VALUE', 'DRAW_FOCUSED', 'GOALS_FOCUSED', 'CARDS_FOCUSED', 'AWAY_FOCUSED',
  'PROTECTION_FOCUSED', 'STREAK_FOCUSED', 'SHOP_RACK_FOCUSED', 'ALWAYS_BANK', 'ALWAYS_HOLD', 'QUOTA_AWARE_BANK',
  'RANDOM_BEGINNER', 'CHARM_AWARE_OPTIMIZER', 'PARLAY_AWARE',
] as const;
export type BalancePolicyId = (typeof BALANCE_POLICY_IDS)[number];

interface Counter { [key: string]: number }
interface PendingPick { readonly reel: ReelId; readonly outcome: OutcomeId; readonly tokens: number }

export interface PolicyMetrics {
  readonly id: BalancePolicyId;
  readonly runs: number;
  readonly clears: number;
  readonly clearRate: number;
  readonly insolvencyRate: number;
  readonly earlyInsolvencyRate: number;
  readonly averageMatchday: number;
  readonly cashP10: number;
  readonly cashMedian: number;
  readonly cashP90: number;
  readonly cashP99: number;
  readonly zeroPayoutRate: number;
  readonly averageTicketsEarned: number;
  readonly averageTicketsSpent: number;
  readonly averagePulls: number;
  readonly perfectParlaysPerRun: number;
  readonly bankEligibilityRate: number;
  readonly bankAcceptanceRate: number;
  readonly averageBankToParlayRatio: number;
  readonly shopReachRate: number;
  readonly purchasesPerRun: number;
  readonly upgradesPerRun: number;
  readonly rerollsPerRun: number;
  readonly rackExpansionsPerRun: number;
  readonly maxRack: number;
  readonly deadShopRate: number;
  readonly p99Payout: number;
  readonly parlayLineCompletionRate: number;
  readonly linedPerfectsPerRun: number;
}

export interface CharmAuditRow {
  readonly id: CharmId;
  readonly name: string;
  readonly family: CharmFamily;
  readonly appearances: number;
  readonly purchases: number;
  readonly upgrades: number;
  readonly triggers: number;
  readonly visibleActivations: number;
  readonly contribution: number;
}

export interface BalanceAuditResult {
  readonly requestedRuns: number;
  readonly runs: number;
  readonly policies: readonly PolicyMetrics[];
  readonly reconciled: number;
  readonly softlocks: number;
  readonly offerRarity: Readonly<Counter>;
  readonly services: Readonly<Counter>;
  readonly hitByReel: Readonly<Counter>;
  readonly hitByOutcome: Readonly<Counter>;
  readonly hitByTokens: Readonly<Counter>;
  readonly targetFailures: Readonly<Counter>;
  readonly selectionsByTokens: Readonly<Counter>;
  readonly charmPoolOffers: Readonly<Counter>;
  readonly longshotTickets: number;
  readonly visibleCharmTriggers: number;
  readonly bookieCalls: Readonly<Counter>;
  readonly parlayLines: Readonly<Counter>;
  readonly charms: readonly CharmAuditRow[];
}

interface MutablePolicy {
  runs: number; clears: number; insolvencies: number; earlyInsolvencies: number; matchdays: number; cash: number[]; pulls: number;
  ticketsEarned: number; ticketsSpent: number; perfects: number; bankEligible: number; bankAccepted: number; bankRatios: number[];
  shops: number; purchases: number; upgrades: number; rerolls: number; expansions: number; maxRack: number; deadShops: number;
  payouts: number[]; zeroPayouts: number; lineSelections: number; linedPerfects: number;
}

interface MutableAudit {
  policies: Map<BalancePolicyId, MutablePolicy>; reconciled: number; softlocks: number; offerRarity: Counter; hitByReel: Counter;
  hitByOutcome: Counter; hitByTokens: Counter; targetFailures: Counter; services: Counter; appearance: Counter; purchase: Counter; upgrade: Counter; triggers: Counter; activations: Counter; contribution: Counter;
  selectionByTokens: Counter; poolOffers: Counter; longshotTickets: number; visibleTriggers: number; bookieCalls: Counter; parlayLines: Counter;
}

const increment = (counter: Counter, key: string, amount = 1): void => { counter[key] = (counter[key] ?? 0) + amount; };
const percentile = (values: readonly number[], fraction: number): number => values.length ? [...values].sort((a, b) => a - b)[Math.min(values.length - 1, Math.floor((values.length - 1) * fraction))]! : 0;
const round = (value: number, places = 3): number => Number(value.toFixed(places));
const dispatch = (state: RunState, command: RunCommand): { state: RunState; events: readonly RunEvent[] } => transition(state, command);

function recordNewTriggers(before: number, state: RunState, audit: MutableAudit): void {
  for (const event of state.recentTriggers.slice(before)) {
    if (!CHARM_BY_ID.has(event.charmId as CharmId)) continue;
    increment(audit.triggers, event.charmId);
    if (event.name && event.message) audit.visibleTriggers += 1;
    increment(audit.activations, event.charmId);
    increment(audit.contribution, event.charmId, Math.abs((event.after ?? 0) - (event.before ?? 0)));
  }
}

function emptyPolicy(): MutablePolicy {
  return { runs: 0, clears: 0, insolvencies: 0, earlyInsolvencies: 0, matchdays: 0, cash: [], pulls: 0, ticketsEarned: 0, ticketsSpent: 0, perfects: 0, bankEligible: 0, bankAccepted: 0, bankRatios: [], shops: 0, purchases: 0, upgrades: 0, rerolls: 0, expansions: 0, maxRack: 3, deadShops: 0, payouts: [], zeroPayouts: 0, lineSelections: 0, linedPerfects: 0 };
}

function parlayAwareChoice(state: RunState, reel: ReelId): OutcomeId {
  const bags = state.fixture!.bags;
  const candidates = PARLAY_LINES.flatMap((line) =>
    line.requirements.RESULT.flatMap((RESULT) =>
      line.requirements.GOALS.flatMap((GOALS) =>
        line.requirements.CARDS.map((CARDS) => ({ line, selection: { RESULT, GOALS, CARDS } })),
      ),
    ),
  );
  const best = candidates.sort((left, right) => {
    const score = (candidate: typeof candidates[number]): number => {
      const outcomes = bags.map((bag) => bag.outcomes.find((outcome) => outcome.id === candidate.selection[bag.id])!);
      const chance = outcomes.reduce((product, outcome) => product * outcome.tokens / 6, 1);
      const payout = outcomes.reduce((sum, outcome) => sum + outcome.value, 0) * 3 * candidate.line.multiplierBps / 10_000;
      const longshotFuel = outcomes.some((outcome) => outcome.tokens === 1) ? 1.4 : 0;
      return chance * payout + longshotFuel;
    };
    return score(right) - score(left) || right.line.multiplierBps - left.line.multiplierBps || left.line.id.localeCompare(right.line.id);
  })[0]!;
  return best.selection[reel];
}

function ranked(bag: ReelBag, score: (tokens: number, value: number, id: OutcomeId) => number): OutcomeId {
  return [...bag.outcomes].sort((a, b) => score(b.tokens, b.value, b.id) - score(a.tokens, a.value, a.id) || a.id.localeCompare(b.id))[0]!.id;
}

function desiredFamily(policy: BalancePolicyId): CharmFamily | null {
  if (policy === 'DRAW_FOCUSED' || policy === 'GOALS_FOCUSED' || policy === 'CARDS_FOCUSED') return 'FREQUENCY';
  if (policy === 'AWAY_FOCUSED' || policy === 'STREAK_FOCUSED') return 'VALUE';
  if (policy === 'PROTECTION_FOCUSED') return 'PROTECTION';
  if (policy === 'SHOP_RACK_FOCUSED') return 'ECONOMY';
  return null;
}

function choose(state: RunState, bag: ReelBag, policy: BalancePolicyId, rng: SeededRng): OutcomeId {
  const fixed = policy === 'DRAW_FOCUSED' && bag.id === 'RESULT' ? 'DRAW'
    : policy === 'GOALS_FOCUSED' && bag.id === 'GOALS' ? 'GOALS_4_PLUS'
    : policy === 'CARDS_FOCUSED' && bag.id === 'CARDS' ? 'CARDS_6_PLUS'
    : policy === 'AWAY_FOCUSED' && bag.id === 'RESULT' ? 'AWAY'
    : policy === 'PROTECTION_FOCUSED' && bag.id === 'GOALS' ? 'GOALS_0_1'
    : null;
  if (fixed && bag.outcomes.some((outcome) => outcome.id === fixed)) return fixed;
  if (policy === 'RANDOM_BEGINNER') return bag.outcomes[rng.integer(3)]!.id;
  if (policy === 'PARLAY_AWARE') return parlayAwareChoice(state, bag.id);
  if (policy === 'LOW_TOKEN') return ranked(bag, (tokens) => 7 - tokens);
  if (policy === 'MIXED_VALUE') return ranked(bag, (tokens, value) => value - Math.abs(tokens - 2) * 2);
  if (policy === 'CHARM_AWARE_OPTIMIZER') {
    const families = new Set(state.charms.map((charm) => CHARM_BY_ID.get(charm.id)!.family));
    const owns = (id: CharmId): boolean => state.charms.some((charm) => charm.id === id);
    return ranked(bag, (tokens, value, id) => tokens * value / 6
      + (families.has('FREQUENCY') && id === 'DRAW' ? 1 : 0)
      + (families.has('VALUE') && id === 'AWAY' ? 1 : 0)
      + ((owns('GOAL_RUSH') || owns('EXTRA_TIME')) && id === 'GOALS_4_PLUS' ? .8 : 0)
      + (owns('KEEPERS_GLOVE') && id === 'GOALS_0_1' ? .8 : 0)
      + ((owns('GOLDEN_WHISTLE') || owns('LOOSE_REF')) && id === 'CARDS_6_PLUS' ? .8 : 0)
      + (owns('CLEAN_RECORD') && id === 'CARDS_0_3' ? .8 : 0));
  }
  return ranked(bag, (tokens) => tokens);
}

function bankDecision(state: RunState, policy: BalancePolicyId, rng: SeededRng): 'BANK' | 'HOLD' {
  if (policy === 'ALWAYS_BANK') return 'BANK';
  if (policy === 'ALWAYS_HOLD' || policy === 'LOW_TOKEN') return 'HOLD';
  if (policy === 'RANDOM_BEGINNER') return rng.next() < .5 ? 'BANK' : 'HOLD';
  const cards = state.fixture!.bags[2].outcomes.find((outcome) => outcome.id === state.selections.CARDS)!;
  const remainingPullCost = Math.max(0, state.playsThisMatchday - state.play) * COMBINADA_TUNING.pullCost;
  const targetGap = Math.max(0, state.target + remainingPullCost - state.cash);
  const publicHoldValue = cards.tokens / 6 * state.perfectPotential;
  if (state.wildArmed) return 'HOLD';
  if (policy === 'QUOTA_AWARE_BANK') return (targetGap > 0 && state.bankAmount >= targetGap) || (cards.tokens <= 1 && state.bankAmount >= publicHoldValue * .95) ? 'BANK' : 'HOLD';
  if (policy === 'PROTECTION_FOCUSED' && state.charms.some((charm) => CHARM_BY_ID.get(charm.id)!.family === 'PROTECTION')) return 'HOLD';
  if (policy === 'CHARM_AWARE_OPTIMIZER') {
    const protectedHold = state.charms.some((charm) => charm.id === 'SAFETY_PIN' || charm.id === 'KEEPERS_GLOVE');
    const estimatedHold = publicHoldValue + (protectedHold ? state.bankAmount * .25 : 0);
    return (targetGap > 0 && state.bankAmount >= targetGap) || (cards.tokens <= 1 && state.bankAmount >= estimatedHold * .95) ? 'BANK' : 'HOLD';
  }
  return cards.tokens >= 3 ? 'HOLD' : 'BANK';
}

function offerScore(id: CharmId, kind: 'BUY' | 'UPGRADE', policy: BalancePolicyId, state?: RunState): number {
  const charm = CHARM_BY_ID.get(id)!; const wanted = desiredFamily(policy);
  let score = kind === 'UPGRADE' ? 3 : 1;
  if (wanted === charm.family) score += 12;
  if (policy === 'CHARM_AWARE_OPTIMIZER') score += charm.rarity === 'Rare' ? 3 : charm.rarity === 'Uncommon' ? 2 : 1;
  if (policy === 'CHARM_AWARE_OPTIMIZER' && state?.charms.some((owned) => CHARM_BY_ID.get(owned.id)!.family === charm.family)) score += 4;
  if (policy === 'SHOP_RACK_FOCUSED') {
    const shopOwned = state?.charms.filter((owned) => CHARM_BY_ID.get(owned.id)!.family === 'ECONOMY').length ?? 0;
    if (charm.family === 'ECONOMY' && shopOwned < 2) score += 10;
    if (charm.family === 'VALUE' || charm.family === 'PROTECTION') score += 5;
  }
  if (policy === 'HIGH_TOKEN' && (charm.family === 'PROTECTION' || charm.family === 'VALUE')) score += 4;
  if (policy === 'LOW_TOKEN' && (charm.family === 'VALUE' || charm.family === 'FREQUENCY')) score += 4;
  return score;
}

function shopStep(state: RunState, policy: BalancePolicyId, rng: SeededRng, audit: MutableAudit, metrics: MutablePolicy): RunState {
  metrics.shops += 1;
  const recordOffers = (): void => { for (const offer of state.shop!.offers) { increment(audit.appearance, offer.charmId); increment(audit.offerRarity, offer.rarity); increment(audit.poolOffers, CHARM_BY_ID.get(offer.charmId)!.pool); } };
  recordOffers();
  const solventCash = state.cash >= (state.nextTarget ?? 0) + COMBINADA_TUNING.playsPerMatchday * COMBINADA_TUNING.pullCost + state.shop!.rerollCost;
  const affordableOffer = state.shop!.offers.some((offer) => offer.ticketPrice <= state.tickets);
  const serviceAffordable = state.shop!.service.id === 'RACK_EXPANSION' && state.shop!.service.price <= state.tickets;
  if (!affordableOffer && !serviceAffordable && !(solventCash && !state.shop!.rerolled)) metrics.deadShops += 1;

  const wanted = desiredFamily(policy);
  const shopFamilyNeeded = policy === 'SHOP_RACK_FOCUSED' && state.charms.filter((charm) => CHARM_BY_ID.get(charm.id)!.family === 'ECONOMY').length < 2;
  const hasWanted = wanted ? (policy === 'SHOP_RACK_FOCUSED' && !shopFamilyNeeded) || state.shop!.offers.some((offer) => CHARM_BY_ID.get(offer.charmId)!.family === wanted) : true;
  if (!hasWanted && solventCash && !state.shop!.rerolled && (policy === 'SHOP_RACK_FOCUSED' || policy === 'CHARM_AWARE_OPTIMIZER' || rng.next() < .15)) {
    const before = state.recentTriggers.length;
    state = dispatch(state, { type: 'REROLL_SHOP' }).state; recordNewTriggers(before, state, audit); metrics.rerolls += 1; recordOffers();
  }

  if (state.shop!.service.id === 'RACK_EXPANSION' && state.shop!.service.price <= state.tickets) {
    const before = state.recentTriggers.length;
    increment(audit.services, state.shop!.service.id);
    state = dispatch(state, { type: 'BUY_SERVICE' }).state; recordNewTriggers(before, state, audit); metrics.expansions += 1; metrics.maxRack = Math.max(metrics.maxRack, state.rackCapacity);
  }

  const purchaseLimit = policy === 'SHOP_RACK_FOCUSED' ? 2 : 1;
  for (let purchaseIndex = 0; purchaseIndex < purchaseLimit; purchaseIndex += 1) {
    const offers = [...state.shop!.offers].filter((offer) => offer.ticketPrice <= state.tickets).sort((a, b) => offerScore(b.charmId, b.kind, policy, state) - offerScore(a.charmId, a.kind, policy, state));
    const offer = offers[0];
    if (!offer) break;
    const before = state.charms.find((charm) => charm.id === offer.charmId);
    const replaceIndex = !before && state.charms.length >= state.rackCapacity ? Math.max(0, state.charms.findIndex((charm) => offerScore(charm.id, 'BUY', policy, state) === Math.min(...state.charms.map((item) => offerScore(item.id, 'BUY', policy, state))))) : undefined;
    const triggerCount = state.recentTriggers.length;
    state = dispatch(state, { type: 'BUY_CHARM', charmId: offer.charmId, ...(replaceIndex === undefined ? {} : { replaceIndex }) }).state;
    recordNewTriggers(triggerCount, state, audit);
    if (offer.kind === 'UPGRADE') { metrics.upgrades += 1; increment(audit.upgrade, offer.charmId); }
    else { metrics.purchases += 1; increment(audit.purchase, offer.charmId); }
  }
  return dispatch(state, { type: 'LEAVE_SHOP' }).state;
}

function runOne(policy: BalancePolicyId, runIndex: number, audit: MutableAudit): void {
  const metrics = audit.policies.get(policy)!; metrics.runs += 1;
  const seed = `COM-BAL-${runIndex}`; const rng = createRng(deriveSeed(seed, `policy:${policy}`));
  let state = createRun({ mode: 'RANDOM', seed }); let guard = 0; let pending: PendingPick[] = [];
  while (state.phase !== 'FINAL' && guard < 500) {
    guard += 1;
    if (state.phase === 'SELECT') {
      const activeChanges = new Set(state.fixture!.bags.flatMap((bag) => bag.outcomes.flatMap((outcome) => outcome.changes.map((change) => change.split(/ [+−]/)[0]!))));
      for (const charm of state.charms) {
        const name = CHARM_BY_ID.get(charm.id)!.name;
        if (activeChanges.has(name)) increment(audit.activations, charm.id);
      }
      if ((policy === 'PROTECTION_FOCUSED' || policy === 'CHARM_AWARE_OPTIMIZER') && (state.charms.some((charm) => charm.id === 'SPARE_KEY') || state.serviceRuntime.reelServiceUses > 0)) {
        const beforeUses = state.charmRuntime.spareKeyUses;
        const result = dispatch(state, { type: 'USE_SPARE_KEY', reel: 'CARDS' });
        state = result.state;
        if (state.charmRuntime.spareKeyUses > beforeUses) {
          if (state.charms.some((charm) => charm.id === 'SPARE_KEY')) increment(audit.activations, 'SPARE_KEY');
          else increment(audit.services, 'REEL_SERVICE_USED');
        }
      }
      pending = [];
      for (const bag of state.fixture!.bags) {
        const outcome = choose(state, bag, policy, rng); const choice = bag.outcomes.find((item) => item.id === outcome)!;
        pending.push({ reel: bag.id, outcome, tokens: choice.tokens }); increment(audit.selectionByTokens, String(choice.tokens)); state = dispatch(state, { type: 'SELECT', reel: bag.id, outcome }).state;
      }
      const selectedLine = strongestCompletedLine(state.selections);
      if (selectedLine) { metrics.lineSelections += 1; increment(audit.parlayLines, `${selectedLine.id}:SELECTED`); }
      const cardsPick = pending.find((pick) => pick.reel === 'CARDS');
      if ((policy === 'PROTECTION_FOCUSED' || policy === 'CHARM_AWARE_OPTIMIZER') && cardsPick && cardsPick.tokens <= 2 && state.charms.some((charm) => charm.id === 'WILD_CARD')) {
        const wasArmed = state.wildArmed;
        state = dispatch(state, { type: 'TOGGLE_WILD' }).state;
        if (!wasArmed && state.wildArmed) increment(audit.activations, 'WILD_CARD');
      }
      state = dispatch(state, { type: 'LOCK_PULL' }).state;
    } else if (state.phase === 'REVEAL') {
      const result = dispatch(state, { type: 'REVEAL_NEXT' }); state = result.state;
      if (state.phase === 'SETTLED') recordSettlementMetrics(state, pending, audit, metrics);
    } else if (state.phase === 'BANK_DECISION') {
      metrics.bankEligible += 1; metrics.bankRatios.push(state.perfectPotential ? state.bankAmount / state.perfectPotential : 0);
      const decision = bankDecision(state, policy, rng); if (decision === 'BANK') metrics.bankAccepted += 1;
      state = dispatch(state, { type: decision }).state;
      if (state.phase === 'SETTLED') recordSettlementMetrics(state, pending, audit, metrics);
    } else if (state.phase === 'SETTLED') state = dispatch(state, { type: 'CONTINUE' }).state;
    else if (state.phase === 'MATCHDAY_DECISION') state = dispatch(state, { type: 'KEEP_PLAYING' }).state;
    else if (state.phase === 'TARGET') state = dispatch(state, { type: 'PAY_TARGET' }).state;
    else if (state.phase === 'SHOP') state = shopStep(state, policy, rng, audit, metrics);
    else if (state.phase === 'BOOKIE_CALL') {
      increment(audit.bookieCalls, 'OFFERED');
      const offer = state.bookieCall!.definition;
      const affordable = state.cash >= offer.cashCost;
      const accept = affordable && (policy === 'CHARM_AWARE_OPTIMIZER' || policy === 'SHOP_RACK_FOCUSED' || rng.next() < .2);
      if (accept) { increment(audit.bookieCalls, 'ACCEPTED'); increment(audit.services, offer.id); }
      state = dispatch(state, { type: accept ? 'ACCEPT_BOOKIE' : 'DECLINE_BOOKIE' }).state;
    }
  }
  if (guard >= 500) { audit.softlocks += 1; return; }
  metrics.clears += state.final?.won ? 1 : 0; metrics.matchdays += state.matchday; metrics.cash.push(state.cash); metrics.pulls += state.history.length; metrics.perfects += state.perfectParlays; metrics.maxRack = Math.max(metrics.maxRack, state.rackCapacity);
  const insolvency = !(state.final?.won ?? false); const targetFailure = insolvency && (state.final?.reason.includes('target') ?? false);
  if (insolvency || targetFailure) { metrics.insolvencies += 1; if (state.matchday <= 2) metrics.earlyInsolvencies += 1; increment(audit.targetFailures, `MD${state.matchday}:${insolvency ? 'PULL' : 'TARGET'}`); }
  for (const entry of state.ledger.filter((item) => item.currency === 'TICKETS')) { if (entry.amount > 0) metrics.ticketsEarned += entry.amount; else metrics.ticketsSpent -= entry.amount; if (entry.reason === 'LONGSHOT_HIT') audit.longshotTickets += entry.amount; if (CHARM_BY_ID.has(entry.reason as CharmId)) increment(audit.contribution, entry.reason, Math.abs(entry.amount)); }
  const cashLedger = state.ledger.filter((entry) => entry.currency === 'CASH').reduce((sum, entry) => sum + entry.amount, 0);
  const ticketLedger = state.ledger.filter((entry) => entry.currency === 'TICKETS').reduce((sum, entry) => sum + entry.amount, 0);
  if (state.cash === state.startingCash + cashLedger && state.tickets === state.startingTickets + ticketLedger) audit.reconciled += 1;
}

function recordSettlementMetrics(state: RunState, pending: readonly PendingPick[], audit: MutableAudit, metrics: MutablePolicy): void {
  const history = state.history.at(-1); if (!history) return;
  metrics.payouts.push(history.settlement.payout); if (history.settlement.payout === 0) metrics.zeroPayouts += 1;
  if (state.parlayLineId && history.settlement.perfecta) { metrics.linedPerfects += 1; increment(audit.parlayLines, `${state.parlayLineId}:PERFECT`); }
  for (const pick of pending) {
    if (history.settlement.kind === 'BANKED' && pick.reel === 'CARDS') continue;
    const hit = history.settlement.hits[pick.reel];
    increment(audit.hitByReel, `${pick.reel}:${hit ? 'HIT' : 'MISS'}`);
    increment(audit.hitByOutcome, `${pick.outcome}:${hit ? 'HIT' : 'MISS'}`);
    increment(audit.hitByTokens, `${pick.tokens}:${hit ? 'HIT' : 'MISS'}`);
  }
  for (const trigger of history.settlement.triggers) {
    if (trigger.name && trigger.message) audit.visibleTriggers += 1;
    if (!CHARM_BY_ID.has(trigger.charmId as CharmId)) continue;
    increment(audit.triggers, trigger.charmId);
    increment(audit.contribution, trigger.charmId, Math.abs((trigger.after ?? 0) - (trigger.before ?? 0)));
  }
}

export function auditBalance(runsPerPolicy: number): BalanceAuditResult {
  const audit: MutableAudit = { policies: new Map(BALANCE_POLICY_IDS.map((id) => [id, emptyPolicy()])), reconciled: 0, softlocks: 0, offerRarity: {}, hitByReel: {}, hitByOutcome: {}, hitByTokens: {}, targetFailures: {}, services: {}, appearance: {}, purchase: {}, upgrade: {}, triggers: {}, activations: {}, contribution: {}, selectionByTokens: {}, poolOffers: {}, longshotTickets: 0, visibleTriggers: 0, bookieCalls: {}, parlayLines: {} };
  for (const policy of BALANCE_POLICY_IDS) for (let index = 0; index < runsPerPolicy; index += 1) runOne(policy, index, audit);
  const policies = BALANCE_POLICY_IDS.map((id): PolicyMetrics => {
    const row = audit.policies.get(id)!; const pulls = Math.max(1, row.pulls);
    return { id, runs: row.runs, clears: row.clears, clearRate: round(row.clears / row.runs), insolvencyRate: round(row.insolvencies / row.runs), earlyInsolvencyRate: round(row.earlyInsolvencies / row.runs), averageMatchday: round(row.matchdays / row.runs, 2), cashP10: percentile(row.cash, .1), cashMedian: percentile(row.cash, .5), cashP90: percentile(row.cash, .9), cashP99: percentile(row.cash, .99), zeroPayoutRate: round(row.zeroPayouts / pulls), averageTicketsEarned: round(row.ticketsEarned / row.runs, 2), averageTicketsSpent: round(row.ticketsSpent / row.runs, 2), averagePulls: round(row.pulls / row.runs, 2), perfectParlaysPerRun: round(row.perfects / row.runs, 2), bankEligibilityRate: round(row.bankEligible / pulls), bankAcceptanceRate: round(row.bankAccepted / Math.max(1, row.bankEligible)), averageBankToParlayRatio: round(row.bankRatios.reduce((sum, item) => sum + item, 0) / Math.max(1, row.bankRatios.length)), shopReachRate: round(row.shops / (row.runs * 5)), purchasesPerRun: round(row.purchases / row.runs, 2), upgradesPerRun: round(row.upgrades / row.runs, 2), rerollsPerRun: round(row.rerolls / row.runs, 2), rackExpansionsPerRun: round(row.expansions / row.runs, 3), maxRack: row.maxRack, deadShopRate: round(row.deadShops / Math.max(1, row.shops)), p99Payout: percentile(row.payouts, .99), parlayLineCompletionRate: round(row.lineSelections / pulls), linedPerfectsPerRun: round(row.linedPerfects / row.runs, 2) };
  });
  const charms = CHARM_CATALOG.map((charm): CharmAuditRow => ({ id: charm.id, name: charm.name, family: charm.family, appearances: audit.appearance[charm.id] ?? 0, purchases: audit.purchase[charm.id] ?? 0, upgrades: audit.upgrade[charm.id] ?? 0, triggers: audit.triggers[charm.id] ?? 0, visibleActivations: Math.max(audit.activations[charm.id] ?? 0, audit.triggers[charm.id] ?? 0), contribution: audit.contribution[charm.id] ?? 0 }));
  return { requestedRuns: runsPerPolicy * BALANCE_POLICY_IDS.length, runs: runsPerPolicy * BALANCE_POLICY_IDS.length, policies, reconciled: audit.reconciled, softlocks: audit.softlocks, offerRarity: audit.offerRarity, services: audit.services, hitByReel: audit.hitByReel, hitByOutcome: audit.hitByOutcome, hitByTokens: audit.hitByTokens, targetFailures: audit.targetFailures, selectionsByTokens: audit.selectionByTokens, charmPoolOffers: audit.poolOffers, longshotTickets: audit.longshotTickets, visibleCharmTriggers: audit.visibleTriggers, bookieCalls: audit.bookieCalls, parlayLines: audit.parlayLines, charms };
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/balanceAudit.ts')) {
  const requested = Number(process.argv[2] ?? 10_000); const perPolicy = Math.ceil(requested / BALANCE_POLICY_IDS.length);
  const result = auditBalance(perPolicy);
  if (result.reconciled !== result.runs || result.softlocks) throw new Error(`Balance audit failed integrity: ${JSON.stringify({ reconciled: result.reconciled, runs: result.runs, softlocks: result.softlocks })}`);
  if (process.argv.includes('--write')) {
    const directory = new URL('../../../reports/combinada-balance/', import.meta.url);
    mkdirSync(directory, { recursive: true });
    writeFileSync(new URL('headless-random-audit.json', directory), `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  }
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
