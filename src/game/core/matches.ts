import {
  generateMarketsForMatch,
  normalizeThreeWayProbabilities
} from "./markets";
import { clamp, roundTo } from "./odds";
import { createRng, nextFloat, shuffle } from "./rng";
import { assertEnoughTeams } from "./teams";

import type {
  MarketDefinition,
  MarketOption,
  MatchProbabilities,
  MarketType
} from "./markets";
import type { ComboTag } from "../content/comboTuning";
import type { RngState } from "./rng";
import type { Team, TeamGameplayTrait, TeamTendency } from "./teams";

export interface ExpectedGoals {
  readonly home: number;
  readonly away: number;
}

export interface MatchTexture {
  readonly tempo: number;
  readonly cardHeat: number;
  readonly lateDrama: number;
  readonly homeEdge: number;
}

export interface Match {
  readonly id: string;
  readonly fecha: number;
  readonly homeTeamId: string;
  readonly awayTeamId: string;
  readonly expectedGoals: ExpectedGoals;
  readonly expectedCards: number;
  readonly texture: MatchTexture;
  readonly isRivalry: boolean;
  readonly probabilities: MatchProbabilities;
  readonly markets: readonly MarketOption[];
}

export interface Matchday {
  readonly id: string;
  readonly seed: string;
  readonly fecha: number;
  readonly resolutionSeed: string;
  readonly modifier?: MatchdayModifier;
  readonly matches: readonly Match[];
}

export interface MatchdayModifier {
  readonly id: string;
  readonly name: string;
  readonly explanation: string;
  readonly icon?: string;
  readonly stamp?: string;
  readonly impactText?: string;
  readonly boss?: {
    readonly kind: "boss" | "final";
    readonly title: string;
    readonly rule: string;
    readonly reward: string;
    readonly tags: readonly ComboTag[];
    readonly payoutMultiplier?: number;
    readonly maxTickets?: number;
  };
  readonly probabilityDeltas?: Partial<Record<MarketType, number>>;
  readonly expectedCardsDelta?: number;
  readonly expectedGoalsDelta?: number;
  readonly lateDramaDelta?: number;
}

export interface GenerateMatchdayInput {
  readonly seed: string;
  readonly fecha: number;
  readonly teams: readonly Team[];
  readonly marketDefinitions: readonly MarketDefinition[];
  readonly matchesCount?: number;
  readonly modifier?: MatchdayModifier;
}

export function generateMatchday(input: GenerateMatchdayInput): Matchday {
  assertEnoughTeams(input.teams);

  const matchesCount = input.matchesCount ?? 4;

  if (matchesCount < 1) {
    throw new Error("La fecha necesita al menos un partido.");
  }

  if (matchesCount * 2 > input.teams.length) {
    throw new Error("No hay equipos suficientes para armar la fecha.");
  }

  let rng = createRng(`${input.seed}:fecha:${input.fecha}:fixture`);
  const [shuffledTeams, fixtureRng] = shuffle(rng, input.teams);
  rng = fixtureRng;

  const matches: Match[] = [];

  for (let index = 0; index < matchesCount; index += 1) {
    const homeTeam = shuffledTeams[index * 2];
    const awayTeam = shuffledTeams[index * 2 + 1];
    const [match, nextRng] = createMatch({
      rng,
      fecha: input.fecha,
      index,
      homeTeam,
      awayTeam,
      marketDefinitions: input.marketDefinitions,
      modifier: input.modifier
    });

    matches.push(match);
    rng = nextRng;
  }

  return {
    id: `fecha-${input.fecha}`,
    seed: input.seed,
    fecha: input.fecha,
    resolutionSeed: `${input.seed}:fecha:${input.fecha}:resolve`,
    modifier: input.modifier,
    matches
  };
}

interface CreateMatchInput {
  readonly rng: RngState;
  readonly fecha: number;
  readonly index: number;
  readonly homeTeam: Team;
  readonly awayTeam: Team;
  readonly marketDefinitions: readonly MarketDefinition[];
  readonly modifier?: MatchdayModifier;
}

