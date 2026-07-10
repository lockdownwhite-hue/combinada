import Phaser from "phaser";

import { arcadeImageAssets, arcadeSoundAssets } from "../assets/assetManifest";

export class BootScene extends Phaser.Scene {
  constructor() {
    super("BootScene");
  }

  preload(): void {
    arcadeImageAssets.forEach((asset) => {
      this.load.image(asset.key, asset.path);
    });
    arcadeSoundAssets.forEach((asset) => {
      this.load.audio(asset.key, asset.path);
    });
  }

  create(): void {
    const params = new URLSearchParams(globalThis.location?.search ?? "");

    this.scene.start(params.get("fxlab") === "1" ? "FxLabScene" : "StartScene");
  }
}
