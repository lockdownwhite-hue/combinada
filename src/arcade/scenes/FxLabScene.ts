import Phaser from "phaser";

import { AnimationDirector } from "../fx/AnimationDirector";
import { arcadeInput } from "../bridge/inputRouter";
import { arcadeAudio } from "../ui/AudioManager";
import { drawArcadeToggles, handleArcadeToggle } from "../ui/ArcadeToggles";
import { COLORS, FONTS, PALETTE } from "../ui/theme";

interface FxLabButton {
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly action: () => void;
}

export class FxLabScene extends Phaser.Scene {
  private fx!: AnimationDirector;
  private buttons: readonly FxLabButton[] = [];

  constructor() {
    super("FxLabScene");
  }

  create(): void {
    arcadeAudio.wireEvents(this);
    this.fx = new AnimationDirector(this);
    this.cameras.main.setBackgroundColor(COLORS.void);
    this.drawLab();
    arcadeInput.setHandler(this.handlePointer);
  }

  private readonly handlePointer = (x: number, y: number): void => {
    arcadeAudio.unlock();

    if (handleArcadeToggle(x, y)) {
      drawArcadeToggles(this);
      return;
    }

    const button = this.buttons.find(
      (candidate) =>
        x >= candidate.x - 110 &&
        x <= candidate.x + 110 &&
        y >= candidate.y - 24 &&
        y <= candidate.y + 24
    );

    button?.action();
  };

  private drawLab(): void {
    this.add
      .rectangle(640, 360, 1260, 706, PALETTE.arcadeBlack, 1)
      .setStrokeStyle(5, PALETTE.cabinetEdge);
    this.add
      .rectangle(640, 360, 1120, 600, PALETTE.cabinetBrown, 1)
      .setStrokeStyle(5, PALETTE.cabinetTrim);
    this.add.text(86, 52, "FX LAB", {
      color: COLORS.money,
      fontFamily: FONTS.title,
      fontSize: "42px",
      fontStyle: "900"
    });
    this.add.text(86, 98, "?fxlab=1 · Tocá un efecto", {
      color: COLORS.textDim,
      fontFamily: FONTS.mono,
      fontSize: "15px",
      fontStyle: "900"
    });

    const target = this.add
      .rectangle(914, 314, 300, 180, PALETTE.machineGreenDark, 1)
      .setStrokeStyle(4, PALETTE.crtGreen, 0.86);
    this.add
      .text(914, 290, "TARGET", {
        color: COLORS.crt,
        fontFamily: FONTS.title,
        fontSize: "26px",
        fontStyle: "900"
      })
      .setOrigin(0.5);

    this.buttons = [
      button("market select", 190, 180, () =>
        this.fx.emit("market:selected", {
          x: 914,
          y: 314,
          target,
          color: PALETTE.success,
          label: "CLAC"
        })
      ),
      button("invalid market", 440, 180, () =>
        this.fx.emit("market:invalid", {
          x: 914,
          y: 314,
          target,
          label: "MUFA"
        })
      ),
      button("close boleto", 190, 250, () =>
        this.fx.emit("boleto:closed", { x: 914, y: 314, label: "CIERRE" })
      ),
      button("event reveal", 440, 250, () =>
        this.fx.emit("jugada:reveal-event", {
          x: 914,
          y: 314,
          kind: "var",
          color: PALETTE.mufa,
          label: "VAR",
          important: true
        })
      ),
      button("PEGÓ", 190, 320, () =>
        this.fx.emit("leg:pego", { x: 914, y: 314, label: "PEGÓ" })
      ),
      button("CAYÓ", 440, 320, () =>
        this.fx.emit("leg:cayo", { x: 914, y: 314, label: "CAYÓ" })
      ),
      button("VIVA / VOID", 190, 390, () => {
        this.fx.emit("leg:viva", { x: 864, y: 314, label: "VIVA" });
        this.fx.emit("leg:void", { x: 964, y: 314, label: "VOID" });
      }),
      button("payout", 440, 390, () =>
        this.fx.emit("payout:complete", { x: 914, y: 314, label: "PAGA" })
      ),
      button("cábala", 190, 460, () =>
        this.fx.emit("cabala:activated", {
          x: 792,
          y: 314,
          targetX: 914,
          targetY: 314,
          label: "CÁBALA"
        })
      ),
      button("boss intro", 440, 460, () =>
        this.fx.emit("boss:intro", { x: 640, y: 300, label: "FECHA JEFE" })
      ),
      button("game over", 190, 530, () =>
        this.fx.emit("game:over", { x: 640, y: 360, label: "FIN" })
      ),
      button("run won", 440, 530, () =>
        this.fx.emit("run:won", { x: 914, y: 314, label: "PAGA" })
      )
    ];

    this.buttons.forEach((labButton) => {
      this.add
        .rectangle(labButton.x, labButton.y, 220, 48, PALETTE.panelDeep, 1)
        .setStrokeStyle(3, PALETTE.money, 0.86);
      this.add
        .text(labButton.x, labButton.y, labButton.label.toUpperCase(), {
          color: COLORS.textWarm,
          fontFamily: FONTS.title,
          fontSize: "15px",
          fontStyle: "900"
        })
        .setOrigin(0.5);
    });

    drawArcadeToggles(this);
  }
}

function button(
  label: string,
  x: number,
  y: number,
  action: () => void
): FxLabButton {
  return { label, x, y, action };
}
