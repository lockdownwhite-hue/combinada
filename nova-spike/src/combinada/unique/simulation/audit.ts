import {
  STAMP_BY_ID, calculateOutcomeValue, createUniqueRun, reconcileUniqueLedger, transitionUnique,
  type StampId, type UniqueCommand, type UniqueRunState,
} from '../core/unique';
import type { OutcomeId, ReelBag, ReelId } from '../../core/types';

export type AuditPolicy = 'HIGH_CHANCE' | 'VALUE_UNDERBACKED' | 'FIXTURE_BONUS' | 'STAMP_AWARE' | 'ALWAYS_BANK' | 'ALWAYS_HOLD';

export interface UniqueAuditResult {
  runs: number;
  clears: number;
  insolvencies: number;
  deathsByMatchday: Record<string, number>;
  fixtureChoices: number;
  fixtureChoiceDiversity: number;
  lowCrowdHits: number;
  lowPublicHits: number;
  highPublicHits: number;
  stampPurchases: number;
  firstBuildMatchday: number | null;
  firstShopReached: number;
  firstShopAffordable: number;
  firstStampPurchases: number;
  occupiedPositionsByMatchday: Record<string, number>;
  upgrades: number;
  replacements: number;
  ticketBonuses: number;
  perfectBonuses: number;
  bankOffers: number;
  banks: number;
  holds: number;
  stories: number;
  averageFinalCash: number;
  ledgerFailures: number;
  softlocks: number;
  byPolicy: Record<string, { runs: number; clears: number; clearRate: number }>;
  uniqueTicketCombinationsPerRun: number;
  exactTicketRepetitionShare: number;
  fixtureBonusRecipeDiversity: number;
  fixtureChoiceByBuild: Record<string, Record<string, number>>;
  triggersPerStamp: Record<string, number>;
  storesConsumed: number;
  firstUpgradeMatchday: number | null;
  multiplierEvents: number;
  perfectCascades: number;
  payoutP50: number;
  payoutP95: number;
  payoutP99: number;
  stampAwareDistinctTickets: number;
  stampAwareUniqueTicketCombinationsPerRun: number;
}

interface RunTelemetry {
  firstShopReached: boolean;
  firstShopAffordable: boolean;
  firstStampPurchaseMatchday: number | null;
  occupiedByMatchday: Map<number, number>;
  upgrades: number;
  replacements: number;
  bankOffers: number;
  banks: number;
  holds: number;
  fixtureIds: Set<string>;
}

const policies: readonly AuditPolicy[] = ['HIGH_CHANCE', 'VALUE_UNDERBACKED', 'FIXTURE_BONUS', 'STAMP_AWARE', 'ALWAYS_BANK', 'ALWAYS_HOLD'];
const dispatch = (state: UniqueRunState, command: UniqueCommand): UniqueRunState => transitionUnique(state, command).state;

function perfectBonusPicks(state: UniqueRunState): Record<ReelId, OutcomeId> {
  return { RESULT: state.activeFixture!.fixtureBonus.result, GOALS: state.activeFixture!.fixtureBonus.goals, CARDS: state.activeFixture!.fixtureBonus.cards };
}

function stampTarget(state: UniqueRunState, bag: ReelBag): OutcomeId | null {
  const map: Partial<Record<StampId, OutcomeId>> = {
    HOME_INK: 'HOME', DRAW_INK: 'DRAW', AWAY_INK: 'AWAY',
    TIGHT_GAME: 'GOALS_0_1', OPEN_GAME: 'GOALS_4_PLUS',
    CALM_REF: 'CARDS_0_3', LOOSE_REF: 'CARDS_6_PLUS',
  };
  for (const stamp of state.stamps) {
    const target = map[stamp.id];
    if (target && bag.outcomes.some((outcome) => outcome.id === target)) return target;
  }
  return null;
}

function pick(bag: ReelBag, state: UniqueRunState, policy: AuditPolicy, bonusPicks: Record<ReelId, OutcomeId> | null): OutcomeId {
  if (policy === 'FIXTURE_BONUS' && bonusPicks) return bonusPicks[bag.id];
  if (policy === 'VALUE_UNDERBACKED') {
    const market = state.activeFixture!.crowd.find((item) => item.reel === bag.id)!;
    return [...bag.outcomes].sort((a, b) => {
      const aPublic = market.shares.find((share) => share.outcome === a.id)!.percent;
      const bPublic = market.shares.find((share) => share.outcome === b.id)!.percent;
      const aPayout = calculateOutcomeValue(a.tokens, aPublic, a.value);
      const bPayout = calculateOutcomeValue(b.tokens, bPublic, b.value);
      const aScore = a.tokens / 6 * aPayout + (a.tokens === 1 ? .4 : 0);
      const bScore = b.tokens / 6 * bPayout + (b.tokens === 1 ? .4 : 0);
      return bScore - aScore || bPayout - aPayout;
    })[0]!.id;
  }
  if (policy === 'STAMP_AWARE') {
    const target = stampTarget(state, bag);
    if (target) return target;
  }
  return [...bag.outcomes].sort((a, b) => b.tokens - a.tokens || b.value - a.value)[0]!.id;
}

