import type { MarketOption } from "../../game/core/markets";
import { getMarketRisk } from "../cabina/readability";

interface MarketCardProps {
  readonly market: MarketOption;
  readonly reason: string;
  readonly guided: boolean;
  readonly recommended: boolean;
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly onToggle: (marketId: string) => void;
}

export function MarketCard({
  disabled,
  guided,
  market,
  onToggle,
  reason,
  recommended,
  selected
}: MarketCardProps) {
  const risk = getMarketRisk(market);

  return (
    <button
      aria-pressed={selected}
      className="market-card"
      data-guided={guided}
      data-recommended={recommended}
      data-risk={risk.level}
      data-selected={selected}
      data-state={disabled ? "disabled" : selected ? "selected" : "available"}
      data-testid={`market-${market.id}`}
      disabled={disabled}
      type="button"
      onClick={() => onToggle(market.id)}
    >
      <span className="market-card-topline">
        <span className="market-label">{market.label}</span>
        <span className="risk-pill">{risk.label}</span>
      </span>
      <span className="market-card-meta">
        <span className="market-odds">
          Cuota {market.decimalOdds.toFixed(2)}
        </span>
        {recommended ? (
          <span className="market-recommended">Recomendada</span>
        ) : null}
      </span>
      <span className="market-reason">
        <strong>Por qué:</strong> {reason}
      </span>
      <span className="market-hint">{market.hint}</span>
    </button>
  );
}
