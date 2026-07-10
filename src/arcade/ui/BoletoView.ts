import Phaser from "phaser";

import { marketShortLabel } from "../bridge/coreBridge";
import {
  drawMarketGlyph,
  drawPaperNoise,
  drawStamp
} from "./proceduralVisuals";
import { COLORS, FONTS, PALETTE } from "./theme";

import type {
  ArcadeLegView,
  ArcadeSnapshot,
  ArcadeTicketTierView
} from "../bridge/coreBridge";
import type { TicketMode } from "../../game/core/ticketModes";

export const BOLETO_MODE_BUTTONS: readonly {
  readonly mode: TicketMode;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}[] = [
  { mode: "sistema", x: 254, y: 13, width: 92, height: 24 },
  { mode: "directo", x: 352, y: 13, width: 92, height: 24 },
  { mode: "seguro", x: 450, y: 13, width: 82, height: 24 }
];

export class BoletoView extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    snapshot: ArcadeSnapshot
  ) {
    super(scene, x, y);

    const ticket = snapshot.ticket;
    const frame = scene.add
      .rectangle(0, 0, 760, 142, PALETTE.paper, 1)
      .setOrigin(0)
      .setStrokeStyle(4, PALETTE.paperInk, 1);
    const paperTexture = drawPaperNoise(scene, 760, 142);
    const fold = scene.add
      .rectangle(0, 36, 760, 2, PALETTE.paperFiber, 0.45)
      .setOrigin(0);
    const title = scene.add.text(
      18,
      12,
      ticket.legs.length === 0 ? "SIN BOLETO" : `BOLETO ${ticket.modeLabel}`,
      {
        color: COLORS.paperInk,
        fontFamily: FONTS.mono,
        fontSize: "16px",
        fontStyle: "700"
      }
    );
    const modeBadge = drawModeBadge(scene, ticket);
    const content = drawTicketContent(scene, ticket, snapshot);

    this.add([frame, ...paperTexture, fold, title, ...modeBadge, ...content]);
    scene.add.existing(this);
  }
}

function drawTicketContent(
  scene: Phaser.Scene,
  ticket: ArcadeSnapshot["ticket"],
  snapshot: ArcadeSnapshot
): Phaser.GameObjects.GameObject[] {
  if (ticket.legs.length === 0) {
    return drawEmptyTicket(scene, ticket, snapshot);
  }

  if (ticket.legs.length === 1) {
    return drawOneLegTicket(scene, ticket);
  }

  return drawReadyTicket(scene, ticket);
}

function drawEmptyTicket(
  scene: Phaser.Scene,
  ticket: ArcadeSnapshot["ticket"],
  snapshot: ArcadeSnapshot
): Phaser.GameObjects.GameObject[] {
  const big = scene.add.text(18, 46, "ELEGÍ UN BOLETO", {
    color: COLORS.paperInk,
    fontFamily: FONTS.title,
    fontSize: "28px",
    fontStyle: "900"
  });
  const objective = scene.add.text(
    18,
    96,
    `OBJETIVO: ${money(ticket.target)}`,
    {
      color: "#8b2f26",
      fontFamily: FONTS.mono,
      fontSize: "17px",
      fontStyle: "900"
    }
  );
  const saldo = scene.add.text(
    252,
    96,
    `SALDO ACTUAL: ${money(snapshot.run?.guita ?? 0)}`,
    {
      color: COLORS.paperInk,
      fontFamily: FONTS.mono,
      fontSize: "17px",
      fontStyle: "900"
    }
  );
  const systemHint = scene.add.text(
    18,
    76,
    snapshot.run?.fecha === 1
      ? "LA CASA REPARTE 3 OPCIONES"
      : `${ticket.modeLabel}: ${selectedModeHint(ticket).toUpperCase()}`,
    {
      color: "#174e27",
      fontFamily: FONTS.mono,
      fontSize: "14px",
      fontStyle: "900"
    }
  );
  const locked = scene.add
    .text(606, 56, "SIN\nOFERTA", {
      align: "center",
      color: "#8b2f26",
      fontFamily: FONTS.title,
      fontSize: "18px",
      fontStyle: "900"
    })
    .setAngle(-7);

  return [big, systemHint, objective, saldo, locked];
}

