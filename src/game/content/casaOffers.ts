import { createRng, shuffle } from "../core/rng";
import { isCabalaUpgradeable } from "./cabalaUpgrades";

export type CasaOfferEffect =
  | {
      readonly kind: "saldo_now";
      readonly amount: number;
    }
  | {
      readonly kind: "next_shop_discount";
      readonly discountRate: number;
    }
  | {
      readonly kind: "free_reroll";
      readonly count: number;
    }
  | {
      readonly kind: "next_hard_market_payout";
      readonly multiplier: number;
    }
  | {
      readonly kind: "next_date_mufa_payout";
      readonly multiplier: number;
    }
  | {
      readonly kind: "clear_modifier";
    }
  | {
      readonly kind: "upgrade_cabala";
    }
  | {
      readonly kind: "reveal_info";
    };

export interface CasaOfferDefinition {
  readonly id: string;
  readonly title: string;
  readonly flavor: string;
  readonly effectText: string;
  readonly effects: readonly CasaOfferEffect[];
}

export const CASA_OFFERS: readonly CasaOfferDefinition[] = [
  {
    id: "saldo-ahora",
    title: "+saldo ahora",
    flavor: "La ventanilla deja billetes doblados.",
    effectText: "+35 saldo inmediato.",
    effects: [{ kind: "saldo_now", amount: 35 }]
  },
  {
    id: "descuento-shop",
    title: "Cajón barato",
    flavor: "El cajón abre sin quejarse tanto.",
    effectText: "Próxima compra del shop -20%.",
    effects: [{ kind: "next_shop_discount", discountRate: 0.2 }]
  },
  {
    id: "reroll-gratis",
    title: "Revolver gratis",
    flavor: "La Casa mira para otro lado un segundo.",
    effectText: "Un reroll gratis.",
    effects: [{ kind: "free_reroll", count: 1 }]
  },
  {
    id: "rojo-paga-mas",
    title: "Rojo paga más",
    flavor: "Las cuotas difíciles brillan raro.",
    effectText: "Mercados de cuota 3.00+ pagan 25% extra.",
    effects: [{ kind: "next_hard_market_payout", multiplier: 1.25 }]
  },
  {
    id: "mas-mufa-mas-pago",
    title: "Más mufa, más pago",
    flavor: "La Casa sube la persiana apenas.",
    effectText: "Próximo boleto paga 15% extra.",
    effects: [{ kind: "next_date_mufa_payout", multiplier: 1.15 }]
  },
  {
    id: "limpiar-fecha",
    title: "Limpiar la fecha",
    flavor: "Borran una marca de la pizarra.",
    effectText: "Quita el modificador especial actual.",
    effects: [{ kind: "clear_modifier" }]
  },
  {
    id: "mejorar-cabala",
    title: "Subir cábala",
    flavor: "El objeto pesa más que antes.",
    effectText: "Mejora una cábala compatible.",
    effects: [{ kind: "upgrade_cabala" }]
  },
  {
    id: "info-extra",
    title: "Dato de pasillo",
    flavor: "Alguien dejó una marca al lado de las cuotas.",
    effectText: "Revela más detalle en la próxima fecha.",
    effects: [{ kind: "reveal_info" }]
  }
];

export function generateCasaOffers(input: {
  readonly seed: string;
  readonly fecha: number;
  readonly ownedCabalaIds: readonly string[];
  readonly upgradedCabalaIds: readonly string[];
  readonly count?: number;
}): readonly CasaOfferDefinition[] {
  const rng = createRng(`${input.seed}:casa-offers:${input.fecha}`);
  const hasUpgradeableCabala = input.ownedCabalaIds.some(
    (cabalaId) =>
      isCabalaUpgradeable(cabalaId) &&
      !input.upgradedCabalaIds.includes(cabalaId)
  );
  const pool = hasUpgradeableCabala
    ? CASA_OFFERS
    : CASA_OFFERS.filter((offer) => offer.id !== "mejorar-cabala");
  const [shuffled] = shuffle(rng, pool);

  return shuffled.slice(0, input.count ?? 3);
}