function createMatch(input: CreateMatchInput): readonly [Match, RngState] {
  let rng = input.rng;
  const [tempoRoll, afterTempo] = nextFloat(rng);
  const [cardRoll, afterCards] = nextFloat(afterTempo);
  const [lateRoll, afterLate] = nextFloat(afterCards);
  const [homeRoll, afterHome] = nextFloat(afterLate);
  rng = afterHome;

  const texture: MatchTexture = {
    tempo: roundTo(tempoRoll, 4),
    cardHeat: roundTo(cardRoll, 4),
    lateDrama: roundTo(
      clamp(
        lateRoll +
          (input.modifier?.lateDramaDelta ?? 0) +
          (teamsAreRivals(input.homeTeam, input.awayTeam) ? 0.1 : 0),
        0,
        1
      ),
      4
    ),
    homeEdge: roundTo(homeRoll * 0.12, 4)
  };
  const isRivalry = teamsAreRivals(input.homeTeam, input.awayTeam);

  const expectedGoals = applyExpectedGoalModifier(
    calculateExpectedGoals(input.homeTeam, input.awayTeam, texture),
    input.modifier
  );
  const expectedCards = applyExpectedCardsModifier(
    calculateExpectedCards(input.homeTeam, input.awayTeam, texture),
    input.modifier
  );
  const probabilities = applyMatchdayModifierToProbabilities(
    calculateMatchProbabilities({
      homeTeam: input.homeTeam,
      awayTeam: input.awayTeam,
      expectedGoals,
      expectedCards,
      texture,
      isRivalry
    }),
    input.modifier
  );

  const matchWithoutMarkets: Omit<Match, "markets"> = {
    id: `fecha-${input.fecha}-partido-${input.index + 1}`,
    fecha: input.fecha,
    homeTeamId: input.homeTeam.id,
    awayTeamId: input.awayTeam.id,
    expectedGoals,
    expectedCards,
    texture,
    isRivalry,
    probabilities
  };
  const match: Match = {
    ...matchWithoutMarkets,
    markets: generateMarketsForMatch(
      { ...matchWithoutMarkets, markets: [] },
      input.marketDefinitions
    )
  };

  return [match, rng];
}

interface ProbabilityInput {
  readonly homeTeam: Team;
  readonly awayTeam: Team;
  readonly expectedGoals: ExpectedGoals;
  readonly expectedCards: number;
  readonly texture: MatchTexture;
  readonly isRivalry: boolean;
}

function calculateExpectedGoals(
  homeTeam: Team,
  awayTeam: Team,
  texture: MatchTexture
): ExpectedGoals {
  const homeAttackEdge =
    (homeTeam.rating.attack - awayTeam.rating.defense) / 100;
  const awayAttackEdge =
    (awayTeam.rating.attack - homeTeam.rating.defense) / 100;
  const tempoBoost = (texture.tempo - 0.5) * 0.55;
  const homeTendencyBoost = tendencyDelta(homeTeam.homeTendency, 0.16);
  const awayTendencyBoost = tendencyDelta(awayTeam.awayTendency, 0.16);
  const homeTraitBoost =
    traitDelta(homeTeam.gameplayTraits, "goles", 0.12) +
    traitDelta(homeTeam.gameplayTraits, "under", -0.14);
  const awayTraitBoost =
    traitDelta(awayTeam.gameplayTraits, "goles", 0.12) +
    traitDelta(awayTeam.gameplayTraits, "under", -0.14);

  return {
    home: roundTo(
      clamp(
        1.28 +
          homeAttackEdge * 1.4 +
          tempoBoost +
          texture.homeEdge +
          homeTendencyBoost +
          homeTraitBoost,
        0.35,
        3.4
      ),
      3
    ),
    away: roundTo(
      clamp(
        1.05 +
          awayAttackEdge * 1.35 +
          tempoBoost * 0.85 +
          awayTendencyBoost +
          awayTraitBoost,
        0.25,
        3.2
      ),
      3
    )
  };
}

function calculateExpectedCards(
  homeTeam: Team,
  awayTeam: Team,
  texture: MatchTexture
): number {
  const disciplineHeat =
    (homeTeam.rating.discipline + awayTeam.rating.discipline) / 200;
  const rivalryMufa = (homeTeam.rating.mufa + awayTeam.rating.mufa) / 220;
  const tendencyHeat =
    tendencyDelta(homeTeam.disciplineTendency, 0.8) +
    tendencyDelta(awayTeam.disciplineTendency, 0.8);
  const traitHeat =
    traitDelta(homeTeam.gameplayTraits, "tarjetas", 0.65) +
    traitDelta(awayTeam.gameplayTraits, "tarjetas", 0.65);
  const rivalryHeat = teamsAreRivals(homeTeam, awayTeam) ? 0.95 : 0;

  return roundTo(
    clamp(
      2.8 +
        disciplineHeat * 2.2 +
        rivalryMufa +
        texture.cardHeat * 1.8 +
        tendencyHeat +
        traitHeat +
        rivalryHeat,
      1.8,
      8.5
    ),
    3
  );
}

