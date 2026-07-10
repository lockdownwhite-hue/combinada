import type { CabalaDefinition } from "../core/relics";

export const CABALA_DEFINITIONS: readonly CabalaDefinition[] = [
  {
    id: "camisa-transpirada",
    name: "Camisa Transpirada",
    category: "localia",
    rarity: "comun",
    cost: 28,
    flavorText: "No se lava desde un ascenso por escritorio.",
    rulesText: "Local gana paga 14% extra.",
    buildTags: ["localía"],
    effects: [
      {
        kind: "market_payout_multiplier",
        marketTypes: ["home_win"],
        multiplier: 1.14
      }
    ]
  },
  {
    id: "radio-am",
    name: "Radio AM",
    category: "mufa",
    rarity: "comun",
    cost: 24,
    flavorText: "Relata tarde, pero relata con fe.",
    rulesText: "Si pega el boleto, el cobro final sube 10%.",
    buildTags: ["mufa"],
    effects: [
      {
        kind: "ticket_payout_multiplier",
        multiplier: 1.1
      }
    ]
  },
  {
    id: "var-bendito",
    name: "VAR Bendito",
    category: "var",
    rarity: "epica",
    cost: 64,
    flavorText: "La cabina mira la jugada que nadie vio.",
    rulesText:
      "Una vez por fecha, una pierna fallida de resultado tiene 60% de torcerse; si salva, el cobro queda al 70%.",
    buildTags: ["VAR"],
    effects: [
      {
        kind: "leg_win_override",
        marketTypes: ["home_win", "draw", "away_win"],
        maxUses: 1,
        successChance: 0.6,
        payoutMultiplier: 0.7,
        reason: "el VAR encontró un cierre que la Casa no quería mostrar."
      }
    ]
  },
  {
    id: "ticket-manchado",
    name: "Ticket Manchado",
    category: "ticket_insurance",
    rarity: "rara",
    cost: 42,
    flavorText: "Tinta, café y algo que mejor no preguntar.",
    rulesText: "Si falla una sola pata, queda VOID y recuperás 55%.",
    buildTags: ["seguro"],
    effects: [
      {
        kind: "failed_leg_insurance",
        maxFailedLegs: 1,
        refundRate: 0.55
      }
    ]
  },
  {
    id: "boleto-grapado",
    name: "Boleto Grapado",
    category: "ticket_insurance",
    rarity: "comun",
    cost: 29,
    flavorText: "Dos grapas y una promesa de no romperse.",
    rulesText: "SISTEMA paga 25% más en rescate y parcial.",
    buildTags: ["sistema", "seguro"],
    effects: [
      {
        kind: "ticket_mode_tier_multiplier",
        mode: "sistema",
        tierKinds: ["recovery", "partial"],
        multiplier: 1.25
      }
    ]
  },
  {
    id: "santo-del-90-6",
    name: "Santo del 90+6",
    category: "late_goal",
    rarity: "epica",
    cost: 58,
    flavorText: "La estampita viene doblada justo en el descuento.",
    rulesText:
      "Si jugás gol después del 80 y no aparece, tiene 65% de forzar uno al 96.",
    buildTags: ["90+"],
    effects: [
      {
        kind: "late_goal_grant",
        marketTypes: ["goal_after_80"],
        minute: 96,
        onlyIfMissing: true,
        successChance: 0.65
      }
    ]
  },
  {
    id: "arbitro-protagonista",
    name: "Árbitro Protagonista",
    category: "tarjetas",
    rarity: "rara",
    cost: 36,
    flavorText: "Tiene silbato, ego y ganas de salir en el resumen.",
    rulesText: "Los boletos con más de 4.5 tarjetas suman 2 tarjetas.",
    buildTags: ["tarjetas"],
    effects: [
      {
        kind: "cards_modifier",
        marketTypes: ["over_4_5_cards"],
        amount: 2
      }
    ]
  },
  {
    id: "clasico-no-se-juega",
    name: "Clásico no se juega",
    category: "mufa",
    rarity: "maldita",
    cost: 18,
    flavorText: "Se gana, se empata o se embarran todos.",
    rulesText: "Suma 1 tarjeta en mercados de resultado y sube el cobro 5%.",
    buildTags: ["mufa", "tarjetas"],
    effects: [
      {
        kind: "cards_modifier",
        marketTypes: ["home_win", "draw", "away_win"],
        amount: 1
      },
      {
        kind: "ticket_payout_multiplier",
        multiplier: 1.05
      }
    ]
  },
  {
    id: "bufanda-del-ascenso",
    name: "Bufanda del Ascenso",
    category: "underdog",
    rarity: "rara",
    cost: 48,
    flavorText: "Pica en el cuello como tabla de promedios.",
    rulesText:
      "Una pierna con cuota 3.20 o más tiene 50% de torcerse; si salva, el cobro queda al 75%.",
    buildTags: ["underdog"],
    effects: [
      {
        kind: "leg_win_override",
        minDecimalOdds: 3.2,
        maxUses: 1,
        successChance: 0.5,
        payoutMultiplier: 0.75,
        reason: "la bufanda empujó al que venía de punto."
      }
    ]
  },
  {
    id: "el-primo-que-sabe",
    name: "El Primo que Sabe",
    category: "economy_shop",
    rarity: "comun",
    cost: 30,
    flavorText: "No acierta nunca, pero consigue precio.",
    rulesText: "Las compras del shop cuestan 15% menos.",
    buildTags: ["economía"],
    effects: [
      {
        kind: "shop_discount",
        discountRate: 0.15
      }
    ]
  },
  {
    id: "cancha-pesada",
    name: "Cancha Pesada",
    category: "under_over_goles",
    rarity: "rara",
    cost: 34,
    flavorText: "La pelota no rueda, pide permiso.",
    rulesText: "Los boletos de goles totales restan 1 gol al resultado.",
    buildTags: ["under", "goles"],
    effects: [
      {
        kind: "goal_total_modifier",
        marketTypes: ["over_2_5_goals", "under_2_5_goals"],
        amount: -1
      }
    ]
  },
  {
    id: "medias-sin-lavar",
    name: "Medias sin lavar",
    category: "mufa",
    rarity: "comun",
    cost: 22,
    flavorText: "Huelen a vestuario chico y promesa grande.",
    rulesText: "Si pega la combinada, el cobro final sube 8%.",
    buildTags: ["mufa"],
    effects: [
      {
        kind: "ticket_payout_multiplier",
        multiplier: 1.08
      }
    ]
  },
  {
    id: "reloj-atrasado",
    name: "Reloj Atrasado",
    category: "economy_shop",
    rarity: "comun",
    cost: 20,
    flavorText: "La Casa mira la hora, pero este reloj mira otra cosa.",
    rulesText: "Da 1 boleto extra en la próxima fecha.",
    buildTags: ["economía"],
    effects: [
      {
        kind: "deadline_extension",
        seconds: 10
      }
    ]
  },
  {
    id: "silbato-flojo",
    name: "Silbato Flojo",
    category: "tarjetas",
    rarity: "comun",
    cost: 26,
    flavorText: "Cada roce suena como deuda vencida.",
    rulesText: "Los boletos con más de 4.5 tarjetas suman 1 tarjeta.",
    buildTags: ["tarjetas"],
    effects: [
      {
        kind: "cards_modifier",
        marketTypes: ["over_4_5_cards"],
        amount: 1
      }
    ]
  },
  {
    id: "silbato-torcido",
    name: "Silbato Torcido",
    category: "tarjetas",
    rarity: "rara",
    cost: 38,
    flavorText: "Suena antes de que exista la falta.",
    rulesText: "Tarjetas suma 1 y paga 8% extra.",
    buildTags: ["tarjetas"],
    effects: [
      {
        kind: "cards_modifier",
        marketTypes: ["over_4_5_cards"],
        amount: 1
      },
      {
        kind: "market_payout_multiplier",
        marketTypes: ["over_4_5_cards"],
        multiplier: 1.08
      }
    ]
  },
  {
    id: "mate-lavado",
    name: "Mate Lavado",
    category: "under_over_goles",
    rarity: "comun",
    cost: 21,
    flavorText: "No despierta a nadie, menos a los nueves.",
    rulesText: "Los boletos de goles totales restan 1 gol al resultado.",
    buildTags: ["under", "goles"],
    effects: [
      {
        kind: "goal_total_modifier",
        marketTypes: ["under_2_5_goals", "over_2_5_goals"],
        amount: -1
      }
    ]
  },
  {
    id: "botines-prestados",
    name: "Botines Prestados",
    category: "localia",
    rarity: "rara",
    cost: 40,
    flavorText: "Le quedan grandes, pero la tribuna aprieta.",
    rulesText:
      "Una pierna de local gana tiene 55% de torcerse; si salva, el cobro queda al 75%.",
    buildTags: ["localía"],
    effects: [
      {
        kind: "leg_win_override",
        marketTypes: ["home_win"],
        maxUses: 1,
        successChance: 0.55,
        payoutMultiplier: 0.75,
        reason: "la localía metió la punta cuando no quedaba nada."
      }
    ]
  },
  {
    id: "moneda-pegada",
    name: "Moneda Pegada",
    category: "economy_shop",
    rarity: "comun",
    cost: 25,
    flavorText: "No cae de canto: se queda con vos.",
    rulesText: "Cerrar boletos cuesta 10% menos.",
    buildTags: ["economía"],
    effects: [
      {
        kind: "stake_discount",
        discountRate: 0.1
      }
    ]
  },
  {
    id: "billetera-con-cinta",
    name: "Billetera con Cinta",
    category: "economy_shop",
    rarity: "comun",
    cost: 19,
    flavorText: "Abre poco, protesta mucho.",
    rulesText: "Rerollear el shop cuesta 5 de saldo menos.",
    buildTags: ["economía"],
    effects: [
      {
        kind: "reroll_discount",
        amount: 5
      }
    ]
  },
  {
    id: "ceniza-en-el-boleto",
    name: "Ceniza en el Boleto",
    category: "mufa",
    rarity: "maldita",
    cost: 16,
    flavorText: "La quemadura parece una firma.",
    rulesText: "El cobro sube 25%, pero los mercados de goles pierden 1 gol.",
    buildTags: ["mufa", "goles"],
    effects: [
      {
        kind: "ticket_payout_multiplier",
        multiplier: 1.25
      },
      {
        kind: "goal_total_modifier",
        marketTypes: ["over_2_5_goals", "under_2_5_goals"],
        amount: -1
      }
    ]
  },
  {
    id: "diario-del-lunes",
    name: "Diario del Lunes",
    category: "var",
    rarity: "rara",
    cost: 37,
    flavorText: "Trae el resultado explicado por un tipo que no estuvo.",
    rulesText: "Los empates pagan 20% extra.",
    buildTags: ["VAR"],
    effects: [
      {
        kind: "market_payout_multiplier",
        marketTypes: ["draw"],
        multiplier: 1.2
      }
    ]
  },
  {
    id: "cable-pelado",
    name: "Cable Pelado",
    category: "late_goal",
    rarity: "rara",
    cost: 33,
    flavorText: "El CRT chispea justo cuando sube el cartel.",
    rulesText:
      "Si jugás gol después del 80 y no aparece, tiene 55% de forzar uno al 83.",
    buildTags: ["90+"],
    effects: [
      {
        kind: "late_goal_grant",
        marketTypes: ["goal_after_80"],
        minute: 83,
        onlyIfMissing: true,
        successChance: 0.55
      }
    ]
  },
  {
    id: "parrilla-humeante",
    name: "Parrilla Humeante",
    category: "localia",
    rarity: "comun",
    cost: 27,
    flavorText: "El humo entra por el área chica.",
    rulesText: "Local gana paga 15% extra.",
    buildTags: ["localía"],
    effects: [
      {
        kind: "market_payout_multiplier",
        marketTypes: ["home_win"],
        multiplier: 1.15
      }
    ]
  },
  {
    id: "gualicho-visitante",
    name: "Gualicho Visitante",
    category: "underdog",
    rarity: "rara",
    cost: 44,
    flavorText: "Viaja en micro y baja con una cinta negra.",
    rulesText: "Visitante gana paga 25% extra.",
    buildTags: ["underdog", "directo"],
    effects: [
      {
        kind: "market_payout_multiplier",
        marketTypes: ["away_win"],
        multiplier: 1.25
      }
    ]
  },
  {
    id: "persiana-a-medio-bajar",
    name: "Persiana a Medio Bajar",
    category: "economy_shop",
    rarity: "rara",
    cost: 35,
    flavorText: "La Casa no cerró del todo, o eso quiere que creas.",
    rulesText: "Suma margen menor y abarata el shop 5%.",
    buildTags: ["economía"],
    effects: [
      {
        kind: "deadline_extension",
        seconds: 6
      },
      {
        kind: "shop_discount",
        discountRate: 0.05
      }
    ]
  },
  {
    id: "estampita-en-el-botin",
    name: "Estampita en el Botín",
    category: "ticket_insurance",
    rarity: "epica",
    cost: 55,
    flavorText: "No entra cómoda, pero algo tapa.",
    rulesText: "Si fallan hasta 2 piernas, recuperás 35% de la apuesta.",
    buildTags: ["seguro"],
    effects: [
      {
        kind: "failed_leg_insurance",
        maxFailedLegs: 2,
        refundRate: 0.35
      }
    ]
  },
  {
    id: "la-llamada-del-tio",
    name: "La Llamada del Tío",
    category: "var",
    rarity: "epica",
    cost: 52,
    flavorText: "Dice que no llames, pero llama él.",
    rulesText:
      "Una pierna de gol después del 80 tiene 55% de torcerse; si salva, el cobro queda al 70%.",
    buildTags: ["VAR", "90+"],
    effects: [
      {
        kind: "leg_win_override",
        marketTypes: ["goal_after_80"],
        maxUses: 1,
        successChance: 0.55,
        payoutMultiplier: 0.7,
        reason: "el teléfono sonó y agregaron seis minutos raros."
      }
    ]
  }
];