function fixtureScore(state: UniqueRunState, fixtureId: string, policy: AuditPolicy): number {
  const fixture = state.rounds[state.matchday - 1]!.fixtures.find((candidate) => candidate.id === fixtureId)!;
  if (policy === 'FIXTURE_BONUS') {
    const chance = fixture.bags.reduce((value, bag, index) => value * bag.outcomes.find((outcome) => outcome.id === fixture.fixtureBonus.recipe[index])!.tokens / 6, 1);
    return chance * Math.sqrt(fixture.fixtureBonus.multiplierBps / 10_000);
  }
  if (policy === 'VALUE_UNDERBACKED') {
    return fixture.bags.reduce((total, bag) => {
      const market = fixture.crowd.find((item) => item.reel === bag.id)!;
      const best = Math.max(...bag.outcomes.map((outcome) => {
        const support = market.shares.find((share) => share.outcome === outcome.id)!.percent;
        return outcome.tokens / 6 * calculateOutcomeValue(outcome.tokens, support, outcome.value);
      }));
      return total + best;
    }, 0);
  }
  if (policy === 'STAMP_AWARE') return fixture.bags.reduce((total, bag) => {
    const target = stampTarget(state, bag);
    return total + (target ? bag.outcomes.find((outcome) => outcome.id === target)!.tokens : Math.max(...bag.outcomes.map((outcome) => outcome.tokens)));
  }, 0);
  return fixture.bags.reduce((total, bag) => total + Math.max(...bag.outcomes.map((outcome) => outcome.tokens)), 0);
}

function shopPreference(state: UniqueRunState, policy: AuditPolicy): readonly StampId[] {
  if (policy === 'FIXTURE_BONUS') return ['DOUBLE_PRINT', 'GOLDEN_WHISTLE', 'FAN_FAVORITE', 'HOME_INK', 'TIGHT_GAME', 'CALM_REF'];
  if (policy === 'VALUE_UNDERBACKED') return ['CROWD_FADE', 'AWAY_INK', 'DRAW_INK', 'GOAL_ECHO', 'REFUND_STAMP', 'SAFETY_STAMP'];
  if (policy === 'STAMP_AWARE') {
    const result = state.stamps.find((stamp) => STAMP_BY_ID.get(stamp.id)?.position === 'RESULT')?.id;
    if (result === 'AWAY_INK') return ['AWAY_INK', 'GOAL_ECHO', 'CALM_REF', 'CROWD_FADE', 'SAFETY_STAMP'];
    if (result === 'DRAW_INK') return ['DRAW_INK', 'OPEN_GAME', 'LOOSE_REF', 'DOUBLE_PRINT', 'REFUND_STAMP'];
    return ['HOME_INK', 'TIGHT_GAME', 'CALM_REF', 'REFUND_STAMP', 'DOUBLE_PRINT', 'SAFETY_STAMP'];
  }
  return ['REFUND_STAMP', 'SAFETY_STAMP', 'HOME_INK', 'TIGHT_GAME', 'CALM_REF', 'EARLY_CLOSE'];
}

function chooseShopOffer(state: UniqueRunState, policy: AuditPolicy) {
  const affordable = state.shop!.offers.filter((offer) => offer.price <= state.tickets);
  const preference = shopPreference(state, policy);
  return [...affordable].sort((left, right) => {
    const slotRank = (stampId: StampId): number => {
      if (state.stamps.some((stamp) => stamp.id === stampId)) return 1;
      const position = STAMP_BY_ID.get(stampId)!.position;
      return state.stamps.some((stamp) => STAMP_BY_ID.get(stamp.id)!.position === position) ? 2 : 0;
    };
    const slotDifference = slotRank(left.stampId) - slotRank(right.stampId);
    const leftRank = preference.indexOf(left.stampId); const rightRank = preference.indexOf(right.stampId);
    return slotDifference || (leftRank < 0 ? 999 : leftRank) - (rightRank < 0 ? 999 : rightRank) || left.price - right.price;
  })[0];
}

