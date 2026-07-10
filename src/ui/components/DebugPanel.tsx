import { useGameStore } from "../../state/useGameStore";

export function DebugPanel() {
  const run = useGameStore((state) => state.run);
  const localPlayerId = useGameStore((state) => state.localPlayerId);
  const selectedMarketIds = useGameStore((state) => state.selectedMarketIds);
  const stake = useGameStore((state) => state.stake);
  const now = useGameStore((state) => state.now);
  const matchResults = useGameStore((state) => state.matchResults);
  const ticketResolution = useGameStore((state) => state.ticketResolution);
  const resolutionPlayback = useGameStore((state) => state.resolutionPlayback);
  const ownedCabalaIds = useGameStore((state) => state.ownedCabalaIds);
  const equippedCabalaIds = useGameStore((state) => state.equippedCabalaIds);
  const shopOfferIds = useGameStore((state) => state.shopOfferIds);

  return (
    <section className="panel debug-panel" aria-labelledby="debug-title">
      <h2 id="debug-title">Debug</h2>
      <pre>
        {JSON.stringify(
          {
            now,
            stake,
            localPlayerId,
            selectedMarketIds,
            phase: run?.phase ?? null,
            seed: run?.seed ?? null,
            fecha: run?.fecha ?? null,
            guita: run?.guita ?? null,
            closure: run?.closure ?? null,
            activeTicket: run?.activeTicket ?? null,
            actionLog: run?.actionLog ?? [],
            resolutionPlayback,
            ownedCabalaIds,
            equippedCabalaIds,
            shopOfferIds,
            matchResults,
            ticketResolution
          },
          null,
          2
        )}
      </pre>
    </section>
  );
}
