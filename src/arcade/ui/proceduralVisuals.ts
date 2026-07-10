import Phaser from "phaser";

import { marketShortLabel } from "../bridge/coreBridge";
import { COLORS, FONTS, PALETTE } from "./theme";

import type { CabalaDefinition } from "../../game/core/relics";
import type { MarketType } from "../../game/core/markets";

export function drawTeamBadge(
  scene: Phaser.Scene,
  x: number,
  y: number,
  input: {
    readonly code: string;
    readonly primaryColor: string;
    readonly secondaryColor: string;
    readonly rivalry?: boolean;
  }
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const primary = colorFromHex(input.primaryColor);
  const secondary = colorFromHex(input.secondaryColor);
  const back = scene.add
    .circle(0, 0, 30, 0x090806, 1)
    .setStrokeStyle(4, input.rivalry ? PALETTE.warning : secondary, 0.95);
  const shield = scene.add.polygon(
    0,
    0,
    [-22, -20, 22, -20, 24, 4, 0, 27, -24, 4],
    primary,
    1
  );
  const stripe = scene.add
    .rectangle(0, -1, 40, 10, secondary, 0.88)
    .setAngle(-12);
  const code = scene.add
    .text(0, -11, input.code.slice(0, 3), {
      color: COLORS.textWarm,
      fontFamily: FONTS.title,
      fontSize: "14px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0);

  container.add([back, shield, stripe, code]);

  return container;
}

export function drawMarketGlyph(
  scene: Phaser.Scene,
  x: number,
  y: number,
  marketType: MarketType,
  color: number = PALETTE.paperInk
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const label = glyphForMarket(marketType);
  const ring = scene.add
    .circle(0, 0, 13, 0x000000, 0.16)
    .setStrokeStyle(2, color, 0.95);
  const text = scene.add
    .text(0, -9, label, {
      align: "center",
      color: `#${color.toString(16).padStart(6, "0")}`,
      fontFamily: FONTS.title,
      fontSize: label.length > 2 ? "10px" : "14px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0);

  container.add([ring, text]);

  return container;
}

export function drawCabalaGlyph(
  scene: Phaser.Scene,
  x: number,
  y: number,
  cabala: CabalaDefinition,
  color: number = PALETTE.mufa
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const label = glyphForCabala(cabala);
  const glow = scene.add.circle(0, 0, 18, color, 0.18);
  const core = scene.add
    .circle(0, 0, 14, 0x09070a, 1)
    .setStrokeStyle(2, color, 0.95);
  const text = scene.add
    .text(0, -8, label, {
      align: "center",
      color: COLORS.textWarm,
      fontFamily: FONTS.title,
      fontSize: label.length > 2 ? "9px" : "13px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0);

  container.add([glow, core, text]);

  return container;
}

export function drawWarningBulb(
  scene: Phaser.Scene,
  x: number,
  y: number,
  active: boolean
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const alpha = active ? 0.72 + Math.sin(scene.time.now * 0.018) * 0.22 : 0.32;
  const glow = scene.add.circle(
    0,
    0,
    18,
    PALETTE.warning,
    active ? 0.16 : 0.04
  );
  const bulb = scene.add
    .circle(0, 0, 10, active ? PALETTE.warning : PALETTE.money, alpha)
    .setStrokeStyle(2, PALETTE.cabinetTrim, 0.95);
  const cap = scene.add.rectangle(0, 13, 14, 5, PALETTE.cabinetTrim, 1);

  container.add([glow, bulb, cap]);

  return container;
}

export function drawLever(
  scene: Phaser.Scene,
  x: number,
  y: number,
  active: boolean
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const shaft = scene.add
    .rectangle(0, 10, 10, 42, active ? PALETTE.money : 0x67543f, 1)
    .setStrokeStyle(2, PALETTE.paperInk, 0.7);
  const grip = scene.add
    .circle(0, -18, 16, active ? PALETTE.warning : PALETTE.disabled, 1)
    .setStrokeStyle(3, active ? PALETTE.money : PALETTE.cabinetTrim);
  const shine = scene.add.circle(-5, -23, 4, 0xffffff, active ? 0.32 : 0.08);

  container.add([shaft, grip, shine]);

  return container;
}

export function drawCoin(
  scene: Phaser.Scene,
  x: number,
  y: number,
  scale = 1
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const coin = scene.add
    .circle(0, 0, 10 * scale, PALETTE.money, 1)
    .setStrokeStyle(2, PALETTE.cabinetTrim);
  const mark = scene.add
    .text(0, -7 * scale, "$", {
      color: "#15100b",
      fontFamily: FONTS.title,
      fontSize: `${Math.round(13 * scale)}px`,
      fontStyle: "900"
    })
    .setOrigin(0.5, 0);

  container.add([coin, mark]);

  return container;
}

export function drawPhoneGlyph(
  scene: Phaser.Scene,
  x: number,
  y: number
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const body = scene.add
    .rectangle(0, 4, 30, 36, PALETTE.warningDark, 1)
    .setStrokeStyle(2, PALETTE.warning);
  const receiver = scene.add
    .rectangle(0, -18, 42, 12, PALETTE.warning, 1)
    .setStrokeStyle(2, PALETTE.money)
    .setAngle(-8);
  const dial = scene.add
    .circle(0, 4, 8, 0x160b09, 1)
    .setStrokeStyle(2, PALETTE.money, 0.7);

  container.add([receiver, body, dial]);

  return container;
}

export function drawCrtFrame(
  scene: Phaser.Scene,
  width: number,
  height: number
): Phaser.GameObjects.GameObject[] {
  const frame = scene.add
    .rectangle(width / 2, height / 2, width, height, 0x11100b, 1)
    .setStrokeStyle(5, PALETTE.cabinetTrim);
  const inner = scene.add
    .rectangle(width / 2, height / 2, width - 18, height - 18, 0x071107, 1)
    .setStrokeStyle(3, PALETTE.crtGreen, 0.45);
  const bevel = scene.add
    .rectangle(width / 2, height / 2, width - 6, height - 6, 0xffffff, 0.025)
    .setStrokeStyle(1, PALETTE.money, 0.18);

  return [frame, inner, bevel];
}

export function drawPaperNoise(
  scene: Phaser.Scene,
  width: number,
  height: number
): Phaser.GameObjects.GameObject[] {
  const fibers = Array.from({ length: 38 }, (_, index) => {
    const x = 16 + ((index * 47) % Math.max(1, width - 28));
    const y = 18 + ((index * 23) % Math.max(1, height - 30));

    return scene.add
      .rectangle(x, y, 18 + (index % 4) * 8, 2, PALETTE.paperFiber, 0.22)
      .setAngle((index % 5) * 9 - 18);
  });
  const dots = Array.from({ length: 28 }, (_, index) =>
    scene.add.circle(
      18 + index * 27,
      height - 8,
      2,
      0xc9b993,
      0.42 + (index % 3) * 0.1
    )
  );

  return [...fibers, ...dots];
}

export function drawMachinePanelTexture(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  height: number
): Phaser.GameObjects.GameObject[] {
  const lines = Array.from({ length: Math.floor(height / 24) }, (_, index) =>
    scene.add
      .rectangle(x, y + 14 + index * 24, width, 2, 0xffffff, 0.025)
      .setOrigin(0)
  );
  const rivets = [0, 1, 2, 3].flatMap((index) => {
    const rx = index % 2 === 0 ? x + 16 : x + width - 16;
    const ry = index < 2 ? y + 16 : y + height - 16;

    return [
      scene.add.circle(rx, ry, 4, PALETTE.cabinetTrim, 0.9),
      scene.add.circle(rx - 1, ry - 1, 1, 0xffffff, 0.2)
    ];
  });

  return [...lines, ...rivets];
}

export function drawStamp(
  scene: Phaser.Scene,
  x: number,
  y: number,
  status: string,
  color: number
): Phaser.GameObjects.Container {
  const container = scene.add.container(x, y);
  const stamp = scene.add
    .rectangle(0, 0, 36, 22, 0x000000, 0)
    .setStrokeStyle(3, color, 0.7)
    .setAngle(-10);
  const label = scene.add
    .text(0, -7, shortStatus(status), {
      color: `#${color.toString(16).padStart(6, "0")}`,
      fontFamily: FONTS.title,
      fontSize: "10px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0)
    .setAngle(-10);

  container.add([stamp, label]);

  return container;
}

function glyphForMarket(marketType: MarketType): string {
  return (
    {
      home_win: "LOC",
      draw: "X",
      away_win: "VIS",
      over_2_5_goals: "+G",
      under_2_5_goals: "-G",
      both_score: "2G",
      over_4_5_cards: "T",
      goal_after_80: "80"
    }[marketType] ?? marketShortLabel(marketType).slice(0, 2)
  );
}

function glyphForCabala(cabala: CabalaDefinition): string {
  const tag = cabala.buildTags[0];

  if (tag === "tarjetas") {
    return "T";
  }

  if (tag === "VAR") {
    return "VAR";
  }

  if (tag === "90+") {
    return "90";
  }

  if (tag === "seguro" || tag === "sistema") {
    return "BOL";
  }

  if (tag === "economía") {
    return "$";
  }

  if (tag === "localía") {
    return "LOC";
  }

  if (tag === "underdog") {
    return "VIS";
  }

  return "C";
}

function shortStatus(status: string): string {
  return (
    {
      pending: "PEND",
      alive: "VIVA",
      won: "PEGÓ",
      lost: "CAYÓ",
      void: "VOID"
    }[status] ?? "PEND"
  );
}

function colorFromHex(hex: string): number {
  const normalized = hex.replace("#", "");

  return Number.parseInt(normalized, 16);
}
