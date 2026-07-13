import { createRng, deriveSeed, shuffled } from '../../core/rng';
import type { MatchTruth, OutcomeId, ReelBag, ReelId } from '../../core/types';
import { FICTIONAL_CLUBS, type FictionalClub } from '../content/fictionalClubs';
import { generateUniqueBags, UNIQUE_OUTCOME_LABELS } from './marketBands';
import { STAMPS, STAMP_BY_ID, type StampId, type StampInstance, type StampPosition } from './stamps';
import { calculatePerfectPayout, generateFixtureBonus, ticketMatchesFixtureBonus, type FixtureBonus } from './fixtureBonuses';
import { applyPreLockStampEffects, createStampRuntime, resolveStampPlay, stampRuleAtLevel, stampUpgradePreview, type StampRuntimeState } from './stampEngine';
import { generateShopOffers, selectFixtureOffers, type ShopOfferKind } from './shopLogic';
import { buildStoryStats, createStoryStats, recordClubResult, type StoryStats } from './storyStats';
export { STAMPS, STAMP_BY_ID, summarizeBuild } from './stamps';
export type { StampDefinition, StampId, StampInstance, StampPosition, StampRarity } from './stamps';

export const UNIQUE_VERSION = 3;
export const UNIQUE_TARGETS = [7, 9, 11, 18, 28, 42] as const;
export const UNIQUE_PLAY_COST = 5;
export const UNIQUE_STARTING_CASH = 40;
export type UniqueMode = 'SEASON' | 'BUILD_LAB';
export type BuildLabBlueprint = 'HOME_CONTROL' | 'DRAW_POT' | 'AWAY_VALUE' | 'MULTIPLIER_CHAOS';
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
  readonly fixtureBonus: FixtureBonus;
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
export interface StampOffer { offerId: string; stampId: StampId; price: number; kind: ShopOfferKind }
export interface PrintShopState { offers: StampOffer[]; reroll: number; selectedOfferId: string | null }
export interface UniqueLedgerEntry { readonly id: string; readonly currency: 'CASH' | 'TICKETS'; readonly amount: number; readonly reason: string; readonly matchday: number; readonly play: number }
export interface UniqueHistoryEntry {
  readonly fixtureId: string; readonly homeId: string; readonly awayId: string; readonly matchday: number; readonly play: number;
  readonly selections: Record<ReelId, OutcomeId>; readonly truth: MatchTruth; readonly hits: Record<ReelId, boolean>;
  readonly payout: number; readonly fixtureBonusId: string; readonly fixtureBonusRecipe: readonly [OutcomeId, OutcomeId, OutcomeId]; readonly fixtureBonusCompleted: boolean; readonly ticketMultiplierBps: number; readonly lowestCrowdHit: number | null;
  readonly equippedStampIds: readonly StampId[];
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
  stamps: StampInstance[]; stampRuntime: StampRuntimeState; ticketMultiplierBps: number;
  shop: PrintShopState | null; headline: string; headlineConsequence: string | null; tableMovement: TableMovement[]; history: UniqueHistoryEntry[]; ledger: UniqueLedgerEntry[]; story: SeasonStory | null;
  storyStats: StoryStats;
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
  readonly bonus: FixtureBonus | null;
  readonly ticketMultiplierBps: number;
  readonly cascadeMultiplierBps: number;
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
  let previousBonus: FixtureBonus | null = null;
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
      const id = `md${round + 1}-f${index + 1}-${home.id}-${away.id}`;
      const fixtureBonus = generateFixtureBonus({ fixtureId: id, baseBags, contextChanges: generated.changes }, previousBonus, seed);
      previousBonus = fixtureBonus;
      const bare = { id, round: round + 1, index, home, away, baseBags, bags: baseBags, crowd: [] as unknown as readonly [CrowdMarket, CrowdMarket, CrowdMarket], contextChanges: [] as readonly string[], fixtureBonus, resolved: false, playerPlayed: false, truth: null };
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

export function applyStampEffects(bags: readonly [ReelBag, ReelBag, ReelBag], stamps: readonly StampInstance[], runtime: StampRuntimeState = createStampRuntime()): { bags: readonly [ReelBag, ReelBag, ReelBag]; changes: readonly string[] } {
  return applyPreLockStampEffects(bags, stamps, runtime);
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
  const owned = state.stamps.find((stamp) => stamp.id === stampId);
  const level = owned?.level ?? 1;
  const preview = stampUpgradePreview(stampId, level, state.stampRuntime);
  return { heading: 'CHANGES NEXT PLAY', line: owned ? `${preview.current} → ${preview.next}` : stampRuleAtLevel(stampId, 1), worksWith: preview.counter };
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
  DRAW_POT: ['DRAW_INK', 'OPEN_GAME', 'LOOSE_REF', 'DOUBLE_PRINT'],
  AWAY_VALUE: ['AWAY_INK', 'GOAL_ECHO', 'CALM_REF', 'CROWD_FADE'],
  MULTIPLIER_CHAOS: ['DRAW_INK', 'OPEN_GAME', 'GOLDEN_WHISTLE', 'FAN_FAVORITE'],
};
function labStamps(blueprint: BuildLabBlueprint): StampInstance[] { return [{ id: LAB_STAMP_PATHS[blueprint][0]!, level: 1 }]; }
function labTruth(blueprint: BuildLabBlueprint, fixture: LeagueFixture, state: UniqueRunState): MatchTruth {
  if (blueprint === 'HOME_CONTROL') return { result: 'HOME', goals: 'GOALS_0_1', cards: 'CARDS_0_3', homeGoals: 1, awayGoals: 0, homeCards: 1, awayCards: 1 };
  if (blueprint === 'DRAW_POT') {
    if (state.stampRuntime.stores.drawPotCash === 0) return { result: 'HOME', goals: 'GOALS_4_PLUS', cards: 'CARDS_6_PLUS', homeGoals: 4, awayGoals: 1, homeCards: 3, awayCards: 3 };
    return { result: 'DRAW', goals: 'GOALS_4_PLUS', cards: 'CARDS_6_PLUS', homeGoals: 2, awayGoals: 2, homeCards: 3, awayCards: 3 };
  }
  if (blueprint === 'AWAY_VALUE') return { result: 'AWAY', goals: 'GOALS_2_3', cards: 'CARDS_4_5', homeGoals: 1, awayGoals: 2, homeCards: 2, awayCards: 2 };
  const homeCards = fixture.home.discipline <= fixture.away.discipline ? 4 : 3;
  return { result: 'DRAW', goals: 'GOALS_4_PLUS', cards: 'CARDS_6_PLUS', homeGoals: 2, awayGoals: 2, homeCards, awayCards: 7 - homeCards };
}
export function generateStampOffers(seed: string, matchday: number, reroll: number, stamps: readonly StampInstance[], mode: UniqueMode, blueprint?: BuildLabBlueprint): StampOffer[] {
  const scripted: Record<BuildLabBlueprint, StampId[]> = {
    HOME_CONTROL: ['HOME_INK', 'TIGHT_GAME', 'CALM_REF', 'DOUBLE_PRINT', 'GOAL_ECHO'],
    DRAW_POT: ['DRAW_INK', 'OPEN_GAME', 'LOOSE_REF', 'DOUBLE_PRINT', 'GOLDEN_WHISTLE'],
    AWAY_VALUE: ['AWAY_INK', 'GOAL_ECHO', 'CALM_REF', 'CROWD_FADE', 'SAFETY_STAMP'],
    MULTIPLIER_CHAOS: ['DRAW_INK', 'OPEN_GAME', 'GOLDEN_WHISTLE', 'FAN_FAVORITE', 'DOUBLE_PRINT'],
  };
  if (mode !== 'BUILD_LAB' || !blueprint) return generateShopOffers({ seed, matchday, reroll, stamps });
  return scripted[blueprint]!.map((id, index) => { const definition = STAMP_BY_ID.get(id)!; const owned = stamps.find((stamp) => stamp.id === id); return { offerId: `md${matchday}-r${reroll}-${index}-${id}`, stampId: id, price: definition.basePrice + (owned?.level ?? 0), kind: owned ? 'UPGRADE' : index === 4 ? 'OUTSIDE' : 'CONNECT' }; });
}
function offerFixtures(state: UniqueRunState): string[] {
  const targets: Partial<Record<StampId, OutcomeId>> = { HOME_INK: 'HOME', DRAW_INK: 'DRAW', AWAY_INK: 'AWAY', TIGHT_GAME: 'GOALS_0_1', OPEN_GAME: 'GOALS_4_PLUS', CALM_REF: 'CARDS_0_3', LOOSE_REF: 'CARDS_6_PLUS' };
  const available = state.rounds[state.matchday - 1]!.fixtures.filter((fixture) => !fixture.playerPlayed && !fixture.resolved).map((fixture) => {
    const fitScore = state.stamps.reduce((score, stamp) => { const target = targets[stamp.id]; if (!target) return score; const outcome = fixture.bags.flatMap((bag) => bag.outcomes).find((item) => item.id === target); return score + (outcome?.tokens ?? 0) * 10 + (fixture.fixtureBonus.recipe.includes(target) ? 15 : 0); }, 0);
    const valueScore = Math.max(...fixture.bags.flatMap((bag) => bag.outcomes.map((outcome) => calculateOutcomeValue(outcome.tokens, fixture.crowd.find((market) => market.reel === bag.id)!.shares.find((share) => share.outcome === outcome.id)!.percent, outcome.value) - outcome.value)));
    return { id: fixture.id, fitScore, bonusCeiling: fixture.fixtureBonus.multiplierBps, valueScore, resultTarget: fixture.fixtureBonus.result, riskTier: fixture.fixtureBonus.multiplierBps };
  });
  return selectFixtureOffers({ seed: state.seed, matchday: state.matchday, play: state.play, stamps: state.stamps, candidates: available });
}
export function previewFixtureOfferIds(state: UniqueRunState): string[] { return offerFixtures(state); }
function getRoundFixture(state: UniqueRunState, id: string): LeagueFixture | undefined { return state.rounds[state.matchday - 1]?.fixtures.find((fixture) => fixture.id === id); }

export function previewFixtureChoice(state: UniqueRunState, fixtureId: string): {
  readonly bags: readonly [ReelBag, ReelBag, ReelBag];
  readonly contextChanges: readonly string[];
  readonly stampChanges: readonly string[];
} {
  const fixture = getRoundFixture(state, fixtureId);
  if (!fixture) throw new Error(`Unknown fixture ${fixtureId}.`);
  const context = applyLeagueContext(fixture.baseBags, fixture, state.table);
  const stamped = applyStampEffects(context.bags, state.stamps, state.stampRuntime);
  const targets: Partial<Record<StampId, OutcomeId>> = {
    HOME_INK: 'HOME', DRAW_INK: 'DRAW', AWAY_INK: 'AWAY',
    TIGHT_GAME: 'GOALS_0_1', OPEN_GAME: 'GOALS_4_PLUS',
    CALM_REF: 'CARDS_0_3', LOOSE_REF: 'CARDS_6_PLUS',
  };
  const stampChanges = state.stamps.flatMap((stamp) => {
    const target = targets[stamp.id];
    if (!target) return [];
    const reel = reelForOutcome(target);
    const before = context.bags.find((bag) => bag.id === reel)!.outcomes.find((outcome) => outcome.id === target)!.tokens;
    const after = stamped.bags.find((bag) => bag.id === reel)!.outcomes.find((outcome) => outcome.id === target)!.tokens;
    const inactiveDraw = stamp.id === 'DRAW_INK' && (stamp.level < 2 || state.stampRuntime.stores.drawPotCash === 0);
    const suffix = inactiveDraw ? ' · STORE NEEDED AT LV2' : before === after ? ' · MAX' : '';
    return [`${STAMP_BY_ID.get(stamp.id)!.name.toUpperCase()}: ${outcomeLabel(target)} ${before}/6 → ${after}/6${suffix}`];
  });
  return { bags: stamped.bags, contextChanges: context.changes, stampChanges };
}

export function createUniqueRun(input: { seed: string; mode: UniqueMode; blueprint?: BuildLabBlueprint }): UniqueRunState {
  const selectionRng = createRng(deriveSeed(input.seed, 'league-clubs'));
  const clubs = shuffled(FICTIONAL_CLUBS, selectionRng).slice(0, 10);
  const rounds = generateSchedule(clubs, input.seed);
  const blueprint = input.mode === 'BUILD_LAB' ? input.blueprint ?? 'HOME_CONTROL' : undefined;
  const state: UniqueRunState = {
    version: UNIQUE_VERSION, seed: input.seed, mode: input.mode, phase: 'FIXTURE_CHOICE', clubs, rounds, table: createTable(clubs), matchday: 1, play: 1,
    cash: input.mode === 'BUILD_LAB' ? 250 : UNIQUE_STARTING_CASH, tickets: input.mode === 'BUILD_LAB' ? 30 : 0, target: UNIQUE_TARGETS[0], startingCash: input.mode === 'BUILD_LAB' ? 250 : UNIQUE_STARTING_CASH, startingTickets: input.mode === 'BUILD_LAB' ? 30 : 0,
    fixtureOffers: [], activeFixtureId: null, activeFixture: null, selections: {}, activeChanges: [], lockedTruth: null, revealIndex: 0, revealedHits: {}, bankAmount: 0, bankStatus: 'PENDING', bankQuote: null, settlement: null, holdActive: false,
    stamps: blueprint ? labStamps(blueprint) : [], stampRuntime: createStampRuntime(), ticketMultiplierBps: 10_000,
    shop: null, headline: '', headlineConsequence: null, tableMovement: [], history: [], ledger: [], story: null,
    storyStats: createStoryStats(),
    lab: blueprint ? {
      blueprint,
      recordsDisabled: true,
      buildName: blueprint.replaceAll('_', ' '),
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
  const actualHits = hitRecord(state); const hits = banked ? { ...actualHits, CARDS: false } : actualHits; const values = currentValues(state); const fixtureBonusCompleted = !banked && Object.values(actualHits).every(Boolean) && ticketMatchesFixtureBonus(state.activeFixture!.fixtureBonus, state.selections);
  const underbacked = Object.fromEntries((['RESULT', 'GOALS', 'CARDS'] as const).map((reel) => { const bag = state.activeFixture!.bags.find((candidate) => candidate.id === reel)!; const choice = bag.outcomes.find((candidate) => candidate.id === state.selections[reel])!; const crowd = state.activeFixture!.crowd.find((market) => market.reel === reel)!.shares.find((share) => share.outcome === choice.id)!.percent; return [reel, calculateOutcomeValue(choice.tokens, crowd, choice.value) - choice.value >= 2]; })) as Record<ReelId, boolean>;
  const effects = resolveStampPlay({ stamps: state.stamps, runtime: state.stampRuntime, matchday: state.matchday, playCost: UNIQUE_PLAY_COST, bank: state.bankAmount || values.RESULT + values.GOALS, selections: state.selections as Record<ReelId, OutcomeId>, hits, values, underbacked, fixtureBonusCompleted, held });
  state.stampRuntime = effects.runtime; state.ticketMultiplierBps = effects.runtime.ticketMultiplierBps;
  const bank = state.bankAmount || values.RESULT + values.GOALS + effects.bankBonus;
  const hitValues = (['RESULT', 'GOALS', 'CARDS'] as const).reduce((sum, reel) => sum + (hits[reel] ? values[reel] : 0), 0);
  const directStampCash = effects.directCash + effects.repeatedCash + effects.holdProtectionCash;
  const fixtureMultiplierBps = fixtureBonusCompleted ? state.activeFixture!.fixtureBonus.multiplierBps + effects.fixtureMultiplierDeltaBps : 10_000;
  let payout: number; const breakdown: string[] = [];
  if (banked) { payout = bank + effects.directCash + effects.repeatedCash; breakdown.push(`BANK ${bank}`); }
  else if (Object.values(actualHits).every(Boolean)) {
    payout = calculatePerfectPayout({ hitValueCash: values.RESULT + values.GOALS + values.CARDS, fixtureMultiplierBps, ticketMultiplierBps: state.ticketMultiplierBps, directStampCash, fixtureBonusRepeats: fixtureBonusCompleted ? effects.fixtureBonusRepeats : 1 });
    breakdown.push(`HIT VALUES ${values.RESULT + values.GOALS + values.CARDS}`, 'PERFECT TICKET ×3');
    if (fixtureBonusCompleted) breakdown.push(`FIXTURE BONUS ×${fixtureMultiplierBps / 10_000}${effects.fixtureBonusRepeats === 2 ? ' TWICE' : ''}`);
    breakdown.push(`STAMP MULTIPLIER ×${state.ticketMultiplierBps / 10_000}`);
  } else { payout = hitValues + directStampCash; breakdown.push(`HIT VALUES ${hitValues}`); }
  breakdown.push(...effects.events);
  if (directStampCash) breakdown.push(`STAMP CASH +${directStampCash}`);
  breakdown.push(`FINAL CASH ${payout}`);
  let ticketGain = (Object.values(actualHits).every(Boolean) ? (fixtureBonusCompleted ? 2 : 1) : 0) + effects.ticketGain;
  for (const reel of ['RESULT', 'GOALS', 'CARDS'] as const) if (actualHits[reel]) { const choice = state.activeFixture!.bags.find((candidate) => candidate.id === reel)!.outcomes.find((candidate) => candidate.id === state.selections[reel])!; if (choice.tokens === 1) ticketGain = Math.max(ticketGain, 1); }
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
    hits: actualHits, values, payout, bank, bankStatus: state.bankStatus, perfect: Object.values(actualHits).every(Boolean), held, bonus: fixtureBonusCompleted ? state.activeFixture!.fixtureBonus : null, ticketMultiplierBps: state.ticketMultiplierBps, cascadeMultiplierBps: Math.round(fixtureMultiplierBps * state.ticketMultiplierBps / 10_000), breakdown, tickets: ticketGain,
    finalScore: { home: truth.homeGoals, away: truth.awayGoals }, totalGoals, totalCards, explanations,
  };
  state.phase = 'SETTLED';
  const crowdHits = (['RESULT', 'GOALS', 'CARDS'] as const).filter((reel) => actualHits[reel]).map((reel) => state.activeFixture!.crowd.find((market) => market.reel === reel)!.shares.find((share) => share.outcome === state.selections[reel])!.percent);
  state.storyStats = { ...state.storyStats, stamps: clone(state.stampRuntime.telemetry), fixtureBonusesCompleted: state.storyStats.fixtureBonusesCompleted + (fixtureBonusCompleted ? 1 : 0), strongestTicket: Math.max(state.storyStats.strongestTicket, payout), largestCascade: Math.max(state.storyStats.largestCascade, state.settlement.cascadeMultiplierBps) };
  const resultClubIds = state.selections.RESULT === 'HOME' ? [state.activeFixture!.home.id] : state.selections.RESULT === 'AWAY' ? [state.activeFixture!.away.id] : [state.activeFixture!.home.id, state.activeFixture!.away.id];
  for (const clubId of resultClubIds) state.storyStats = recordClubResult(state.storyStats, clubId, actualHits.RESULT);
  state.history.push({ fixtureId: state.activeFixture!.id, homeId: state.activeFixture!.home.id, awayId: state.activeFixture!.away.id, matchday: state.matchday, play: state.play, selections: state.selections as Record<ReelId, OutcomeId>, truth: state.lockedTruth!, hits: actualHits, payout, fixtureBonusId: state.activeFixture!.fixtureBonus.id, fixtureBonusRecipe: state.activeFixture!.fixtureBonus.recipe, fixtureBonusCompleted, ticketMultiplierBps: state.ticketMultiplierBps, lowestCrowdHit: crowdHits.length ? Math.min(...crowdHits) : null, equippedStampIds: state.stamps.map((stamp) => stamp.id) });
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
  const hit = simulate(true); const miss = simulate(false); const bonus = ticketMatchesFixtureBonus(state.activeFixture!.fixtureBonus, state.selections) ? state.activeFixture!.fixtureBonus : null;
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
  const top = state.table[0]!;
  if (state.matchday >= 5) {
    const second = state.table[1]!;
    return `${top.name.toUpperCase()} LEADS THE TITLE RACE BY ${top.points - second.points}`;
  }
  const movement = [...state.tableMovement].sort((left, right) => Math.abs(right.from - right.to) - Math.abs(left.from - left.to) || left.to - right.to)[0];
  if (!movement) return `${top.name.toUpperCase()} HOLDS FIRST AFTER RESULTS`;
  return movement.to < movement.from
    ? `${movement.name.toUpperCase()} CLIMBS ${movement.from} → ${movement.to}`
    : `${movement.name.toUpperCase()} FALLS ${movement.from} → ${movement.to}`;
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
  const unused = Math.max(0, 3 - state.play); if (unused) { let reward = unused; const early = stampLevel(state.stamps, 'EARLY_CLOSE'); if (early) { reward += 1; state.stampRuntime.telemetry.EARLY_CLOSE.triggers += 1; if (early >= 2) state.stampRuntime.charges.freeReroll += 1; if (early >= 3) state.stampRuntime.charges.shopDiscount += 1; } addLedger(state, 'TICKETS', reward, 'UNUSED_PLAYS'); }
  if (state.cash < state.target) { finishRun(state, false, 'NOT ENOUGH CASH FOR THE MATCHDAY TARGET'); return; }
  addLedger(state, 'CASH', -state.target, 'TARGET_PAYMENT'); addLedger(state, 'TICKETS', 2, 'MATCHDAY_CLEAR'); resolveRoundAndClose(state); state.phase = 'HEADLINE';
}
function finishRun(state: UniqueRunState, won: boolean, reason?: string): void {
  sortTable(state.table); const champion = state.table[0]?.name ?? 'NO CHAMPION';
  const causal = buildStoryStats(state.storyStats); const nemesis = state.clubs.find((club) => club.id === causal.nemesisClubId)?.name;
  const best = state.storyStats.strongestTicket;
  const defining = causal.definingStampId ? STAMP_BY_ID.get(causal.definingStampId)!.name : 'NO STAMP';
  const strongest = [...state.history].sort((left, right) => right.payout - left.payout)[0];
  const recipe = strongest ? (['RESULT', 'GOALS', 'CARDS'] as const).map((reel) => outcomeLabel(strongest.selections[reel])).join(' · ') : 'NO TICKET';
  const bonusRecipe = strongest?.fixtureBonusCompleted ? ` · FIXTURE BONUS ${strongest.fixtureBonusRecipe.map((outcome) => outcomeLabel(outcome)).join(' · ')}` : '';
  const identity = nemesis ? `${defining.toUpperCase()} DEFINED THE RUN · ${nemesis.toUpperCase()} HURT RESULT PICKS MOST` : `${defining.toUpperCase()} DEFINED THE RUN`;
  const facts = [
    `${champion.toUpperCase()} WON THE LEAGUE`,
    `${recipe} WAS THE STRONGEST TICKET · PAID ${best} CASH${bonusRecipe}`,
    `LARGEST CASCADE ×${state.storyStats.largestCascade / 10_000}`,
    identity,
    won ? `FINAL TARGET ${state.target} PAID · ${state.cash} CASH LEFT` : reason ?? 'THE RUN ENDED',
  ];
  state.story = { won, title: 'YOUR SEASON', facts, seed: state.seed }; state.phase = 'FINAL';
}
function beginNextMatchday(state: UniqueRunState): void {
  state.matchday += 1; state.play = 1; state.target = UNIQUE_TARGETS[state.matchday - 1]!; state.selections = {}; state.activeChanges = []; state.activeFixture = null; state.activeFixtureId = null; state.lockedTruth = null; state.settlement = null; state.revealIndex = 0; state.revealedHits = {}; state.bankStatus = 'PENDING'; state.bankQuote = null; state.holdActive = false;
  state.stampRuntime.usage.goalReplayHits = 0; state.stampRuntime.usage.finalWhistleHits = 0; state.ticketMultiplierBps = 10_000;
  if (state.cash < UNIQUE_PLAY_COST) finishRun(state, false, 'NOT ENOUGH CASH FOR THE NEXT PLAY');
  else { state.fixtureOffers = offerFixtures(state); state.phase = 'FIXTURE_CHOICE'; }
}

export function transitionUnique(source: UniqueRunState, command: UniqueCommand): { state: UniqueRunState; events: UniqueEvent[] } {
  const state = clone(source); const events: UniqueEvent[] = [];
  if (command.type === 'CHOOSE_FIXTURE' && state.phase === 'FIXTURE_CHOICE' && state.fixtureOffers.includes(command.fixtureId)) {
    const fixture = getRoundFixture(state, command.fixtureId); if (!fixture) return { state, events };
    const context = applyLeagueContext(fixture.baseBags, fixture, state.table); const applied = applyStampEffects(context.bags, state.stamps, state.stampRuntime); const activeChanges = [...context.changes, ...applied.changes]; fixture.bags = applied.bags; state.activeFixtureId = fixture.id; state.activeFixture = fixture; state.lockedTruth = state.lab ? labTruth(state.lab.blueprint, fixture, state) : planUniqueTruth(fixture, fixture.bags, state.seed, state.history.length); state.selections = {}; state.activeChanges = activeChanges; state.bankStatus = 'PENDING'; state.bankQuote = null; state.holdActive = false; state.phase = 'SELECT'; events.push({ type: 'FIXTURE_SELECTED', message: `${fixture.home.name} versus ${fixture.away.name}` }, ...activeChanges.map((message) => ({ type: 'STAMP_APPLIED', message })));
  } else if (command.type === 'SELECT' && state.phase === 'SELECT' && state.activeFixture) {
    const bag = state.activeFixture.bags.find((candidate) => candidate.id === command.reel); if (bag?.outcomes.some((outcome) => outcome.id === command.outcome)) state.selections[command.reel] = command.outcome;
  } else if (command.type === 'KICK_OFF' && state.phase === 'SELECT' && state.activeFixture && state.lockedTruth && ['RESULT', 'GOALS', 'CARDS'].every((reel) => state.selections[reel as ReelId])) {
    const free = state.stampRuntime.charges.freePlay > 0; if (!free && state.cash < UNIQUE_PLAY_COST) finishRun(state, false, 'NOT ENOUGH CASH FOR THE NEXT PLAY'); else { if (free) { state.stampRuntime.charges.freePlay -= 1; events.push({ type: 'FREE_PLAY_USED', message: 'FEW CARDS · FREE PLAY USED' }); } else addLedger(state, 'CASH', -UNIQUE_PLAY_COST, 'PLAY_COST'); state.phase = 'REVEAL'; state.revealIndex = 0; state.revealedHits = {}; state.bankStatus = 'PENDING'; state.bankQuote = null; events.push({ type: 'KICK_OFF', message: 'Ticket locked.' }); }
  } else if (command.type === 'REVEAL_NEXT' && state.phase === 'REVEAL') {
    const reel = (['RESULT', 'GOALS', 'CARDS'] as const)[state.revealIndex]; if (!reel) return { state, events }; const hit = state.selections[reel] === truthOutcome(state.lockedTruth!, reel); state.revealedHits[reel] = hit; state.revealIndex += 1; events.push({ type: 'PREDICTION_REVEALED', message: `${reel} ${hit ? 'HIT' : 'MISS'}` });
    if (reel === 'RESULT' && !hit) state.bankStatus = 'SKIPPED_RESULT';
    if (reel === 'GOALS' && !hit && state.bankStatus === 'PENDING') state.bankStatus = 'SKIPPED_GOALS';
    if (state.revealIndex === 2 && state.revealedHits.RESULT && state.revealedHits.GOALS) { const values = currentValues(state); state.bankAmount = values.RESULT + values.GOALS + (stampLevel(state.stamps, 'TIGHT_GAME') >= 2 && state.selections.GOALS === 'GOALS_0_1' ? 3 : 0); state.bankStatus = 'AVAILABLE'; state.bankQuote = calculateBankQuote(state); state.phase = 'BANK_DECISION'; }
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
    if (state.matchday >= 6) finishRun(state, true); else { const offers = generateStampOffers(state.seed, state.matchday, 0, state.stamps, state.mode, state.lab?.blueprint); if (state.stampRuntime.charges.shopDiscount > 0) { const cheapest = [...offers].sort((a, b) => a.price - b.price || a.offerId.localeCompare(b.offerId))[0]; if (cheapest) cheapest.price = Math.max(0, cheapest.price - 1); state.stampRuntime.charges.shopDiscount -= 1; } state.shop = { offers, reroll: 0, selectedOfferId: null }; state.phase = 'PRINT_SHOP'; }
  } else if (command.type === 'SELECT_STAMP_OFFER' && state.phase === 'PRINT_SHOP' && state.shop?.offers.some((offer) => offer.offerId === command.offerId)) state.shop.selectedOfferId = command.offerId;
  else if (command.type === 'BUY_STAMP' && state.phase === 'PRINT_SHOP' && state.shop) {
    const offer = state.shop.offers.find((candidate) => candidate.offerId === command.offerId); if (!offer || state.tickets < offer.price) return { state, events }; const definition = STAMP_BY_ID.get(offer.stampId)!; const existing = state.stamps.find((stamp) => stamp.id === offer.stampId); const occupied = state.stamps.find((stamp) => STAMP_BY_ID.get(stamp.id)!.position === definition.position);
    const fromLevel = existing?.level ?? 0; if (existing) existing.level = Math.min(3, existing.level + 1); else { if (occupied) { if (command.replacePosition !== definition.position) return { state, events }; state.stamps.splice(state.stamps.indexOf(occupied), 1); } state.stamps.push({ id: offer.stampId, level: 1 }); }
    addLedger(state, 'TICKETS', -offer.price, existing ? 'STAMP_UPGRADE' : occupied ? 'STAMP_REPLACE' : 'STAMP_BUY');
    events.push({ type: existing ? 'STAMP_UPGRADED' : 'STAMP_PRESSED', message: existing ? `${definition.name.toUpperCase()} · UPGRADE LV${fromLevel} → LV${existing.level} · ${stampRuleAtLevel(existing.id, existing.level as 1|2|3).toUpperCase()}` : `STAMP PRESSED · ${definition.name.toUpperCase()} — ${stampRuleAtLevel(definition.id, 1).toUpperCase()}` });
    state.shop.offers = state.shop.offers.filter((candidate) => candidate.offerId !== offer.offerId); state.shop.selectedOfferId = null;
  } else if (command.type === 'REROLL_SHOP' && state.phase === 'PRINT_SHOP' && state.shop) { const free = state.stampRuntime.charges.freeReroll > 0; const cost = free ? 0 : 3 + state.shop.reroll * 2; if (state.cash >= cost) { if (free) state.stampRuntime.charges.freeReroll -= 1; else addLedger(state, 'CASH', -cost, 'SHOP_REROLL'); state.shop.reroll += 1; state.shop.offers = generateStampOffers(state.seed, state.matchday, state.shop.reroll, state.stamps, state.mode, state.lab?.blueprint); state.shop.selectedOfferId = null; events.push({ type: 'SHOP_REROLLED', message: free ? 'EARLY CLOSE · FREE REROLL USED' : `REROLL ${cost} CASH` }); } }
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