function shouldHold(state: UniqueRunState, policy: AuditPolicy): boolean {
  if (policy === 'ALWAYS_HOLD' || policy === 'FIXTURE_BONUS' || policy === 'VALUE_UNDERBACKED') return true;
  if (policy === 'ALWAYS_BANK' || policy === 'HIGH_CHANCE') return false;
  return (state.bankQuote?.cardsChance ?? 0) >= 3 || state.stamps.some((stamp) => stamp.id === 'SAFETY_STAMP');
}

function playAuditRunWithTelemetry(seed: string, policy: AuditPolicy): { state: UniqueRunState; telemetry: RunTelemetry } {
  let state = createUniqueRun({ seed, mode: 'SEASON' }); let guard = 0;
  const telemetry: RunTelemetry = {
    firstShopReached: false, firstShopAffordable: false, firstStampPurchaseMatchday: null,
    occupiedByMatchday: new Map(), upgrades: 0, replacements: 0,
    bankOffers: 0, banks: 0, holds: 0, fixtureIds: new Set(),
  };
  while (state.phase !== 'FINAL' && guard++ < 350) {
    if (state.phase === 'FIXTURE_CHOICE') {
      if (!telemetry.occupiedByMatchday.has(state.matchday)) telemetry.occupiedByMatchday.set(state.matchday, state.stamps.length);
      const fixtureId = [...state.fixtureOffers].sort((left, right) => fixtureScore(state, right, policy) - fixtureScore(state, left, policy) || left.localeCompare(right))[0]!; telemetry.fixtureIds.add(fixtureId);
      state = dispatch(state, { type: 'CHOOSE_FIXTURE', fixtureId });
    } else if (state.phase === 'SELECT') {
      const bonusPicks = policy === 'FIXTURE_BONUS' ? perfectBonusPicks(state) : null;
      for (const bag of state.activeFixture!.bags) state = dispatch(state, { type: 'SELECT', reel: bag.id, outcome: pick(bag, state, policy, bonusPicks) });
      state = dispatch(state, { type: 'KICK_OFF' });
    } else if (state.phase === 'REVEAL') state = dispatch(state, { type: 'REVEAL_NEXT' });
    else if (state.phase === 'BANK_DECISION') {
      telemetry.bankOffers += 1;
      if (shouldHold(state, policy)) { telemetry.holds += 1; state = dispatch(state, { type: 'LET_IT_PLAY' }); }
      else { telemetry.banks += 1; state = dispatch(state, { type: 'BANK' }); }
    } else if (state.phase === 'SETTLED') state = dispatch(state, { type: 'CONTINUE' });
    else if (state.phase === 'MATCHDAY_DECISION') {
      const keep = policy === 'ALWAYS_HOLD' && state.play < 2 && state.cash < state.target + 8;
      state = dispatch(state, { type: keep ? 'KEEP_PLAYING' : 'CLOSE_MATCHDAY' });
    } else if (state.phase === 'HEADLINE') state = dispatch(state, { type: 'CONTINUE_HEADLINE' });
    else if (state.phase === 'PRINT_SHOP') {
      if (!telemetry.firstShopReached) {
        telemetry.firstShopReached = true;
        telemetry.firstShopAffordable = state.shop!.offers.some((offer) => offer.price <= state.tickets);
      }
      const offer = chooseShopOffer(state, policy);
      if (offer) {
        const definition = STAMP_BY_ID.get(offer.stampId)!;
        const owned = state.stamps.some((stamp) => stamp.id === offer.stampId);
        const occupied = state.stamps.find((stamp) => STAMP_BY_ID.get(stamp.id)?.position === definition.position && stamp.id !== offer.stampId);
        const before = state.stamps.map((stamp) => ({ ...stamp }));
        state = dispatch(state, { type: 'BUY_STAMP', offerId: offer.offerId, ...(occupied ? { replacePosition: definition.position } : {}) });
        if (JSON.stringify(before) !== JSON.stringify(state.stamps)) {
          if (owned) telemetry.upgrades += 1; else if (occupied) telemetry.replacements += 1;
          if (telemetry.firstStampPurchaseMatchday === null) telemetry.firstStampPurchaseMatchday = state.matchday;
        }
      }
      state = dispatch(state, { type: 'LEAVE_SHOP' });
    }
  }
  return { state, telemetry };
}

export function playAuditRun(seed: string, policy: AuditPolicy): UniqueRunState {
  return playAuditRunWithTelemetry(seed, policy).state;
}

