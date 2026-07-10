import { buildLabel } from "../version";
import { COLORS, FONTS, PALETTE } from "./theme";

import type Phaser from "phaser";

export function drawBuildLabel(scene: Phaser.Scene, x = 76, y = 690): void {
  scene.add
    .rectangle(x + 122, y, 244, 22, PALETTE.panelDeep, 0.76)
    .setStrokeStyle(1, PALETTE.cabinetTrim, 0.74);
  scene.add
    .text(x + 8, y - 7, buildLabel(), {
      color: COLORS.textDim,
      fontFamily: FONTS.mono,
      fontSize: "10px",
      fontStyle: "900"
    })
    .setOrigin(0, 0);
}
