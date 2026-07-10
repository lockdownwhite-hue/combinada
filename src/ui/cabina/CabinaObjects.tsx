import type { PropsWithChildren, ReactNode } from "react";

interface TerminalFrameProps extends PropsWithChildren {
  readonly topbar: ReactNode;
  readonly underConsole: ReactNode;
  readonly onOpenTerminal: () => void;
}

interface CabinaObjectProps {
  readonly onClick: () => void;
}

interface FixtureBoardProps extends CabinaObjectProps {
  readonly fecha: number | string;
  readonly cierre: number | string;
}

interface CrtScreenProps extends CabinaObjectProps {
  readonly children: ReactNode;
}

export function TerminalFrame({
  children,
  onOpenTerminal,
  topbar,
  underConsole
}: TerminalFrameProps) {
  return (
    <section
      className="cabina-terminal-shell terminal-frame"
      aria-label="Terminal"
    >
      <div className="terminal-bezel" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      {topbar}
      <button
        className="cabina-terminal-tab"
        data-testid="cabina-terminal"
        type="button"
        onClick={onOpenTerminal}
      >
        Terminal central
      </button>
      <div className="cabina-terminal-screen">{children}</div>
      <div className="cabina-under-console">{underConsole}</div>
    </section>
  );
}

export function FixtureBoard({ cierre, fecha, onClick }: FixtureBoardProps) {
  return (
    <button
      className="cabina-prop cabina-board fixture-board"
      data-testid="cabina-fixture"
      type="button"
      onClick={onClick}
    >
      <span className="cabina-prop-title">Pizarra</span>
      <svg
        aria-hidden="true"
        className="cabina-object-svg fixture-board-svg"
        viewBox="0 0 120 72"
      >
        <rect
          className="fixture-board-frame"
          height="66"
          width="114"
          x="3"
          y="3"
        />
        <path d="M16 20h88M16 36h88M16 52h58" />
        <path d="M32 12v50M74 12v50" />
      </svg>
      <span>Fecha {fecha}</span>
      <span>Objetivo {cierre} saldo</span>
    </button>
  );
}

export function RadioBox({ onClick }: CabinaObjectProps) {
  return (
    <button
      className="cabina-prop cabina-radio radio-box"
      data-testid="cabina-radio"
      type="button"
      onClick={onClick}
    >
      <span className="cabina-prop-title">Radio AM</span>
      <span className="radio-speaker" aria-hidden="true" />
      <span className="radio-dial" aria-hidden="true" />
      <span>ruido bajo</span>
    </button>
  );
}

export function TicketPrinter({ onClick }: CabinaObjectProps) {
  return (
    <button
      className="cabina-prop cabina-printer ticket-printer"
      data-testid="cabina-printer"
      type="button"
      onClick={onClick}
    >
      <span className="cabina-prop-title">Impresora</span>
      <span className="printer-mouth" aria-hidden="true" />
      <span className="printer-paper" aria-hidden="true">
        boleto
      </span>
      <span className="printer-status">térmica</span>
    </button>
  );
}

export function CabalaDrawer({ onClick }: CabinaObjectProps) {
  return (
    <button
      className="cabina-prop cabina-drawer cabala-drawer"
      data-testid="cabina-shop"
      type="button"
      onClick={onClick}
    >
      <span className="cabina-prop-title">Cajón</span>
      <span className="drawer-slats" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span>Cábalas</span>
    </button>
  );
}

export function CrtScreen({ children, onClick }: CrtScreenProps) {
  return (
    <section className="cabina-crt-shell crt-screen" aria-label="CRT en vivo">
      <button
        className="cabina-crt-header"
        data-testid="cabina-crt"
        type="button"
        onClick={onClick}
      >
        CRT en vivo
      </button>
      <div className="crt-glass">
        <div className="cabina-crt-screen">{children}</div>
      </div>
    </section>
  );
}

export function PhoneBox({ onClick }: CabinaObjectProps) {
  return (
    <button
      className="cabina-prop cabina-phone phone-box"
      data-testid="cabina-phone"
      type="button"
      onClick={onClick}
    >
      <span className="cabina-prop-title">Teléfono</span>
      <svg
        aria-hidden="true"
        className="cabina-object-svg phone-svg"
        viewBox="0 0 96 64"
      >
        <path d="M18 29c6-12 54-12 60 0l-8 11H26z" />
        <path d="M33 39h30l7 14H26z" />
        <path d="M38 29v10M58 29v10" />
      </svg>
      <span>La Casa</span>
    </button>
  );
}

export function LockedDoor({ onClick }: CabinaObjectProps) {
  return (
    <button
      className="cabina-prop cabina-door locked-door"
      data-testid="cabina-door"
      type="button"
      onClick={onClick}
    >
      <span className="cabina-prop-title">Salida</span>
      <span className="door-panel" aria-hidden="true">
        <span className="door-lock" />
      </span>
      <span>cerrada</span>
    </button>
  );
}

export function AltarShelf({ onClick }: CabinaObjectProps) {
  return (
    <button
      className="cabina-prop cabina-altar altar-shelf"
      data-testid="cabina-altar"
      type="button"
      onClick={onClick}
    >
      <span className="cabina-prop-title">Repisa</span>
      <span className="altar-paper-stack" aria-hidden="true" />
      <span>boletos viejos</span>
    </button>
  );
}
