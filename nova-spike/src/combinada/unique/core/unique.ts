import { createRng, deriveSeed, shuffled } from '../../core/rng';
import type { MatchTruth, OutcomeId, ReelBag, ReelId } from '../../core/types';
import { FICTIONAL_CLUBS, type FictionalClub } from '../content/fictionalClubs';
import { generateUniqueBags, UNIQUE_OUTCOME_LABELS } from './marketBands';
import { STAMPS, STAMP_BY_ID, type StampId, type StampInstance, type StampPosition } from './stamps';
import { detectTicketBonus, type TicketBonus } from './ticketBonuses';
export { STAMPS, STAMP_BY_ID, summarizeBuild } from './stamps';
export type { StampDefinition, StampId, StampInstance, StampPosition, StampRarity } from './stamps';
export { detectTicketBonus, ticketBonusProgress, TICKET_BONUSES } from './ticketBonuses';
export type { TicketBonus, TicketBonusId, TicketBonusProgress } from './ticketBonuses';

export const UNIQUE_VERSION = 2;
export const UNIQUE_TARGETS = [7, 9, 11, 18, 28, 42] as const;
export const UNIQUE_PLAY_COST = 5;
export const UNIQUE_STARTING_CASH = 40;
export type UniqueMode = 'SEASON' | 'BUILD_LAB';
export type BuildLabBlueprint = 'HOME_CONTROL' | 'AWAY_HEIST' | 'CHAOS_PRESS';
export interface CrowdShare { readonly outcome: OutcomeId; readonly percent: number }
export interface CrowdMarket { readonly reel: ReelId; readonly shares: readonly CrowdShare[] }
export interface LeagueFixture {
  readonly id: string;
  readonly round: number;
  readonly index: number;
  readonly home: FictionalClub;
  readonly away: FictionalClub;
  readonly baseBags: readonly [ReelBag, ReelBag, ReelBag];
  bags: readonly [ReelBag, ReelBag, ReelBag];
  readonly crowd: readonly [CrowdMarket, CrowdMarket, CrowdMarket];
  readonly contextChanges: readonly string[];
  resolved: boolean;
  playerPlayed: boolean;
  truth: MatchTruth | null;
}
export interface LeagueRound { readonly number: number; fixtures: LeagueFixture[] }
export interface TableRow {
  readonly clubId: string;
  readonly name: string;
  readonly shortName: string;
  played: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  position: number;
  form: ('W' | 'D' | 'L')[];
  pressure: number;
}
export interface TableMovement { readonly clubId: string; readonly name: string; readonly from: number; readonly to: number }
export interface StampOffer { offerId: string; stampId: StampId; price: number }
export interface PrintShopState { offers: StampOffer[]; reroll: number; selectedOfferId: string | null }
export interface UniqueLedgerEntry { readonly id: string; readonly currency: 'CASH' | 'TICKETS'; readonly amount: number; readonly reason: string; readonly matchday: number; readonly play: number }
export interface UniqueHistoryEntry {
  readonly fixtureId: string; readonly homeId: string; readonly awayId: string; readonly matchday: number; readonly play: number;
  readonly selections: Record<ReelId, OutcomeId>; readonly truth: MatchTruth; readonly hits: Record<ReelId, boolean>;
  readonly payout: number; readonly ticketBonus: string | null; readonly lowestCrowdHit: number | null;
}
export interface SeasonStory { readonly won: boolean; readonly title: 'YOUR SEASON'; readonly facts: readonly string[]; readonly seed: string }
export type UniquePhase = 'RUN_SELECT' | 'FIXTURE_CHOICE' | 'SELECT' | 'REVEAL' | 'BANK_DECISION' | 'SETTLED' | 'MATCHDAY_DECISION' | 'HEADLINE' | 'PRINT_SHOP' | 'FINAL';
export type BankStatus = 'PENDING' | 'AVAILABLE' | 'SKIPPED_RESULT' | 'SKIPPED_GOALS';
export interface BankQuote {
  readonly bank: number;
  readonly hit: number;
  readonly miss: number;
  readonly cardsPick: OutcomeId;
  readonly cardsChance: number;
  readonly ticketOnHit: number;
  readonly targetAfterBank: number;
  readonly targetAfterHit: number;
  readonly bonusMultiplier: number | null;
}
export interface UniqueRunState {
  version: number; seed: string; mode: UniqueMode; phase: UniquePhase; clubs: FictionalClub[]; rounds: LeagueRound[]; table: TableRow[];
  matchday: number; play: number; cash: number; tickets: number; target: number; startingCash: number; startingTickets: number;
  fixtureOffers: string[]; activeFixtureId: string | null; activeFixture: LeagueFixture | null; selections: Partial<Record<ReelId, OutcomeId>>;
  activeChanges: string[];
  lockedTruth: MatchTruth | null; revealIndex: number; revealedHits: Partial<Record<ReelId, boolean>>; bankAmount: number; bankStatus: BankStatus; bankQuote: BankQuote | null; settlement: UniqueSettlement | null;
  holdActive: boolean;
  stamps: StampInstance[]; stampRuntime: { goalEchoUsed: boolean; whistleUsed: boolean; safetyUsed: boolean; doublePrintUsed: boolean; earlyCloseUsed: boolean; fanStreak: number };
  shop: PrintShopState | null; headline: string; headlineConsequence: string | null; tableMovement: TableMovement[]; history: UniqueHistoryEntry[]; ledger: UniqueLedgerEntry[]; story: SeasonStory | null;
  lab: { readonly blueprint: BuildLabBlueprint; readonly recordsDisabled: true; readonly buildName: string; readonly steps: readonly string[] } | null;
}
export interface UniqueSettlement {
  readonly hits: Record<ReelId, boolean>;
  readonly values: Record<ReelId, number>;
  readonly payout: number;
  readonly bank: number;
  readonly bankStatus: BankStatus;
  readonly perfect: boolean;
  readonly held: boolean;
  readonly bonus: TicketBonus | null;
  readonly breakdown: readonly string[];
  readonly tickets: number;
  readonly finalScore: { readonly home: number; readonly away: number };
  readonly totalGoals: number;
  readonly totalCards: number;
  readonly explanations: Record<ReelId, string>;
}
export type UniqueCommand =
  | { type: 'CHOOSE_FIXTURE'; fixtureId: string }
  | { type: 'SELECT'; reel: ReelId; outcome: OutcomeId }
  | { type: 'KICK_OFF' } | { type: 'REVEAL_NEXT' } | { type: 'BANK' } | { type: 'LET_IT_PLAY' }
  | { type: 'CONTINUE' } | { type: 'CLOSE_MATCHDAY' } | { type: 'KEEP_PLAYING' } | { type: 'CONTINUE_HEADLINE' }
  | { type: 'SELECT_STAMP_OFFER'; offerId: string } | { type: 'BUY_STAMP'; offerId: string; replacePosition?: StampPosition }
  | { type: 'REROLL_SHOP' } | { type: 'LEAVE_SHOP' } | { type: 'RUN_IT_BACK' };
export interface UniqueEvent { readonly type: string; readonly message: string }