export function summarizeAuditSamples(input: { ticketsByRun: readonly (readonly string[])[]; fixtureBonusIds: readonly string[]; payouts: readonly number[] }): Pick<UniqueAuditResult, 'uniqueTicketCombinationsPerRun' | 'exactTicketRepetitionShare' | 'fixtureBonusRecipeDiversity' | 'payoutP50' | 'payoutP95' | 'payoutP99'> {
  const uniqueTotal = input.ticketsByRun.reduce((sum, tickets) => sum + new Set(tickets).size, 0);
  const ticketTotal = input.ticketsByRun.reduce((sum, tickets) => sum + tickets.length, 0);
  const repeated = input.ticketsByRun.reduce((sum, tickets) => sum + Math.max(0, tickets.length - new Set(tickets).size), 0);
  const ordered = [...input.payouts].sort((a, b) => a - b);
  const percentile = (value: number): number => ordered.length ? ordered[Math.min(ordered.length - 1, Math.ceil(ordered.length * value) - 1)]! : 0;
  return {
    uniqueTicketCombinationsPerRun: input.ticketsByRun.length ? Number((uniqueTotal / input.ticketsByRun.length).toFixed(2)) : 0,
    exactTicketRepetitionShare: ticketTotal ? Number((repeated / ticketTotal).toFixed(3)) : 0,
    fixtureBonusRecipeDiversity: new Set(input.fixtureBonusIds).size,
    payoutP50: percentile(.5), payoutP95: percentile(.95), payoutP99: percentile(.99),
  };
}

