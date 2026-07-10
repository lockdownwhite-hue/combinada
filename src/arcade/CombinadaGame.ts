import Phaser from "phaser";

import { BootScene } from "./scenes/BootScene";
import { CasaOfferScene } from "./scenes/CasaOfferScene";
import { FxLabScene } from "./scenes/FxLabScene";
import { GameOverScene } from "./scenes/GameOverScene";
import { MatchdayScene } from "./scenes/MatchdayScene";
import { ResolutionScene } from "./scenes/ResolutionScene";
import { RunWonScene } from "./scenes/RunWonScene";
import { ShopScene } from "./scenes/ShopScene";
import { StartScene } from "./scenes/StartScene";
import { COLORS } from "./ui/theme";

export function createCombinadaGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.CANVAS,
    width: 1280,
    height: 720,
    parent,
    backgroundColor: COLORS.void,
    banner: false,
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: [
      BootScene,
      StartScene,
      MatchdayScene,
      ResolutionScene,
      ShopScene,
      CasaOfferScene,
      GameOverScene,
      RunWonScene,
      FxLabScene
    ]
  });
}
