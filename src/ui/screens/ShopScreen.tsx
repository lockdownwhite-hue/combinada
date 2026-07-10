import {
  getEffectiveCabalasByIds,
  useGameStore
} from "../../state/useGameStore";
import { ActionButton } from "../components/ActionButton";
import { ActiveCabalasPanel } from "../components/ActiveCabalasPanel";
import { CabalaShop } from "../components/CabalaShop";

export function ShopScreen() {
  const setActiveSurface = useGameStore((state) => state.setActiveSurface);
  const equippedCabalaIds = useGameStore((state) => state.equippedCabalaIds);
  const upgradedCabalaIds = useGameStore((state) => state.upgradedCabalaIds);
  const activeCabalas = getEffectiveCabalasByIds(
    equippedCabalaIds,
    upgradedCabalaIds
  );

  return (
    <section className="shop-screen" aria-labelledby="shop-screen-title">
      <div className="surface-toolbar">
        <h2 id="shop-screen-title">Cajón de cábalas</h2>
        <ActionButton onClick={() => setActiveSurface("terminal")}>
          Volver a la terminal
        </ActionButton>
      </div>
      <CabalaShop />
      <ActiveCabalasPanel cabalas={activeCabalas} />
    </section>
  );
}
