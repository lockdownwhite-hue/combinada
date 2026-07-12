import { CHARM_BY_ID, type CharmId } from '../core/charms';
import { activeCharges } from '../core/charmEngine';
import { strongestCompletedLine } from '../core/parlayLines';
import { createRng, deriveSeed } from '../core/rng';
import { createRun, transition, type RunCommand, type RunState } from '../core/run';
import type { OutcomeId, ReelBag, ReelId } from '../core/types';

export const FINAL_POLICIES = ['HIGH_TOKEN', 'LOW_TOKEN', 'MIXED', 'PARLAY_LINE', 'ECONOMY_RESERVE', 'CHARM_AWARE', 'ALWAYS_BANK', 'ALWAYS_HOLD'] as const;
export type FinalPolicy = typeof FINAL_POLICIES[number];

interface PolicyMetrics {
  runs: number; clears: number; insolvencies: number; finalCash: number[]; finalTickets: number;
  earlyCloses: number; unusedPlayTickets: number; reserveDeposits: number; reserveInterest: number;
  rerollSpend: number; momentumReady: number; secondWindUses: number; oneTokenSelections: number;
  longshotTickets: number;
  parlayLines: number; marketBoosts: number; globalBoosts: number; phoneOffers: number; phoneAccepts: number;
  activeUses: number; fusions: number; bankOffers: number; banks: number; holds: number; maxRack: number;
}

export interface FinalPolicySummary extends Omit<PolicyMetrics, 'finalCash'> {
  clearRate: number;
  cash: { p10: number; p50: number; p90: number; p99: number; average: number };
  averageTickets: number;
}

export interface FinalConvergenceAudit {
  runs: number; clears: number; insolvencies: number; reconciled: number; softlocks: number;
  bankOffers: number; banks: number; holds: number; oneTokenSelections: number; longshotTickets: number;
  parlayLines: number; reserveInterest: number; rerollSpend: number; momentumReady: number;
  secondWindUses: number; phoneAccepts: number; activeUses: number; fusions: number; maxRack: number;
  readonly byPolicy: Record<FinalPolicy, FinalPolicySummary>;
  shopVisits: number; fiveOfferShops: number; shopPurchases: number; shopSelectionRate: number;
  purchasesByMatchday: readonly number[]; rerolls: number; protectedRerollBlocks: number;
  firstFullRackAverageMatchday: number | null; firstExpansionAverageMatchday: number | null;
  selectionsByTokens: Readonly<Record<number, number>>;
}

const send = (state: RunState, command: RunCommand): RunState => transition(state, command).state;
const blankMetrics = (): PolicyMetrics => ({ runs: 0, clears: 0, insolvencies: 0, finalCash: [], finalTickets: 0, earlyCloses: 0, unusedPlayTickets: 0, reserveDeposits: 0, reserveInterest: 0, rerollSpend: 0, momentumReady: 0, secondWindUses: 0, oneTokenSelections: 0, longshotTickets: 0, parlayLines: 0, marketBoosts: 0, globalBoosts: 0, phoneOffers: 0, phoneAccepts: 0, activeUses: 0, fusions: 0, bankOffers: 0, banks: 0, holds: 0, maxRack: 3 });

function chooseOutcome(bag: ReelBag, policy: FinalPolicy, reelIndex: number, rng: ReturnType<typeof createRng>): OutcomeId {
  const high = [...bag.outcomes].sort((a, b) => b.tokens - a.tokens || b.value - a.value);
  const low = [...bag.outcomes].sort((a, b) => a.tokens - b.tokens || b.value - a.value);
  if (policy === 'LOW_TOKEN') return low[0]!.id;
  if (policy === 'MIXED') return [...bag.outcomes].sort((a, b) => Math.abs(a.tokens - 2) - Math.abs(b.tokens - 2))[reelIndex % 2]!.id;
  if (policy === 'CHARM_AWARE') return [...bag.outcomes].sort((a, b) => (b.changes.length * 5 + b.value * b.tokens + b.tokens * 2) - (a.changes.length * 5 + a.value * a.tokens + a.tokens * 2))[0]!.id;
  if (policy === 'ECONOMY_RESERVE') return high[0]!.id;
  if (policy === 'ALWAYS_BANK' || policy === 'ALWAYS_HOLD' || policy === 'HIGH_TOKEN') return high[0]!.id;
  return bag.outcomes[rng.integer(3)]!.id;
}

