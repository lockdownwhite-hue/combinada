import type { MarketDefinition } from "../core/markets";

export const MARKET_DEFINITIONS: readonly MarketDefinition[] = [
  {
    type: "home_win",
    label: "local gana",
    hint: "El de casa tiene que cerrar la noche arriba."
  },
  {
    type: "draw",
    label: "empate",
    hint: "Nadie se saca ventaja. La mufa firma tablas."
  },
  {
    type: "away_win",
    label: "visitante gana",
    hint: "El que viaja se lleva el saldo del barrio ajeno."
  },
  {
    type: "over_2_5_goals",
    label: "más de 2.5 goles",
    hint: "Necesitás tres gritos o más."
  },
  {
    type: "under_2_5_goals",
    label: "menos de 2.5 goles",
    hint: "Partido cerrado, dientes apretados."
  },
  {
    type: "both_score",
    label: "ambos convierten",
    hint: "Los dos arcos tienen que ensuciarse."
  },
  {
    type: "over_4_5_cards",
    label: "más de 4.5 tarjetas",
    hint: "Picante de piernas, amarillas y protestas."
  },
  {
    type: "goal_after_80",
    label: "gol después del 80",
    hint: "Drama tarde, cuando ya nadie respira bien."
  }
];
