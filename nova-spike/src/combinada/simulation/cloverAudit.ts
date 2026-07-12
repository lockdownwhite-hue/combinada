import { strongestCompletedLine } from '../core/parlayLines';
import { createRng, deriveSeed } from '../core/rng';
import { createRun, transition, type RunCommand, type RunState } from '../core/run';
import type { OutcomeId, ReelBag } from '../core/types';

const POLICIES = ['HIGH_CLOSE', 'LOW_HOLD', 'MIXED_BANK', 'PARLAY_HOLD', 'RESERVE_CLOSE', 'SHOP_GREED', 'PHONE_BUILD', 'RANDOM'] as const;
type Policy = typeof POLICIES[number];

export interface CloverAuditResult {
  runs: number; clears: number; insolvencies: number; reconciled: number;
  closeDecisions: number; averageClosePlay: number; unusedPlayTickets: number;
  reserveDeposits: number; reserveInterest: number; rerollCash: number;
  momentumReady: number; secondWinds: number; oneTokenSelections: number;
  parlayLines: number; marketBoosts: number; globalBoosts: number;
  phoneOffers: number; phoneAccepts: number;
  byPolicy: Record<string, { runs: number; clears: number; averageCash: number }>;
}

const send = (state: RunState, command: RunCommand): RunState => transition(state, command).state;

function choose(bag: ReelBag, policy: Policy, rng: ReturnType<typeof createRng>, index: number): OutcomeId {
  const sorted = [...bag.outcomes].sort((a, b) => b.tokens - a.tokens || b.value - a.value);
  if (policy === 'LOW_HOLD') return [...bag.outcomes].sort((a, b) => a.tokens - b.tokens || b.value - a.value)[0]!.id;
  if (policy === 'MIXED_BANK' || policy === 'RESERVE_CLOSE') return (index === 0 ? sorted[0] : index === 1 ? sorted[1] : sorted[2])!.id;
  if (policy === 'RANDOM' || policy === 'SHOP_GREED' || policy === 'PHONE_BUILD') return bag.outcomes[rng.integer(3)]!.id;
  return sorted[0]!.id;
}

function parlayTicket(state: RunState): OutcomeId[] {
  let best: { ids: OutcomeId[]; ceiling: number } | null = null;
  for (const result of state.fixture!.bags[0].outcomes) for (const goals of state.fixture!.bags[1].outcomes) for (const cards of state.fixture!.bags[2].outcomes) {
    const ids: [OutcomeId, OutcomeId, OutcomeId] = [result.id, goals.id, cards.id];
    const line = strongestCompletedLine({ RESULT: ids[0], GOALS: ids[1], CARDS: ids[2] });
    const ceiling = (result.value + goals.value + cards.value) * (line?.multiplierBps ?? 10_000);
    if (!best || ceiling > best.ceiling) best = { ids, ceiling };
  }
  return best!.ids;
}

