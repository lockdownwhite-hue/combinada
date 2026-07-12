import { transition, createRun, type RunState } from '../core/run';
import type { SafeBlueprint } from '../core/types';

export const SAFE_BLUEPRINT_IDS = ['DRAW_ENGINE', 'CARD_STORM', 'AWAY_SNOWBALL', 'HOLD_FORTRESS'] as const satisfies readonly SafeBlueprint[];

export interface SafeStressResult {
  readonly blueprint: SafeBlueprint;
  readonly cleared: boolean;
  readonly breakpointMatchday: number | null;
  readonly maxPayout: number;
  readonly finalCash: number;
  readonly rackCapacity: number;
  readonly equippedCharms: number;
  readonly upgradedCharms: number;
  readonly maxTriggerStack: number;
  readonly latePerfects: number;
  readonly pulls: number;
  readonly ledgerReconciles: boolean;
  readonly recordsEligible: boolean;
}

function dispatch(state: RunState, command: Parameters<typeof transition>[1]): RunState {
  return transition(state, command).state;
}

function selectScriptedTicket(state: RunState): RunState {
  let next = state;
  const desired = state.safe?.blueprint === 'DRAW_ENGINE' ? ['DRAW', 'GOALS_2_3', 'CARDS_4_5']
    : state.safe?.blueprint === 'CARD_STORM' ? ['HOME', 'GOALS_4_PLUS', 'CARDS_6_PLUS']
    : state.safe?.blueprint === 'AWAY_SNOWBALL' ? ['AWAY', 'GOALS_2_3', 'CARDS_4_5']
    : ['HOME', 'GOALS_2_3', 'CARDS_4_5'];
  for (const [index, bag] of state.fixture!.bags.entries()) {
    const selected = bag.outcomes.find((outcome) => outcome.id === desired[index]) ?? [...bag.outcomes].sort((a, b) => b.tokens - a.tokens || a.id.localeCompare(b.id))[0]!;
    next = dispatch(next, { type: 'SELECT', reel: bag.id, outcome: selected.id });
  }
  if (next.charms.some((charm) => charm.id === 'WILD_CARD') && next.charmRuntime.wildUses === 0) next = dispatch(next, { type: 'USE_LUCKY_COIN', reel: 'RESULT' });
  if (next.charms.some((charm) => charm.id === 'FREEZE_TAG') && next.charmRuntime.freezeUses === 0) next = dispatch(next, { type: 'ARM_FREEZE_TAG' });
  return dispatch(next, { type: 'LOCK_PULL' });
}

function buySafeShop(state: RunState): RunState {
  let next = state;
  if (next.shop!.service.description !== 'SOLD') next = dispatch(next, { type: 'BUY_SERVICE' });
  const buyAvailable = (): void => {
    for (const offer of [...next.shop!.offers]) {
      if (offer.ticketPrice > next.tickets) continue;
      const owned = next.charms.find((charm) => charm.id === offer.charmId);
      if (!owned && next.charms.length >= next.rackCapacity) continue;
      next = dispatch(next, { type: 'BUY_CHARM', charmId: offer.charmId });
    }
  };
  buyAvailable();
  if (next.shop?.fusion && next.tickets >= next.shop.fusion.ticketPrice) next = dispatch(next, { type: 'FUSE_CHARMS', recipeId: next.shop.fusion.id });
  if (!next.shop!.rerolled && next.cash >= next.shop!.rerollCost) {
    next = dispatch(next, { type: 'REROLL_SHOP' });
    buyAvailable();
  }
  return dispatch(next, { type: 'LEAVE_SHOP' });
}

function stressBlueprint(blueprint: SafeBlueprint): SafeStressResult {
  let state = createRun({ mode: 'SAFE', seed: `COM-SAFE-STRESS-${blueprint}`, blueprint });
  let guard = 0;
  let maxPayout = 0;
  let breakpointMatchday: number | null = null;
  let maxTriggerStack = 0;
  while (state.phase !== 'FINAL' && guard < 600) {
    guard += 1;
    if (state.phase === 'SELECT') state = selectScriptedTicket(state);
    else if (state.phase === 'REVEAL') state = dispatch(state, { type: 'REVEAL_NEXT' });
    else if (state.phase === 'BANK_DECISION') state = dispatch(state, { type: 'HOLD' });
    else if (state.phase === 'SETTLED') {
      const payout = state.settlement?.payout ?? 0;
      maxPayout = Math.max(maxPayout, payout);
      maxTriggerStack = Math.max(maxTriggerStack, state.settlement?.triggers.length ?? 0);
      if (payout >= 1_000_000 && breakpointMatchday === null) breakpointMatchday = state.matchday;
      state = dispatch(state, { type: 'CONTINUE' });
    } else if (state.phase === 'MATCHDAY_DECISION') state = dispatch(state, { type: 'KEEP_PLAYING' });
    else if (state.phase === 'TARGET') state = dispatch(state, { type: 'PAY_TARGET' });
    else if (state.phase === 'SHOP') state = buySafeShop(state);
    else if (state.phase === 'BOOKIE_CALL') state = dispatch(state, { type: 'ACCEPT_BOOKIE' });
  }
  if (guard >= 600) throw new Error(`${blueprint} Safe Run softlocked.`);
  const cashLedger = state.ledger.filter((entry) => entry.currency === 'CASH').reduce((sum, entry) => sum + entry.amount, 0);
  const ticketLedger = state.ledger.filter((entry) => entry.currency === 'TICKETS').reduce((sum, entry) => sum + entry.amount, 0);
  return {
    blueprint,
    cleared: state.final?.won ?? false,
    breakpointMatchday,
    maxPayout,
    finalCash: state.cash,
    rackCapacity: state.rackCapacity,
    equippedCharms: state.charms.length,
    upgradedCharms: state.charms.filter((charm) => charm.level === 2).length,
    maxTriggerStack,
    latePerfects: state.history.filter((play) => play.matchday >= 5 && play.settlement.perfecta).length,
    pulls: state.history.length,
    ledgerReconciles: state.cash === state.startingCash + cashLedger && state.tickets === state.startingTickets + ticketLedger,
    recordsEligible: state.final?.recordsEligible ?? true,
  };
}

export function stressSafeRuns(): readonly SafeStressResult[] {
  return SAFE_BLUEPRINT_IDS.map(stressBlueprint);
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/safeStress.ts')) {
  const results = stressSafeRuns();
  if (results.some((row) => !row.cleared || !row.ledgerReconciles)) throw new Error(`Safe stress integrity failed: ${JSON.stringify(results)}`);
  console.log(JSON.stringify(results, null, 2));
}