function clone<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T; }
function clamp(value: number, low: number, high: number): number { return Math.max(low, Math.min(high, value)); }
function outcomeLabel(id: OutcomeId): string { return UNIQUE_OUTCOME_LABELS[id]; }
function reelForOutcome(id: OutcomeId): ReelId { return id === 'HOME' || id === 'DRAW' || id === 'AWAY' ? 'RESULT' : id.startsWith('GOALS') ? 'GOALS' : 'CARDS'; }
function stampLevel(stamps: readonly StampInstance[], id: StampId): number { return stamps.find((stamp) => stamp.id === id)?.level ?? 0; }
function addLedger(state: UniqueRunState, currency: 'CASH' | 'TICKETS', amount: number, reason: string): void {
  state.ledger.push({ id: `${state.ledger.length + 1}:${reason}`, currency, amount, reason, matchday: state.matchday, play: state.play });
  if (currency === 'CASH') state.cash += amount; else state.tickets += amount;
}

export function generateSchedule(clubs: readonly FictionalClub[], seed: string): LeagueRound[] {
  if (clubs.length !== 10) throw new RangeError('Unique schedule requires exactly ten clubs.');
  const seeded = shuffled(clubs, createRng(deriveSeed(seed, 'schedule')));
  const rotation = [...seeded];
  const rounds: LeagueRound[] = [];
  for (let round = 0; round < 6; round += 1) {
    const fixtures: LeagueFixture[] = [];
    for (let index = 0; index < 5; index += 1) {
      const first = rotation[index]!;
      const second = rotation[9 - index]!;
      const swap = (round + index) % 2 === 1;
      const home = swap ? second : first;
      const away = swap ? first : second;
      const generated = generateUniqueBags(home, away);
      const baseBags = generated.bags;
      const bare = { id: `md${round + 1}-f${index + 1}-${home.id}-${away.id}`, round: round + 1, index, home, away, baseBags, bags: baseBags, crowd: [] as unknown as readonly [CrowdMarket, CrowdMarket, CrowdMarket], contextChanges: [] as readonly string[], resolved: false, playerPlayed: false, truth: null };
      const crowd = calculateCrowd(bare, seed);
      const publicLines = publicContextLines(bare, crowd);
      const fallback = `RATINGS: HOME CHANCE ${baseBags[0].outcomes[0].tokens}/6 · AWAY ${baseBags[0].outcomes[2].tokens}/6`;
      fixtures.push({ ...bare, crowd, contextChanges: [...generated.changes, ...publicLines, fallback].slice(0, 2) });
    }
    rounds.push({ number: round + 1, fixtures });
    const last = rotation.pop()!;
    rotation.splice(1, 0, last);
  }
  return rounds;
}

function popularity(club: FictionalClub): number { return (club.popularity - 50) / 50; }
function hasClubTrait(club: FictionalClub, code: string): boolean { return club.traits.some((trait) => trait.code === code); }
function normalizePercent(weights: readonly number[]): number[] {
  const sum = weights.reduce((total, value) => total + Math.max(.01, value), 0);
  const raw = weights.map((value) => Math.max(.01, value) / sum * 100);
  const result = raw.map(Math.floor);
  let left = 100 - result.reduce((total, value) => total + value, 0);
  const order = raw.map((value, index) => ({ index, remainder: value - Math.floor(value) })).sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (let index = 0; index < left; index += 1) result[order[index]!.index]! += 1;
  return result;
}

export function calculateCrowd(fixture: Pick<LeagueFixture, 'id' | 'home' | 'away' | 'baseBags'>, seed: string): readonly [CrowdMarket, CrowdMarket, CrowdMarket] {
  const rng = createRng(deriveSeed(seed, `crowd:${fixture.id}`));
  return fixture.baseBags.map((bag) => {
    const weights = bag.outcomes.map((outcome, index) => {
      let weight = outcome.tokens / 6;
      if (bag.id === 'RESULT') {
        if (index === 0) weight *= 1.06 + popularity(fixture.home) * .12;
        if (index === 2) weight *= .96 + popularity(fixture.away) * .1;
        if (index === 0 && (hasClubTrait(fixture.home, 'PUBLIC_FAVORITE') || hasClubTrait(fixture.home, 'OVERBACKED'))) weight *= 1.28;
        if (index === 2 && (hasClubTrait(fixture.away, 'PUBLIC_FAVORITE') || hasClubTrait(fixture.away, 'OVERBACKED'))) weight *= 1.28;
        if (index === 0 && hasClubTrait(fixture.home, 'IGNORED')) weight *= .72;
        if (index === 2 && hasClubTrait(fixture.away, 'IGNORED')) weight *= .72;
      }
      return weight * (.9 + rng.next() * .2);
    });
    const percentages = normalizePercent(weights);
    return { reel: bag.id, shares: bag.outcomes.map((outcome, index) => ({ outcome: outcome.id, percent: percentages[index]! })) };
  }) as unknown as readonly [CrowdMarket, CrowdMarket, CrowdMarket];
}

function publicContextLines(
  fixture: Pick<LeagueFixture, 'home' | 'away' | 'baseBags'>,
  crowd: readonly [CrowdMarket, CrowdMarket, CrowdMarket],
): string[] {
  const result = crowd[0]; const lines: string[] = [];
  const add = (club: FictionalClub, outcome: 'HOME' | 'AWAY'): void => {
    const base = Math.round(fixture.baseBags[0].outcomes.find((item) => item.id === outcome)!.tokens / 6 * 100);
    const value = result.shares.find((share) => share.outcome === outcome)!.percent;
    if (hasClubTrait(club, 'PUBLIC_FAVORITE') || hasClubTrait(club, 'OVERBACKED')) lines.push(`PUBLIC FAVORITE: ${outcome} PUBLIC ${base}% → ${value}% · PAYOUT REDUCED`);
    else if (hasClubTrait(club, 'IGNORED')) lines.push(`PUBLIC IGNORES ${club.name.toUpperCase()}: ${outcome} PUBLIC ${base}% → ${value}% · PAYOUT RISES`);
  };
  add(fixture.home, 'HOME'); add(fixture.away, 'AWAY');
  return lines;
}

export function calculateOutcomeValue(tokens: number, crowdPercent: number, baseValue: number): number {
  const factor = clamp((tokens / 6) / Math.max(crowdPercent / 100, .05), .75, 2);
  return Math.max(1, Math.round(baseValue * factor));
}

function movedBag(bag: ReelBag, target: OutcomeId, amount: number, label: string): ReelBag {
  const outcomes = bag.outcomes.map((outcome) => ({ ...outcome, changes: [...outcome.changes] }));
  for (let step = 0; step < amount; step += 1) {
    const targetIndex = outcomes.findIndex((outcome) => outcome.id === target);
    const sourceIndex = outcomes.map((outcome, index) => ({ index, tokens: outcome.tokens })).filter((item) => item.index !== targetIndex && item.tokens > 1).sort((a, b) => b.tokens - a.tokens || a.index - b.index)[0]?.index;
    if (targetIndex < 0 || sourceIndex === undefined) break;
    outcomes[targetIndex] = { ...outcomes[targetIndex]!, tokens: outcomes[targetIndex]!.tokens + 1, changes: [...outcomes[targetIndex]!.changes, label] };
    outcomes[sourceIndex] = { ...outcomes[sourceIndex]!, tokens: outcomes[sourceIndex]!.tokens - 1 };
  }
  return { ...bag, outcomes: outcomes as unknown as ReelBag['outcomes'] };
}