function parlayTicket(state: RunState): readonly OutcomeId[] {
  let best: { ids: readonly OutcomeId[]; ceiling: number } | null = null;
  for (const result of state.fixture!.bags[0].outcomes) for (const goals of state.fixture!.bags[1].outcomes) for (const cards of state.fixture!.bags[2].outcomes) {
    const ids = [result.id, goals.id, cards.id] as const;
    const line = strongestCompletedLine({ RESULT: result.id, GOALS: goals.id, CARDS: cards.id });
    const payout = (result.value + goals.value + cards.value) * (line?.multiplierBps ?? 10_000);
    const ceiling = payout * result.tokens * goals.tokens * cards.tokens;
    if (!best || ceiling > best.ceiling) best = { ids, ceiling };
  }
  return best!.ids;
}

function percentile(values: readonly number[], fraction: number): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * fraction))]!;
}

function summarize(metrics: PolicyMetrics): FinalPolicySummary {
  const totalCash = metrics.finalCash.reduce((sum, value) => sum + value, 0);
  return { ...metrics, clearRate: metrics.runs ? metrics.clears / metrics.runs : 0, cash: { p10: percentile(metrics.finalCash, .10), p50: percentile(metrics.finalCash, .50), p90: percentile(metrics.finalCash, .90), p99: percentile(metrics.finalCash, .99), average: metrics.runs ? totalCash / metrics.runs : 0 }, averageTickets: metrics.runs ? metrics.finalTickets / metrics.runs : 0 };
}

function ledgerAmount(state: RunState, reason: string): number {
  return state.ledger.filter((entry) => entry.reason === reason).reduce((sum, entry) => sum + entry.amount, 0);
}

