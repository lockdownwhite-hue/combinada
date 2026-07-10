import Phaser from "phaser";

import { marketShortLabel, riskColor } from "../bridge/coreBridge";
import { drawMarketGlyph, drawPaperNoise } from "./proceduralVisuals";
import { COLORS, FONTS, PALETTE } from "./theme";

import type { ArcadeTicketOfferView } from "../bridge/coreBridge";

export class BoletoOfferCard extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    width: number,
    height: number,
    offer: ArcadeTicketOfferView
  ) {
    super(scene, x, y);

    const color = riskColor(offer.risk);
    const fill = offer.selected ? PALETTE.paper : PALETTE.panelDeep;
    const textColor = offer.selected ? COLORS.paperInk : COLORS.textWarm;
    const dimColor = offer.selected ? "#5b4630" : COLORS.textDim;
    const frame = scene.add
      .rectangle(0, 0, width, height, fill, 1)
      .setOrigin(0)
      .setStrokeStyle(offer.selected ? 6 : 4, color, offer.selected ? 1 : 0.85);
    const glow = scene.add
      .rectangle(0, 0, width, height, color, offer.selected ? 0.1 : 0.035)
      .setOrigin(0);
    const riskStrip = scene.add
      .rectangle(0, 0, width, 16, color, 1)
      .setOrigin(0);
    const texture =
      offer.selected || offer.kind === "seguro"
        ? drawPaperNoise(scene, width, height).map((object) => {
            const alphaObject = object as Phaser.GameObjects.GameObject & {
              setAlpha: (alpha: number) => Phaser.GameObjects.GameObject;
            };

            alphaObject.setAlpha(offer.selected ? 0.45 : 0.16);

            return object;
          })
        : [];
    const riskTextColor = offer.risk === "favorable" ? "#082612" : "#140707";
    const risk = scene.add
      .text(width - 14, 2, offer.riskLabel.toUpperCase(), {
        color: riskTextColor,
        fontFamily: FONTS.mono,
        fontSize: "11px",
        fontStyle: "900"
      })
      .setOrigin(1, 0);
    const titlePrefix = scene.add.text(18, 28, "BOLETO", {
      color: dimColor,
      fontFamily: FONTS.mono,
      fontSize: "12px",
      fontStyle: "900"
    });
    const title = scene.add.text(18, 42, offerKindLabel(offer.kind), {
      color: textColor,
      fontFamily: FONTS.title,
      fontSize: offer.kind === "degenerado" ? "21px" : "25px",
      fontStyle: "900"
    });
    const mode = scene.add.text(
      18,
      72,
      `${offer.legCount} PATAS  ·  ${offer.modeLabel}`,
      {
        color: offer.selected ? "#174e27" : COLORS.money,
        fontFamily: FONTS.mono,
        fontSize: "14px",
        fontStyle: "900"
      }
    );
    const influenceLabel = offer.influenceLabels[0];
    const influenceObjects = influenceLabel
      ? [
          scene.add
            .rectangle(18, 93, 48, 17, color, offer.selected ? 0.2 : 0.26)
            .setOrigin(0)
            .setStrokeStyle(1, color, 0.85),
          scene.add.text(24, 96, "CÁB", {
            color: offer.selected ? "#174e27" : COLORS.money,
            fontFamily: FONTS.mono,
            fontSize: "9px",
            fontStyle: "900"
          })
        ]
      : [];
    const flavor = scene.add.text(
      influenceLabel ? 72 : 18,
      96,
      shortOfferLine(influenceLabel ?? offer.flavor),
      {
        color: dimColor,
        fontFamily: FONTS.mono,
        fontSize: "12px",
        fontStyle: "900"
      }
    );
    const legStamps = offer.legs
      .slice(0, 4)
      .map((leg, index) =>
        drawOfferLeg(scene, 18, 124 + index * 28, leg, offer)
      )
      .flat();
    const tiers = offer.tiers
      .slice(-3)
      .map((tier, index) => {
        const tierColor = tier.reachesTarget ? PALETTE.successDark : color;
        const yOffset = 124 + index * 30;
        const bg = scene.add
          .rectangle(
            width - 118,
            yOffset,
            96,
            24,
            0xffffff,
            offer.selected ? 0.18 : 0.06
          )
          .setOrigin(0)
          .setStrokeStyle(1, tierColor, 0.85);
        const label = scene.add
          .text(width - 112, yOffset + 4, shortTierLabel(tier.label), {
            color: textColor,
            fontFamily: FONTS.mono,
            fontSize: "10px",
            fontStyle: "900"
          })
          .setOrigin(0, 0);
        const payout = scene.add
          .text(width - 26, yOffset + 4, `+${moneyShort(tier.payout)}`, {
            color: `#${tierColor.toString(16).padStart(6, "0")}`,
            fontFamily: FONTS.mono,
            fontSize: "12px",
            fontStyle: "900"
          })
          .setOrigin(1, 0);

        return [bg, label, payout];
      })
      .flat();
    const expectation = scene.add.text(
      18,
      height - 39,
      shortResultLine(offer.kind, offer.resultLabels),
      {
        color: offer.selected ? "#174e27" : COLORS.successSoft,
        fontFamily: FONTS.title,
        fontSize: "13px",
        fontStyle: "900"
      }
    );
    const top = scene.add
      .text(width - 18, height - 62, `TOP +${moneyShort(offer.topPayout)}`, {
        color: offer.reachesTarget ? COLORS.success : COLORS.warningSoft,
        fontFamily: FONTS.title,
        fontSize: "17px",
        fontStyle: "900"
      })
      .setOrigin(1, 0);
    const selectedStamp = offer.selected
      ? scene.add
          .text(width - 54, height - 20, "ELEGIDO", {
            color: "#174e27",
            fontFamily: FONTS.title,
            fontSize: "16px",
            fontStyle: "900"
          })
          .setOrigin(0.5)
          .setAngle(-8)
      : scene.add
          .text(width - 18, height - 21, "TOCÁ PARA ELEGIR", {
            color: COLORS.money,
            fontFamily: FONTS.mono,
            fontSize: "11px",
            fontStyle: "900"
          })
          .setOrigin(1, 0);

    this.add([
      frame,
      glow,
      ...texture,
      riskStrip,
      risk,
      titlePrefix,
      title,
      mode,
      ...influenceObjects,
      flavor,
      ...legStamps,
      ...tiers,
      expectation,
      top,
      selectedStamp
    ]);
    scene.add.existing(this);
  }
}

