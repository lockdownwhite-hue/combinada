import Phaser from "phaser";

import { coreBridge } from "../bridge/coreBridge";
import { arcadeInput } from "../bridge/inputRouter";
import { AnimationDirector } from "../fx/AnimationDirector";
import { arcadeAudio } from "../ui/AudioManager";
import { drawArcadeToggles, handleArcadeToggle } from "../ui/ArcadeToggles";
import { BoletoView } from "../ui/BoletoView";
import { BoletoOfferCard } from "../ui/BoletoOfferCard";
import { CabalaSlots } from "../ui/CabalaSlots";
import { CrtEventView } from "../ui/CrtEventView";
import { ObjectiveMeter } from "../ui/ObjectiveMeter";
import {
  drawLever as drawProceduralLever,
  drawMachinePanelTexture,
  drawWarningBulb
} from "../ui/proceduralVisuals";
import { drawSpeakerPulse } from "../ui/SoundPulse";
import { isReducedMotionEnabled } from "../ui/accessibilitySettings";
import { COLORS, FONTS, PALETTE } from "../ui/theme";

const OFFER_RECTS: readonly {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}[] = [
  { x: 86, y: 146, width: 244, height: 294 },
  { x: 350, y: 146, width: 244, height: 294 },
  { x: 614, y: 146, width: 244, height: 294 }
];

export class MatchdayScene extends Phaser.Scene {
  private refreshTimer?: Phaser.Time.TimerEvent;
  private objectiveSlamUntil = 0;
  private isClosing = false;
  private displayedFecha = 0;
  private lastWarningAt = -Infinity;
  private fx!: AnimationDirector;

  constructor() {
    super("MatchdayScene");
  }

  create(): void {
    arcadeAudio.wireEvents(this);
    this.fx = new AnimationDirector(this);
    arcadeInput.setHandler(this.handlePointer);
    this.objectiveSlamUntil = this.time.now + 900;
    this.isClosing = false;
    this.displayedFecha = 0;
    this.lastWarningAt = -Infinity;
    this.render();
    if (coreBridge.getSnapshot().run?.currentMatchday.modifier?.boss) {
      this.shake(320, 0.006);
    }
    this.refreshTimer = this.time.addEvent({
      delay: 250,
      loop: true,
      callback: () => {
        const snapshot = coreBridge.getSnapshot();

        if (snapshot.phase === "failed") {
          this.scene.start("GameOverScene");
          return;
        }

        if (snapshot.phase === "won") {
          this.scene.start("RunWonScene");
          return;
        }

        this.render();
      }
    });
  }

  shutdown(): void {
    this.refreshTimer?.destroy();
  }

  private readonly handlePointer = (x: number, y: number): void => {
    if (this.isClosing) {
      return;
    }

    arcadeAudio.unlock();

    if (handleArcadeToggle(x, y)) {
      this.render();
      return;
    }

    const snapshot = coreBridge.getSnapshot();

    if (x >= 947 && x <= 1197 && y >= 526 && y <= 638) {
      if (!snapshot.ticket.canClose) {
        coreBridge.closeTicket();
        this.render();
        this.fx.emit("market:invalid", {
          x: 1072,
          y: 582,
          label: "BLOQ"
        });
        return;
      }

      coreBridge.closeTicket();
      this.isClosing = true;
      this.refreshTimer?.destroy();
      this.playCloseRitual();
      this.time.delayedCall(520, () => this.scene.start("ResolutionScene"));
      return;
    }

    snapshot.ticketOffers.forEach((offer, index) => {
      const rect = OFFER_RECTS[index];

      if (
        rect &&
        x >= rect.x &&
        x <= rect.x + rect.width &&
        y >= rect.y &&
        y <= rect.y + rect.height
      ) {
        coreBridge.chooseTicketOffer(offer.id);
        this.render();
        this.playOfferSnap(
          rect.x + rect.width / 2,
          rect.y + rect.height / 2,
          offer.selected
        );
        this.stampLeg(rect.x + rect.width / 2, rect.y + rect.height - 18);
      }
    });
  };