export function applyStampEffects(bags: readonly [ReelBag, ReelBag, ReelBag], stamps: readonly StampInstance[]): { bags: readonly [ReelBag, ReelBag, ReelBag]; changes: readonly string[] } {
  const next = clone(bags) as [ReelBag, ReelBag, ReelBag];
  const changes: string[] = [];
  const shifts: readonly [StampId, ReelId, OutcomeId][] = [
    ['HOME_INK', 'RESULT', 'HOME'], ['DRAW_INK', 'RESULT', 'DRAW'], ['AWAY_INK', 'RESULT', 'AWAY'],
    ['TIGHT_GAME', 'GOALS', 'GOALS_0_1'], ['OPEN_GAME', 'GOALS', 'GOALS_4_PLUS'],
    ['CALM_REF', 'CARDS', 'CARDS_0_3'], ['LOOSE_REF', 'CARDS', 'CARDS_6_PLUS'],
  ];
  for (const [id, reel, outcome] of shifts) {
    const level = stampLevel(stamps, id);
    if (!level) continue;
    const index = reel === 'RESULT' ? 0 : reel === 'GOALS' ? 1 : 2;
    const before = next[index].outcomes.find((item) => item.id === outcome)!.tokens;
    next[index] = movedBag(next[index], outcome, level, STAMP_BY_ID.get(id)!.name);
    const after = next[index].outcomes.find((item) => item.id === outcome)!.tokens;
    changes.push(`${STAMP_BY_ID.get(id)!.name.toUpperCase()}: ${outcomeLabel(outcome)} CHANCE ${before}/6 → ${after}/6`);
  }
  return { bags: next, changes };
}

function formScore(row: TableRow): number { return row.form.reduce((sum, result) => sum + (result === 'W' ? 1 : result === 'L' ? -1 : 0), 0); }
function applyLeagueContext(bags: readonly [ReelBag, ReelBag, ReelBag], fixture: LeagueFixture, table: readonly TableRow[]): { bags: readonly [ReelBag, ReelBag, ReelBag]; changes: string[] } {
  const next = clone(bags) as [ReelBag, ReelBag, ReelBag]; const changes: string[] = [];
  const home = table.find((row) => row.clubId === fixture.home.id)!; const away = table.find((row) => row.clubId === fixture.away.id)!;
  const edge = formScore(home) - formScore(away);
  if (Math.abs(edge) >= 2) { const target: OutcomeId = edge > 0 ? 'HOME' : 'AWAY'; const before = next[0].outcomes.find((outcome) => outcome.id === target)!.tokens; next[0] = movedBag(next[0], target, 1, 'GOOD FORM'); const after = next[0].outcomes.find((outcome) => outcome.id === target)!.tokens; if (after !== before) changes.push(`GOOD FORM: ${outcomeLabel(target)} CHANCE ${before}/6 → ${after}/6`); }
  const pressure = home.pressure + away.pressure;
  if (pressure >= 3) { const before = next[2].outcomes.find((outcome) => outcome.id === 'CARDS_6_PLUS')!.tokens; next[2] = movedBag(next[2], 'CARDS_6_PLUS', 1, 'UNDER PRESSURE'); const after = next[2].outcomes.find((outcome) => outcome.id === 'CARDS_6_PLUS')!.tokens; if (after !== before) changes.push(`UNDER PRESSURE: 5+ CARDS CHANCE ${before}/6 → ${after}/6`); }
  return { bags: next, changes };
}

export interface StampPreview { readonly heading: 'CHANGES NEXT PLAY'; readonly line: string; readonly worksWith: string | null }
export function previewStampChange(state: UniqueRunState, stampId: StampId): StampPreview {
  const definition = STAMP_BY_ID.get(stampId)!;
  const worksWith = stampId === 'HOME_INK' || stampId === 'TIGHT_GAME' || stampId === 'CALM_REF' || stampId === 'DOUBLE_PRINT'
    ? 'HOME / LOW SCORE / FEW CARDS'
    : stampId === 'AWAY_INK' || stampId === 'GOAL_ECHO' || stampId === 'CROWD_FADE'
      ? 'AWAY / MID SCORE / MID CARDS'
      : stampId === 'DRAW_INK' || stampId === 'OPEN_GAME' || stampId === 'LOOSE_REF' || stampId === 'GOLDEN_WHISTLE'
        ? 'DRAW / HIGH SCORE / MANY CARDS'
        : null;
  if (definition.position === 'SPECIAL' || stampId === 'GOAL_ECHO' || stampId === 'GOLDEN_WHISTLE') return { heading: 'CHANGES NEXT PLAY', line: definition.sentence, worksWith };
  const roundIndex = state.phase === 'PRINT_SHOP' ? Math.min(state.matchday, state.rounds.length - 1) : state.matchday - 1;
  const fixture = state.rounds[roundIndex]!.fixtures.find((candidate) => !candidate.resolved) ?? state.rounds[roundIndex]!.fixtures[0]!;
  const context = applyLeagueContext(fixture.baseBags, fixture, state.table).bags;
  const before = applyStampEffects(context, state.stamps).bags;
  const owned = state.stamps.find((stamp) => stamp.id === stampId);
  const nextStamps = state.stamps.filter((stamp) => STAMP_BY_ID.get(stamp.id)!.position !== definition.position).map((stamp) => ({ ...stamp }));
  nextStamps.push({ id: stampId, level: Math.min(3, (owned?.level ?? 0) + 1) });
  const after = applyStampEffects(context, nextStamps).bags;
  const target = stampId === 'HOME_INK' ? 'HOME' : stampId === 'DRAW_INK' ? 'DRAW' : stampId === 'AWAY_INK' ? 'AWAY'
    : stampId === 'TIGHT_GAME' ? 'GOALS_0_1' : stampId === 'OPEN_GAME' ? 'GOALS_4_PLUS'
      : stampId === 'CALM_REF' ? 'CARDS_0_3' : 'CARDS_6_PLUS';
  const reelIndex = definition.position === 'RESULT' ? 0 : definition.position === 'GOALS' ? 1 : 2;
  const from = before[reelIndex].outcomes.find((outcome) => outcome.id === target)!.tokens;
  const to = after[reelIndex].outcomes.find((outcome) => outcome.id === target)!.tokens;
  return { heading: 'CHANGES NEXT PLAY', line: `${outcomeLabel(target)} CHANCE ${from}/6 → ${to}/6`, worksWith };
}