export function runUniqueAudit(count = 120): UniqueAuditResult {
  if (!Number.isInteger(count) || count < 1 || count > 120) throw new RangeError('Unique audit must run between 1 and 120 seasons.');
  const result: UniqueAuditResult = {
    runs: count, clears: 0, insolvencies: 0, deathsByMatchday: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
    fixtureChoices: 0, fixtureChoiceDiversity: 0, lowCrowdHits: 0, lowPublicHits: 0, highPublicHits: 0,
    stampPurchases: 0, firstBuildMatchday: null, firstShopReached: 0, firstShopAffordable: 0,
    firstStampPurchases: 0, occupiedPositionsByMatchday: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 },
    upgrades: 0, replacements: 0, ticketBonuses: 0, perfectBonuses: 0,
    bankOffers: 0, banks: 0, holds: 0, stories: 0, averageFinalCash: 0,
    ledgerFailures: 0, softlocks: 0, byPolicy: {},
    uniqueTicketCombinationsPerRun: 0, exactTicketRepetitionShare: 0, fixtureBonusRecipeDiversity: 0,
    fixtureChoiceByBuild: {}, triggersPerStamp: {}, storesConsumed: 0, firstUpgradeMatchday: null, multiplierEvents: 0,
    perfectCascades: 0, payoutP50: 0, payoutP95: 0, payoutP99: 0, stampAwareDistinctTickets: 0, stampAwareUniqueTicketCombinationsPerRun: 0,
  };
  const occupiedSamples: Record<string, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
  const fixtureIds = new Set<string>(); const bonusRecipeIds: string[] = []; const payouts: number[] = []; const ticketsByRun: string[][] = []; let finalCash = 0; let stampAwareUniqueTotal = 0; let stampAwareRuns = 0;
  for (let index = 0; index < count; index += 1) {
    const policy = policies[index % policies.length]!;
    const { state, telemetry } = playAuditRunWithTelemetry(`UNIQUE-AUDIT-V2-${index}`, policy);
    const bucket = result.byPolicy[policy] ??= { runs: 0, clears: 0, clearRate: 0 };
    bucket.runs += 1;
    if (state.story?.won) { result.clears += 1; bucket.clears += 1; }
    else { result.insolvencies += 1; result.deathsByMatchday[String(Math.max(1, Math.min(6, state.matchday)))]! += 1; }
    result.fixtureChoices += state.history.length;
    for (const id of telemetry.fixtureIds) fixtureIds.add(id);
    result.stampPurchases += state.ledger.filter((entry) => entry.reason === 'STAMP_BUY').length;
    result.ticketBonuses += state.history.filter((entry) => entry.fixtureBonusCompleted).length;
    result.perfectBonuses += state.history.filter((entry) => entry.fixtureBonusCompleted && Object.values(entry.hits).every(Boolean)).length;
    const tickets = state.history.map((entry) => `${entry.selections.RESULT}:${entry.selections.GOALS}:${entry.selections.CARDS}`); const uniqueTickets = new Set(tickets); ticketsByRun.push(tickets);
    if (policy === 'STAMP_AWARE') { result.stampAwareDistinctTickets = Math.max(result.stampAwareDistinctTickets, uniqueTickets.size); stampAwareUniqueTotal += uniqueTickets.size; stampAwareRuns += 1; }
    for (const entry of state.history) { bonusRecipeIds.push(entry.fixtureBonusId); payouts.push(entry.payout); if (entry.ticketMultiplierBps > 10_000) result.multiplierEvents += 1; if (entry.fixtureBonusCompleted) result.perfectCascades += 1; const family = entry.equippedStampIds.find((id) => ['HOME_INK', 'DRAW_INK', 'AWAY_INK'].includes(id)) ?? 'NO_RESULT_STAMP'; const target = entry.fixtureBonusRecipe[0]; const bucketByBuild = result.fixtureChoiceByBuild[family] ??= {}; bucketByBuild[target] = (bucketByBuild[target] ?? 0) + 1; }
    const firstUpgrade = state.ledger.find((entry) => entry.reason === 'STAMP_UPGRADE')?.matchday; if (firstUpgrade !== undefined) result.firstUpgradeMatchday = result.firstUpgradeMatchday === null ? firstUpgrade : Math.min(result.firstUpgradeMatchday, firstUpgrade);
    for (const [stampId, telemetry] of Object.entries(state.stampRuntime.telemetry)) { result.triggersPerStamp[stampId] = (result.triggersPerStamp[stampId] ?? 0) + telemetry.triggers; result.storesConsumed += telemetry.storesConsumed; }
    result.bankOffers += telemetry.bankOffers; result.banks += telemetry.banks; result.holds += telemetry.holds;
    result.upgrades += telemetry.upgrades; result.replacements += telemetry.replacements;
    if (telemetry.firstShopReached) result.firstShopReached += 1;
    if (telemetry.firstShopAffordable) result.firstShopAffordable += 1;
    if (telemetry.firstStampPurchaseMatchday !== null) {
      result.firstStampPurchases += 1;
      result.firstBuildMatchday = result.firstBuildMatchday === null ? telemetry.firstStampPurchaseMatchday : Math.min(result.firstBuildMatchday, telemetry.firstStampPurchaseMatchday);
    }
    for (const [matchday, occupied] of telemetry.occupiedByMatchday) {
      result.occupiedPositionsByMatchday[String(matchday)]! += occupied;
      occupiedSamples[String(matchday)]! += 1;
    }
    for (const entry of state.history) {
      const fixture = state.rounds.flatMap((round) => round.fixtures).find((candidate) => candidate.id === entry.fixtureId)!;
      for (const reel of ['RESULT', 'GOALS', 'CARDS'] as const) {
        if (!entry.hits[reel]) continue;
        const support = fixture.crowd.find((market) => market.reel === reel)!.shares.find((share) => share.outcome === entry.selections[reel])!.percent;
        if (support <= 20) result.lowPublicHits += 1;
        if (support >= 65) result.highPublicHits += 1;
      }
      if (entry.lowestCrowdHit !== null && entry.lowestCrowdHit <= 20) result.lowCrowdHits += 1;
    }
    result.stories += state.story ? 1 : 0; finalCash += state.cash;
    if (!reconcileUniqueLedger(state)) result.ledgerFailures += 1;
    if (state.phase !== 'FINAL') result.softlocks += 1;
  }
  for (const bucket of Object.values(result.byPolicy)) bucket.clearRate = bucket.runs ? bucket.clears / bucket.runs : 0;
  for (const matchday of Object.keys(result.occupiedPositionsByMatchday)) result.occupiedPositionsByMatchday[matchday] = occupiedSamples[matchday] ? Number((result.occupiedPositionsByMatchday[matchday]! / occupiedSamples[matchday]!).toFixed(2)) : 0;
  result.fixtureChoiceDiversity = result.fixtureChoices ? Number((fixtureIds.size / result.fixtureChoices).toFixed(3)) : 0;
  result.averageFinalCash = Number((finalCash / count).toFixed(2));
  result.stampAwareUniqueTicketCombinationsPerRun = stampAwareRuns ? Number((stampAwareUniqueTotal / stampAwareRuns).toFixed(2)) : 0;
  Object.assign(result, summarizeAuditSamples({ ticketsByRun, fixtureBonusIds: bonusRecipeIds, payouts }));
  return result;
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/unique/simulation/audit.ts')) console.log(JSON.stringify(runUniqueAudit(Number(process.argv[2] ?? 120)), null, 2));
