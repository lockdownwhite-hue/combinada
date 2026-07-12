import { createRng, deriveSeed } from '../core/rng';
import { createRun, transition, type RunCommand, type RunState } from '../core/run';

interface AuditResult {
  readonly runs: number;
  readonly completed: number;
  readonly wins: number;
  readonly losses: number;
  readonly softlocks: number;
  readonly reconciled: number;
  readonly averageCash: number;
  readonly averagePlays: number;
}

function dispatch(state: RunState, command: RunCommand): RunState { return transition(state, command).state; }

function runOne(seed: string, index: number): RunState {
  const policy = createRng(deriveSeed(seed, 'policy'));
  let state = createRun({ mode: 'RANDOM', seed });
  let guard = 0;
  while (state.phase !== 'FINAL' && guard < 400) {
    guard += 1;
    if (state.phase === 'SELECT') {
      for (const bag of state.fixture!.bags) {
        const ranked = [...bag.outcomes].sort((a, b) => index % 3 === 0 ? b.tokens - a.tokens : index % 3 === 1 ? b.value - a.value : policy.next() - 0.5);
        state = dispatch(state, { type: 'SELECT', reel: bag.id, outcome: ranked[0]!.id });
      }
      state = dispatch(state, { type: 'LOCK_PULL' });
    } else if (state.phase === 'REVEAL') state = dispatch(state, { type: 'REVEAL_NEXT' });
    else if (state.phase === 'BANK_DECISION') state = dispatch(state, policy.next() < (index % 4 === 0 ? 0.8 : 0.35) ? { type: 'BANK' } : { type: 'HOLD' });
    else if (state.phase === 'SETTLED') state = dispatch(state, { type: 'CONTINUE' });
    else if (state.phase === 'MATCHDAY_DECISION') state = dispatch(state, { type: 'KEEP_PLAYING' });
    else if (state.phase === 'TARGET') state = dispatch(state, { type: 'PAY_TARGET' });
    else if (state.phase === 'SHOP') {
      const affordable = state.shop!.offers.find((offer) => offer.ticketPrice <= state.tickets);
      if (affordable) state = dispatch(state, { type: 'BUY_CHARM', charmId: affordable.charmId, ...(state.charms.length >= state.rackCapacity ? { replaceIndex: policy.integer(state.charms.length) } : {}) });
      if (policy.next() < 0.15 && state.shop && !state.shop.rerolled && state.cash >= state.shop.rerollCost) state = dispatch(state, { type: 'REROLL_SHOP' });
      state = dispatch(state, { type: 'LEAVE_SHOP' });
    } else if (state.phase === 'BOOKIE_CALL') state = dispatch(state, { type: 'DECLINE_BOOKIE' });
  }
  if (guard >= 400) throw new Error(`Softlock for ${seed} at ${state.phase}.`);
  return state;
}

export function auditRuns(count = 1_000): AuditResult {
  let wins = 0;
  let cash = 0;
  let plays = 0;
  let reconciled = 0;
  for (let index = 0; index < count; index += 1) {
    const state = runOne(`COM-FUZZ-${index}`, index);
    wins += state.final?.won ? 1 : 0;
    cash += state.cash;
    plays += state.history.length;
    const cashLedger = state.ledger.filter((entry) => entry.currency === 'CASH').reduce((sum, entry) => sum + entry.amount, 0);
    const ticketLedger = state.ledger.filter((entry) => entry.currency === 'TICKETS').reduce((sum, entry) => sum + entry.amount, 0);
    if (state.cash === state.startingCash + cashLedger && state.tickets === state.startingTickets + ticketLedger) reconciled += 1;
  }
  return { runs: count, completed: count, wins, losses: count - wins, softlocks: 0, reconciled, averageCash: Math.round(cash / count * 100) / 100, averagePlays: Math.round(plays / count * 100) / 100 };
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/fuzzRuns.ts')) {
  const result = auditRuns(Number(process.argv[2] ?? 1_000));
  if (result.completed !== result.runs || result.reconciled !== result.runs || result.softlocks !== 0) throw new Error(`Fuzz audit failed: ${JSON.stringify(result)}`);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}