export function auditFinalConvergence(runs = 800): FinalConvergenceAudit {
  const metrics = Object.fromEntries(FINAL_POLICIES.map((policy) => [policy, blankMetrics()])) as Record<FinalPolicy, PolicyMetrics>;
  let reconciled = 0; let softlocks = 0;
  let shopVisits = 0; let fiveOfferShops = 0; let shopPurchases = 0; let rerolls = 0; let protectedRerollBlocks = 0;
  const purchasesByMatchday = Array.from({ length: 6 }, () => 0);
  const firstFullRackMatchdays: number[] = []; const firstExpansionMatchdays: number[] = [];
  const selectionsByTokens: Record<number, number> = {};
  for (let index = 0; index < runs; index += 1) {
    const policy = FINAL_POLICIES[index % FINAL_POLICIES.length]!;
    const bucket = metrics[policy]; bucket.runs += 1;
    const rng = createRng(deriveSeed(`FINAL-${index}`, 'policy'));
    let state = createRun({ mode: 'RANDOM', seed: `FINAL-${index}` });
    const shopActions = new Set<string>();
    let firstFullRack = 0; let firstExpansion = 0;
    let guard = 0;
    while (state.phase !== 'FINAL' && guard++ < 600) {
      if (state.phase === 'SELECT') {
        if (policy === 'ECONOMY_RESERVE' && state.reserve === 0 && state.cash >= state.target + 10) {
          const before = state.reserve; state = send(state, { type: 'DEPOSIT_RESERVE', amount: Math.min(10, state.cash - 5) });
          if (state.reserve > before) bucket.reserveDeposits += 1;
        }
        const picks = policy === 'PARLAY_LINE' ? parlayTicket(state) : state.fixture!.bags.map((bag, reelIndex) => chooseOutcome(bag, policy, reelIndex, rng));
        state.fixture!.bags.forEach((bag, reelIndex) => {
          const outcome = bag.outcomes.find((candidate) => candidate.id === picks[reelIndex])!;
          selectionsByTokens[outcome.tokens] = (selectionsByTokens[outcome.tokens] ?? 0) + 1;
          if (outcome.tokens === 1) bucket.oneTokenSelections += 1;
          state = send(state, { type: 'SELECT', reel: bag.id, outcome: outcome.id });
        });
        if (strongestCompletedLine(state.selections)) bucket.parlayLines += 1;
        if (state.momentum === 3) {
          bucket.momentumReady += 1;
          const selected = state.fixture!.bags.map((bag) => ({ bag, selected: bag.outcomes.find((outcome) => outcome.id === state.selections[bag.id])! })).sort((a, b) => a.selected.tokens - b.selected.tokens)[0]!;
          state = send(state, { type: 'USE_SECOND_WIND', reel: selected.bag.id }); bucket.secondWindUses += 1;
        }
        if (policy === 'CHARM_AWARE') {
          const charges = activeCharges(state.charms, { WILD_CARD: state.charmRuntime.wildUses, SPARE_KEY: state.charmRuntime.spareKeyUses, FREEZE_TAG: state.charmRuntime.freezeUses });
          if (charges.WILD_CARD > 0) { state = send(state, { type: 'USE_LUCKY_COIN', reel: 'RESULT' }); bucket.activeUses += 1; }
          else if (charges.SPARE_KEY > 0) {
            const selected = state.selections.RESULT!; state = send(state, { type: 'USE_SPARE_KEY', reel: 'RESULT' });
            const replacement = state.fixture!.bags[0].outcomes.some((outcome) => outcome.id === selected) ? selected : state.fixture!.bags[0].outcomes[0].id;
            state = send(state, { type: 'SELECT', reel: 'RESULT', outcome: replacement }); bucket.activeUses += 1;
          } else if (charges.FREEZE_TAG > 0) { state = send(state, { type: 'ARM_FREEZE_TAG' }); bucket.activeUses += 1; }
        }
        state = send(state, { type: 'LOCK_PULL' });
      } else if (state.phase === 'REVEAL') state = send(state, { type: 'REVEAL_NEXT' });
      else if (state.phase === 'BANK_DECISION') {
        bucket.bankOffers += 1;
        const targetGap = Math.max(0, state.target - state.cash - state.reserve);
        const shouldBank = policy === 'ALWAYS_BANK' || policy === 'ECONOMY_RESERVE' || (policy === 'HIGH_TOKEN' && state.bankAmount >= targetGap) || (policy === 'MIXED' && rng.next() < .5);
        if (shouldBank) { state = send(state, { type: 'BANK' }); bucket.banks += 1; }
        else { state = send(state, { type: 'HOLD' }); bucket.holds += 1; }
      } else if (state.phase === 'SETTLED') state = send(state, { type: 'CONTINUE' });
      else if (state.phase === 'MATCHDAY_DECISION') {
        const close = policy === 'ECONOMY_RESERVE' || (policy === 'HIGH_TOKEN' && state.play >= 2) || (policy === 'MIXED' && rng.next() < .45);
        if (close) { bucket.earlyCloses += 1; state = send(state, { type: 'CLOSE_MATCHDAY' }); }
        else state = send(state, { type: 'KEEP_PLAYING' });
      } else if (state.phase === 'TARGET') state = send(state, { type: 'PAY_TARGET' });
      else if (state.phase === 'SHOP') {
        const prefix = `${state.matchday}`;
        if (!shopActions.has(`${prefix}:visit`)) { shopActions.add(`${prefix}:visit`); shopVisits += 1; if (state.shop!.offers.length === 5) fiveOfferShops += 1; }
        const expansion = state.shop!.service.id === 'RACK_EXPANSION' && state.shop!.service.description !== 'SOLD';
        if (!shopActions.has(`${prefix}:service`) && expansion && state.tickets >= state.shop!.service.price && (policy === 'ECONOMY_RESERVE' || policy === 'CHARM_AWARE')) {
          shopActions.add(`${prefix}:service`); const capacity = state.rackCapacity; state = send(state, { type: 'BUY_SERVICE' }); if (!firstExpansion && state.rackCapacity > capacity) firstExpansion = state.matchday;
        } else if (!shopActions.has(`${prefix}:fusion`) && state.shop!.fusion && state.tickets >= state.shop!.fusion.ticketPrice && policy === 'CHARM_AWARE') {
          shopActions.add(`${prefix}:fusion`); state = send(state, { type: 'FUSE_CHARMS', recipeId: state.shop!.fusion.id }); bucket.fusions += 1;
        } else if (!shopActions.has(`${prefix}:reroll`) && (policy === 'LOW_TOKEN' || policy === 'CHARM_AWARE') && state.cash >= state.shop!.rerollCost) {
          shopActions.add(`${prefix}:reroll`); const cashBefore = state.cash; state = send(state, { type: 'REROLL_SHOP' }); const spent = cashBefore - state.cash; bucket.rerollSpend += spent; if (spent > 0) rerolls += 1; else protectedRerollBlocks += 1;
        } else if (!shopActions.has(`${prefix}:buy`)) {
          shopActions.add(`${prefix}:buy`);
          const desiredFamily = policy === 'CHARM_AWARE' ? ['ACTIVE', 'PARLAY', 'MULTIPLIER'] : policy === 'ECONOMY_RESERVE' ? ['ECONOMY', 'PROTECTION'] : [];
          const offer = state.shop!.offers.filter((candidate) => (state.freeCharmPurchases > 0 ? 0 : candidate.ticketPrice) <= state.tickets).sort((a, b) => Number(desiredFamily.includes(CHARM_BY_ID.get(b.charmId)!.family)) - Number(desiredFamily.includes(CHARM_BY_ID.get(a.charmId)!.family)))[0];
          if (offer) { const beforeOwned = JSON.stringify(state.charms); state = send(state, { type: 'BUY_CHARM', charmId: offer.charmId, ...(state.charms.length >= state.rackCapacity && !state.charms.some((charm) => charm.id === offer.charmId) ? { replaceIndex: 0 } : {}) }); if (JSON.stringify(state.charms) !== beforeOwned) { shopPurchases += 1; purchasesByMatchday[state.matchday - 1]! += 1; if (!firstFullRack && state.charms.length >= 3) firstFullRack = state.matchday; } }
        } else state = send(state, { type: 'LEAVE_SHOP' });
      } else if (state.phase === 'BOOKIE_CALL') {
        bucket.phoneOffers += 1;
        const accept = (policy === 'CHARM_AWARE' || policy === 'PARLAY_LINE') && state.cash >= (state.bookieCall?.definition.cashCost ?? 0);
        if (accept) {
          const market: ReelId = policy === 'PARLAY_LINE' ? 'RESULT' : 'CARDS';
          const beforeMarket = { ...state.marketMultipliers }; const beforeGlobal = state.globalParlayMultiplierBps;
          state = send(state, { type: 'ACCEPT_BOOKIE', market }); bucket.phoneAccepts += 1;
          if (state.globalParlayMultiplierBps > beforeGlobal) bucket.globalBoosts += 1;
          if (state.marketMultipliers.RESULT > beforeMarket.RESULT || state.marketMultipliers.GOALS > beforeMarket.GOALS || state.marketMultipliers.CARDS > beforeMarket.CARDS) bucket.marketBoosts += 1;
        } else state = send(state, { type: 'DECLINE_BOOKIE' });
      }
      bucket.maxRack = Math.max(bucket.maxRack, state.rackCapacity);
    }
    if (guard >= 600) { softlocks += 1; continue; }
    if (firstFullRack) firstFullRackMatchdays.push(firstFullRack);
    if (firstExpansion) firstExpansionMatchdays.push(firstExpansion);
    bucket.clears += state.final?.won ? 1 : 0;
    bucket.insolvencies += !state.final?.won && /Cash|target/i.test(state.final?.reason ?? '') ? 1 : 0;
    bucket.finalCash.push(state.final?.cash ?? state.cash); bucket.finalTickets += state.final?.tickets ?? state.tickets;
    bucket.unusedPlayTickets += ledgerAmount(state, 'UNUSED_PLAY_BONUS');
    bucket.longshotTickets += ledgerAmount(state, 'LONGSHOT_HIT');
    bucket.reserveInterest += ledgerAmount(state, 'RESERVE_INTEREST');
    const cash = state.startingCash + state.ledger.filter((entry) => entry.currency === 'CASH').reduce((sum, entry) => sum + entry.amount, 0);
    const tickets = state.startingTickets + state.ledger.filter((entry) => entry.currency === 'TICKETS').reduce((sum, entry) => sum + entry.amount, 0);
    const reserve = state.ledger.filter((entry) => entry.currency === 'RESERVE').reduce((sum, entry) => sum + entry.amount, 0);
    if (cash === state.cash && tickets === state.tickets && reserve === state.reserve) reconciled += 1;
  }
  const byPolicy = Object.fromEntries(FINAL_POLICIES.map((policy) => [policy, summarize(metrics[policy])])) as Record<FinalPolicy, FinalPolicySummary>;
  const sum = (field: keyof PolicyMetrics): number => FINAL_POLICIES.reduce((total, policy) => total + Number(metrics[policy][field]), 0);
  const average = (values: readonly number[]): number | null => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
  return { runs, clears: sum('clears'), insolvencies: sum('insolvencies'), reconciled, softlocks, bankOffers: sum('bankOffers'), banks: sum('banks'), holds: sum('holds'), oneTokenSelections: sum('oneTokenSelections'), longshotTickets: sum('longshotTickets'), parlayLines: sum('parlayLines'), reserveInterest: sum('reserveInterest'), rerollSpend: sum('rerollSpend'), momentumReady: sum('momentumReady'), secondWindUses: sum('secondWindUses'), phoneAccepts: sum('phoneAccepts'), activeUses: sum('activeUses'), fusions: sum('fusions'), maxRack: Math.max(...FINAL_POLICIES.map((policy) => metrics[policy].maxRack)), byPolicy, shopVisits, fiveOfferShops, shopPurchases, shopSelectionRate: shopVisits ? shopPurchases / (shopVisits * 5) : 0, purchasesByMatchday, rerolls, protectedRerollBlocks, firstFullRackAverageMatchday: average(firstFullRackMatchdays), firstExpansionAverageMatchday: average(firstExpansionMatchdays), selectionsByTokens };
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/finalConvergenceAudit.ts')) console.log(JSON.stringify(auditFinalConvergence(Number(process.argv[2] ?? 800)), null, 2));
