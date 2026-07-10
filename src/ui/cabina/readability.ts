import type { Match } from "../../game/core/matches";
import type { MarketOption, MarketType } from "../../game/core/markets";
import type { Team } from "../../game/core/teams";

export type MarketRiskLevel =
  "favorable" | "picante" | "riesgosa" | "muy-dificil" | "mufada";

export interface MarketRisk {
  readonly level: MarketRiskLevel;
  readonly label: string;
}

export interface MatchReading {
  readonly tags: readonly string[];
  readonly line: string;
}

const RISK_LABELS: Record<MarketRiskLevel, string> = {
  favorable: "Favorable",
  picante: "Picante",
  riesgosa: "Riesgosa",
  "muy-dificil": "Muy difícil",
  mufada: "Mufada / rara"
};
const MIN_RECOMMENDED_ODDS = 1.35;

export function getMarketRisk(market: MarketOption): MarketRisk {
  const level = getMarketRiskLevel(market);

  return {
    level,
    label:
      market.decimalOdds < MIN_RECOMMENDED_ODDS
        ? "Segura, paga poco"
        : RISK_LABELS[level]
  };
}

export function getRecommendedMarkets(match: Match): readonly MarketOption[] {
  const sortedMarkets = [...match.markets].sort(
    (left, right) =>
      marketRecommendationScore(right) - marketRecommendationScore(left)
  );
  const eligibleMarkets = sortedMarkets.filter(
    (market) => market.decimalOdds >= MIN_RECOMMENDED_ODDS
  );
  const recommendationPool =
    eligibleMarkets.length >= 3 ? eligibleMarkets : sortedMarkets;
  const picked: MarketOption[] = [];

  addRecommendedMarket(picked, recommendationPool, ["favorable"]);
  addRecommendedMarket(picked, recommendationPool, ["picante"]);
  addRecommendedMarket(picked, sortedMarkets, [
    "riesgosa",
    "muy-dificil",
    "mufada"
  ]);

  for (const market of recommendationPool) {
    if (picked.length >= 3) {
      break;
    }

    if (!picked.some((pickedMarket) => pickedMarket.id === market.id)) {
      picked.push(market);
    }
  }

  return picked;
}

export function buildMatchReading(
  match: Match,
  homeTeam: Team,
  awayTeam: Team
): MatchReading {
  const tags: string[] = [];
  const totalExpectedGoals =
    match.expectedGoals.home + match.expectedGoals.away;
  const mufaAverage = (homeTeam.rating.mufa + awayTeam.rating.mufa) / 2;
  const defenseAverage =
    (homeTeam.rating.defense + awayTeam.rating.defense) / 2;

  if (match.isRivalry) {
    tags.push("Clásico chico");
  }

  if (homeTeam.gameplayTraits.includes("localía")) {
    tags.push("Localía fuerte");
  }

  if (awayTeam.gameplayTraits.includes("visitante")) {
    tags.push("Visita peligrosa");
  }

  if (
    homeTeam.gameplayTraits.includes("under") ||
    awayTeam.gameplayTraits.includes("under")
  ) {
    tags.push("Cancha pesada");
  }

  if (
    homeTeam.gameplayTraits.includes("80+") ||
    awayTeam.gameplayTraits.includes("80+")
  ) {
    tags.push("Cierre abierto");
  }

  if (match.probabilities.homeWin >= 0.48) {
    tags.push("Local fuerte");
  }

  if (match.probabilities.awayWin >= 0.42) {
    tags.push("Visitante peligroso");
  } else if (awayTeam.rating.defense < 56 || awayTeam.rating.pace < 56) {
    tags.push("Visitante irregular");
  }

  if (match.expectedCards >= 5.4) {
    tags.push("Árbitro tarjetero");
  }

  if (match.texture.cardHeat >= 0.68 || mufaAverage >= 70) {
    tags.push("Partido picado");
  }

  if (match.texture.tempo <= 0.28) {
    tags.push("Cancha pesada");
  }

  if (totalExpectedGoals >= 2.85 || defenseAverage <= 55) {
    tags.push("Defensas flojas");
  }

  if (mufaAverage >= 74) {
    tags.push("Viene con mufa");
  }

  if (
    homeTeam.gameplayTraits.includes("mufa") ||
    awayTeam.gameplayTraits.includes("mufa")
  ) {
    tags.push("Viene con mufa");
  }

  if (match.texture.lateDrama >= 0.62) {
    tags.push("Cierre abierto");
  }

  if (
    Math.abs(match.probabilities.homeWin - match.probabilities.awayWin) <
      0.04 &&
    match.texture.lateDrama >= 0.48
  ) {
    tags.push("La Casa lo marcó raro");
  }

  const uniqueTags = [...new Set(tags)].slice(0, 4);

  return {
    tags: uniqueTags.length > 0 ? uniqueTags : ["Lectura pareja"],
    line: buildReadingLine(uniqueTags)
  };
}