function offerKindLabel(kind: ArcadeTicketOfferView["kind"]): string {
  switch (kind) {
    case "seguro":
      return "SEGURO";
    case "picante":
      return "PICANTE";
    case "degenerado":
      return "DEGENERADO";
  }
}

function shortTierLabel(label: string): string {
  return label
    .toUpperCase()
    .replace("JACKPOT", "JACK")
    .replace("RESCATA", "RES")
    .replace("CUBRE", "CUB")
    .replace("PEGA", "PEG");
}

function shortResultLine(
  kind: ArcadeTicketOfferView["kind"],
  labels: readonly string[]
): string {
  if (kind === "degenerado") {
    return "TODO O NADA";
  }

  return labels
    .map((label) =>
      label
        .toUpperCase()
        .replace("RESCATA", "RES")
        .replace("COBRA FUERTE", "FULL")
    )
    .join(" / ");
}

function moneyShort(value: number): string {
  if (value >= 10000) {
    return `${(value / 1000).toFixed(0)}K`;
  }

  if (value >= 1000) {
    return `${(value / 1000).toFixed(1)}K`;
  }

  return value.toFixed(0);
}

function shortOfferLine(value: string): string {
  return value.length > 34 ? `${value.slice(0, 31)}...` : value;
}

function drawOfferLeg(
  scene: Phaser.Scene,
  x: number,
  y: number,
  leg: ArcadeTicketOfferView["legs"][number],
  offer: ArcadeTicketOfferView
): Phaser.GameObjects.GameObject[] {
  const color = riskColor(offer.risk);
  const textColor = offer.selected ? COLORS.paperInk : COLORS.textWarm;
  const bg = scene.add
    .rectangle(x, y, 118, 24, color, offer.selected ? 0.12 : 0.18)
    .setOrigin(0)
    .setStrokeStyle(1, color, 0.65);
  const icon = drawMarketGlyph(scene, x + 13, y + 12, leg.marketType, color);
  const label = scene.add.text(
    x + 29,
    y + 5,
    marketShortLabel(leg.marketType),
    {
      color: textColor,
      fontFamily: FONTS.title,
      fontSize: "11px",
      fontStyle: "900"
    }
  );
  const odds = scene.add
    .text(x + 112, y + 5, `x${leg.odds.toFixed(2)}`, {
      color: offer.selected ? "#174e27" : COLORS.money,
      fontFamily: FONTS.mono,
      fontSize: "10px",
      fontStyle: "900"
    })
    .setOrigin(1, 0);

  return [bg, icon, label, odds];
}