function drawOutcome(bag: ReelBag, random: ReturnType<typeof createRng>): OutcomeId {
  let index = random.integer(6);
  for (const outcome of bag.outcomes) { if (index < outcome.tokens) return outcome.id; index -= outcome.tokens; }
  return bag.outcomes[2].id;
}
export function planUniqueTruth(fixture: Pick<LeagueFixture, 'id' | 'home' | 'away'>, bags: readonly [ReelBag, ReelBag, ReelBag], seed: string, playIndex: number): MatchTruth {
  const rng = createRng(deriveSeed(seed, `unique-truth:${fixture.id}:${playIndex}`));
  const result = drawOutcome(bags[0], rng) as MatchTruth['result'];
  const goals = drawOutcome(bags[1], rng) as MatchTruth['goals'];
  const cards = drawOutcome(bags[2], rng) as MatchTruth['cards'];
  let totalGoals = goals === 'GOALS_0_1' ? (result === 'DRAW' ? 0 : 1) : goals === 'GOALS_2_3' ? (result === 'DRAW' ? 2 : 2 + rng.integer(2)) : result === 'DRAW' ? 4 + rng.integer(2) * 2 : 4 + rng.integer(4);
  if (result === 'DRAW' && totalGoals % 2) totalGoals -= 1;
  let homeGoals = 0; let awayGoals = 0;
  if (result === 'DRAW') homeGoals = awayGoals = totalGoals / 2;
  else { const loser = rng.integer(Math.max(1, Math.floor((totalGoals - 1) / 2) + 1)); const winner = totalGoals - loser; [homeGoals, awayGoals] = result === 'HOME' ? [winner, loser] : [loser, winner]; }
  const totalCards = cards === 'CARDS_0_3' ? rng.integer(3) : cards === 'CARDS_4_5' ? 3 + rng.integer(2) : 5 + rng.integer(4);
  const homeWeight = 101 - fixture.home.discipline; const awayWeight = 101 - fixture.away.discipline;
  const homeCards = clamp(Math.round(totalCards * homeWeight / (homeWeight + awayWeight) + (rng.next() - .5) * 2), 0, totalCards);
  return { result, goals, cards, homeGoals, awayGoals, homeCards, awayCards: totalCards - homeCards };
}

function createTable(clubs: readonly FictionalClub[]): TableRow[] { return clubs.map((club, index) => ({ clubId: club.id, name: club.name, shortName: club.shortName, played: 0, points: 0, goalsFor: 0, goalsAgainst: 0, goalDifference: 0, position: index + 1, form: [], pressure: 0 })); }
function sortTable(table: TableRow[]): void {
  table.sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference || b.goalsFor - a.goalsFor || a.name.localeCompare(b.name));
  table.forEach((row, index) => { row.position = index + 1; row.pressure = clamp(row.position <= 2 || row.position >= 9 ? 2 : row.position <= 4 || row.position >= 7 ? 1 : 0, 0, 2); });
}
function applyResult(table: TableRow[], fixture: LeagueFixture, truth: MatchTruth): void {
  const home = table.find((row) => row.clubId === fixture.home.id)!; const away = table.find((row) => row.clubId === fixture.away.id)!;
  home.played += 1; away.played += 1; home.goalsFor += truth.homeGoals; home.goalsAgainst += truth.awayGoals; away.goalsFor += truth.awayGoals; away.goalsAgainst += truth.homeGoals;
  home.goalDifference = home.goalsFor - home.goalsAgainst; away.goalDifference = away.goalsFor - away.goalsAgainst;
  const homeForm: 'W' | 'D' | 'L' = truth.homeGoals > truth.awayGoals ? 'W' : truth.homeGoals < truth.awayGoals ? 'L' : 'D'; const awayForm: 'W' | 'D' | 'L' = homeForm === 'W' ? 'L' : homeForm === 'L' ? 'W' : 'D';
  home.form = [...home.form, homeForm].slice(-3); away.form = [...away.form, awayForm].slice(-3);
  if (homeForm === 'W') home.points += 3; else if (homeForm === 'L') away.points += 3; else { home.points += 1; away.points += 1; }
}
const LAB_STAMP_PATHS: Record<BuildLabBlueprint, readonly StampId[]> = {
  HOME_CONTROL: ['HOME_INK', 'TIGHT_GAME', 'CALM_REF', 'DOUBLE_PRINT'],
  AWAY_HEIST: ['AWAY_INK', 'GOAL_ECHO', 'CALM_REF', 'CROWD_FADE'],
  CHAOS_PRESS: ['DRAW_INK', 'OPEN_GAME', 'LOOSE_REF', 'DOUBLE_PRINT'],
};
function labStamps(blueprint: BuildLabBlueprint): StampInstance[] { return [{ id: LAB_STAMP_PATHS[blueprint][0]!, level: 1 }]; }
function labTruth(blueprint: BuildLabBlueprint, fixture: LeagueFixture): MatchTruth {
  if (blueprint === 'HOME_CONTROL') return { result: 'HOME', goals: 'GOALS_0_1', cards: 'CARDS_0_3', homeGoals: 1, awayGoals: 0, homeCards: 1, awayCards: 1 };
  if (blueprint === 'AWAY_HEIST') return { result: 'AWAY', goals: 'GOALS_2_3', cards: 'CARDS_4_5', homeGoals: 1, awayGoals: 2, homeCards: 2, awayCards: 2 };
  const homeCards = fixture.home.discipline <= fixture.away.discipline ? 4 : 3;
  return { result: 'DRAW', goals: 'GOALS_4_PLUS', cards: 'CARDS_6_PLUS', homeGoals: 2, awayGoals: 2, homeCards, awayCards: 7 - homeCards };
}
export function generateStampOffers(seed: string, matchday: number, reroll: number, stamps: readonly StampInstance[], mode: UniqueMode, blueprint?: BuildLabBlueprint): StampOffer[] {
  const rng = createRng(deriveSeed(seed, `stamp-shop:${matchday}:${reroll}`));
  const scripted: Partial<Record<BuildLabBlueprint, StampId[]>> = { HOME_CONTROL: ['HOME_INK', 'TIGHT_GAME', 'CALM_REF', 'DOUBLE_PRINT', 'GOAL_ECHO'], AWAY_HEIST: ['AWAY_INK', 'GOAL_ECHO', 'CALM_REF', 'CROWD_FADE', 'SAFETY_STAMP'], CHAOS_PRESS: ['DRAW_INK', 'OPEN_GAME', 'LOOSE_REF', 'DOUBLE_PRINT', 'GOLDEN_WHISTLE'] };
  const coherent: readonly (readonly StampId[])[] = [
    ['HOME_INK', 'TIGHT_GAME', 'CALM_REF', 'REFUND_STAMP'],
    ['AWAY_INK', 'GOAL_ECHO', 'CALM_REF', 'CROWD_FADE'],
    ['DRAW_INK', 'OPEN_GAME', 'LOOSE_REF', 'DOUBLE_PRINT'],
  ];
  let pool: readonly StampId[];
  if (mode === 'BUILD_LAB' && blueprint) pool = scripted[blueprint]!;
  else {
    const scored = coherent.map((path, index) => ({ path, index, owned: path.filter((id) => stamps.some((stamp) => stamp.id === id)).length }));
    const bestOwned = Math.max(...scored.map((entry) => entry.owned));
    const path = bestOwned > 0 ? scored.filter((entry) => entry.owned === bestOwned).sort((a, b) => a.index - b.index)[0]!.path : coherent[rng.integer(coherent.length)]!;
    const outside = shuffled(STAMPS, rng).map((stamp) => stamp.id).filter((id) => !path.includes(id));
    pool = [...path, outside[0]!, ...outside.slice(1)];
  }
  const unique = [...new Set(pool)].slice(0, 5);
  return unique.map((id, index) => { const definition = STAMP_BY_ID.get(id)!; const owned = stamps.find((stamp) => stamp.id === id); return { offerId: `md${matchday}-r${reroll}-${index}-${id}`, stampId: id, price: definition.basePrice + (owned?.level ?? 0) }; });
}
function offerFixtures(state: UniqueRunState): string[] {
  const available = state.rounds[state.matchday - 1]!.fixtures.filter((fixture) => !fixture.playerPlayed && !fixture.resolved).map((fixture) => fixture.id);
  return shuffled(available, createRng(deriveSeed(state.seed, `offers:${state.matchday}:${state.play}`))).slice(0, 3);
}
function getRoundFixture(state: UniqueRunState, id: string): LeagueFixture | undefined { return state.rounds[state.matchday - 1]?.fixtures.find((fixture) => fixture.id === id); }

