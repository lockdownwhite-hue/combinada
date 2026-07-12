import { CHARM_BY_ID, CHARM_CATALOG, type BuildDirection, type CharmId, type CharmRole } from '../core/charms';
import { activeCharges } from '../core/charmEngine';
import { strongestCompletedLine } from '../core/parlayLines';
import { createRng, deriveSeed } from '../core/rng';
import { createRun, transition, type RunCommand, type RunState } from '../core/run';

const POLICIES = ['HIGH', 'LOW', 'MIXED', 'PARLAY', 'ACTIVE', 'FUSION', 'ECONOMY', 'RANDOM'] as const;
type Policy = typeof POLICIES[number];

export interface CharmEngineAudit {
  readonly runs: number;
  clears: number;
  reconciled: number;
  starterOffers: number;
  advancedOffers: number;
  purchases: number;
  activeUses: number;
  fusions: number;
  parlayLines: number;
  phoneOffers: number;
  phoneAccepts: number;
  maxRack: number;
  bankOffers: number; banks: number; holds: number; rerolls: number; rackExpansions: number;
  twoPieceRuns: number; threePieceRuns: number; firstSynergyAverageMatchday: number | null;
  readonly offersByCharm: Record<string, number>;
  readonly purchasesByCharm: Record<string, number>;
  readonly triggersByCharm: Record<string, number>;
  readonly purchasesByFamily: Record<string, number>;
  readonly offersByDirection: Record<string, number>;
  readonly purchasesByDirection: Record<string, number>;
  readonly relevanceByCharm: Record<string, number>;
  readonly buildsByDirection: Record<string, number>;
  readonly clearsByDirection: Record<string, number>;
  deadCharms: string[];
  dominantCharms: string[];
}

function buildGroups(state: RunState): Map<BuildDirection, { names: Set<string>; roles: Set<CharmRole> }> {
  const groups = new Map<BuildDirection, { names: Set<string>; roles: Set<CharmRole> }>();
  for (const charm of state.charms) { const definition = CHARM_BY_ID.get(charm.id)!; const group = groups.get(definition.buildDirection) ?? { names: new Set<string>(), roles: new Set<CharmRole>() }; group.names.add(definition.name); for (const role of definition.roles) group.roles.add(role); groups.set(definition.buildDirection, group); }
  return groups;
}

function relevantNow(state: RunState, id: CharmId): boolean {
  const definition = CHARM_BY_ID.get(id)!;
  if (definition.roles.includes('SETTER') || definition.buildDirection === 'PROTECTION' || definition.buildDirection === 'ECONOMY' || definition.buildDirection === 'PARLAY_LINES') return true;
  const selected = state.selections;
  return definition.buildDirection === 'HOME' ? selected.RESULT === 'HOME' : definition.buildDirection === 'DRAW' ? selected.RESULT === 'DRAW' : definition.buildDirection === 'AWAY' ? selected.RESULT === 'AWAY' : definition.buildDirection === 'LOW_GOALS' ? selected.GOALS === 'GOALS_0_1' : definition.buildDirection === 'HIGH_GOALS' ? selected.GOALS === 'GOALS_4_PLUS' : definition.buildDirection === 'LOW_CARDS' ? selected.CARDS === 'CARDS_0_3' : selected.CARDS === 'CARDS_6_PLUS';
}

const send = (state: RunState, command: RunCommand): RunState => transition(state, command).state;
const bump = (record: Record<string, number>, key: string, amount = 1): void => { record[key] = (record[key] ?? 0) + amount; };

function selectTicket(state: RunState, policy: Policy, random: () => number): RunState {
  let next = state;
  const lineTargets = policy === 'PARLAY' ? ['DRAW', 'GOALS_4_PLUS', 'CARDS_6_PLUS'] : null;
  for (const [index, bag] of state.fixture!.bags.entries()) {
    const ranked = [...bag.outcomes].sort((a, b) => policy === 'LOW' ? a.tokens - b.tokens : b.tokens - a.tokens);
    const selected = lineTargets ? bag.outcomes.find((outcome) => outcome.id === lineTargets[index])! : policy === 'MIXED' ? ranked[index]! : policy === 'RANDOM' || policy === 'ACTIVE' || policy === 'FUSION' || policy === 'ECONOMY' ? bag.outcomes[Math.floor(random() * 3)]! : ranked[0]!;
    next = send(next, { type: 'SELECT', reel: bag.id, outcome: selected.id });
  }
  if (strongestCompletedLine(next.selections)) return next;
  return next;
}

