import type { CabalaDefinition } from "../core/relics";

export const UPGRADEABLE_CABALA_IDS = [
  "radio-am",
  "silbato-flojo",
  "boleto-grapado",
  "moneda-pegada",
  "reloj-atrasado"
] as const;

export type UpgradeableCabalaId = (typeof UPGRADEABLE_CABALA_IDS)[number];

export interface CabalaUpgradeInfo {
  readonly cabalaId: UpgradeableCabalaId;
  readonly label: string;
  readonly effectText: string;
}

export const CABALA_UPGRADES: readonly CabalaUpgradeInfo[] = [
  {
    cabalaId: "radio-am",
    label: "Radio AM afinada",
    effectText: "Cobro final sube 18%."
  },
  {
    cabalaId: "silbato-flojo",
    label: "Silbato más flojo",
    effectText: "Suma 2 tarjetas."
  },
  {
    cabalaId: "boleto-grapado",
    label: "Grapas dobles",
    effectText: "Sistema parcial sube 40%."
  },
  {
    cabalaId: "moneda-pegada",
    label: "Moneda marcada",
    effectText: "Cerrar boletos cuesta 18% menos."
  },
  {
    cabalaId: "reloj-atrasado",
    label: "Reloj trabado",
    effectText: "Da 1 boleto extra."
  }
];

export function isCabalaUpgradeable(cabalaId: string): boolean {
  return UPGRADEABLE_CABALA_IDS.includes(cabalaId as UpgradeableCabalaId);
}

export function getCabalaUpgradeInfo(
  cabalaId: string
): CabalaUpgradeInfo | undefined {
  return CABALA_UPGRADES.find((upgrade) => upgrade.cabalaId === cabalaId);
}

export function applyCabalaUpgrade(cabala: CabalaDefinition): CabalaDefinition {
  switch (cabala.id) {
    case "radio-am":
      return {
        ...cabala,
        name: `${cabala.name}+`,
        rulesText: "Si pega el boleto, el cobro final sube 18%.",
        effects: [{ kind: "ticket_payout_multiplier", multiplier: 1.18 }]
      };
    case "silbato-flojo":
      return {
        ...cabala,
        name: `${cabala.name}+`,
        rulesText: "Los boletos con más de 4.5 tarjetas suman 2 tarjetas.",
        effects: [
          {
            kind: "cards_modifier",
            marketTypes: ["over_4_5_cards"],
            amount: 2
          }
        ]
      };
    case "boleto-grapado":
      return {
        ...cabala,
        name: `${cabala.name}+`,
        rulesText: "SISTEMA paga 40% más en rescate y parcial.",
        effects: [
          {
            kind: "ticket_mode_tier_multiplier",
            mode: "sistema",
            tierKinds: ["recovery", "partial"],
            multiplier: 1.4
          }
        ]
      };
    case "moneda-pegada":
      return {
        ...cabala,
        name: `${cabala.name}+`,
        rulesText: "Cerrar boletos cuesta 18% menos.",
        effects: [{ kind: "stake_discount", discountRate: 0.18 }]
      };
    case "reloj-atrasado":
      return {
        ...cabala,
        name: `${cabala.name}+`,
        rulesText: "Da 1 boleto extra en la próxima fecha.",
        effects: [{ kind: "deadline_extension", seconds: 16 }]
      };
    default:
      return cabala;
  }
}

export function applyCabalaUpgrades(
  cabalas: readonly CabalaDefinition[],
  upgradedCabalaIds: readonly string[]
): readonly CabalaDefinition[] {
  const upgradedIds = new Set(upgradedCabalaIds);

  return cabalas.map((cabala) =>
    upgradedIds.has(cabala.id) ? applyCabalaUpgrade(cabala) : cabala
  );
}
