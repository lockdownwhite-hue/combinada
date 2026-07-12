import { reconcileUniqueLedger, createUniqueRun, transitionUnique, type UniqueCommand, type UniqueRunState } from '../core/unique';
import type { OutcomeId, ReelBag } from '../../core/types';

export type AuditPolicy = 'HIGH_TOKEN' | 'CROWD_VALUE' | 'TICKET_BONUS' | 'STAMP_AWARE' | 'ALWAYS_BANK' | 'ALWAYS_HOLD';
export interface UniqueAuditResult { runs: number; clears: number; insolvencies: number; fixtureChoices: number; lowCrowdHits: number; stampPurchases: number; firstBuildMatchday: number | null; ticketBonuses: number; banks: number; holds: number; stories: number; ledgerFailures: number; softlocks: number; byPolicy: Record<string, { runs: number; clears: number }> }

function dispatch(state: UniqueRunState, command: UniqueCommand): UniqueRunState { return transitionUnique(state, command).state; }
function pick(bag: ReelBag, state: UniqueRunState, policy: AuditPolicy): OutcomeId {
  if (policy === 'CROWD_VALUE') { const market = state.activeFixture!.crowd.find((item) => item.reel === bag.id)!; return [...bag.outcomes].sort((a, b) => {
    const av = a.value / market.shares.find((share) => share.outcome === a.id)!.percent; const bv = b.value / market.shares.find((share) => share.outcome === b.id)!.percent; return bv - av;
  })[0]!.id; }
  if (policy === 'TICKET_BONUS') return bag.id === 'RESULT' ? 'AWAY' : bag.id === 'GOALS' ? 'GOALS_2_3' : 'CARDS_0_3';
  if (policy === 'STAMP_AWARE') { const stamp = state.stamps.find((item) => item.id.endsWith('INK') || item.id === 'TIGHT_GAME' || item.id === 'OPEN_GAME' || item.id === 'CALM_REF' || item.id === 'LOOSE_REF'); if (stamp) { const map: Partial<Record<typeof stamp.id, OutcomeId>> = { HOME_INK: 'HOME', DRAW_INK: 'DRAW', AWAY_INK: 'AWAY', TIGHT_GAME: 'GOALS_0_1', OPEN_GAME: 'GOALS_4_PLUS', CALM_REF: 'CARDS_0_3', LOOSE_REF: 'CARDS_6_PLUS' }; const value = map[stamp.id]; if (value && bag.outcomes.some((item) => item.id === value)) return value; } }
  return [...bag.outcomes].sort((a, b) => b.tokens - a.tokens || b.value - a.value)[0]!.id;
}

export function playAuditRun(seed: string, policy: AuditPolicy): UniqueRunState {
  let state = createUniqueRun({ seed, mode: 'SEASON' }); let guard = 0;
  while (state.phase !== 'FINAL' && guard++ < 350) {
    if (state.phase === 'FIXTURE_CHOICE') state = dispatch(state, { type: 'CHOOSE_FIXTURE', fixtureId: state.fixtureOffers[policy === 'CROWD_VALUE' ? state.fixtureOffers.length - 1 : 0]! });
    else if (state.phase === 'SELECT') { for (const bag of state.activeFixture!.bags) state = dispatch(state, { type: 'SELECT', reel: bag.id, outcome: pick(bag, state, policy) }); state = dispatch(state, { type: 'KICK_OFF' }); }
    else if (state.phase === 'REVEAL') state = dispatch(state, { type: 'REVEAL_NEXT' });
    else if (state.phase === 'BANK_DECISION') state = dispatch(state, { type: policy === 'ALWAYS_HOLD' || policy === 'CROWD_VALUE' || policy === 'TICKET_BONUS' ? 'LET_IT_PLAY' : 'BANK' });
    else if (state.phase === 'SETTLED') state = dispatch(state, { type: 'CONTINUE' });
    else if (state.phase === 'MATCHDAY_DECISION') state = dispatch(state, { type: state.cash >= state.target + 10 ? 'CLOSE_MATCHDAY' : 'KEEP_PLAYING' });
    else if (state.phase === 'HEADLINE') state = dispatch(state, { type: 'CONTINUE_HEADLINE' });
    else if (state.phase === 'PRINT_SHOP') {
      const affordable = state.shop!.offers.find((offer) => offer.price <= state.tickets); if (affordable) { const definitionPosition = state.stamps.find((stamp) => stamp.id === affordable.stampId) ? undefined : undefined; state = dispatch(state, { type: 'BUY_STAMP', offerId: affordable.offerId, ...(definitionPosition ? { replacePosition: definitionPosition } : {}) }); }
      state = dispatch(state, { type: 'LEAVE_SHOP' });
    }
  }
  return state;
}

export function runUniqueAudit(count = 250): UniqueAuditResult {
  const policies: AuditPolicy[] = ['HIGH_TOKEN', 'CROWD_VALUE', 'TICKET_BONUS', 'STAMP_AWARE', 'ALWAYS_BANK', 'ALWAYS_HOLD'];
  const result: UniqueAuditResult = { runs: count, clears: 0, insolvencies: 0, fixtureChoices: 0, lowCrowdHits: 0, stampPurchases: 0, firstBuildMatchday: null, ticketBonuses: 0, banks: 0, holds: 0, stories: 0, ledgerFailures: 0, softlocks: 0, byPolicy: {} };
  for (let index = 0; index < count; index += 1) { const policy = policies[index % policies.length]!; const state = playAuditRun(`UNIQUE-AUDIT-${index}`, policy); const bucket = result.byPolicy[policy] ??= { runs: 0, clears: 0 }; bucket.runs += 1; if (state.story?.won) { result.clears += 1; bucket.clears += 1; } else result.insolvencies += 1; result.fixtureChoices += state.history.length; result.lowCrowdHits += state.history.filter((entry) => entry.lowestCrowdHit !== null && entry.lowestCrowdHit <= 20).length; result.stampPurchases += state.ledger.filter((entry) => entry.reason === 'STAMP_BUY').length; result.ticketBonuses += state.history.filter((entry) => entry.ticketBonus).length; result.banks += state.history.filter((entry) => entry.payout > 0 && !entry.hits.CARDS && entry.hits.RESULT && entry.hits.GOALS).length; result.holds += state.history.filter((entry) => entry.hits.RESULT && entry.hits.GOALS).length; result.stories += state.story ? 1 : 0; if (!reconcileUniqueLedger(state)) result.ledgerFailures += 1; if (state.phase !== 'FINAL') result.softlocks += 1; const first = state.ledger.find((entry) => entry.reason === 'STAMP_BUY')?.matchday ?? null; if (first !== null) result.firstBuildMatchday = result.firstBuildMatchday === null ? first : Math.min(result.firstBuildMatchday, first); }
  return result;
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/unique/simulation/audit.ts')) console.log(JSON.stringify(runUniqueAudit(Number(process.argv[2] ?? 250)), null, 2));