function calculateMatchProbabilities(
  input: ProbabilityInput
): MatchProbabilities {
  const homePower =
    input.homeTeam.rating.attack * 0.54 +
    input.homeTeam.rating.defense * 0.36 +
    input.homeTeam.rating.pace * 0.1 +
    tendencyDelta(input.homeTeam.homeTendency, 8) +
    traitDelta(input.homeTeam.gameplayTraits, "localía", 5);
  const awayPower =
    input.awayTeam.rating.attack * 0.54 +
    input.awayTeam.rating.defense * 0.36 +
    input.awayTeam.rating.pace * 0.1 +
    tendencyDelta(input.awayTeam.awayTendency, 8) +
    traitDelta(input.awayTeam.gameplayTraits, "visitante", 5);
  const powerDiff = (homePower - awayPower) / 100 + input.texture.homeEdge;
  const drawBase = 0.26 - Math.abs(powerDiff) * 0.08;
  const threeWay = normalizeThreeWayProbabilities(
    (1 - drawBase) * sigmoid(powerDiff * 3),
    drawBase,
    (1 - drawBase) * (1 - sigmoid(powerDiff * 3))
  );
  const totalExpectedGoals =
    input.expectedGoals.home +
    input.expectedGoals.away +
    input.texture.lateDrama * 0.18;
  const over25Goals = clamp(1 - poissonCdf(2, totalExpectedGoals), 0.12, 0.82);
  const bothScore =
    (1 - Math.exp(-input.expectedGoals.home)) *
    (1 - Math.exp(-input.expectedGoals.away));
  const over45Cards = clamp(
    1 - poissonCdf(4, input.expectedCards) + (input.isRivalry ? 0.05 : 0),
    0.08,
    0.92
  );
  const goalAfter80 = clamp(
    0.12 +
      totalExpectedGoals * 0.055 +
      input.texture.lateDrama * 0.32 +
      tendencyDelta(input.homeTeam.lateGameTendency, 0.04) +
      tendencyDelta(input.awayTeam.lateGameTendency, 0.04) +
      traitDelta(input.homeTeam.gameplayTraits, "80+", 0.035) +
      traitDelta(input.awayTeam.gameplayTraits, "80+", 0.035),
    0.1,
    0.72
  );

  return {
    ...threeWay,
    over25Goals: roundTo(over25Goals, 4),
    under25Goals: roundTo(1 - over25Goals, 4),
    bothScore: roundTo(clamp(bothScore, 0.1, 0.78), 4),
    over45Cards: roundTo(over45Cards, 4),
    goalAfter80: roundTo(goalAfter80, 4)
  };
}

function teamsAreRivals(homeTeam: Team, awayTeam: Team): boolean {
  return (
    homeTeam.rivalryIds.includes(awayTeam.id) ||
    awayTeam.rivalryIds.includes(homeTeam.id)
  );
}

function tendencyDelta(tendency: TeamTendency, scale: number): number {
  return (
    {
      baja: -scale,
      media: 0,
      alta: scale,
      "muy-alta": scale * 1.45
    }[tendency] ?? 0
  );
}

function traitDelta(
  traits: readonly TeamGameplayTrait[],
  trait: TeamGameplayTrait,
  amount: number
): number {
  return traits.includes(trait) ? amount : 0;
}

function applyExpectedGoalModifier(
  expectedGoals: ExpectedGoals,
  modifier: MatchdayModifier | undefined
): ExpectedGoals {
  const delta = modifier?.expectedGoalsDelta ?? 0;

  if (delta === 0) {
    return expectedGoals;
  }

  return {
    home: roundTo(clamp(expectedGoals.home + delta, 0.25, 3.6), 3),
    away: roundTo(clamp(expectedGoals.away + delta, 0.2, 3.4), 3)
  };
}

function applyExpectedCardsModifier(
  expectedCards: number,
  modifier: MatchdayModifier | undefined
): number {
  return roundTo(
    clamp(expectedCards + (modifier?.expectedCardsDelta ?? 0), 1.4, 9.5),
    3
  );
}

function applyMatchdayModifierToProbabilities(
  probabilities: MatchProbabilities,
  modifier: MatchdayModifier | undefined
): MatchProbabilities {
  const deltas = modifier?.probabilityDeltas;

  if (!deltas) {
    return probabilities;
  }

  const threeWay = normalizeThreeWayProbabilities(
    clamp(probabilities.homeWin + (deltas.home_win ?? 0), 0.05, 0.86),
    clamp(probabilities.draw + (deltas.draw ?? 0), 0.08, 0.55),
    clamp(probabilities.awayWin + (deltas.away_win ?? 0), 0.05, 0.86)
  );
  const over25Goals = clamp(
    probabilities.over25Goals +
      (deltas.over_2_5_goals ?? 0) -
      (deltas.under_2_5_goals ?? 0),
    0.1,
    0.86
  );

  return {
    ...threeWay,
    over25Goals: roundTo(over25Goals, 4),
    under25Goals: roundTo(1 - over25Goals, 4),
    bothScore: roundTo(
      clamp(probabilities.bothScore + (deltas.both_score ?? 0), 0.08, 0.84),
      4
    ),
    over45Cards: roundTo(
      clamp(
        probabilities.over45Cards + (deltas.over_4_5_cards ?? 0),
        0.06,
        0.94
      ),
      4
    ),
    goalAfter80: roundTo(
      clamp(probabilities.goalAfter80 + (deltas.goal_after_80 ?? 0), 0.08, 0.8),
      4
    )
  };
}

function sigmoid(value: number): number {
  return 1 / (1 + Math.exp(-value));
}

function poissonCdf(k: number, lambda: number): number {
  let sum = 0;

  for (let index = 0; index <= k; index += 1) {
    sum += (Math.exp(-lambda) * lambda ** index) / factorial(index);
  }

  return sum;
}

function factorial(value: number): number {
  let result = 1;

  for (let index = 2; index <= value; index += 1) {
    result *= index;
  }

  return result;
}
