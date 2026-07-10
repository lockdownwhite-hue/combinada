import { arcadeAudio } from "./AudioManager";
import { drawBuildLabel } from "./BuildLabel";
import {
  getAccessibilitySettings,
  toggleReducedMotion
} from "./accessibilitySettings";
import { COLORS, FONTS, PALETTE } from "./theme";

import type Phaser from "phaser";

interface ToggleButton {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export const ARCADE_TOGGLES = {
  mute: { x: 1114, y: 686, width: 94, height: 32 },
  motion: { x: 1220, y: 686, width: 98, height: 32 }
} as const satisfies Record<string, ToggleButton>;

export function drawArcadeToggles(scene: Phaser.Scene): void {
  const audioSettings = arcadeAudio.getSettings();
  const muted = audioSettings.muted;
  const reducedMotion = getAccessibilitySettings().reducedMotion;

  drawToggle(
    scene,
    ARCADE_TOGGLES.mute,
    muted ? "MUDO" : audioSettings.preset === "low" ? "BAJO" : "ALTO",
    muted
  );
  drawToggle(
    scene,
    ARCADE_TOGGLES.motion,
    reducedMotion ? "SUAVE" : "FLASH",
    reducedMotion
  );
  drawBuildLabel(scene);
}

export function handleArcadeToggle(x: number, y: number): boolean {
  if (isToggleHit(ARCADE_TOGGLES.mute, x, y)) {
    const nextSettings = arcadeAudio.cycleVolumeMode();

    if (!nextSettings.muted) {
      arcadeAudio.clickMarket();
    }

    return true;
  }

  if (isToggleHit(ARCADE_TOGGLES.motion, x, y)) {
    toggleReducedMotion();
    arcadeAudio.clickMarket();

    return true;
  }

  return false;
}

function drawToggle(
  scene: Phaser.Scene,
  button: ToggleButton,
  label: string,
  active: boolean
): void {
  const color = active ? PALETTE.mufa : PALETTE.money;

  scene.add
    .rectangle(
      button.x,
      button.y,
      button.width,
      button.height,
      PALETTE.panelDeep,
      0.9
    )
    .setStrokeStyle(2, color, active ? 0.95 : 0.72);
  scene.add
    .text(button.x, button.y - 8, label, {
      color: active ? COLORS.mufaSoft : COLORS.money,
      fontFamily: FONTS.title,
      fontSize: "11px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0);
}

function isToggleHit(button: ToggleButton, x: number, y: number): boolean {
  return (
    x >= button.x - button.width / 2 &&
    x <= button.x + button.width / 2 &&
    y >= button.y - button.height / 2 &&
    y <= button.y + button.height / 2
  );
}
