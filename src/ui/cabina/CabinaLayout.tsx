import { useEffect } from "react";

import type { PropsWithChildren, ReactNode } from "react";

import { playCabinaSound, startCabinaAudio } from "../audio/audioManager";
import { useGameStore } from "../../state/useGameStore";
import {
  AltarShelf,
  CabalaDrawer,
  CrtScreen,
  FixtureBoard,
  LockedDoor,
  PhoneBox,
  RadioBox,
  TerminalFrame,
  TicketPrinter
} from "./CabinaObjects";

interface CabinaLayoutProps {
  readonly topbar: ReactNode;
  readonly feedPanel: ReactNode;
}

export function CabinaLayout({
  children,
  feedPanel,
  topbar
}: PropsWithChildren<CabinaLayoutProps>) {
  const run = useGameStore((state) => state.run);
  const activeSurface = useGameStore((state) => state.activeSurface);
  const roomMessage = useGameStore((state) => state.roomMessage);
  const ritualPulse = useGameStore((state) => state.ritualPulse);
  const interactWithRoom = useGameStore((state) => state.interactWithRoom);
  const runPhase = run?.phase;
  const runFecha = run?.fecha;

  useEffect(() => {
    const terminalScreen = document.querySelector<HTMLElement>(
      ".cabina-terminal-screen"
    );

    if (terminalScreen) {
      terminalScreen.scrollTop = 0;
    }

    window.scrollTo(0, 0);
  }, [activeSurface, runFecha, runPhase]);

  const handleInteract = (
    interactionId:
      | "terminal"
      | "printer"
      | "crt"
      | "phone"
      | "shop"
      | "door"
      | "fixtureBoard"
      | "altar"
      | "radio"
  ) => {
    startCabinaAudio();

    if (interactionId === "phone") {
      playCabinaSound("phoneRing");
    } else if (interactionId === "printer") {
      playCabinaSound("ticketPrint");
    } else {
      playCabinaSound("terminalClick");
    }

    interactWithRoom(interactionId);
  };

  return (
    <section
      className={`cabina-layout ${ritualPulse ? "is-ritual" : ""}`}
      data-surface={activeSurface}
      aria-label="Cabina de apuestas"
    >
      <div className="cabina-backdrop" aria-hidden="true">
        <div className="cabina-wall cabina-wall--left" />
        <div className="cabina-wall cabina-wall--right" />
        <div className="cabina-floor" />
        <div className="cabina-light" />
      </div>

      <div className="cabina-grid">
        <section className="cabina-fixture-shell" aria-label="Pizarra">
          <FixtureBoard
            cierre={run?.closure.targetGuita ?? "-"}
            fecha={run?.fecha ?? "-"}
            onClick={() => handleInteract("fixtureBoard")}
          />
          <RadioBox onClick={() => handleInteract("radio")} />
        </section>

        <TerminalFrame
          topbar={topbar}
          underConsole={
            <>
              <TicketPrinter onClick={() => handleInteract("printer")} />
              <CabalaDrawer onClick={() => handleInteract("shop")} />
            </>
          }
          onOpenTerminal={() => handleInteract("terminal")}
        >
          {children}
        </TerminalFrame>

        <aside className="cabina-side-shell" aria-label="Panel lateral">
          <CrtScreen onClick={() => handleInteract("crt")}>
            {feedPanel}
          </CrtScreen>

          <div className="cabina-side-controls">
            <PhoneBox onClick={() => handleInteract("phone")} />
            <LockedDoor onClick={() => handleInteract("door")} />
          </div>

          <AltarShelf onClick={() => handleInteract("altar")} />
        </aside>
      </div>

      <p className="cabina-message" aria-live="polite">
        {roomMessage}
      </p>
    </section>
  );
}