export function buildMarketReason(
  market: MarketOption,
  match: Match,
  homeTeam: Team,
  awayTeam: Team
): string {
  const totalExpectedGoals =
    match.expectedGoals.home + match.expectedGoals.away;

  switch (market.type) {
    case "home_win":
      return homeTeam.homeTendency === "alta" ||
        homeTeam.homeTendency === "muy-alta"
        ? "Localía fuerte + presión de casa."
        : match.probabilities.homeWin >= 0.44
          ? "Local fuerte + visitante irregular."
          : "Local necesita imponerse en partido parejo.";
    case "draw":
      return "Fuerzas parejas + ritmo trabado.";
    case "away_win":
      return awayTeam.awayTendency === "alta" ||
        awayTeam.awayTendency === "muy-alta"
        ? "Visita peligrosa + local nervioso."
        : awayTeam.rating.attack >= homeTeam.rating.defense
          ? "Visitante peligroso contra defensa lenta."
          : "Pick picante para robar la fecha afuera.";
    case "over_2_5_goals":
      return totalExpectedGoals >= 2.7
        ? "Ritmo alto + defensas tarde."
        : "Necesita que el partido se abra temprano.";
    case "under_2_5_goals":
      return totalExpectedGoals <= 2.45
        ? "Ritmo pesado + pocas ventajas."
        : "Sirve si el cierre enfría los ataques.";
    case "both_score":
      return "Defensas flojas en ambos lados.";
    case "over_4_5_cards":
      return "Árbitro tarjetero + partido picado.";
    case "goal_after_80":
      return "Equipos cansados + cierre abierto.";
  }
}

export function buildTeamIdentity(team: Team, side: "local" | "visitante") {
  const strengths = [
    { label: "ataque directo", value: team.rating.attack },
    { label: "defensa firme", value: team.rating.defense },
    { label: "ordenado", value: team.rating.discipline },
    { label: "rápido al final", value: team.rating.pace }
  ].sort((left, right) => right.value - left.value);
  const weakness = [
    { label: "sufre atrás", value: team.rating.defense },
    { label: "se desordena", value: team.rating.discipline },
    { label: "le cuesta correr", value: team.rating.pace }
  ].sort((left, right) => left.value - right.value)[0];
  const mufaText =
    team.rating.mufa >= 76
      ? ", viene con mufa"
      : team.rating.mufa <= 45
        ? ", cabeza fría"
        : "";
  const sideText = side === "local" ? "de local" : "afuera";

  return `${strengths[0].label} ${sideText}, ${weakness.label}${mufaText}.`;
}

export function buildRecommendedAngle(
  market: MarketOption,
  match: Match,
  homeTeam: Team,
  awayTeam: Team
): string {
  return `${market.label}: ${buildMarketReason(
    market,
    match,
    homeTeam,
    awayTeam
  )}`;
}

function getMarketRiskLevel(market: MarketOption): MarketRiskLevel {
  if (market.type === "goal_after_80" && market.probability < 0.36) {
    return "mufada";
  }

  if (market.probability >= 0.55) {
    return "favorable";
  }

  if (market.probability >= 0.43) {
    return "picante";
  }

  if (market.probability >= 0.3) {
    return "riesgosa";
  }

  if (market.probability >= 0.22) {
    return "muy-dificil";
  }

  return "mufada";
}

function addRecommendedMarket(
  picked: MarketOption[],
  markets: readonly MarketOption[],
  levels: readonly MarketRiskLevel[]
): void {
  const market = markets.find(
    (candidate) =>
      levels.includes(getMarketRisk(candidate).level) &&
      !picked.some((pickedMarket) => pickedMarket.id === candidate.id)
  );

  if (market) {
    picked.push(market);
  }
}

function marketRecommendationScore(market: MarketOption): number {
  const readableBonus = market.probability >= 0.42 ? 0.08 : 0;
  const flavorBonus = market.type === "over_4_5_cards" ? 0.035 : 0;
  const latePenalty = market.type === "goal_after_80" ? 0.035 : 0;
  const tooSafePenalty = market.decimalOdds < MIN_RECOMMENDED_ODDS ? 0.55 : 0;

  return (
    market.probability +
    readableBonus +
    flavorBonus -
    latePenalty -
    tooSafePenalty
  );
}

function buildReadingLine(tags: readonly string[]): string {
  if (tags.includes("Clásico chico")) {
    return "Clásico chico: se juega con pierna fuerte y cierre caliente.";
  }

  if (tags.includes("Árbitro tarjetero") && tags.includes("Partido picado")) {
    return "Pinta partido sucio: árbitro tarjetero y piernas que llegan tarde.";
  }

  if (tags.includes("Defensas flojas") && tags.includes("Cierre abierto")) {
    return "Puede romperse al final: defensas flojas y mucho cansancio.";
  }

  if (tags.includes("Local fuerte")) {
    return "El local llega mejor parado y la Casa lo mira de cerca.";
  }

  if (tags.includes("Cancha pesada")) {
    return "Cancha pesada, ritmo cortado y cada pelota cuesta el doble.";
  }

  if (tags.includes("Viene con mufa")) {
    return "Hay mufa alrededor: cualquier mercado simple puede torcerse.";
  }

  if (tags.includes("La Casa lo marcó raro")) {
    return "La lectura viene rara: cuotas parejas y cierre abierto.";
  }

  return "Lectura pareja: conviene elegir corto y no casarse con la cuota.";
}

export function marketTypePriority(type: MarketType): number {
  const priority: Record<MarketType, number> = {
    home_win: 1,
    draw: 2,
    away_win: 3,
    over_2_5_goals: 4,
    under_2_5_goals: 5,
    both_score: 6,
    over_4_5_cards: 7,
    goal_after_80: 8
  };

  return priority[type];
}
