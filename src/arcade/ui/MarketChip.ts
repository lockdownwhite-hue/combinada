import Phaser from "phaser";

import { marketShortLabel, riskColor } from "../bridge/coreBridge";
import { drawMarketGlyph } from "./proceduralVisuals";
import { COLORS, FONTS, PALETTE } from "./theme";

import type { ArcadeMarketView } from "../bridge/coreBridge";

export class MarketChip extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    market: ArcadeMarketView,
    onPick: (marketId: string) => void,
    isHover = false
  ) {
    super(scene, x, y);

    const color = riskColor(market.risk.level);
    const background = scene.add
      .rectangle(
        0,
        0,
        width,
        44,
        market.selected ? color : isHover ? PALETTE.panel : PALETTE.panelDeep,
        1
      )
      .setOrigin(0)
      .setStrokeStyle(market.selected ? 4 : isHover ? 3 : 2, color, 1);
    const shine = scene.add
      .rectangle(4, 4, width - 8, 8, 0xffffff, market.selected ? 0.16 : 0.05)
      .setOrigin(0);
    const stripe = scene.add.rectangle(0, 0, 48, 44, color, 1).setOrigin(0);
    const riskMark = scene.add.text(6, 2, riskSymbol(market.risk.level), {
      color: "#120d08",
      fontFamily: FONTS.title,
      fontSize: "14px",
      fontStyle: "900"
    });
    const icon = drawMarketGlyph(
      scene,
      24,
      22,
      market.market.type,
      PALETTE.paperInk
    );
    const label = scene.add.text(58, 7, marketShortLabel(market.market.type), {
      color: market.selected ? "#120d08" : COLORS.text,
      fontFamily: FONTS.title,
      fontSize: "16px",
      fontStyle: "900"
    });
    const odds = scene.add.text(
      width - 66,
      24,
      `x${market.market.decimalOdds.toFixed(2)}`,
      {
        color: market.selected ? "#120d08" : COLORS.money,
        fontFamily: FONTS.mono,
        fontSize: "15px",
        fontStyle: "900"
      }
    );
    const selectedStamp = market.selected
      ? scene.add
          .text(width - 18, 8, "✓", {
            color: "#120d08",
            fontFamily: FONTS.title,
            fontSize: "22px",
            fontStyle: "900"
          })
          .setOrigin(0.5, 0)
      : null;

    this.add([
      background,
      shine,
      stripe,
      riskMark,
      icon,
      label,
      odds,
      ...(selectedStamp ? [selectedStamp] : [])
    ]);
    this.setSize(width, 44);
    scene.add.existing(this);
    if (isHover) {
      this.setScale(1.02);
    }
    void onPick;
  }
}

function riskSymbol(level: ArcadeMarketView["risk"]["level"]): string {
  return (
    {
      favorable: "✓",
      picante: "!",
      riesgosa: "▲",
      "muy-dificil": "×",
      mufada: "?"
    }[level] ?? "!"
  );
}
