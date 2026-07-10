import type { MatchdayModifier } from "../core/matches";

export const BOSS_DATE_MODIFIERS: Record<number, MatchdayModifier> = {
  3: {
    id: "boss-clasico-barrio",
    name: "CLÁSICO DE BARRIO",
    explanation: "Más roce, más mufa: tarjetas y 80+ pesan fuerte.",
    icon: "⚔",
    stamp: "FECHA JEFE",
    impactText: "CLÁSICO DE BARRIO",
    expectedCardsDelta: 1.4,
    lateDramaDelta: 0.16,
    probabilityDeltas: {
      over_4_5_cards: 0.18,
      goal_after_80: 0.08,
      draw: 0.04
    },
    boss: {
      kind: "boss",
      title: "FECHA JEFE",
      rule: "Tarjetas y 80+ pegan más.",
      reward: "Sobrevivir suma +10% al boleto ganador.",
      tags: ["tarjetas", "90+", "mufa"],
      payoutMultiplier: 1.1
    }
  },
  5: {
    id: "boss-cierre-final",
    name: "CIERRE FINAL",
    explanation: "La Casa aprieta la máquina: un tiro grande o nada.",
    icon: "!",
    stamp: "CIERRE FINAL",
    impactText: "UN TIRO GRANDE",
    expectedCardsDelta: 0.9,
    lateDramaDelta: 0.22,
    probabilityDeltas: {
      over_4_5_cards: 0.1,
      goal_after_80: 0.12,
      both_score: 0.04
    },
    boss: {
      kind: "final",
      title: "CIERRE FINAL",
      rule: "Un boleto. Multiplicadores más violentos.",
      reward: "Ganarle a la Casa cierra la noche.",
      tags: ["boss", "mufa", "90+"],
      payoutMultiplier: 1.2,
      maxTickets: 1
    }
  }
};

export function getBossDateModifier(
  fecha: number
): MatchdayModifier | undefined {
  return BOSS_DATE_MODIFIERS[fecha];
}