  private render(): void {
    this.children.removeAll(true);
    const snapshot = coreBridge.getSnapshot();

    if (snapshot.run && snapshot.run.fecha !== this.displayedFecha) {
      this.displayedFecha = snapshot.run.fecha;
      this.objectiveSlamUntil = this.time.now + 900;

      if (snapshot.run.currentMatchday.modifier?.boss) {
        arcadeAudio.bossIntro();
        this.fx.emit("boss:intro", {
          x: 640,
          y: 300,
          label: snapshot.run.currentMatchday.modifier.stamp ?? "FECHA JEFE"
        });
      }
    }

    coreBridge.syncDebug("matchday");
    this.maybePlayCierreWarning(snapshot);
    this.cameras.main.setBackgroundColor(COLORS.void);
    drawMachine(this, snapshot);
    new ObjectiveMeter(this, snapshot);
    new CrtEventView(
      this,
      910,
      124,
      300,
      214,
      snapshot.lastError ??
        snapshot.run?.currentMatchday.modifier?.boss?.rule ??
        snapshot.run?.currentMatchday.modifier?.impactText ??
        snapshot.run?.currentMatchday.modifier?.name ??
        "La Casa mira.",
      "LA CASA"
    );
    snapshot.ticketOffers.forEach((offer, index) => {
      const rect = OFFER_RECTS[index];

      if (rect) {
        new BoletoOfferCard(
          this,
          rect.x,
          rect.y,
          rect.width,
          rect.height,
          offer
        );
      }
    });
    new BoletoView(this, 64, 536, snapshot);
    new CabalaSlots(this, 900, 366, snapshot, { showHint: true });
    this.drawActionBanner(snapshot);
    this.drawHint(snapshot);
    this.drawLever(snapshot);
    this.drawObjectiveSlam(snapshot);
    drawArcadeToggles(this);
    drawSpeakerPulse(this);
  }

