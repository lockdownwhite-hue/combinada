import { createRng, nextInt } from "../core/rng";
import { getBossDateModifier } from "./bossDates";

import type { MatchdayModifier } from "../core/matches";

export const MATCHDAY_MODIFIERS: readonly MatchdayModifier[] = [
  {
    id: "clasico-chico",
    name: "Clásico chico",
    explanation: "Partidos cerrados, piernas largas y resultado duro.",
    icon: "⚔",
    stamp: "CLÁSICO CHICO",
    impactText: "MÁS ROCE",
    expectedCardsDelta: 0.6,
    probabilityDeltas: {
      draw: 0.04,
      over_4_5_cards: 0.08
    }
  },
  {
    id: "fecha-mufa",
    name: "Fecha mufa",
    explanation: "La Casa marca raro: finales calientes y cuotas torcidas.",
    icon: "!",
    stamp: "FECHA MUFA",
    impactText: "MÁS RAREZA",
    expectedCardsDelta: 0.85,
    lateDramaDelta: 0.1,
    probabilityDeltas: {
      draw: 0.03,
      over_4_5_cards: 0.08,
      goal_after_80: 0.07
    }
  },
  {
    id: "visitantes-fuertes",
    name: "Visitantes fuertes",
    explanation: "La ruta no pesa tanto: los visitantes pagan menos de punto.",
    icon: "➜",
    stamp: "VISITANTES FUERTES",
    impactText: "VISITA MÁS CERCA",
    probabilityDeltas: {
      home_win: -0.05,
      away_win: 0.08
    }
  },
  {
    id: "arbitros-tarjeteros",
    name: "Árbitros tarjeteros",
    explanation: "Silbato sensible: cualquier choque puede valer amarilla.",
    icon: "▰",
    stamp: "ÁRBITROS TARJETEROS",
    impactText: "MÁS TARJETAS",
    expectedCardsDelta: 1.6,
    probabilityDeltas: {
      over_4_5_cards: 0.16
    }
  },
  {
    id: "canchas-pesadas",
    name: "Canchas pesadas",
    explanation: "Piso lento, pelota corta y apuestas under con más aire.",
    icon: "⌄",
    stamp: "CANCHAS PESADAS",
    impactText: "MENOS GOLES",
    expectedGoalsDelta: -0.22,
    expectedCardsDelta: 0.35,
    probabilityDeltas: {
      over_2_5_goals: -0.1,
      under_2_5_goals: 0.1,
      over_4_5_cards: 0.04
    }
  },
  {
    id: "cierre-abierto",
    name: "Cierre abierto",
    explanation: "La Casa abre la mano tarde: los finales pagan drama.",
    icon: "◷",
    stamp: "CIERRE ABIERTO",
    impactText: "FINAL LARGO",
    lateDramaDelta: 0.2,
    probabilityDeltas: {
      goal_after_80: 0.1,
      both_score: 0.03
    }
  },
  {
    id: "noche-de-var",
    name: "Noche de VAR",
    explanation: "Todo tarda un poco más: goles revisados y cuotas raras.",
    icon: "VAR",
    stamp: "NOCHE DE VAR",
    impactText: "REVISIONES RARAS",
    lateDramaDelta: 0.12,
    probabilityDeltas: {
      draw: 0.03,
      goal_after_80: 0.06
    }
  }
];

export function selectMatchdayModifier(
  seed: string,
  fecha: number
): MatchdayModifier {
  const bossModifier = getBossDateModifier(fecha);

  if (bossModifier) {
    return bossModifier;
  }

  const rng = createRng(`${seed}:fecha:${fecha}:modifier`);
  const [index] = nextInt(rng, 0, MATCHDAY_MODIFIERS.length - 1);

  return MATCHDAY_MODIFIERS[index];
}
