import { getCabalaUpgradeInfo } from "../../game/content/cabalaUpgrades";
import {
  calculateCabalaRerollCost,
  calculateCabalaShopPrice,
  describeCabalaEffects
} from "../../game/core/relics";
import {
  getEffectiveCabalasByIds,
  getCabalasByIds,
  getShopRerollBaseCost,
  useGameStore
} from "../../state/useGameStore";
import { ActionButton } from "./ActionButton";

export function CabalaShop() {
  const run = useGameStore((state) => state.run);
  const shopOfferIds = useGameStore((state) => state.shopOfferIds);
  const ownedCabalaIds = useGameStore((state) => state.ownedCabalaIds);
  const equippedCabalaIds = useGameStore((state) => state.equippedCabalaIds);
  const upgradedCabalaIds = useGameStore((state) => state.upgradedCabalaIds);
  const freeShopRerolls = useGameStore((state) => state.freeShopRerolls);
  const temporaryShopDiscountRate = useGameStore(
    (state) => state.temporaryShopDiscountRate
  );
  const lastError = useGameStore((state) => state.lastError);
  const buyCabala = useGameStore((state) => state.buyCabala);
  const toggleEquipCabala = useGameStore((state) => state.toggleEquipCabala);
  const rerollShop = useGameStore((state) => state.rerollShop);

  const activeCabalas = getEffectiveCabalasByIds(
    equippedCabalaIds,
    upgradedCabalaIds
  );
  const offers = getCabalasByIds(shopOfferIds);
  const rerollCost =
    freeShopRerolls > 0
      ? 0
      : calculateCabalaRerollCost(getShopRerollBaseCost(), activeCabalas);

  return (
    <section className="panel shop-panel" aria-labelledby="shop-title">
      <header className="shop-header">
        <div>
          <h2 id="shop-title">Shop de cábalas</h2>
          <p className="muted">
            Tres opciones sobre la mesa. Comprá una y queda activa si hay lugar.
          </p>
        </div>
        <ActionButton
          disabled={!run || run.guita < rerollCost}
          onClick={rerollShop}
        >
          {freeShopRerolls > 0 ? "Reroll gratis" : `Reroll ${rerollCost}`}
        </ActionButton>
      </header>

      <div className="cabala-shop-grid">
        {offers.map((cabala) => {
          const owned = ownedCabalaIds.includes(cabala.id);
          const equipped = equippedCabalaIds.includes(cabala.id);
          const upgraded = upgradedCabalaIds.includes(cabala.id);
          const displayCabala = upgraded
            ? (getEffectiveCabalasByIds([cabala.id], upgradedCabalaIds)[0] ??
              cabala)
            : cabala;
          const basePrice = calculateCabalaShopPrice(
            displayCabala.cost,
            activeCabalas
          );
          const price = applyUiShopDiscount(
            basePrice,
            temporaryShopDiscountRate
          );
          const effectLine =
            describeCabalaEffects([displayCabala])[0] ??
            displayCabala.rulesText;
          const upgradeInfo = getCabalaUpgradeInfo(cabala.id);

          return (
            <article
              className="cabala-card"
              data-equipped={equipped}
              data-testid={`cabala-card-${cabala.id}`}
              key={cabala.id}
            >
              <header>
                <div>
                  <h3>{displayCabala.name}</h3>
                  <p className="cabala-meta">
                    {formatCabalaRarity(cabala.rarity)} ·{" "}
                    {formatCabalaCategory(cabala.category)}
                    {upgraded ? " · mejorada" : ""}
                  </p>
                </div>
                <span className="cabala-price">
                  {owned ? "comprada" : `${price} saldo`}
                </span>
              </header>

              <div className="build-tag-row" aria-label="Tags de build">
                {displayCabala.buildTags.map((tag) => (
                  <span className="build-tag-chip" key={tag}>
                    {tag}
                  </span>
                ))}
                {upgradeInfo ? (
                  <span className="build-tag-chip is-upgrade">mejorable</span>
                ) : null}
              </div>

              <p className="cabala-build-callout">
                Build de {formatBuildTags(displayCabala.buildTags)}:{" "}
                {buildPlayHint(displayCabala.buildTags)}
              </p>
              <p className="cabala-flavor">{displayCabala.flavorText}</p>
              <p className="cabala-rule">{effectLine}</p>

              {owned ? (
                <ActionButton
                  variant={equipped ? "danger" : "secondary"}
                  onClick={() => toggleEquipCabala(cabala.id)}
                >
                  {equipped ? "Activa" : "Equipar"}
                </ActionButton>
              ) : (
                <ActionButton
                  disabled={!run || run.guita < price}
                  variant="primary"
                  onClick={() => buyCabala(cabala.id)}
                >
                  Comprar
                </ActionButton>
              )}
            </article>
          );
        })}
      </div>

      {offers.length === 0 ? (
        <p className="muted">El cajón quedó vacío. Eso también es señal.</p>
      ) : null}
      {lastError ? <p className="error-text">{lastError}</p> : null}
    </section>
  );
}

function applyUiShopDiscount(basePrice: number, discountRate: number): number {
  return Math.max(1, Math.round(basePrice * (1 - Math.max(0, discountRate))));
}

function formatCabalaRarity(rarity: string): string {
  return (
    {
      comun: "común",
      rara: "rara",
      epica: "épica",
      maldita: "maldita"
    }[rarity] ?? rarity
  );
}

function formatCabalaCategory(category: string): string {
  return (
    {
      underdog: "underdog",
      tarjetas: "tarjetas",
      under_over_goles: "goles",
      var: "VAR",
      late_goal: "90+",
      localia: "localía",
      mufa: "mufa",
      ticket_insurance: "seguro",
      economy_shop: "economía"
    }[category] ?? category
  );
}

function formatBuildTags(tags: readonly string[]): string {
  return tags.map((tag) => (tag === "90+" ? "cierre tardío" : tag)).join(" + ");
}

function buildPlayHint(tags: readonly string[]): string {
  if (tags.includes("tarjetas")) {
    return "buscá árbitros tarjeteros y partidos picados.";
  }

  if (tags.includes("localía")) {
    return "priorizá locales fuertes y cuotas medias.";
  }

  if (tags.includes("VAR")) {
    return "aceptá mercados raros donde una revisión pueda salvarte.";
  }

  if (tags.includes("90+")) {
    return "mirá cierres abiertos y goles tarde.";
  }

  if (tags.includes("economía")) {
    return "comprá barato y hacé que cada fecha rinda más.";
  }

  if (tags.includes("seguro")) {
    return "podés bancar boletos picantes sin romperte entero.";
  }

  if (tags.includes("underdog")) {
    return "las cuotas altas empiezan a tener sentido.";
  }

  if (tags.includes("under")) {
    return "buscá ritmo trabado y canchas pesadas.";
  }

  if (tags.includes("goles")) {
    return "leé defensas flojas o partidos cerrados según la marca.";
  }

  return "cambia qué mercados conviene mirar primero.";
}
