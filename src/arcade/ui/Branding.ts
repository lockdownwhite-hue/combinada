import { logoAssets } from "../assets/assetManifest";

import type Phaser from "phaser";

const WIDE_LOGO_RATIO = 4;

export function drawCombinadaLogo(
  scene: Phaser.Scene,
  x: number,
  y: number,
  width: number,
  alpha = 1
): Phaser.GameObjects.Image {
  return scene.add
    .image(x, y, logoAssets.combinadaWide.key)
    .setDisplaySize(width, width / WIDE_LOGO_RATIO)
    .setAlpha(alpha);
}