export function auditCloverRuns(runs = 600): CloverAuditResult {
  const result: CloverAuditResult = { runs, clears: 0, insolvencies: 0, reconciled: 0, closeDecisions: 0, averageClosePlay: 0, unusedPlayTickets: 0, reserveDeposits: 0, reserveInterest: 0, rerollCash: 0, momentumReady: 0, secondWinds: 0, oneTokenSelections: 0, parlayLines: 0, marketBoosts: 0, globalBoosts: 0, phoneOffers: 0, phoneAccepts: 0, byPolicy: {} };
  let closePlaySum = 0;
  for (let run = 0; run < runs; run += 1) {
    const policy = POLICIES[run % POLICIES.length]!;
    const rng = createRng(deriveSeed(`CLOVER-${run}`, 'policy'));
    let state = createRun({ mode: 'RANDOM', seed: `CLOVER-${run}` });
    let guard = 0;
    while (state.phase !== 'FINAL' && guard++ < 500) {
      if (state.phase === 'SELECT') {
        if (policy === 'RESERVE_CLOSE' && state.cash >= state.target + 14 && state.reserve < state.target) state = send(state, { type: 'DEPOSIT_RESERVE', amount: Math.min(10, state.cash - 4) });
        const picks = policy === 'PARLAY_HOLD' ? parlayTicket(state) : state.fixture!.bags.map((bag, index) => choose(bag, policy, rng, index));
        state.fixture!.bags.forEach((bag, index) => { const selected = bag.outcomes.find((outcome) => outcome.id === picks[index])!; if (selected.tokens === 1) result.oneTokenSelections += 1; state = send(state, { type: 'SELECT', reel: bag.id, outcome: selected.id }); });
        if (strongestCompletedLine(state.selections)) result.parlayLines += 1;
        if (state.momentum === 3) { result.momentumReady += 1; state = send(state, { type: 'USE_SECOND_WIND', reel: 'RESULT' }); result.secondWinds += 1; }
        state = send(state, { type: 'LOCK_PULL' });
      } else if (state.phase === 'REVEAL') state = send(state, { type: 'REVEAL_NEXT' });
      else if (state.phase === 'BANK_DECISION') state = send(state, { type: policy.includes('HOLD') || policy === 'PARLAY_HOLD' ? 'HOLD' : 'BANK' });
      else if (state.phase === 'SETTLED') state = send(state, { type: 'CONTINUE' });
      else if (state.phase === 'MATCHDAY_DECISION') {
        result.closeDecisions += 1; closePlaySum += state.play;
        state = send(state, { type: policy.includes('CLOSE') || policy === 'RESERVE_CLOSE' ? 'CLOSE_MATCHDAY' : 'KEEP_PLAYING' });
      } else if (state.phase === 'TARGET') state = send(state, { type: 'PAY_TARGET' });
      else if (state.phase === 'SHOP') {
        const affordable = state.shop!.offers.find((offer) => (state.freeCharmPurchases > 0 ? 0 : offer.ticketPrice) <= state.tickets);
        if (affordable) state = send(state, { type: 'BUY_CHARM', charmId: affordable.charmId, ...(state.charms.length >= state.rackCapacity ? { replaceIndex: 0 } : {}) });
        if (policy === 'SHOP_GREED' && state.cash >= state.shop!.rerollCost) state = send(state, { type: 'REROLL_SHOP' });
        state = send(state, { type: 'LEAVE_SHOP' });
      } else if (state.phase === 'BOOKIE_CALL') {
        result.phoneOffers += 1;
        const accept = policy === 'PHONE_BUILD' && state.cash >= state.bookieCall!.definition.cashCost;
        if (accept) result.phoneAccepts += 1;
        state = send(state, { type: accept ? 'ACCEPT_BOOKIE' : 'DECLINE_BOOKIE' });
      }
    }
    if (guard >= 500) throw new Error(`Softlock in ${policy} at ${state.phase}`);
    if (state.final?.won) result.clears += 1; else result.insolvencies += 1;
    result.unusedPlayTickets += state.ledger.filter((entry) => entry.reason === 'UNUSED_PLAY_BONUS').reduce((sum, entry) => sum + entry.amount, 0);
    result.reserveDeposits += state.ledger.filter((entry) => entry.reason === 'RESERVE_DEPOSIT' && entry.currency === 'RESERVE').length;
    result.reserveInterest += state.ledger.filter((entry) => entry.reason === 'RESERVE_INTEREST').reduce((sum, entry) => sum + entry.amount, 0);
    result.rerollCash -= state.ledger.filter((entry) => entry.reason === 'SHOP_REROLL').reduce((sum, entry) => sum + entry.amount, 0);
    result.marketBoosts += state.bookieHistory.filter((entry) => entry.id === 'MARKET_BOOST').length;
    result.globalBoosts += state.bookieHistory.filter((entry) => entry.id === 'SHARP_LINES').length;
    const cash = state.startingCash + state.ledger.filter((entry) => entry.currency === 'CASH').reduce((sum, entry) => sum + entry.amount, 0);
    const tickets = state.startingTickets + state.ledger.filter((entry) => entry.currency === 'TICKETS').reduce((sum, entry) => sum + entry.amount, 0);
    const reserve = state.ledger.filter((entry) => entry.currency === 'RESERVE').reduce((sum, entry) => sum + entry.amount, 0);
    if (cash === state.cash && tickets === state.tickets && reserve === state.reserve) result.reconciled += 1;
    const bucket = result.byPolicy[policy] ?? { runs: 0, clears: 0, averageCash: 0 };
    bucket.runs += 1; bucket.clears += state.final?.won ? 1 : 0; bucket.averageCash += state.cash; result.byPolicy[policy] = bucket;
  }
  result.averageClosePlay = result.closeDecisions ? closePlaySum / result.closeDecisions : 0;
  for (const bucket of Object.values(result.byPolicy)) bucket.averageCash /= bucket.runs;
  return result;
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/cloverAudit.ts')) console.log(JSON.stringify(auditCloverRuns(Number(process.argv[2] ?? 600)), null, 2));