export function createUniqueRun(input: { seed: string; mode: UniqueMode; blueprint?: BuildLabBlueprint }): UniqueRunState {
  const selectionRng = createRng(deriveSeed(input.seed, 'league-clubs'));
  const clubs = shuffled(FICTIONAL_CLUBS, selectionRng).slice(0, 10);
  const rounds = generateSchedule(clubs, input.seed);
  const blueprint = input.mode === 'BUILD_LAB' ? input.blueprint ?? 'HOME_CONTROL' : undefined;
  const state: UniqueRunState = {
    version: UNIQUE_VERSION, seed: input.seed, mode: input.mode, phase: 'FIXTURE_CHOICE', clubs, rounds, table: createTable(clubs), matchday: 1, play: 1,
    cash: input.mode === 'BUILD_LAB' ? 250 : UNIQUE_STARTING_CASH, tickets: input.mode === 'BUILD_LAB' ? 30 : 0, target: UNIQUE_TARGETS[0], startingCash: input.mode === 'BUILD_LAB' ? 250 : UNIQUE_STARTING_CASH, startingTickets: input.mode === 'BUILD_LAB' ? 30 : 0,
    fixtureOffers: [], activeFixtureId: null, activeFixture: null, selections: {}, activeChanges: [], lockedTruth: null, revealIndex: 0, revealedHits: {}, bankAmount: 0, bankStatus: 'PENDING', bankQuote: null, settlement: null, holdActive: false,
    stamps: blueprint ? labStamps(blueprint) : [], stampRuntime: { goalEchoUsed: false, whistleUsed: false, safetyUsed: false, doublePrintUsed: false, earlyCloseUsed: false, fanStreak: 0 },
    shop: null, headline: '', headlineConsequence: null, tableMovement: [], history: [], ledger: [], story: null,
    lab: blueprint ? {
      blueprint,
      recordsDisabled: true,
      buildName: blueprint === 'HOME_CONTROL' ? 'HOME / LOW SCORE / FEW CARDS' : blueprint === 'AWAY_HEIST' ? 'AWAY / MID SCORE / MID CARDS' : 'DRAW / HIGH SCORE / MANY CARDS',
      steps: ['FIRST STAMP', 'TICKET TAKES SHAPE', 'PERFECT BONUS READY', 'BROKEN TICKET'],
    } : null,
  };
  state.fixtureOffers = offerFixtures(state);
  return state;
}

