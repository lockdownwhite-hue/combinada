import { ActionButton } from "../components/ActionButton";
import { useGameStore } from "../../state/useGameStore";
import { playCabinaSound } from "../audio/audioManager";

export function CasaOffersScreen() {
  const run = useGameStore((state) => state.run);
  const pendingCasaOffers = useGameStore((state) => state.pendingCasaOffers);
  const chooseCasaOffer = useGameStore((state) => state.chooseCasaOffer);

  if (!run) {
    return null;
  }

  const handleChoose = (offerId: string) => {
    playCabinaSound("terminalClick");
    chooseCasaOffer(offerId);
  };

  return (
    <section className="casa-offers-screen" aria-labelledby="casa-offers-title">
      <div className="panel casa-offers-panel">
        <p className="brand-kicker">Entre cierres</p>
        <h2 id="casa-offers-title">La Casa ofrece</h2>
        <div className="next-action-strip">Elegí qué te ofrece la Casa.</div>

        <div className="casa-offer-grid">
          {pendingCasaOffers.map((offer) => (
            <article className="casa-offer-card" key={offer.id}>
              <header>
                <h3>{offer.title}</h3>
                <span className="offer-impact-chip">
                  {formatOfferImpact(offer)}
                </span>
              </header>
              <p className="cabala-flavor">{offer.flavor}</p>
              <p className="cabala-rule">{offer.effectText}</p>
              <ActionButton
                variant="primary"
                onClick={() => handleChoose(offer.id)}
              >
                Elegir
              </ActionButton>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function formatOfferImpact(offer: {
  readonly effects: readonly { readonly kind: string }[];
}): string {
  const kind = offer.effects[0]?.kind;

  return (
    {
      saldo_now: "Saldo ahora",
      next_shop_discount: "Economía",
      free_reroll: "Economía",
      next_hard_market_payout: "Riesgo paga más",
      next_date_mufa_payout: "Más riesgo",
      clear_modifier: "Limpia la fecha",
      upgrade_cabala: "Mejora build",
      reveal_info: "Más lectura"
    }[kind ?? ""] ?? "Oferta"
  );
}