export function auditCharmEngine(runs = 600): CharmEngineAudit {
  const audit: CharmEngineAudit = { runs, clears: 0, reconciled: 0, starterOffers: 0, advancedOffers: 0, purchases: 0, activeUses: 0, fusions: 0, parlayLines: 0, phoneOffers: 0, phoneAccepts: 0, maxRack: 3, bankOffers: 0, banks: 0, holds: 0, rerolls: 0, rackExpansions: 0, twoPieceRuns: 0, threePieceRuns: 0, firstSynergyAverageMatchday: null, offersByCharm: {}, purchasesByCharm: {}, triggersByCharm: {}, purchasesByFamily: {}, offersByDirection: {}, purchasesByDirection: {}, relevanceByCharm: {}, buildsByDirection: {}, clearsByDirection: {}, deadCharms: [], dominantCharms: [] };
  const firstSynergies: number[] = [];
  for (let index = 0; index < runs; index += 1) {
    const policy = POLICIES[index % POLICIES.length]!;
    const rng = createRng(deriveSeed(`CHARM-AUDIT-${index}`, 'policy'));
    let state = createRun({ mode: 'RANDOM', seed: `CHARM-AUDIT-${index}` });
    let guard = 0;
    let countedShop = '';
    let firstSynergy = 0;
    while (state.phase !== 'FINAL' && guard++ < 500) {
      if (state.phase === 'SELECT') {
        state = selectTicket(state, policy, () => rng.next());
        for (const charm of state.charms) if (relevantNow(state, charm.id)) bump(audit.relevanceByCharm, charm.id);
        if (strongestCompletedLine(state.selections)) audit.parlayLines += 1;
        const charges = activeCharges(state.charms, { WILD_CARD: state.charmRuntime.wildUses, SPARE_KEY: state.charmRuntime.spareKeyUses, FREEZE_TAG: state.charmRuntime.freezeUses });
        if ((policy === 'ACTIVE' || rng.next() < .12) && charges.WILD_CARD > 0) { state = send(state, { type: 'USE_LUCKY_COIN', reel: 'RESULT' }); audit.activeUses += 1; }
        if ((policy === 'ACTIVE' || rng.next() < .06) && charges.SPARE_KEY > 0) { const selected = state.selections.RESULT!; state = send(state, { type: 'USE_SPARE_KEY', reel: 'RESULT' }); state = send(state, { type: 'SELECT', reel: 'RESULT', outcome: state.fixture!.bags[0].outcomes.some((outcome) => outcome.id === selected) ? selected : state.fixture!.bags[0].outcomes[0].id }); audit.activeUses += 1; }
        if ((policy === 'ACTIVE' || rng.next() < .08) && charges.FREEZE_TAG > 0) { state = send(state, { type: 'ARM_FREEZE_TAG' }); audit.activeUses += 1; }
        state = send(state, { type: 'LOCK_PULL' });
      } else if (state.phase === 'REVEAL') state = send(state, { type: 'REVEAL_NEXT' });
      else if (state.phase === 'BANK_DECISION') { audit.bankOffers += 1; if (policy === 'HIGH' || policy === 'ECONOMY') { audit.banks += 1; state = send(state, { type: 'BANK' }); } else { audit.holds += 1; state = send(state, { type: 'HOLD' }); } }
      else if (state.phase === 'SETTLED') {
        for (const trigger of state.settlement?.triggers ?? []) if (CHARM_BY_ID.has(trigger.charmId as CharmId)) bump(audit.triggersByCharm, trigger.charmId);
        state = send(state, { type: 'CONTINUE' });
      } else if (state.phase === 'MATCHDAY_DECISION') state = send(state, { type: policy === 'ECONOMY' ? 'CLOSE_MATCHDAY' : 'KEEP_PLAYING' });
      else if (state.phase === 'TARGET') state = send(state, { type: 'PAY_TARGET' });
      else if (state.phase === 'SHOP') {
        const shopKey = `${state.matchday}:${state.shopReroll}`;
        if (countedShop !== shopKey) {
          countedShop = shopKey;
          for (const offer of state.shop!.offers) { const definition = CHARM_BY_ID.get(offer.charmId)!; bump(audit.offersByCharm, offer.charmId); bump(audit.offersByDirection, definition.buildDirection); if (definition.pool === 'STARTER') audit.starterOffers += 1; else audit.advancedOffers += 1; }
        }
        if (state.shop!.service.id === 'RACK_EXPANSION' && state.shop!.service.description !== 'SOLD' && state.tickets >= state.shop!.service.price && (policy === 'ECONOMY' || policy === 'FUSION' || rng.next() < .12)) {
          const capacity = state.rackCapacity; state = send(state, { type: 'BUY_SERVICE' }); if (state.rackCapacity > capacity) audit.rackExpansions += 1;
        } else if (state.shop!.fusion && state.tickets >= state.shop!.fusion.ticketPrice && (policy === 'FUSION' || rng.next() < .35)) {
          state = send(state, { type: 'FUSE_CHARMS', recipeId: state.shop!.fusion.id }); audit.fusions += 1;
        } else {
          const offer = state.shop!.offers.filter((candidate) => (state.freeCharmPurchases > 0 ? 0 : candidate.ticketPrice) <= state.tickets).sort((a, b) => {
            const af = CHARM_BY_ID.get(a.charmId)!.family; const bf = CHARM_BY_ID.get(b.charmId)!.family;
            const wanted = policy === 'ECONOMY' ? 'ECONOMY' : policy === 'PARLAY' ? 'PARLAY' : policy === 'ACTIVE' ? 'ACTIVE' : '';
            return Number(bf === wanted) - Number(af === wanted);
          })[0];
          if (offer) {
            const before = state.charms.length;
            state = send(state, { type: 'BUY_CHARM', charmId: offer.charmId, ...(before >= state.rackCapacity && !state.charms.some((charm) => charm.id === offer.charmId) ? { replaceIndex: 0 } : {}) });
            if (state.shop?.offers.every((candidate) => candidate.charmId !== offer.charmId)) { const definition = CHARM_BY_ID.get(offer.charmId)!; audit.purchases += 1; bump(audit.purchasesByCharm, offer.charmId); bump(audit.purchasesByFamily, definition.family); bump(audit.purchasesByDirection, definition.buildDirection); const groups = buildGroups(state); if (!firstSynergy && [...groups.values()].some((group) => group.names.size >= 2 && group.roles.size >= 2)) firstSynergy = state.matchday; }
          } else state = send(state, { type: 'LEAVE_SHOP' });
        }
        if (state.phase === 'SHOP' && state.shopReroll === 0 && rng.next() < .08) { const cash = state.cash; state = send(state, { type: 'REROLL_SHOP' }); if (state.cash < cash) audit.rerolls += 1; }
        if (state.phase === 'SHOP' && (!state.shop!.offers.length || rng.next() < .45)) state = send(state, { type: 'LEAVE_SHOP' });
      } else if (state.phase === 'BOOKIE_CALL') {
        audit.phoneOffers += 1;
        const accept = (policy === 'ACTIVE' && state.bookieCall?.definition.id === 'RECHARGE') || rng.next() < .18;
        if (accept && state.cash >= (state.bookieCall?.definition.cashCost ?? 0)) { audit.phoneAccepts += 1; state = send(state, { type: 'ACCEPT_BOOKIE' }); }
        else state = send(state, { type: 'DECLINE_BOOKIE' });
      }
      audit.maxRack = Math.max(audit.maxRack, state.rackCapacity);
    }
    if (guard >= 500) throw new Error(`Charm audit softlock at ${state.phase}.`);
    audit.clears += state.final?.won ? 1 : 0;
    if (firstSynergy) firstSynergies.push(firstSynergy);
    const finalGroups = buildGroups(state);
    const twoPiece = [...finalGroups.entries()].filter(([, group]) => group.names.size >= 2 && group.roles.size >= 2);
    const threePiece = [...finalGroups.entries()].filter(([, group]) => group.roles.size === 3);
    if (twoPiece.length) audit.twoPieceRuns += 1; if (threePiece.length) audit.threePieceRuns += 1;
    for (const [direction] of twoPiece) { bump(audit.buildsByDirection, direction); if (state.final?.won) bump(audit.clearsByDirection, direction); }
    const cash = state.startingCash + state.ledger.filter((entry) => entry.currency === 'CASH').reduce((sum, entry) => sum + entry.amount, 0);
    const tickets = state.startingTickets + state.ledger.filter((entry) => entry.currency === 'TICKETS').reduce((sum, entry) => sum + entry.amount, 0);
    const reserve = state.ledger.filter((entry) => entry.currency === 'RESERVE').reduce((sum, entry) => sum + entry.amount, 0);
    if (cash === state.cash && tickets === state.tickets && reserve === state.reserve) audit.reconciled += 1;
  }
  audit.deadCharms = CHARM_CATALOG.filter((charm) => !(audit.offersByCharm[charm.id] && audit.triggersByCharm[charm.id])).map((charm) => charm.name);
  audit.dominantCharms = Object.entries(audit.purchasesByCharm).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => CHARM_BY_ID.get(id as CharmId)!.name);
  audit.firstSynergyAverageMatchday = firstSynergies.length ? firstSynergies.reduce((sum, value) => sum + value, 0) / firstSynergies.length : null;
  return audit;
}

if (process.argv[1]?.replaceAll('\\', '/').endsWith('/charmEngineAudit.ts')) console.log(JSON.stringify(auditCharmEngine(Math.min(600, Number(process.argv[2] ?? 600))), null, 2));