function currentValues(state: UniqueRunState): Record<ReelId, number> {
  const fixture = state.activeFixture!;
  const values = {} as Record<ReelId, number>;
  for (const bag of fixture.bags) {
    const selected = state.selections[bag.id]!;
    const outcome = bag.outcomes.find((candidate) => candidate.id === selected)!;
    const crowd = fixture.crowd.find((market) => market.reel === bag.id)!.shares.find((share) => share.outcome === selected)!.percent;
    values[bag.id] = calculateOutcomeValue(outcome.tokens, crowd, outcome.value);
  }
  return values;
}
function truthOutcome(truth: MatchTruth, reel: ReelId): OutcomeId { return reel === 'RESULT' ? truth.result : reel === 'GOALS' ? truth.goals : truth.cards; }
function hitRecord(state: UniqueRunState): Record<ReelId, boolean> { return { RESULT: state.selections.RESULT === state.lockedTruth!.result, GOALS: state.selections.GOALS === state.lockedTruth!.goals, CARDS: state.selections.CARDS === state.lockedTruth!.cards }; }
function settle(state: UniqueRunState, held: boolean, banked = false): void {
  const hits = hitRecord(state); const values = currentValues(state); const bonus = detectTicketBonus(state.selections); const bank = state.bankAmount || values.RESULT + values.GOALS;
  let payout = 0; const breakdown: string[] = []; let ticketGain = 0;
  if (banked) { payout = bank; breakdown.push(`BANK ${bank}`); }
  else if (held) {
    if (hits.CARDS) {
      const base = values.RESULT + values.GOALS + values.CARDS; payout = base * 3; breakdown.push(`VALUES ${base}`, 'PERFECT TICKET ×3');
      if (bonus) { payout = Math.round(payout * bonus.multiplierBps / 10_000); breakdown.push(`PERFECT BONUS ×${bonus.multiplierBps / 10_000}`); const doubleLevel = stampLevel(state.stamps, 'DOUBLE_PRINT'); if (doubleLevel && !state.stampRuntime.doublePrintUsed) { payout *= 1 + doubleLevel; state.stampRuntime.doublePrintUsed = true; breakdown.push(`DOUBLE BONUS ×${1 + doubleLevel}`); } }
      const installedLabPieces = state.lab ? LAB_STAMP_PATHS[state.lab.blueprint].filter((id) => stampLevel(state.stamps, id) > 0).length : 0;
      if (state.mode === 'BUILD_LAB' && installedLabPieces >= 2 && state.matchday >= 2) {
        const labMultiplier = installedLabPieces >= 4 && state.matchday >= 4 ? 4 : installedLabPieces >= 3 && state.matchday >= 3 ? 3 : 2;
        payout *= labMultiplier;
        breakdown.push(`${labMultiplier === 4 ? 'BROKEN TICKET' : labMultiplier === 3 ? 'PERFECT BONUS READY' : 'TICKET TAKES SHAPE'} ×${labMultiplier}`);
      }
      ticketGain += bonus ? 2 : 1;
    } else if (stampLevel(state.stamps, 'SAFETY_STAMP') && !state.stampRuntime.safetyUsed) { payout = Math.floor(bank * Math.min(1, .25 + stampLevel(state.stamps, 'SAFETY_STAMP') * .25)); state.stampRuntime.safetyUsed = true; breakdown.push(`SAFETY NET +${payout}`); }
  } else { payout = (hits.RESULT ? values.RESULT : 0) + (hits.GOALS ? values.GOALS : 0) + (hits.CARDS ? values.CARDS : 0); breakdown.push(`HIT VALUES ${payout}`); }
  const hitCount = Object.values(hits).filter(Boolean).length;
  if (stampLevel(state.stamps, 'REFUND_STAMP') && hitCount >= 2) { const refund = UNIQUE_PLAY_COST * stampLevel(state.stamps, 'REFUND_STAMP'); payout += refund; breakdown.push(`REFUND +${refund}`); }
  if (hits.GOALS && stampLevel(state.stamps, 'GOAL_ECHO') && !state.stampRuntime.goalEchoUsed) { const echo = values.GOALS * stampLevel(state.stamps, 'GOAL_ECHO'); payout += echo; state.stampRuntime.goalEchoUsed = true; breakdown.push(`GOAL REPLAY +${echo}`); }
  if (hits.CARDS && state.selections.CARDS === 'CARDS_6_PLUS' && stampLevel(state.stamps, 'GOLDEN_WHISTLE') && !state.stampRuntime.whistleUsed) { const whistle = values.GOALS * stampLevel(state.stamps, 'GOLDEN_WHISTLE'); payout += whistle; state.stampRuntime.whistleUsed = true; breakdown.push(`CARD BONUS +${whistle}`); }
  for (const reel of ['RESULT', 'GOALS', 'CARDS'] as const) if (hits[reel]) { const bag = state.activeFixture!.bags.find((candidate) => candidate.id === reel)!; const choice = bag.outcomes.find((candidate) => candidate.id === state.selections[reel])!; const crowd = state.activeFixture!.crowd.find((market) => market.reel === reel)!.shares.find((share) => share.outcome === choice.id)!.percent; if (choice.tokens === 1) ticketGain = Math.max(ticketGain, 1); if (stampLevel(state.stamps, 'CROWD_FADE') && choice.tokens / 6 * 100 - crowd >= 15) { payout += 4 * stampLevel(state.stamps, 'CROWD_FADE'); breakdown.push('AGAINST THE PUBLIC +4'); } }
  const fanLevel = stampLevel(state.stamps, 'FAN_FAVORITE');
  if (fanLevel) {
    const supportedHits = (['RESULT', 'GOALS', 'CARDS'] as const).filter((reel) => hits[reel] && state.activeFixture!.crowd.find((market) => market.reel === reel)!.shares.find((share) => share.outcome === state.selections[reel])!.percent >= 65).length;
    if (hitCount === 3 && supportedHits > 0) { state.stampRuntime.fanStreak += supportedHits; const fanCash = supportedHits * fanLevel * 2; payout += fanCash; breakdown.push(`POPULAR PICK +${fanCash}`); } else if (hitCount < 3) state.stampRuntime.fanStreak = 0;
  }
  addLedger(state, 'CASH', payout, banked ? 'BANK_PAYOUT' : held && hits.CARDS ? 'PERFECT_TICKET' : 'PLAY_PAYOUT');
  if (ticketGain) addLedger(state, 'TICKETS', ticketGain, 'PLAY_TICKETS');
  const truth = state.lockedTruth!;
  const totalGoals = truth.homeGoals + truth.awayGoals;
  const totalCards = truth.homeCards + truth.awayCards;
  const resultFact = truth.result === 'DRAW' ? 'DRAW' : truth.result === 'HOME' ? 'HOME WIN' : 'AWAY WIN';
  const explanations: Record<ReelId, string> = {
    RESULT: `${hits.RESULT ? 'HIT' : 'MISS'} — MATCH ENDED ${resultFact}`,
    GOALS: `${hits.GOALS ? 'HIT' : 'MISS'} — ${totalGoals} ${totalGoals === 1 ? 'GOAL' : 'GOALS'}`,
    CARDS: `${hits.CARDS ? 'HIT' : 'MISS'} — ${totalCards} ${totalCards === 1 ? 'CARD' : 'CARDS'}`,
  };
  state.settlement = {
    hits, values, payout, bank, bankStatus: state.bankStatus, perfect: held && hits.CARDS, held, bonus, breakdown, tickets: ticketGain,
    finalScore: { home: truth.homeGoals, away: truth.awayGoals }, totalGoals, totalCards, explanations,
  };
  state.phase = 'SETTLED';
  const crowdHits = (['RESULT', 'GOALS', 'CARDS'] as const).filter((reel) => hits[reel]).map((reel) => state.activeFixture!.crowd.find((market) => market.reel === reel)!.shares.find((share) => share.outcome === state.selections[reel])!.percent);
  state.history.push({ fixtureId: state.activeFixture!.id, homeId: state.activeFixture!.home.id, awayId: state.activeFixture!.away.id, matchday: state.matchday, play: state.play, selections: state.selections as Record<ReelId, OutcomeId>, truth: state.lockedTruth!, hits, payout, ticketBonus: bonus?.name ?? null, lowestCrowdHit: crowdHits.length ? Math.min(...crowdHits) : null });
  state.activeFixture!.truth = state.lockedTruth; state.activeFixture!.playerPlayed = true;
}

function calculateBankQuote(state: UniqueRunState): BankQuote {
  const cardsPick = state.selections.CARDS!;
  const cardsBag = state.activeFixture!.bags.find((bag) => bag.id === 'CARDS')!;
  const cardsChance = cardsBag.outcomes.find((outcome) => outcome.id === cardsPick)!.tokens;
  const simulate = (hit: boolean): UniqueSettlement => {
    const copy = clone(state);
    const miss = (['CARDS_0_3', 'CARDS_4_5', 'CARDS_6_PLUS'] as const).find((outcome) => outcome !== cardsPick)!;
    copy.lockedTruth = { ...copy.lockedTruth!, cards: hit ? cardsPick as MatchTruth['cards'] : miss };
    settle(copy, true);
    return copy.settlement!;
  };
  const hit = simulate(true); const miss = simulate(false); const bonus = detectTicketBonus(state.selections);
  return {
    bank: state.bankAmount,
    hit: hit.payout,
    miss: miss.payout,
    cardsPick,
    cardsChance,
    ticketOnHit: hit.tickets,
    targetAfterBank: state.cash + state.bankAmount - state.target,
    targetAfterHit: state.cash + hit.payout - state.target,
    bonusMultiplier: bonus ? bonus.multiplierBps / 10_000 : null,
  };
}

