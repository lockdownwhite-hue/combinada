import Phaser from "phaser";

import { coreBridge, marketShortLabel } from "../bridge/coreBridge";
import { arcadeInput } from "../bridge/inputRouter";
import { AnimationDirector } from "../fx/AnimationDirector";
import { arcadeAudio } from "../ui/AudioManager";
import { drawArcadeToggles, handleArcadeToggle } from "../ui/ArcadeToggles";
import { BoletoView } from "../ui/BoletoView";
import { CabalaSlots } from "../ui/CabalaSlots";
import {
  drawCrtSoundLine,
  drawMachineLightBurst,
  drawSpeakerPulse
} from "../ui/SoundPulse";
import { isReducedMotionEnabled } from "../ui/accessibilitySettings";
import { COLORS, FONTS, PALETTE } from "../ui/theme";

import {
  getNextResolutionDelay,
  type ResolutionBeat,
  type ResolutionPlaybackState
} from "../../ui/resolution/resolutionSequence";

export class ResolutionScene extends Phaser.Scene {
  private playbackTimer?: Phaser.Time.TimerEvent;
  private fx!: AnimationDirector;
  private summaryFxPlayed = false;

  constructor() {
    super("ResolutionScene");
  }

  create(): void {
    arcadeAudio.wireEvents(this);
    this.fx = new AnimationDirector(this);
    arcadeInput.setHandler(this.handlePointer);
    coreBridge.ensureResolution();
    this.render("La impresora escupe el boleto.");
    this.fx.emit("jugada:reveal-start", {
      x: 450,
      y: 235,
      color: PALETTE.crtGreen,
      label: "LIVE"
    });
    this.scheduleNext();
  }

  private readonly handlePointer = (x: number, y: number): void => {
    arcadeAudio.unlock();

    if (handleArcadeToggle(x, y)) {
      this.render("La Casa calcula.");
      return;
    }

    const snapshot = coreBridge.getSnapshot();

    if (
      snapshot.resolution?.status === "complete" ||
      snapshot.phase === "resolved"
    ) {
      if (snapshot.phase === "failed") {
        this.scene.start("GameOverScene");
        return;
      }

      if (snapshot.phase === "won") {
        this.scene.start("RunWonScene");
        return;
      }

      if (
        !missedClosure(snapshot) &&
        !needsAnotherTicket(snapshot) &&
        x >= 869 &&
        x <= 1007 &&
        y >= 556 &&
        y <= 628
      ) {
        const next = coreBridge.continueAfterResult();

        if (next.phase === "won") {
          this.scene.start("RunWonScene");
        } else if (next.phase === "failed") {
          this.scene.start("GameOverScene");
        } else {
          this.scene.start("ShopScene");
        }

        return;
      }

      if (
        (missedClosure(snapshot) || needsAnotherTicket(snapshot)) &&
        x >= 1035 &&
        x <= 1173 &&
        y >= 556 &&
        y <= 628
      ) {
        const next = coreBridge.continueAfterResult();

        if (next.phase === "won") {
          this.scene.start("RunWonScene");
        } else if (next.phase === "failed") {
          this.scene.start("GameOverScene");
        } else if (next.offers.length > 0) {
          this.scene.start("CasaOfferScene");
        } else {
          this.scene.start("MatchdayScene");
        }
      }

      return;
    }

    if (x >= 867 && x <= 1005 && y >= 534 && y <= 606) {
      coreBridge.accelerateResolution();
      this.scheduleNext();
      return;
    }

    if (x >= 1031 && x <= 1169 && y >= 534 && y <= 606) {
      this.fx.cancelAll();
      coreBridge.skipResolution();
      this.renderSummary();
    }
  };

  private scheduleNext(): void {
    const playback = coreBridge.getSnapshot().resolution;

    this.playbackTimer?.destroy();

    if (!playback || playback.status === "complete") {
      this.renderSummary();
      return;
    }

    this.playbackTimer = this.time.addEvent({
      delay: getNextResolutionDelay(playback),
      callback: () => {
        const beat = coreBridge.advanceResolution();
        this.render(beat?.text ?? "La Casa calcula.");
        this.playBeatFx(beat);

        if (coreBridge.getSnapshot().resolution?.status === "complete") {
          this.renderSummary();
          return;
        }

        this.scheduleNext();
      }
    });
  }

  private render(currentText: string): void {
    this.children.removeAll(true);
    const snapshot = coreBridge.getSnapshot();

    coreBridge.syncDebug("resolution");
    this.cameras.main.setBackgroundColor(COLORS.void);
    sceneFrame(this);
    drawResolutionTopHud(this, snapshot);
    this.shake(70, 0.0025);
    drawLiveEvent(this, snapshot, currentText);
    const cabalaBeat = isCabalaBeat(snapshot);

    new CabalaSlots(this, 866, 394, snapshot, {
      pulseCabalaId: cabalaBeat
        ? snapshot.cabalaActivation?.cabalaId
        : undefined,
      showHint: true
    });
    this.drawCabalaCallout(snapshot);
    new BoletoView(this, 70, 536, snapshot);
    this.drawAffectedTicketFlash(cabalaBeat);
    this.drawActionBanner("Mirá si sobrevive");
    this.drawControl(936, 570, "ACELERAR");
    this.drawControl(1100, 570, "SALTAR");
    drawArcadeToggles(this);
    drawSpeakerPulse(this);
  }

