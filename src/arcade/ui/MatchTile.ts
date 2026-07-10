import Phaser from "phaser";

import { drawTeamBadge } from "./proceduralVisuals";
import { COLORS, FONTS, PALETTE } from "./theme";
import { MarketChip } from "./MarketChip";

import type { ArcadeMatchView } from "../bridge/coreBridge";

export class MatchTile extends Phaser.GameObjects.Container {
  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    match: ArcadeMatchView,
    onPick: (marketId: string) => void
  ) {
    super(scene, x, y);

    const pointer = scene.input.activePointer;
    const frame = scene.add
      .rectangle(0, 0, 245, 265, PALETTE.panel, 1)
      .setOrigin(0)
      .setStrokeStyle(
        3,
        match.isRivalry ? PALETTE.warning : PALETTE.cabinetTrim,
        1
      );
    const header = scene.add
      .rectangle(10, 10, 225, 96, PALETTE.machineGreenDark, 1)
      .setOrigin(0)
      .setStrokeStyle(
        2,
        match.isRivalry ? PALETTE.warning : PALETTE.crtGreen,
        0.62
      );
    const rivalryGlow = scene.add
      .rectangle(
        10,
        10,
        225,
        96,
        match.isRivalry ? PALETTE.warningDark : PALETTE.machineGreenDark,
        0.28
      )
      .setOrigin(0);
    const versus = scene.add.text(92, 24, "VS", {
      color: COLORS.money,
      fontFamily: FONTS.mono,
      fontSize: "18px",
      fontStyle: "700"
    });
    const homeBadge = drawTeamBadge(scene, 42, 30, {
      code: match.homeShort,
      primaryColor: match.homePrimaryColor,
      secondaryColor: match.homeSecondaryColor,
      rivalry: match.isRivalry
    });
    const awayBadge = drawTeamBadge(scene, 170, 30, {
      code: match.awayShort,
      primaryColor: match.awayPrimaryColor,
      secondaryColor: match.awaySecondaryColor,
      rivalry: match.isRivalry
    });
    const homeIcon = archetypeIcon(scene, 16, 20, match.homeArchetypeIcon);
    const awayIcon = archetypeIcon(scene, 214, 20, match.awayArchetypeIcon);
    const score = scene.add
      .text(122, 58, "- : -", {
        color: COLORS.text,
        fontFamily: FONTS.mono,
        fontSize: "22px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
    const title = scene.add.text(
      18,
      82,
      `${match.homeShort}   /   ${match.awayShort}`,
      {
        color: COLORS.text,
        fontFamily: FONTS.ui,
        fontSize: "17px",
        fontStyle: "700"
      }
    );
    const rivalryChip = match.isRivalry
      ? scene.add.text(154, 83, "CLÁSICO", {
          color: "#15100b",
          fontFamily: FONTS.title,
          fontSize: "11px",
          fontStyle: "900",
          backgroundColor: "#d35f4d",
          padding: { x: 5, y: 2 }
        })
      : null;
    const tags = match.tags.slice(0, 2).map((tag, index) =>
      scene.add
        .text(18 + index * 46, 112, iconTag(tag), {
          color: "#15100b",
          fontFamily: FONTS.title,
          fontSize: "16px",
          fontStyle: "700",
          backgroundColor: COLORS.money,
          padding: { x: 8, y: 3 }
        })
        .setFixedSize(34, 27)
    );
    const chips = match.markets.map((market, index) => {
      const chipX = x + 16;
      const chipY = y + 146 + index * 42;
      const hovered =
        pointer.worldX >= chipX &&
        pointer.worldX <= chipX + 213 &&
        pointer.worldY >= chipY &&
        pointer.worldY <= chipY + 44;

      return new MarketChip(
        scene,
        16,
        146 + index * 42,
        213,
        market,
        onPick,
        hovered
      );
    });

    this.add([
      frame,
      header,
      rivalryGlow,
      homeBadge,
      awayBadge,
      homeIcon,
      awayIcon,
      versus,
      score,
      title,
      ...(rivalryChip ? [rivalryChip] : []),
      ...tags,
      ...chips
    ]);
    scene.add.existing(this);
  }
}

function archetypeIcon(
  scene: Phaser.Scene,
  x: number,
  y: number,
  icon: string
): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, icon, {
      color: COLORS.money,
      fontFamily: FONTS.title,
      fontSize: "15px",
      fontStyle: "900",
      backgroundColor: "#24170d",
      padding: { x: 5, y: 2 }
    })
    .setOrigin(0.5, 0.5);
}

function iconTag(tag: string): string {
  if (tag.includes("tarjetero") || tag.includes("picado")) {
    return "▰";
  }

  if (tag.includes("pesada")) {
    return "⌄";
  }

  if (tag.includes("Local")) {
    return "⌂";
  }

  if (tag.includes("Visita")) {
    return "➜";
  }

  if (tag.includes("Clásico")) {
    return "⚔";
  }

  if (tag.includes("mufa")) {
    return "✹";
  }

  if (tag.includes("Cierre")) {
    return "◷";
  }

  return "?";
}