function headlineFor(state: UniqueRunState): string {
  const rng = createRng(deriveSeed(state.seed, `headline:${state.matchday}`)); const top = state.table[0]!; const bottom = state.table[state.table.length - 1]!;
  const options = [`${top.name.toUpperCase()} GOES TOP`, `${bottom.name.toUpperCase()} DROPS TO TENTH`, `${top.name.toUpperCase()} LEADS THE LEAGUE`, `${bottom.name.toUpperCase()} FEELS THE PRESSURE`];
  return options[rng.integer(options.length)]!;
}
function resolveRoundAndClose(state: UniqueRunState): void {
  const previous = new Map(state.table.map((row) => [row.clubId, row.position]));
  const round = state.rounds[state.matchday - 1]!;
  for (const fixture of round.fixtures) {
    if (!fixture.resolved) { const truth = fixture.truth ?? planUniqueTruth(fixture, fixture.baseBags, deriveSeed(state.seed, 'auto-truth'), fixture.index + state.matchday * 10); fixture.truth = truth; applyResult(state.table, fixture, truth); fixture.resolved = true; }
  }
  sortTable(state.table);
  state.tableMovement = state.table.flatMap((row) => previous.get(row.clubId) !== row.position ? [{ clubId: row.clubId, name: row.name, from: previous.get(row.clubId)!, to: row.position }] : []);
  state.headline = headlineFor(state);
  const headlineClub = state.clubs.find((club) => state.headline.includes(club.name.toUpperCase()));
  const nextRound = state.rounds[state.matchday];
  const nextFixture = headlineClub ? nextRound?.fixtures.find((fixture) => fixture.home.id === headlineClub.id || fixture.away.id === headlineClub.id) : undefined;
  state.headlineConsequence = nextFixture ? applyLeagueContext(nextFixture.baseBags, nextFixture, state.table).changes[0] ?? null : null;
}
function finishMatchday(state: UniqueRunState): void {
  const unused = Math.max(0, 3 - state.play); if (unused) { let reward = unused; if (stampLevel(state.stamps, 'EARLY_CLOSE') && !state.stampRuntime.earlyCloseUsed) { reward += 1; state.stampRuntime.earlyCloseUsed = true; } addLedger(state, 'TICKETS', reward, 'UNUSED_PLAYS'); }
  if (state.cash < state.target) { finishRun(state, false, 'NOT ENOUGH CASH FOR THE MATCHDAY TARGET'); return; }
  addLedger(state, 'CASH', -state.target, 'TARGET_PAYMENT'); addLedger(state, 'TICKETS', 2, 'MATCHDAY_CLEAR'); resolveRoundAndClose(state); state.phase = 'HEADLINE';
}
function finishRun(state: UniqueRunState, won: boolean, reason?: string): void {
  sortTable(state.table); const champion = state.table[0]?.name ?? 'NO CHAMPION';
  const fixtureLosses = new Map<string, number>(); for (const item of state.history) if (Object.values(item.hits).some((hit) => !hit)) fixtureLosses.set(item.awayId, (fixtureLosses.get(item.awayId) ?? 0) + 1);
  const nemesisId = [...fixtureLosses.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]; const nemesis = state.clubs.find((club) => club.id === nemesisId)?.name;
  let bestRead: { percent: number; label: string } | null = null;
  for (const entry of state.history) {
    const fixture = state.rounds.flatMap((round) => round.fixtures).find((candidate) => candidate.id === entry.fixtureId);
    if (!fixture) continue;
    for (const reel of ['RESULT', 'GOALS', 'CARDS'] as const) {
      if (!entry.hits[reel]) continue;
      const choice = entry.selections[reel];
      const percent = fixture.crowd.find((market) => market.reel === reel)!.shares.find((share) => share.outcome === choice)!.percent;
      const club = choice === 'HOME' ? fixture.home.name : choice === 'AWAY' ? fixture.away.name : null;
      const label = club ? `${club.toUpperCase()} ${outcomeLabel(choice)}` : outcomeLabel(choice);
      if (!bestRead || percent < bestRead.percent) bestRead = { percent, label };
    }
  }
  const best = Math.max(0, ...state.history.map((item) => item.payout));
  const counts = new Map<string, number>(); for (const entry of state.history) for (const choice of Object.values(entry.selections)) counts.set(choice, (counts.get(choice) ?? 0) + 1); const used = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const defining = state.stamps[0] ? STAMP_BY_ID.get(state.stamps[0].id)!.name : 'NO STAMP'; const facts = [`${champion.toUpperCase()} WON THE LEAGUE`];
  if (nemesis) facts.push(`${nemesis.toUpperCase()} HURT YOUR TICKETS MOST`); if (bestRead) facts.push(`YOUR BEST READ WAS ${bestRead.label} AT ${bestRead.percent}% PUBLIC`); if (used) facts.push(`${outcomeLabel(used as OutcomeId)} WAS YOUR MOST-USED PICK`); facts.push(`YOUR LARGEST PAYOUT WAS ${best} CASH`, `${defining.toUpperCase()} DEFINED THE RUN`, won ? `YOU SURVIVED WITH ${state.cash} CASH` : reason ?? 'THE RUN ENDED');
  state.story = { won, title: 'YOUR SEASON', facts: facts.slice(0, 5), seed: state.seed }; state.phase = 'FINAL';
}
function beginNextMatchday(state: UniqueRunState): void {
  state.matchday += 1; state.play = 1; state.target = UNIQUE_TARGETS[state.matchday - 1]!; state.selections = {}; state.activeChanges = []; state.activeFixture = null; state.activeFixtureId = null; state.lockedTruth = null; state.settlement = null; state.revealIndex = 0; state.revealedHits = {}; state.bankStatus = 'PENDING'; state.bankQuote = null; state.holdActive = false;
  state.stampRuntime = { goalEchoUsed: false, whistleUsed: false, safetyUsed: false, doublePrintUsed: false, earlyCloseUsed: false, fanStreak: state.stampRuntime.fanStreak };
  if (state.cash < UNIQUE_PLAY_COST) finishRun(state, false, 'NOT ENOUGH CASH FOR THE NEXT PLAY');
  else { state.fixtureOffers = offerFixtures(state); state.phase = 'FIXTURE_CHOICE'; }
}