function drawOneLegTicket(
  scene: Phaser.Scene,
  ticket: ArcadeSnapshot["ticket"]
): Phaser.GameObjects.GameObject[] {
  const firstLeg = ticket.legs[0];

  if (!firstLeg) {
    return [];
  }

  const cuota = scene.add.text(610, 12, `x${ticket.totalOdds.toFixed(2)}`, {
    color: COLORS.paperInk,
    fontFamily: FONTS.mono,
    fontSize: "28px",
    fontStyle: "700"
  });
  const leg = legLine(scene, 18, 48, firstLeg);
  const prompt = scene.add.text(224, 56, "SUMÁ UNA PATA MÁS", {
    color: "#8b2f26",
    fontFamily: FONTS.title,
    fontSize: "24px",
    fontStyle: "900"
  });
  const objective = scene.add.text(224, 96, `OBJ ${money(ticket.target)}`, {
    color: COLORS.paperInk,
    fontFamily: FONTS.mono,
    fontSize: "16px",
    fontStyle: "900"
  });
  const mode = scene.add.text(
    18,
    96,
    `${ticket.modeLabel}: ${selectedModeHint(ticket).toUpperCase()}`,
    {
      color: "#174e27",
      fontFamily: FONTS.mono,
      fontSize: "12px",
      fontStyle: "900"
    }
  );
  const locked = scene.add.text(596, 92, "CIERRE BLOQUEADO", {
    color: "#8b2f26",
    fontFamily: FONTS.mono,
    fontSize: "14px",
    fontStyle: "900"
  });

  return [cuota, leg, prompt, objective, mode, locked];
}

function drawReadyTicket(
  scene: Phaser.Scene,
  ticket: ArcadeSnapshot["ticket"]
): Phaser.GameObjects.GameObject[] {
  const cuota = scene.add.text(610, 12, `x${ticket.totalOdds.toFixed(2)}`, {
    color: COLORS.paperInk,
    fontFamily: FONTS.mono,
    fontSize: "28px",
    fontStyle: "700"
  });
  const compactLegs = ticket.legs.length >= 4;
  const legSpacing = compactLegs ? 128 : 176;
  const legs = ticket.legs
    .slice(0, 4)
    .map((leg, index) =>
      legLine(scene, 18 + index * legSpacing, 48, leg, compactLegs)
    );
  const tiered = ticket.tiers.length > 1 || ticket.mode !== "directo";
  const stats = tiered
    ? [
        stat(scene, 18, 105, "AP", money(ticket.stakeCost), PALETTE.paperInk),
        stat(scene, 126, 105, "OBJ", money(ticket.target), 0x8b2f26),
        stat(scene, 238, 105, "FALLA", money(ticket.balanceIfLost), 0x8b2f26)
      ]
    : [
        stat(scene, 18, 105, "AP", money(ticket.stakeCost), PALETTE.paperInk),
        stat(
          scene,
          126,
          105,
          "COBRO",
          money(ticket.payout),
          PALETTE.successDark
        ),
        stat(
          scene,
          258,
          105,
          "PEGA",
          money(ticket.balanceIfWon),
          PALETTE.successDark
        ),
        stat(scene, 390, 105, "FALLA", money(ticket.balanceIfLost), 0x8b2f26),
        stat(scene, 526, 105, "OBJ", money(ticket.target), 0x8b2f26)
      ];
  const tierLines = tiered
    ? ticket.tiers
        .slice(-3)
        .map((tier, index) => tierLine(scene, 532, 46 + index * 24, tier))
    : [];
  const verdictColor = ticket.reachesTarget ? "#174e27" : "#8b2f26";
  const verdict = scene.add.text(582, tiered ? 116 : 54, verdictLine(ticket), {
    align: "center",
    color: verdictColor,
    fontFamily: FONTS.title,
    fontSize: tiered ? "13px" : "15px",
    fontStyle: "900"
  });
  const failLine = tiered
    ? null
    : ticket.balanceIfLost < ticket.target
      ? scene.add.text(582, 80, "SI FALLA, CORTO", {
          color: "#8b2f26",
          fontFamily: FONTS.mono,
          fontSize: "13px",
          fontStyle: "900"
        })
      : scene.add.text(582, 80, "FALLA Y SEGUÍS", {
          color: "#174e27",
          fontFamily: FONTS.mono,
          fontSize: "13px",
          fontStyle: "900"
        });

  return [
    cuota,
    ...legs,
    ...stats,
    ...tierLines,
    verdict,
    ...(failLine ? [failLine] : [])
  ];
}