  private renderSummary(): void {
    this.children.removeAll(true);
    const snapshot = coreBridge.getSnapshot();
    const summary = summaryText(snapshot.resolution);

    coreBridge.syncDebug("resolution");
    sceneFrame(this);
    drawResolutionTopHud(this, snapshot);
    this.drawOutcomeFx(snapshot);
    drawLiveEvent(this, snapshot, summary, true);
    this.drawPayoutCascade(snapshot);
    new CabalaSlots(this, 866, 394, snapshot, {
      pulseCabalaId:
        isCabalaBeat(snapshot) && snapshot.cabalaActivation?.cabalaId
          ? snapshot.cabalaActivation.cabalaId
          : payoutCabalaInvolved(snapshot)
            ? snapshot.activeCabalas[0]?.id
            : undefined,
      showHint: true
    });
    new BoletoView(this, 70, 536, snapshot);
    this.drawActionBanner(
      snapshot.phase === "failed" || snapshot.phase === "won"
        ? "Otra corrida"
        : needsAnotherTicket(snapshot)
          ? `Quedan ${snapshot.attempts.remaining} boletos`
          : missedClosure(snapshot)
            ? "No llegaste al cierre"
            : "Buscá cábala"
    );
    this.playSummaryFx(snapshot);

    if (snapshot.phase === "failed" || snapshot.phase === "won") {
      this.drawControl(1008, 592, "OTRA");
      drawArcadeToggles(this);
      drawSpeakerPulse(this);
      return;
    }

    if (missedClosure(snapshot) || needsAnotherTicket(snapshot)) {
      this.drawControl(1104, 592, "SEGUIR");
      drawArcadeToggles(this);
      drawSpeakerPulse(this);
      return;
    }

    this.drawControl(938, 592, "CÁBALA");
    drawArcadeToggles(this);
    drawSpeakerPulse(this);
  }