export function transitionUnique(source: UniqueRunState, command: UniqueCommand): { state: UniqueRunState; events: UniqueEvent[] } {
  const state = clone(source); const events: UniqueEvent[] = [];
  if (command.type === 'CHOOSE_FIXTURE' && state.phase === 'FIXTURE_CHOICE' && state.fixtureOffers.includes(command.fixtureId)) {
    const fixture = getRoundFixture(state, command.fixtureId); if (!fixture) return { state, events };
    const context = applyLeagueContext(fixture.baseBags, fixture, state.table); const applied = applyStampEffects(context.bags, state.stamps); const activeChanges = [...context.changes, ...applied.changes]; fixture.bags = applied.bags; state.activeFixtureId = fixture.id; state.activeFixture = fixture; state.lockedTruth = state.lab ? labTruth(state.lab.blueprint, fixture) : planUniqueTruth(fixture, fixture.bags, state.seed, state.history.length); state.selections = {}; state.activeChanges = activeChanges; state.bankStatus = 'PENDING'; state.bankQuote = null; state.holdActive = false; state.phase = 'SELECT'; events.push({ type: 'FIXTURE_SELECTED', message: `${fixture.home.name} versus ${fixture.away.name}` }, ...activeChanges.map((message) => ({ type: 'STAMP_APPLIED', message })));
  } else if (command.type === 'SELECT' && state.phase === 'SELECT' && state.activeFixture) {
    const bag = state.activeFixture.bags.find((candidate) => candidate.id === command.reel); if (bag?.outcomes.some((outcome) => outcome.id === command.outcome)) state.selections[command.reel] = command.outcome;
  } else if (command.type === 'KICK_OFF' && state.phase === 'SELECT' && state.activeFixture && state.lockedTruth && ['RESULT', 'GOALS', 'CARDS'].every((reel) => state.selections[reel as ReelId])) {
    if (state.cash < UNIQUE_PLAY_COST) finishRun(state, false, 'NOT ENOUGH CASH FOR THE NEXT PLAY'); else { addLedger(state, 'CASH', -UNIQUE_PLAY_COST, 'PLAY_COST'); state.phase = 'REVEAL'; state.revealIndex = 0; state.revealedHits = {}; state.bankStatus = 'PENDING'; state.bankQuote = null; events.push({ type: 'KICK_OFF', message: 'Ticket locked.' }); }
  } else if (command.type === 'REVEAL_NEXT' && state.phase === 'REVEAL') {
    const reel = (['RESULT', 'GOALS', 'CARDS'] as const)[state.revealIndex]; if (!reel) return { state, events }; const hit = state.selections[reel] === truthOutcome(state.lockedTruth!, reel); state.revealedHits[reel] = hit; state.revealIndex += 1; events.push({ type: 'PREDICTION_REVEALED', message: `${reel} ${hit ? 'HIT' : 'MISS'}` });
    if (reel === 'RESULT' && !hit) state.bankStatus = 'SKIPPED_RESULT';
    if (reel === 'GOALS' && !hit && state.bankStatus === 'PENDING') state.bankStatus = 'SKIPPED_GOALS';
    if (state.revealIndex === 2 && state.revealedHits.RESULT && state.revealedHits.GOALS) { const values = currentValues(state); state.bankAmount = values.RESULT + values.GOALS; state.bankStatus = 'AVAILABLE'; state.bankQuote = calculateBankQuote(state); state.phase = 'BANK_DECISION'; }
    else if (state.revealIndex >= 3) settle(state, state.holdActive);
  } else if (command.type === 'BANK' && state.phase === 'BANK_DECISION') settle(state, false, true);
  else if (command.type === 'LET_IT_PLAY' && state.phase === 'BANK_DECISION') { state.holdActive = true; state.phase = 'REVEAL'; }
  else if (command.type === 'CONTINUE' && state.phase === 'SETTLED') {
    const roundFixture = getRoundFixture(state, state.activeFixtureId!);
    if (roundFixture && !roundFixture.resolved) {
      roundFixture.resolved = true;
      roundFixture.playerPlayed = true;
      roundFixture.truth = state.lockedTruth;
      applyResult(state.table, roundFixture, state.lockedTruth!);
      sortTable(state.table);
    }
    if (state.cash >= state.target && state.play < 3) state.phase = 'MATCHDAY_DECISION';
    else if (state.play >= 3) finishMatchday(state);
    else if (state.cash < UNIQUE_PLAY_COST) finishRun(state, false, 'NOT ENOUGH CASH FOR THE NEXT PLAY');
    else { state.play += 1; state.activeFixture = null; state.activeFixtureId = null; state.selections = {}; state.activeChanges = []; state.lockedTruth = null; state.settlement = null; state.bankStatus = 'PENDING'; state.bankQuote = null; state.fixtureOffers = offerFixtures(state); state.phase = 'FIXTURE_CHOICE'; }
  } else if (command.type === 'CLOSE_MATCHDAY' && state.phase === 'MATCHDAY_DECISION') finishMatchday(state);
  else if (command.type === 'KEEP_PLAYING' && state.phase === 'MATCHDAY_DECISION') { if (state.cash < UNIQUE_PLAY_COST) finishRun(state, false, 'NOT ENOUGH CASH FOR THE NEXT PLAY'); else { state.play += 1; state.activeFixture = null; state.activeFixtureId = null; state.selections = {}; state.activeChanges = []; state.lockedTruth = null; state.settlement = null; state.bankStatus = 'PENDING'; state.bankQuote = null; state.fixtureOffers = offerFixtures(state); state.phase = 'FIXTURE_CHOICE'; } }
  else if (command.type === 'CONTINUE_HEADLINE' && state.phase === 'HEADLINE') {
    if (state.matchday >= 6) finishRun(state, true); else { state.shop = { offers: generateStampOffers(state.seed, state.matchday, 0, state.stamps, state.mode, state.lab?.blueprint), reroll: 0, selectedOfferId: null }; state.phase = 'PRINT_SHOP'; }
  } else if (command.type === 'SELECT_STAMP_OFFER' && state.phase === 'PRINT_SHOP' && state.shop?.offers.some((offer) => offer.offerId === command.offerId)) state.shop.selectedOfferId = command.offerId;
  else if (command.type === 'BUY_STAMP' && state.phase === 'PRINT_SHOP' && state.shop) {
    const offer = state.shop.offers.find((candidate) => candidate.offerId === command.offerId); if (!offer || state.tickets < offer.price) return { state, events }; const definition = STAMP_BY_ID.get(offer.stampId)!; const existing = state.stamps.find((stamp) => stamp.id === offer.stampId); const occupied = state.stamps.find((stamp) => STAMP_BY_ID.get(stamp.id)!.position === definition.position);
    if (existing) existing.level = Math.min(3, existing.level + 1); else { if (occupied) { if (command.replacePosition !== definition.position) return { state, events }; state.stamps.splice(state.stamps.indexOf(occupied), 1); } state.stamps.push({ id: offer.stampId, level: 1 }); }
    addLedger(state, 'TICKETS', -offer.price, existing ? 'STAMP_UPGRADE' : occupied ? 'STAMP_REPLACE' : 'STAMP_BUY');
    events.push({ type: existing ? 'STAMP_UPGRADED' : 'STAMP_PRESSED', message: `${existing ? 'STAMP UPGRADED' : 'STAMP PRESSED'} · ${definition.name.toUpperCase()} — ${definition.sentence.toUpperCase()}` });
    state.shop.offers = state.shop.offers.filter((candidate) => candidate.offerId !== offer.offerId); state.shop.selectedOfferId = null;
  } else if (command.type === 'REROLL_SHOP' && state.phase === 'PRINT_SHOP' && state.shop) { const cost = 3 + state.shop.reroll * 2; if (state.cash >= cost) { addLedger(state, 'CASH', -cost, 'SHOP_REROLL'); state.shop.reroll += 1; state.shop.offers = generateStampOffers(state.seed, state.matchday, state.shop.reroll, state.stamps, state.mode, state.lab?.blueprint); state.shop.selectedOfferId = null; } }
  else if (command.type === 'LEAVE_SHOP' && state.phase === 'PRINT_SHOP') { state.shop = null; beginNextMatchday(state); }
  else if (command.type === 'RUN_IT_BACK' && state.phase === 'FINAL') return { state: createUniqueRun({ seed: state.seed, mode: state.mode, ...(state.lab ? { blueprint: state.lab.blueprint } : {}) }), events: [{ type: 'RUN_REPLAYED', message: 'Same seed restarted.' }] };
  return { state, events };
}

export function serializeUniqueRun(state: UniqueRunState): string { return JSON.stringify(state); }
export function deserializeUniqueRun(value: string): UniqueRunState { const parsed = JSON.parse(value) as UniqueRunState; if (parsed.version !== UNIQUE_VERSION) throw new Error('Unsupported Unique state version.'); return parsed; }
export function reconcileUniqueLedger(state: UniqueRunState): boolean {
  const cash = state.startingCash + state.ledger.filter((entry) => entry.currency === 'CASH').reduce((sum, entry) => sum + entry.amount, 0);
  const tickets = state.startingTickets + state.ledger.filter((entry) => entry.currency === 'TICKETS').reduce((sum, entry) => sum + entry.amount, 0);
  return cash === state.cash && tickets === state.tickets;
}