function drawModeBadge(
  scene: Phaser.Scene,
  ticket: ArcadeSnapshot["ticket"]
): Phaser.GameObjects.GameObject[] {
  const color =
    ticket.mode === "directo"
      ? PALETTE.warning
      : ticket.mode === "seguro"
        ? PALETTE.successDark
        : PALETTE.moneyDeep;
  const rect = scene.add
    .rectangle(254, 13, 132, 24, 0xe8dcc0, 0.92)
    .setOrigin(0)
    .setStrokeStyle(2, color, 0.9);
  const label = scene.add
    .text(320, 18, ticket.modeLabel, {
      color: `#${color.toString(16).padStart(6, "0")}`,
      fontFamily: FONTS.mono,
      fontSize: "12px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0);

  return [rect, label];
}

function tierLine(
  scene: Phaser.Scene,
  x: number,
  y: number,
  tier: ArcadeTicketTierView
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const color = tier.reachesTarget ? PALETTE.successDark : 0x8b2f26;
  const bg = scene.add
    .rectangle(0, 0, 184, 19, tier.reachesTarget ? 0xcfe3b0 : 0xe6c0a7, 0.62)
    .setOrigin(0)
    .setStrokeStyle(1, color, 0.65);
  const label = scene.add.text(7, 2, `${tier.label.toUpperCase()}:`, {
    color: COLORS.paperInk,
    fontFamily: FONTS.mono,
    fontSize: "11px",
    fontStyle: "900"
  });
  const payout = scene.add.text(126, 2, `+${money(tier.payout)}`, {
    color: `#${color.toString(16).padStart(6, "0")}`,
    fontFamily: FONTS.mono,
    fontSize: "12px",
    fontStyle: "900"
  });

  container.add([bg, label, payout]);

  return container;
}

function stat(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  value: string,
  color: number
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const textColor = `#${color.toString(16).padStart(6, "0")}`;
  const labelText = scene.add.text(0, 0, label, {
    color: "#75674f",
    fontFamily: FONTS.mono,
    fontSize: "11px",
    fontStyle: "900"
  });
  const valueText = scene.add.text(46, 0, value, {
    color: textColor,
    fontFamily: FONTS.mono,
    fontSize: "17px",
    fontStyle: "900"
  });

  container.add([labelText, valueText]);

  return container;
}

function verdictLine(ticket: ArcadeSnapshot["ticket"]): string {
  if (ticket.mode === "directo") {
    return ticket.reachesTarget ? "DIRECTO PAGA MÁS" : "DIRECTO NO ALCANZA";
  }

  if (ticket.mode === "seguro") {
    return ticket.reachesTarget ? "SEGURO CUBRE 1" : "SEGURO NO ALCANZA";
  }

  if (ticket.reachesTarget) {
    return ticket.tiers.length > 1 ? "UN TIER LLEGA" : "SI PEGA, LLEGÁS";
  }

  return ticket.missingIfWon > 0 ? "NI EL TOP ALCANZA" : "CIERRE RARO";
}

function selectedModeHint(ticket: ArcadeSnapshot["ticket"]): string {
  const selected = ticket.modeOptions.find((option) => option.selected);

  return selected?.hint ?? "Elegí riesgo";
}

function legLine(
  scene: Phaser.Scene,
  x: number,
  y: number,
  leg: ArcadeLegView,
  compact = false
): Phaser.GameObjects.Container {
  const color =
    {
      pending: 0x75674f,
      alive: PALETTE.money,
      won: PALETTE.successDark,
      lost: PALETTE.failure,
      rescued: PALETTE.money,
      void: 0x735289
    }[leg.status] ?? 0x75674f;
  const container = scene.add.container(x, y);
  const width = compact ? 122 : 162;
  const progressWidth = compact ? 54 : 82;
  const stamp = scene.add
    .rectangle(0, 0, width, 44, color, 0.15)
    .setOrigin(0)
    .setStrokeStyle(2, color);
  const icon = drawMarketGlyph(scene, 18, 20, leg.marketType, PALETTE.paperInk);
  const text = scene.add.text(36, 7, marketShortLabel(leg.marketType), {
    color: COLORS.paperInk,
    fontFamily: FONTS.title,
    fontSize: compact ? "11px" : "13px",
    fontStyle: "900"
  });
  const status = scene.add.text(36, 25, statusLabel(leg.status), {
    color: `#${color.toString(16).padStart(6, "0")}`,
    fontFamily: FONTS.mono,
    fontSize: "10px",
    fontStyle: "900"
  });
  const progressColor = progressTint(leg);
  const progressBg = scene.add
    .rectangle(36, 39, progressWidth, 4, 0x75674f, 0.36)
    .setOrigin(0);
  const progressFill = scene.add
    .rectangle(
      36,
      39,
      progressWidth * (leg.progress?.meter ?? 0),
      4,
      progressColor,
      0.95
    )
    .setOrigin(0);
  const progressText = scene.add.text(
    compact ? 74 : 92,
    25,
    leg.progress?.text ?? "—",
    {
      color: `#${progressColor.toString(16).padStart(6, "0")}`,
      fontFamily: FONTS.mono,
      fontSize: "10px",
      fontStyle: "900"
    }
  );
  const stampIcon = drawStamp(
    scene,
    compact ? 102 : 136,
    22,
    leg.status,
    color
  ).setAlpha(leg.status === "pending" || leg.status === "alive" ? 0.32 : 0.75);
  const finalStamp =
    leg.status === "won" ||
    leg.status === "lost" ||
    leg.status === "rescued" ||
    leg.status === "void"
      ? scene.add
          .text(compact ? 92 : 112, 22, statusLabel(leg.status), {
            color: `#${color.toString(16).padStart(6, "0")}`,
            fontFamily: FONTS.title,
            fontSize: "15px",
            fontStyle: "900"
          })
          .setOrigin(0.5)
          .setAngle(-12)
          .setAlpha(0.78)
      : null;

  container.add([
    stamp,
    icon,
    text,
    status,
    progressBg,
    progressFill,
    progressText,
    stampIcon
  ]);

  if (finalStamp) {
    container.add(finalStamp);
  }

  return container;
}

function progressTint(leg: ArcadeLegView): number {
  if (leg.progress?.impact === "won") {
    return PALETTE.successDark;
  }

  if (leg.progress?.impact === "failed") {
    return PALETTE.failure;
  }

  if (leg.progress?.impact === "improved") {
    return PALETTE.money;
  }

  return leg.status === "alive" ? PALETTE.money : 0x75674f;
}

function statusLabel(status: string): string {
  return (
    {
      pending: "PENDIENTE",
      alive: "VIVA",
      won: "PEGÓ",
      lost: "CAYÓ",
      rescued: "RESCATE",
      void: "VOID"
    }[status] ?? "PENDIENTE"
  );
}

function money(value: number): string {
  return value.toFixed(0);
}
