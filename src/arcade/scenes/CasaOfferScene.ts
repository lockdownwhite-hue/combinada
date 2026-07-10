import Phaser from "phaser";

import { coreBridge } from "../bridge/coreBridge";
import { arcadeInput } from "../bridge/inputRouter";
import { AnimationDirector } from "../fx/AnimationDirector";
import { arcadeAudio } from "../ui/AudioManager";
import { drawArcadeToggles, handleArcadeToggle } from "../ui/ArcadeToggles";
import { drawPhoneGlyph } from "../ui/proceduralVisuals";
import { drawSpeakerPulse } from "../ui/SoundPulse";
import { COLORS, FONTS, PALETTE } from "../ui/theme";

export class CasaOfferScene extends Phaser.Scene {
  private fx!: AnimationDirector;
  private choosing = false;

  constructor() {
    super("CasaOfferScene");
  }

  create(): void {
    arcadeAudio.wireEvents(this);
    this.fx = new AnimationDirector(this);
    this.choosing = false;
    arcadeInput.setHandler(this.handlePointer);
    coreBridge.syncDebug("offer");
    this.cameras.main.setBackgroundColor(COLORS.void);
    this.add
      .rectangle(640, 360, 1260, 706, PALETTE.arcadeBlack, 1)
      .setStrokeStyle(5, PALETTE.cabinetEdge);
    this.add.text(110, 64, "LA CASA OFRECE", {
      color: COLORS.money,
      fontFamily: FONTS.title,
      fontSize: "38px",
      fontStyle: "900"
    });

    coreBridge
      .getSnapshot()
      .offers.slice(0, 3)
      .forEach((offer, index) => {
        this.drawOffer(
          110 + index * 370,
          150,
          offer.title,
          offer.effectText,
          index
        );
      });
    this.drawActionBanner("Elegí oferta de la Casa");
    arcadeAudio.phoneRing();
    drawArcadeToggles(this);
    drawSpeakerPulse(this);
  }

  private readonly handlePointer = (
    xPosition: number,
    yPosition: number
  ): void => {
    arcadeAudio.unlock();

    if (this.choosing) {
      return;
    }

    if (handleArcadeToggle(xPosition, yPosition)) {
      drawArcadeToggles(this);
      return;
    }

    const offers = coreBridge.getSnapshot().offers.slice(0, 3);

    offers.forEach((offer, index) => {
      const x = 110 + index * 370;

      if (
        xPosition >= x &&
        xPosition <= x + 330 &&
        yPosition >= 150 &&
        yPosition <= 540
      ) {
        arcadeAudio.unlock();
        this.choosing = true;
        this.fx.emit("casa:offer", {
          x: x + 165,
          y: 346,
          label: "ELEGIDA"
        });
        coreBridge.chooseOffer(offer.id);
        this.time.delayedCall(120, () => this.scene.start("MatchdayScene"));
      }
    });
  };

  private drawOffer(
    x: number,
    y: number,
    title: string,
    effect: string,
    index: number
  ): void {
    const card = this.add
      .rectangle(x, y, 330, 390, 0x1d1712, 1)
      .setOrigin(0)
      .setStrokeStyle(4, PALETTE.money);

    this.add
      .circle(x + 52, y + 58, 30, 0x2e2116, 1)
      .setStrokeStyle(2, PALETTE.money);
    drawPhoneGlyph(this, x + 52, y + 58);
    this.add.text(x + 88, y + 40, title.slice(0, 22), {
      color: COLORS.text,
      fontFamily: FONTS.title,
      fontSize: "21px",
      fontStyle: "900"
    });
    this.add.text(x + 28, y + 138, oneLine(effect), {
      color: COLORS.textWarm,
      fontFamily: FONTS.ui,
      fontSize: "22px",
      fontStyle: "700",
      wordWrap: { width: 278 }
    });
    this.add.text(x + 110, y + 312, "ELEGIR", {
      color: "#15100b",
      fontFamily: FONTS.title,
      fontSize: "22px",
      fontStyle: "900",
      backgroundColor: COLORS.money,
      padding: { x: 18, y: 10 }
    });
    card.setAlpha(0.72);
    this.fx.payoutCascadeStep(card, index);
    void card;
  }

  private drawActionBanner(label: string): void {
    this.add
      .rectangle(640, 606, 440, 38, PALETTE.panelDeep, 0.95)
      .setStrokeStyle(2, PALETTE.money, 0.86);
    this.add
      .text(640, 594, label, {
        color: "#fff0bc",
        fontFamily: FONTS.title,
        fontSize: "19px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
  }
}

function oneLine(text: string): string {
  return text
    .replace(/\.$/, "")
    .replace("Próxima compra del shop", "Shop")
    .replace("Próximo boleto paga 15% extra", "Boleto +15%")
    .replace("Un reroll gratis", "Reroll gratis")
    .slice(0, 34);
}