  private drawControl(x: number, y: number, label: string): void {
    const button = this.add
      .rectangle(x, y, 138, 72, PALETTE.disabled, 1)
      .setStrokeStyle(3, PALETTE.money);
    this.add
      .text(x, y, label, {
        color: COLORS.textWarm,
        fontFamily: FONTS.title,
        fontSize: "20px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    void button;
  }

  private drawActionBanner(label: string): void {
    this.add
      .rectangle(450, 486, 560, 34, PALETTE.panelDeep, 0.96)
      .setStrokeStyle(2, PALETTE.money, 0.85);
    this.add
      .text(450, 476, label, {
        color: "#fff0bc",
        fontFamily: FONTS.title,
        fontSize: "17px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
  }

  private drawCabalaCallout(
    snapshot: ReturnType<typeof coreBridge.getSnapshot>
  ): void {
    if (!isCabalaBeat(snapshot)) {
      return;
    }

    const pulse = 0.72 + Math.sin(this.time.now * 0.03) * 0.2;
    const activation = snapshot.cabalaActivation;

    this.add
      .rectangle(1018, 348, 276, 54, PALETTE.mufaDark, pulse)
      .setStrokeStyle(2, 0xe8cdfa, 1);
    this.add
      .text(1018, 330, "CÁBALA", {
        color: COLORS.textWarm,
        fontFamily: FONTS.mono,
        fontSize: "16px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
    this.add
      .text(1018, 354, activation?.text ?? "Activada", {
        color: COLORS.mufaSoft,
        fontFamily: FONTS.title,
        fontSize: "14px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
  }

  private drawOutcomeFx(
    snapshot: ReturnType<typeof coreBridge.getSnapshot>
  ): void {
    const won = (snapshot.ticketResolution?.payout ?? 0) > 0;
    const color = won ? PALETTE.success : PALETTE.warning;

    this.shake(won ? 120 : 260, won ? 0.003 : 0.006);
    this.add.rectangle(640, 360, 1280, 720, color, won ? 0.06 : 0.11);
    drawMachineLightBurst(this, won);

    if (won) {
      [900, 940, 988, 1032, 1084, 1130].forEach((x, index) => {
        this.add
          .circle(x, 150 + (index % 3) * 46, 12, PALETTE.money, 0.9)
          .setStrokeStyle(2, PALETTE.cabinetTrim);
      });
      this.add
        .text(1020, 300, "PAGA", {
          color: COLORS.money,
          fontFamily: FONTS.title,
          fontSize: "42px",
          fontStyle: "900"
        })
        .setOrigin(0.5)
        .setAngle(-6);
      return;
    }

    this.add
      .text(1020, 268, "LA CASA", {
        color: COLORS.warningSoft,
        fontFamily: FONTS.title,
        fontSize: "38px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(1020, 314, "TOMA", {
        color: COLORS.warning,
        fontFamily: FONTS.title,
        fontSize: "34px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
  }

  private drawPayoutCascade(
    snapshot: ReturnType<typeof coreBridge.getSnapshot>
  ): void {
    const breakdown = snapshot.ticket.payoutBreakdown;

    if (!breakdown) {
      return;
    }

    const payout = snapshot.ticketResolution?.payout ?? 0;
    const won = payout > 0;
    const tone = payoutTone(snapshot);
    const panelColor = won ? 0x0b160d : 0x180909;
    const strokeColor = tone.color;
    const rows = buildPayoutCascadeRows(snapshot);
    const saldoNow = snapshot.run?.guita ?? 0;
    const saldoBefore = Math.max(
      0,
      Math.round((saldoNow - payout) * 100) / 100
    );

    this.add
      .rectangle(856, 82, 340, 322, panelColor, 0.97)
      .setOrigin(0)
      .setStrokeStyle(4, strokeColor, 0.96);
    this.add.text(880, 100, tone.title, {
      color: tone.textColor,
      fontFamily: "Arial Black, Arial",
      fontSize: tone.title.length > 12 ? "23px" : "28px",
      fontStyle: "900"
    });
    this.add
      .text(1170, 106, tone.subtitle, {
        color: tone.textColor,
        fontFamily: FONTS.mono,
        fontSize: "12px",
        fontStyle: "900"
      })
      .setOrigin(1, 0);

    rows.forEach((rowData, index) => {
      const y = 146 + index * 25;
      const isTotal = rowData.id === "total";
      const color = rowData.color;
      const row = this.add.container(880, y);

      row.setAlpha(0.72);
      row.setScale(0.96);
      row.add(
        this.add
          .rectangle(
            0,
            0,
            294,
            isTotal ? 24 : 21,
            isTotal ? tone.color : 0x000000,
            isTotal ? 0.22 : 0.18
          )
          .setOrigin(0, 0.5)
      );
      row.add(
        this.add.text(8, -9, markerForCascadeRow(rowData), {
          color,
          fontFamily: FONTS.title,
          fontSize: isTotal ? "16px" : "13px",
          fontStyle: "900"
        })
      );
      row.add(
        this.add.text(34, -9, rowData.label, {
          color: isTotal ? "#7ce2a1" : "#fff7de",
          fontFamily: isTotal ? FONTS.title : FONTS.mono,
          fontSize: isTotal ? "17px" : "13px",
          fontStyle: "900"
        })
      );

      if (rowData.value) {
        row.add(
          this.add
            .text(286, -9, rowData.value, {
              color,
              fontFamily: FONTS.title,
              fontSize: isTotal ? "17px" : "13px",
              fontStyle: "900"
            })
            .setOrigin(1, 0)
        );
      }

      this.fx.emit("payout:step", {
        x: 880,
        y,
        target: row,
        stepIndex: index
      });
    });

    if (payoutCabalaInvolved(snapshot)) {
      drawCabalaPayoutStamp(this, snapshot);
    }

    if (!won) {
      const detail =
        snapshot.ticket.mode === "directo"
          ? "UNA PATA TIRÓ TODO"
          : payout > 0
            ? `RECUPERA +${payout}`
            : `BOLETOS ${snapshot.attempts.remaining}/${snapshot.attempts.max}`;

      this.add
        .text(1026, 346, detail, {
          color: payout > 0 ? COLORS.money : COLORS.warning,
          fontFamily: FONTS.title,
          fontSize: "18px",
          fontStyle: "900"
        })
        .setOrigin(0.5);
      return;
    }

    const saldoText = this.add
      .text(
        1026,
        342,
        `SALDO ${moneyText(saldoBefore)} → ${moneyText(saldoBefore)}`,
        {
          color: COLORS.money,
          fontFamily: FONTS.title,
          fontSize: "18px",
          fontStyle: "900"
        }
      )
      .setOrigin(0.5);

    const totalText = this.add
      .text(1026, 370, "+0", {
        color: "#7ce2a1",
        fontFamily: FONTS.title,
        fontSize: snapshot.ticket.mode === "directo" ? "42px" : "34px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    countUpAmountText(this, totalText, 0, breakdown.finalPayout, "+");
    countUpMoneyText(this, saldoText, saldoBefore, saldoNow);

    const coinCount =
      snapshot.ticket.mode === "directo" ? 22 : tone.id === "partial" ? 9 : 14;

    for (let index = 0; index < coinCount; index += 1) {
      const leftSide = index % 2 === 0;
      const coin = this.add.circle(
        leftSide ? 884 + (index % 3) * 12 : 1164 - (index % 3) * 12,
        146 + Math.floor(index / 2) * 18,
        snapshot.ticket.mode === "directo" ? 10 : 8,
        0xf0c46d,
        0.42
      );

      this.tweens.add({
        targets: coin,
        x: coin.x + (leftSide ? -18 : 18),
        y: coin.y - 18 - index,
        alpha: 0.08,
        duration: 620,
        yoyo: true
      });
    }
  }

  private drawAffectedTicketFlash(active: boolean): void {
    if (!active) {
      return;
    }

    const alpha = 0.12 + Math.sin(this.time.now * 0.03) * 0.06;

    this.add
      .rectangle(450, 607, 760, 142, 0xb789d8, alpha)
      .setStrokeStyle(3, 0xe8cdfa, 0.8);
  }

  private shake(duration: number, intensity: number): void {
    this.fx.cameraShake(duration, intensity);
  }

  private playBeatFx(beat: ResolutionBeat | null): void {
    if (!beat) {
      return;
    }

    const important = beat.kind === "var" || beat.kind === "late";

    this.fx.emit("jugada:reveal-event", {
      x: 450,
      y: 235,
      color: colorForBeat(beat.kind),
      kind: beat.kind,
      important,
      label: beat.eventTitle ?? "LIVE"
    });

    const snapshot = coreBridge.getSnapshot();

    beat.legUpdates?.forEach((update) => {
      const index = snapshot.ticket.legs.findIndex(
        (leg) => leg.id === update.legId
      );

      if (index < 0) {
        return;
      }

      const x = 150 + Math.min(index, 2) * 176;
      const y = 608;

      if (update.status === "won") {
        this.fx.emit("leg:pego", { x, y, label: "PEGÓ" });
      } else if (update.status === "lost") {
        this.fx.emit("leg:cayo", { x, y, label: "CAYÓ" });
      } else if (update.status === "rescued") {
        this.fx.emit("leg:void", { x, y, label: "RESCATE" });
      } else if (update.status === "void") {
        this.fx.emit("leg:void", { x, y, label: "VOID" });
      } else if (
        update.status === "alive" &&
        update.progress?.impact === "improved"
      ) {
        this.fx.emit("leg:viva", { x, y, label: "VIVA" });
      }
    });
  }

  private playSummaryFx(
    snapshot: ReturnType<typeof coreBridge.getSnapshot>
  ): void {
    if (this.summaryFxPlayed) {
      return;
    }

    this.summaryFxPlayed = true;

    if (snapshot.phase === "failed") {
      this.fx.emit("game:over", { x: 640, y: 360, label: "FIN" });
      return;
    }

    if (snapshot.phase === "won") {
      this.fx.emit("run:won", { x: 1026, y: 340, label: "PAGA" });
      return;
    }

    if ((snapshot.ticketResolution?.payout ?? 0) > 0) {
      if (payoutCabalaInvolved(snapshot)) {
        this.fx.emit("cabala:activated", {
          x: 1018,
          y: 440,
          targetX: 1026,
          targetY: 266,
          label: "CÁBALA"
        });
      }

      this.fx.emit("payout:complete", { x: 1026, y: 340, label: "PAGA" });
    }
  }
}

function sceneFrame(scene: Phaser.Scene): void {
  scene.add
    .rectangle(640, 360, 1260, 706, PALETTE.arcadeBlack, 1)
    .setStrokeStyle(5, PALETTE.cabinetEdge);
  scene.add
    .rectangle(640, 360, 1160, 620, PALETTE.cabinetBrown, 1)
    .setStrokeStyle(6, PALETTE.cabinetTrim);
  scene.add
    .rectangle(640, 50, 520, 34, 0x22170f, 1)
    .setStrokeStyle(3, PALETTE.money, 0.72);
  scene.add
    .text(640, 39, "LA MÁQUINA DE COMBINADAS", {
      color: COLORS.textWarm,
      fontFamily: FONTS.title,
      fontSize: "18px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0);
}

function drawResolutionTopHud(
  scene: Phaser.Scene,
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): void {
  const saldo = snapshot.run?.guita ?? 0;
  const objective = snapshot.run?.closure.targetGuita ?? 0;
  const missing = Math.max(0, Math.round((objective - saldo) * 100) / 100);
  const beat = latestBeat(snapshot);
  const score = beat?.matchState
    ? `${beat.matchState.homeShort} ${beat.matchState.homeGoals}-${beat.matchState.awayGoals} ${beat.matchState.awayShort}`
    : "LA CASA EN VIVO";

  scene.add
    .rectangle(640, 76, 1060, 24, 0x0c0906, 0.92)
    .setStrokeStyle(2, PALETTE.cabinetTrim, 0.72);
  scene.add.text(132, 67, `SALDO ${moneyText(saldo)}`, {
    color: COLORS.money,
    fontFamily: FONTS.mono,
    fontSize: "14px",
    fontStyle: "900"
  });
  scene.add.text(308, 67, `OBJETIVO ${moneyText(objective)}`, {
    color: COLORS.warningSoft,
    fontFamily: FONTS.mono,
    fontSize: "14px",
    fontStyle: "900"
  });
  scene.add.text(
    512,
    67,
    missing > 0 ? `FALTAN ${moneyText(missing)}` : "OBJETIVO OK",
    {
      color: missing > 0 ? COLORS.warning : COLORS.success,
      fontFamily: FONTS.mono,
      fontSize: "14px",
      fontStyle: "900"
    }
  );
  scene.add.text(
    734,
    67,
    `BOLETOS ${snapshot.attempts.remaining}/${snapshot.attempts.max}`,
    {
      color: COLORS.textWarm,
      fontFamily: FONTS.mono,
      fontSize: "14px",
      fontStyle: "900"
    }
  );
  scene.add
    .text(1126, 67, score, {
      color: COLORS.crt,
      fontFamily: FONTS.mono,
      fontSize: "14px",
      fontStyle: "900"
    })
    .setOrigin(1, 0);
}

function drawLiveEvent(
  scene: Phaser.Scene,
  snapshot: ReturnType<typeof coreBridge.getSnapshot>,
  text: string,
  final = false
): void {
  const beat = latestBeat(snapshot);
  const kind = beat?.kind ?? (final ? "summary" : "setup");
  const minute = final
    ? "FINAL"
    : beat?.matchState
      ? formatMinuteLabel(beat.matchState.minute)
      : (text.match(/^([0-9]+|90\+[0-9]+)’/)?.[1] ?? "•");
  const scoreText = buildScoreStrip(beat);
  const icon = beat?.eventIcon ?? iconForBeat(kind, text);
  const color = colorForBeat(kind);
  const pulse = beat?.pulse || kind === "late" || kind === "var";
  const alpha = pulse
    ? 0.1 + Math.abs(Math.sin(scene.time.now * 0.024)) * 0.08
    : 0.06;

  scene.add
    .rectangle(92, 88, 740, 352, PALETTE.machineGreenDark, 1)
    .setOrigin(0)
    .setStrokeStyle(5, color, pulse ? 0.95 : 0.7);
  scene.add.rectangle(124, 122, 676, 270, PALETTE.machineGreen, 1).setOrigin(0);
  scene.add.rectangle(124, 122, 676, 270, color, alpha).setOrigin(0);

  for (let index = 0; index < 15; index += 1) {
    scene.add
      .rectangle(126, 132 + index * 17, 672, 2, 0x020602, 0.34)
      .setOrigin(0);
  }
  drawCrtSoundLine(scene, 124, 386, 676);

  scene.add.text(144, 132, scoreText, {
    color: COLORS.crt,
    fontFamily: FONTS.mono,
    fontSize: "20px",
    fontStyle: "900"
  });
  scene.add
    .text(176, 198, minute, {
      color: COLORS.money,
      fontFamily: FONTS.title,
      fontSize: final ? "44px" : "58px",
      fontStyle: "900"
    })
    .setOrigin(0.5);
  if (icon) {
    scene.add
      .text(268, 198, icon, {
        color: COLORS.textWarm,
        fontFamily: FONTS.title,
        fontSize: "46px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
  }

  if (kind === "summary") {
    drawFinalRecap(scene, snapshot);
  } else {
    const eventLine = mainEventLine(text);

    scene.add.text(328, 172, eventLine, {
      color: COLORS.crtText,
      fontFamily: FONTS.mono,
      fontSize: "32px",
      fontStyle: "900",
      wordWrap: { width: 426 },
      lineSpacing: 8
    });
  }

  if (kind !== "summary") {
    scene.add.text(144, 344, flavorForBeat(kind, text), {
      color: COLORS.text,
      fontFamily: FONTS.mono,
      fontSize: "18px",
      fontStyle: "700"
    });
  }

  if (beat && kind !== "summary") {
    drawLegImpactStrip(scene, snapshot, beat);
  }

  drawModeClarityStrip(scene, snapshot);

  if (pulse) {
    if (!isReducedMotionEnabled()) {
      scene.cameras.main.shake(
        kind === "late" ? 160 : 90,
        kind === "late" ? 0.006 : 0.003
      );
    }
  }
}

function latestBeat(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): ResolutionBeat | null {
  const latestId = snapshot.resolution?.visibleBeatIds.at(-1);

  return latestId
    ? (snapshot.resolution?.beats.find((beat) => beat.id === latestId) ?? null)
    : null;
}

function buildScoreStrip(beat: ResolutionBeat | null): string {
  if (!beat?.matchState) {
    return "LA CASA EN VIVO";
  }

  return `${beat.matchState.homeShort} ${beat.matchState.homeGoals} - ${beat.matchState.awayGoals} ${beat.matchState.awayShort}`;
}

function mainEventLine(text: string): string {
  return text.replace(/^([0-9]+|90\+[0-9]+)’\s*/, "").slice(0, 82);
}

function drawLegImpactStrip(
  scene: Phaser.Scene,
  snapshot: ReturnType<typeof coreBridge.getSnapshot>,
  beat: ResolutionBeat
): void {
  const affectedIds = new Set(beat.affectedLegIds ?? []);
  const updateByLegId = new Map(
    (beat.legUpdates ?? []).map((update) => [update.legId, update])
  );
  const visibleLegs = snapshot.ticket.legs
    .filter(
      (leg) =>
        affectedIds.size === 0 ||
        affectedIds.has(leg.id) ||
        beat.legUpdates?.some((update) => update.legId === leg.id)
    )
    .slice(0, 3);

  visibleLegs.forEach((leg, index) => {
    const x = 146 + index * 210;
    const y = 300;
    const update = updateByLegId.get(leg.id);
    const progressText =
      beat.kind === "var" && update?.note
        ? varProgressText(update.note)
        : (leg.progress?.text ?? "—");
    const statusColor =
      leg.status === "won"
        ? PALETTE.success
        : leg.status === "lost"
          ? PALETTE.failure
          : leg.status === "rescued"
            ? PALETTE.money
            : leg.status === "void"
              ? PALETTE.mufa
              : leg.progress?.impact === "improved"
                ? PALETTE.money
                : PALETTE.crtGreen;
    const meter = leg.progress?.meter ?? 0;

    scene.add
      .rectangle(x, y, 188, 34, 0x061107, 0.88)
      .setOrigin(0)
      .setStrokeStyle(2, statusColor, 0.75);
    scene.add.rectangle(x + 8, y + 24, 118, 5, 0x1b2c1d, 1).setOrigin(0);
    scene.add
      .rectangle(x + 8, y + 24, 118 * meter, 5, statusColor, 1)
      .setOrigin(0);
    scene.add.text(x + 8, y + 5, marketShortLabel(leg.marketType), {
      color: COLORS.crtText,
      fontFamily: FONTS.title,
      fontSize: "12px",
      fontStyle: "900"
    });
    scene.add.text(x + 108, y + 5, progressText, {
      color: `#${statusColor.toString(16).padStart(6, "0")}`,
      fontFamily: FONTS.mono,
      fontSize: progressText.length > 10 ? "10px" : "12px",
      fontStyle: "900"
    });
    scene.add.text(x + 8, y + 18, statusLabel(leg.status), {
      color: `#${statusColor.toString(16).padStart(6, "0")}`,
      fontFamily: FONTS.mono,
      fontSize: "9px",
      fontStyle: "900"
    });
  });
}

function varProgressText(note: string): string {
  if (note.includes("anul")) {
    return "VAR anuló";
  }

  if (note.includes("pend")) {
    return "VAR review";
  }

  return "VAR mira";
}

function drawModeClarityStrip(
  scene: Phaser.Scene,
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): void {
  if (!snapshot.resolution && !snapshot.ticketResolution) {
    return;
  }

  const mode = snapshot.ticket.mode;
  const statusText = modeStatusLine(snapshot);
  const hitsText = hitCounterLine(snapshot);
  const tierText = activeTierLine(snapshot);
  const color =
    mode === "directo"
      ? PALETTE.warning
      : mode === "seguro"
        ? PALETTE.success
        : PALETTE.money;

  scene.add
    .rectangle(144, 402, 636, 28, 0x020602, 0.86)
    .setOrigin(0)
    .setStrokeStyle(2, color, 0.8);
  scene.add.text(160, 408, statusText, {
    color: `#${color.toString(16).padStart(6, "0")}`,
    fontFamily: FONTS.title,
    fontSize: "14px",
    fontStyle: "900"
  });
  scene.add
    .text(520, 408, hitsText, {
      color: COLORS.crtText,
      fontFamily: FONTS.mono,
      fontSize: "14px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0);
  scene.add
    .text(764, 408, tierText, {
      color: COLORS.money,
      fontFamily: FONTS.mono,
      fontSize: "13px",
      fontStyle: "900"
    })
    .setOrigin(1, 0);
}

function drawFinalRecap(
  scene: Phaser.Scene,
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): void {
  const lines = snapshot.resolution?.summaryLines ?? [];
  const colors = [
    COLORS.crtText,
    COLORS.money,
    COLORS.textWarm,
    COLORS.crtText
  ];

  scene.add.text(328, 156, "RESUMEN", {
    color: COLORS.money,
    fontFamily: FONTS.title,
    fontSize: "20px",
    fontStyle: "900"
  });
  lines.slice(0, 4).forEach((line, index) => {
    scene.add.text(328, 190 + index * 38, line.toUpperCase(), {
      color: colors[index] ?? COLORS.crtText,
      fontFamily: index === 0 ? FONTS.title : FONTS.mono,
      fontSize: index === 0 ? "30px" : "22px",
      fontStyle: "900"
    });
  });
}

function modeStatusLine(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): string {
  if (snapshot.ticket.mode === "sistema") {
    return `SISTEMA ${hitCounterLine(snapshot)}`;
  }

  if (snapshot.ticket.mode === "seguro") {
    const used = snapshot.resolution?.legStatuses.some(
      (status) => status.status === "rescued"
    );

    return used ? "SEGURO USADO" : "SEGURO DISPONIBLE";
  }

  const dead = snapshot.resolution?.legStatuses.some(
    (status) => status.status === "lost"
  );

  return dead ? "UNA PATA TIRÓ TODO" : "DIRECTO SIGUE VIVO";
}

function hitCounterLine(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): string {
  const total = snapshot.ticket.legs.length;
  const hits =
    snapshot.resolution?.legStatuses.filter((status) => status.status === "won")
      .length ??
    snapshot.ticketResolution?.modeOutcome.hits ??
    0;

  return `${hits}/${total}`;
}

function activeTierLine(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): string {
  const hitCount = Number(hitCounterLine(snapshot).split("/")[0] ?? 0);
  const tier = [...snapshot.ticket.tiers]
    .filter((candidate) => hitCount >= candidate.hitsRequired)
    .sort((left, right) => right.hitsRequired - left.hitsRequired)[0];

  if (snapshot.ticket.mode === "directo") {
    return snapshot.ticket.legs.some((leg) => leg.status === "lost")
      ? "SIN COBRO"
      : "TODO O NADA";
  }

  if (!tier) {
    return "SIN TIER";
  }

  return `${tier.label.toUpperCase()} +${tier.payout.toFixed(0)}`;
}

function statusLabel(status: string): string {
  return (
    {
      pending: "PENDIENTE",
      alive: "VIVA",
      won: "PEGÓ",
      lost: "CAYÓ",
      rescued: "RESCATE",
      void: "VOID"
    }[status] ?? "VIVA"
  );
}

interface PayoutCascadeTone {
  readonly id: "partial" | "seguro" | "directo-win" | "full" | "loss";
  readonly title: string;
  readonly subtitle: string;
  readonly color: number;
  readonly textColor: string;
}

interface PayoutCascadeRow {
  readonly id:
    | "hits"
    | "mode"
    | "payout"
    | "odds"
    | "combo"
    | "cabala"
    | "total"
    | "saldo";
  readonly label: string;
  readonly value: string;
  readonly color: string;
}

function payoutTone(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): PayoutCascadeTone {
  const resolution = snapshot.ticketResolution;
  const payout = resolution?.payout ?? 0;

  if (payout <= 0) {
    return {
      id: "loss",
      title: "CAÍDA",
      subtitle:
        snapshot.ticket.mode === "directo" ? "DIRECTO MURIÓ" : "SIN COBRO",
      color: PALETTE.warning,
      textColor: COLORS.warningSoft
    };
  }

  if (resolution?.modeOutcome.protectedFailure) {
    return {
      id: "seguro",
      title: "SEGURO USADO",
      subtitle: "LA PATA NO MATÓ",
      color: PALETTE.success,
      textColor: COLORS.successSoft
    };
  }

  if (resolution?.status === "partial") {
    return {
      id: "partial",
      title: "ZAFÉ",
      subtitle: "COBRO PARCIAL",
      color: PALETTE.money,
      textColor: COLORS.money
    };
  }

  if (snapshot.ticket.mode === "directo") {
    return {
      id: "directo-win",
      title: "JACKPOT",
      subtitle: "DIRECTO PEGÓ",
      color: PALETTE.money,
      textColor: COLORS.money
    };
  }

  return {
    id: "full",
    title: "PAGA",
    subtitle: "COBRO",
    color: PALETTE.success,
    textColor: COLORS.successSoft
  };
}

function buildPayoutCascadeRows(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): readonly PayoutCascadeRow[] {
  const breakdown = snapshot.ticket.payoutBreakdown;
  const resolution = snapshot.ticketResolution;
  const saldoNow = snapshot.run?.guita ?? 0;
  const payout = resolution?.payout ?? 0;
  const saldoBefore = Math.max(0, Math.round((saldoNow - payout) * 100) / 100);

  if (!breakdown || !resolution) {
    return [];
  }

  const mode = resolution.ticket.mode.toUpperCase();
  const payoutLabel = payoutCascadePayoutLabel(snapshot);
  const cabala = cabalaCascadeValue(snapshot);

  return [
    {
      id: "hits",
      label: "PATAS PEGADAS",
      value: `${breakdown.hits}/${breakdown.totalLegs}`,
      color: breakdown.hits > 0 ? "#7ce2a1" : COLORS.warning
    },
    {
      id: "mode",
      label: "MODO",
      value: mode,
      color: COLORS.money
    },
    {
      id: "payout",
      label: payoutLabel,
      value: payout > 0 ? `+${moneyText(payout)}` : "0",
      color: payout > 0 ? COLORS.money : COLORS.warning
    },
    {
      id: "odds",
      label: "CUOTA / MULT",
      value: payoutMultiplierValue(breakdown),
      color: COLORS.crtText
    },
    {
      id: "combo",
      label: "COMBO",
      value:
        breakdown.comboMultiplier > 1
          ? `x${breakdown.comboMultiplier.toFixed(2)}`
          : "—",
      color: breakdown.comboMultiplier > 1 ? COLORS.mufaSoft : COLORS.textDim
    },
    {
      id: "cabala",
      label: cabala.label,
      value: cabala.value,
      color: cabala.active ? COLORS.mufaSoft : COLORS.textDim
    },
    {
      id: "total",
      label: "TOTAL",
      value: `+${moneyText(breakdown.finalPayout)}`,
      color: payout > 0 ? "#7ce2a1" : COLORS.warning
    },
    {
      id: "saldo",
      label: "SALDO",
      value: `${moneyText(saldoBefore)}→${moneyText(saldoNow)}`,
      color: payout > 0 ? COLORS.money : COLORS.warningSoft
    }
  ];
}

function payoutCascadePayoutLabel(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): string {
  const resolution = snapshot.ticketResolution;

  if (!resolution || resolution.payout <= 0) {
    return "SIN COBRO";
  }

  if (resolution.modeOutcome.protectedFailure) {
    return "RESCATE";
  }

  if (
    resolution.modeOutcome.tier?.kind === "recovery" ||
    resolution.modeOutcome.tier?.kind === "covered"
  ) {
    return "RESCATE";
  }

  return "COBRO";
}

function payoutMultiplierValue(
  breakdown: NonNullable<
    ReturnType<typeof coreBridge.getSnapshot>["ticket"]["payoutBreakdown"]
  >
): string {
  const mode =
    breakdown.modeMultiplier > 0 && breakdown.modeMultiplier !== 1
      ? ` · x${breakdown.modeMultiplier.toFixed(2)}`
      : "";

  return `x${breakdown.combinedOdds.toFixed(2)}${mode}`;
}

function cabalaCascadeValue(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): {
  readonly label: string;
  readonly value: string;
  readonly active: boolean;
} {
  const breakdown = snapshot.ticket.payoutBreakdown;

  if (!breakdown) {
    return { label: "CÁBALA", value: "—", active: false };
  }

  if (breakdown.legOverrideMultiplier !== 1) {
    return { label: "RESCATE MEJORADO", value: "ACTIVO", active: true };
  }

  if (breakdown.cabalaMultiplier !== 1) {
    const percent = Math.round((breakdown.cabalaMultiplier - 1) * 100);

    return {
      label: "CÁBALA ACTIVADA",
      value: `${percent > 0 ? "+" : ""}${percent}%`,
      active: true
    };
  }

  return { label: "CÁBALA", value: "—", active: false };
}

function payoutCabalaInvolved(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): boolean {
  const breakdown = snapshot.ticket.payoutBreakdown;

  return Boolean(
    breakdown &&
    (breakdown.cabalaMultiplier !== 1 || breakdown.legOverrideMultiplier !== 1)
  );
}

function drawCabalaPayoutStamp(
  scene: Phaser.Scene,
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): void {
  const cabala = cabalaCascadeValue(snapshot);
  const alpha = 0.62 + Math.sin(scene.time.now * 0.026) * 0.14;

  scene.add
    .rectangle(1026, 312, 248, 36, PALETTE.mufaDark, alpha)
    .setStrokeStyle(2, PALETTE.mufa, 0.95);
  scene.add
    .text(1026, 300, cabala.label, {
      color: COLORS.mufaSoft,
      fontFamily: FONTS.title,
      fontSize: cabala.label.length > 14 ? "14px" : "16px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0);
  scene.add
    .text(1026, 320, cabala.value, {
      color: COLORS.textWarm,
      fontFamily: FONTS.mono,
      fontSize: "12px",
      fontStyle: "900"
    })
    .setOrigin(0.5, 0);
}

function markerForCascadeRow(row: PayoutCascadeRow): string {
  return (
    {
      hits: "OK",
      mode: "M",
      payout: "$",
      odds: "x",
      combo: "+",
      cabala: "C",
      total: "=",
      saldo: "$"
    }[row.id] ?? "•"
  );
}

function countUpMoneyText(
  scene: Phaser.Scene,
  text: Phaser.GameObjects.Text,
  from: number,
  to: number
): void {
  if (isReducedMotionEnabled()) {
    text.setText(`SALDO ${moneyText(from)} → ${moneyText(to)}`);
    return;
  }

  scene.tweens.addCounter({
    from,
    to,
    duration: 620,
    ease: "Cubic.Out",
    onUpdate: (tween) => {
      text.setText(
        `SALDO ${moneyText(from)} → ${moneyText(tween.getValue() ?? to)}`
      );
    },
    onComplete: () => {
      text.setText(`SALDO ${moneyText(from)} → ${moneyText(to)}`);
    }
  });
}

function countUpAmountText(
  scene: Phaser.Scene,
  text: Phaser.GameObjects.Text,
  from: number,
  to: number,
  prefix = ""
): void {
  if (isReducedMotionEnabled()) {
    text.setText(`${prefix}${moneyText(to)}`);
    return;
  }

  scene.tweens.addCounter({
    from,
    to,
    duration: 620,
    ease: "Cubic.Out",
    onUpdate: (tween) => {
      text.setText(`${prefix}${moneyText(tween.getValue() ?? to)}`);
    },
    onComplete: () => {
      text.setText(`${prefix}${moneyText(to)}`);
    }
  });
}

function formatMinuteLabel(minute: number): string {
  if (minute <= 0) {
    return "0";
  }

  if (minute > 90) {
    return `90+${minute - 90}`;
  }

  return String(minute);
}

function moneyText(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

function iconForBeat(kind: string, text: string): string {
  if (kind === "var" || text.includes("VAR")) {
    return "VAR";
  }

  if (kind === "card" || text.includes("tarjeta") || text.includes("Roja")) {
    return "▰";
  }

  if (kind === "goal" || kind === "late" || text.includes("GOL")) {
    return "GOL";
  }

  if (kind === "summary") {
    return "";
  }

  return "●";
}

function colorForBeat(kind: string): number {
  return (
    {
      goal: PALETTE.success,
      late: PALETTE.money,
      var: PALETTE.mufa,
      card: PALETTE.money,
      summary: PALETTE.warning,
      cabala: PALETTE.mufa
    }[kind] ?? PALETTE.crtGreen
  );
}

function flavorForBeat(kind: string, text: string): string {
  if (kind === "var" || text.includes("VAR")) {
    return "El VAR mira la jugada como si debiera plata.";
  }

  if (kind === "late") {
    return "La tribuna empezó a cantar antes de tiempo.";
  }

  if (kind === "card") {
    return "El juez perdió el silbato por diez segundos.";
  }

  if (kind === "goal") {
    return "El arquero pidió calma. Nadie le hizo caso.";
  }

  if (kind === "summary") {
    return "La Casa baja la persiana a medias.";
  }

  return "La pelota pica raro.";
}

function summaryText(playback: ResolutionPlaybackState | null): string {
  if (!playback || playback.summaryLines.length === 0) {
    return "La Casa sigue contando.";
  }

  return playback.summaryLines.slice(0, 4).join("\n");
}

function isCabalaBeat(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): boolean {
  const latestBeatId = snapshot.resolution?.visibleBeatIds.at(-1);
  const beat = latestBeatId
    ? snapshot.resolution?.beats.find(
        (candidate) => candidate.id === latestBeatId
      )
    : null;

  return beat?.kind === "cabala";
}

function missedClosure(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): boolean {
  return Boolean(
    snapshot.run &&
    snapshot.phase === "resolved" &&
    snapshot.run.guita < snapshot.run.closure.targetGuita &&
    snapshot.attempts.remaining <= 0
  );
}

function needsAnotherTicket(
  snapshot: ReturnType<typeof coreBridge.getSnapshot>
): boolean {
  return Boolean(
    snapshot.run &&
    snapshot.phase === "resolved" &&
    snapshot.run.guita < snapshot.run.closure.targetGuita &&
    snapshot.attempts.remaining > 0
  );
}