  private drawLever(snapshot: ReturnType<typeof coreBridge.getSnapshot>): void {
    const canClose = snapshot.ticket.canClose;
    const target = snapshot.run?.closure.targetGuita ?? 0;
    const belowTarget = Boolean(snapshot.run && snapshot.run.guita < target);
    const urgentReady = canClose && belowTarget;
    const color = canClose ? PALETTE.warning : PALETTE.disabled;
    const labelText = leverLabel(snapshot);
    const base = this.add
      .rectangle(1072, 582, 250, 112, color, 1)
      .setStrokeStyle(6, canClose ? PALETTE.money : PALETTE.cabinetTrim);
    const shine = this.add
      .rectangle(1072, 536, 220, 12, 0xffffff, canClose ? 0.16 : 0.04)
      .setOrigin(0.5);
    const readyGlow = urgentReady
      ? this.add
          .rectangle(
            1072,
            582,
            272,
            132,
            PALETTE.money,
            0.08 + Math.sin(this.time.now * 0.018) * 0.04
          )
          .setStrokeStyle(4, PALETTE.money, 0.75)
      : null;
    const slot = this.add
      .rectangle(1002, 582, 24, 74, 0x120d08, 1)
      .setStrokeStyle(2, canClose ? PALETTE.money : PALETTE.cabinetTrim);
    const handle = drawProceduralLever(
      this,
      1002,
      canClose ? 560 : 604,
      canClose
    );
    const label = this.add
      .text(1102, 582, labelText, {
        align: "center",
        color: COLORS.textWarm,
        fontFamily: FONTS.title,
        fontSize: "24px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    const lock = canClose
      ? null
      : this.add
          .text(984, 532, "LOCK", {
            color: "#8f7250",
            fontFamily: FONTS.mono,
            fontSize: "12px",
            fontStyle: "900"
          })
          .setAngle(-90);

    void base;
    void shine;
    void readyGlow;
    void slot;
    void handle;
    void label;
    void lock;
  }

  private playCloseRitual(): void {
    this.fx.emit("boleto:closed", { x: 1072, y: 582, label: "CIERRE" });
    this.shake(260, 0.006);
    this.time.delayedCall(115, () => arcadeAudio.printTicket());
    this.time.delayedCall(130, () => {
      this.fx.emit("boleto:printed", { x: 446, y: 530, label: "PRINT" });
    });

    const handle = drawProceduralLever(this, 1002, 560, true);
    const print = this.add
      .rectangle(446, 520, 230, 20, 0xe8dcc0, 1)
      .setStrokeStyle(2, 0x2b2117);
    const flash = this.add.rectangle(
      640,
      360,
      1280,
      720,
      0xf0c46d,
      isReducedMotionEnabled() ? 0.04 : 0.16
    );
    const label = this.add
      .text(446, 492, "IMPRIMIENDO", {
        color: "#f0c46d",
        fontFamily: "Courier New",
        fontSize: "18px",
        fontStyle: "900"
      })
      .setOrigin(0.5);

    this.tweens.add({
      targets: handle,
      y: 616,
      duration: 180,
      yoyo: true,
      ease: "Cubic.easeInOut"
    });
    this.tweens.add({
      targets: print,
      y: 548,
      scaleY: 3.2,
      duration: 360,
      ease: "Steps"
    });
    this.tweens.add({
      targets: [flash, label],
      alpha: 0,
      duration: 420,
      onComplete: () => {
        flash.destroy();
        label.destroy();
      }
    });
  }

  private playOfferSnap(x: number, y: number, alreadySelected: boolean): void {
    this.shake(55, alreadySelected ? 0.0015 : 0.0025);
    this.fx.emit("market:selected", {
      x,
      y,
      color: alreadySelected ? PALETTE.moneyDeep : PALETTE.money,
      label: alreadySelected ? "LISTO" : "CLAC"
    });
  }

  private drawObjectiveSlam(
    snapshot: ReturnType<typeof coreBridge.getSnapshot>
  ): void {
    if (this.time.now > this.objectiveSlamUntil || !snapshot.run) {
      return;
    }

    const remaining = this.objectiveSlamUntil - this.time.now;
    const alpha = Phaser.Math.Clamp(remaining / 500, 0, 1);
    const scale = 1 + Phaser.Math.Clamp(remaining / 900, 0, 1) * 0.28;
    const modifier = snapshot.run.currentMatchday.modifier;
    const boss = modifier?.boss;

    if (snapshot.run.fecha === 1 && !boss) {
      return;
    }

    const title =
      boss?.title ??
      modifier?.stamp ??
      `OBJETIVO ${snapshot.run.closure.targetGuita}`;
    const subtitle = boss?.rule ?? modifier?.impactText ?? "La Casa aprieta.";
    const icon = modifier?.icon ?? "!";
    const strokeColor = boss
      ? boss.kind === "final"
        ? PALETTE.warning
        : PALETTE.mufa
      : modifier
        ? PALETTE.money
        : PALETTE.warning;

    this.add.rectangle(640, 360, 1280, 720, PALETTE.void, 0.42 * alpha);
    this.add
      .rectangle(640, 354, 540 * scale, 152 * scale, 0x160b09, 0.96)
      .setStrokeStyle(4, strokeColor, alpha);
    this.add
      .text(640, 316, title, {
        color: COLORS.warningSoft,
        fontFamily: FONTS.title,
        fontSize: `${Math.round((boss ? 34 : 38) * scale)}px`,
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(640, 270, icon, {
        color: COLORS.money,
        fontFamily: FONTS.title,
        fontSize: `${Math.round(26 * scale)}px`,
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(640, 374, subtitle, {
        color: COLORS.money,
        fontFamily: FONTS.mono,
        fontSize: "18px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add.circle(856, 314, 14 * scale, PALETTE.warning, 0.85 * alpha);
    this.add.circle(424, 314, 14 * scale, PALETTE.warning, 0.85 * alpha);
  }

  private drawHint(snapshot: ReturnType<typeof coreBridge.getSnapshot>): void {
    const selectedOffer = snapshot.ticketOffers.find(
      (offer) => offer.id === snapshot.selectedTicketOfferId
    );
    const hint =
      selectedOffer?.influenceLabels[0] !== undefined
        ? selectedOffer.influenceLabels[0]
        : selectedOffer?.flavor;

    if (!hint) {
      return;
    }

    this.add
      .rectangle(470, 504, 620, 24, PALETTE.panelDeep, 0.92)
      .setStrokeStyle(1, PALETTE.crtGreen, 0.45);
    this.add
      .text(470, 504, shortHint(hint), {
        color: COLORS.successSoft,
        fontFamily: FONTS.mono,
        fontSize: "13px",
        fontStyle: "700"
      })
      .setOrigin(0.5);
  }

  private drawActionBanner(
    snapshot: ReturnType<typeof coreBridge.getSnapshot>
  ): void {
    const prompt = actionPrompt(snapshot);
    const ready = snapshot.ticket.canClose;
    const error = Boolean(snapshot.lastError);
    const color = error
      ? PALETTE.warning
      : ready
        ? PALETTE.success
        : PALETTE.money;
    const alpha = 0.82 + Math.sin(this.time.now * 0.014) * 0.1;

    this.add
      .rectangle(470, 476, 540, 34, PALETTE.panelDeep, 0.96)
      .setStrokeStyle(2, color, alpha);
    this.add
      .text(470, 465, prompt, {
        color: error
          ? COLORS.warningSoft
          : ready
            ? COLORS.successSoft
            : "#fff0bc",
        fontFamily: FONTS.title,
        fontSize: "18px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
  }

  private stampLeg(x: number, y: number): void {
    this.fx.emit("boleto:leg-added", {
      x,
      y,
      targetX: 190 + coreBridge.getSnapshot().selectedCount * 140,
      targetY: 590,
      color: PALETTE.money,
      label: "PATA"
    });
  }

  private maybePlayCierreWarning(
    snapshot: ReturnType<typeof coreBridge.getSnapshot>
  ): void {
    const target = snapshot.run?.closure.targetGuita ?? 0;
    const urgent =
      Boolean(snapshot.run && snapshot.run.guita < target) &&
      snapshot.attempts.remaining <= 1;

    if (!urgent || this.time.now - this.lastWarningAt < 1000) {
      return;
    }

    this.lastWarningAt = this.time.now;
    arcadeAudio.objectiveAlarm();
  }

  private shake(duration: number, intensity: number): void {
    this.fx.cameraShake(duration, intensity);
  }
}

function shortHint(text: string): string {
  return text.replace(/\.$/, "").slice(0, 46);
}

function actionPrompt(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): string {
  if (snapshot.lastError) {
    return snapshot.lastError.slice(0, 42);
  }

  if (snapshot.selectedCount === 0) {
    if (snapshot.attempts.remaining <= 1) {
      return "Último tiro: elegí un boleto";
    }

    return "La Casa reparte 3 boletos";
  }

  return "Ahora cerrá el boleto";
}

function leverLabel(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): string {
  if (snapshot.ticket.canClose) {
    return "CERRAR\nBOLETO";
  }

  if (snapshot.attempts.remaining <= 0) {
    return "SIN\nBOLETOS";
  }

  if (snapshot.selectedCount === 0) {
    return "ELEGÍ\nBOLETO";
  }

  return "BLOQ\nCIERRE";
}

function drawMachine(
  scene: Phaser.Scene,
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): void {
  const target = snapshot.run?.closure.targetGuita ?? 1;
  const alarm =
    snapshot.attempts.remaining <= 1 ||
    (snapshot.ticket.legs.length > 0 && !snapshot.ticket.reachesTarget) ||
    Boolean(snapshot.run && snapshot.run.guita < target);
  const alarmAlpha = alarm ? 0.55 + Math.sin(scene.time.now * 0.018) * 0.35 : 1;

  scene.add
    .rectangle(640, 360, 1260, 706, PALETTE.arcadeBlack, 1)
    .setStrokeStyle(5, PALETTE.cabinetEdge);
  scene.add
    .rectangle(640, 358, 1180, 650, PALETTE.cabinetBrown, 1)
    .setStrokeStyle(6, PALETTE.cabinetTrim);
  drawMachinePanelTexture(scene, 58, 48, 1164, 642);
  scene.add
    .rectangle(640, 118, 540, 34, 0x22170f, 1)
    .setStrokeStyle(3, PALETTE.money, 0.75);
  scene.add
    .text(640, 108, "LA MÁQUINA DE COMBINADAS", {
      color: COLORS.textWarm,
      fontFamily: FONTS.title,
      fontSize: "18px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0);
  [396, 436, 844, 884].forEach((x, index) => {
    const hot = alarm && index % 2 === 0;

    drawWarningBulb(scene, x, 118, hot).setAlpha(hot ? alarmAlpha : 0.78);
  });
  scene.add
    .rectangle(462, 305, 824, 388, PALETTE.machineGreenDark, 1)
    .setStrokeStyle(4, PALETTE.crtGreen, 0.55);
  scene.add.rectangle(462, 305, 800, 350, PALETTE.crtGreen, 0.035);
  scene.add
    .rectangle(1062, 306, 334, 404, PALETTE.panel, 1)
    .setStrokeStyle(3, PALETTE.cabinetTrim);
  scene.add
    .rectangle(450, 523, 780, 20, 0x0a0806, 1)
    .setStrokeStyle(2, PALETTE.money, 0.5);
  scene.add
    .text(450, 513, "RANURA BOLETO", {
      color: "#755b37",
      fontFamily: FONTS.mono,
      fontSize: "12px",
      fontStyle: "900"
    })
    .setOrigin(0.5);
  [48, 1232].forEach((x) => {
    scene.add.rectangle(x, 360, 18, 620, 0x24180f, 1);
    drawWarningBulb(scene, x, 88, alarm).setAlpha(alarm ? alarmAlpha : 0.32);
    scene.add.circle(x, 632, 10, PALETTE.money, 0.35);
  });
}
