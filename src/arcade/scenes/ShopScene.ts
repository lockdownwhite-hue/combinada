import Phaser from "phaser";

import { coreBridge } from "../bridge/coreBridge";
import { arcadeInput } from "../bridge/inputRouter";
import { AnimationDirector } from "../fx/AnimationDirector";
import { arcadeAudio } from "../ui/AudioManager";
import { drawArcadeToggles, handleArcadeToggle } from "../ui/ArcadeToggles";
import { CabalaSlots } from "../ui/CabalaSlots";
import { cabalaMarketHint } from "../ui/cabalaPresentation";
import { drawCabalaGlyph, drawLever } from "../ui/proceduralVisuals";
import { drawSpeakerPulse } from "../ui/SoundPulse";
import { COLORS, FONTS, PALETTE } from "../ui/theme";

import type { ArcadeShopCard, ArcadeSnapshot } from "../bridge/coreBridge";

export class ShopScene extends Phaser.Scene {
  private selectedCabalaId: string | null = null;
  private lastBoughtCabalaId: string | null = null;
  private firstRender = true;
  private fx!: AnimationDirector;

  constructor() {
    super("ShopScene");
  }

  create(): void {
    arcadeAudio.wireEvents(this);
    this.fx = new AnimationDirector(this);
    this.firstRender = true;
    arcadeInput.setHandler(this.handlePointer);
    this.input.on("pointermove", () => this.render());
    this.render();
  }

  private readonly handlePointer = (x: number, y: number): void => {
    arcadeAudio.unlock();

    if (handleArcadeToggle(x, y)) {
      this.render();
      return;
    }

    const snapshot = coreBridge.getSnapshot();

    if (x >= 994 && x <= 1194 && y >= 562 && y <= 640) {
      arcadeAudio.clickMarket();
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

      return;
    }

    if (x >= 792 && x <= 968 && y >= 562 && y <= 640) {
      arcadeAudio.unlock();
      coreBridge.rerollShop();
      this.render();
      return;
    }

    const selectedSlot = this.selectedSlot(snapshot);

    if (selectedSlot?.cabala && x >= 424 && x <= 600 && y >= 598 && y <= 662) {
      arcadeAudio.unlock();
      coreBridge.upgradeCabala(selectedSlot.cabala.id);
      this.render();
      this.fx.emit("shop:upgrade", { x: 512, y: 630, label: "MEJORA" });
      return;
    }

    if (selectedSlot?.cabala && x >= 612 && x <= 788 && y >= 598 && y <= 662) {
      arcadeAudio.unlock();
      coreBridge.burnCabala(selectedSlot.cabala.id);
      this.selectedCabalaId = null;
      this.render();
      this.fx.emit("shop:burn", { x: 700, y: 630, label: "QUEMA" });
      return;
    }

    const slotId = cabalaSlotAt(x, y, snapshot);

    if (slotId) {
      arcadeAudio.clickMarket();
      this.selectedCabalaId = this.selectedCabalaId === slotId ? null : slotId;
      this.render();
      return;
    }

    snapshot.shopCards.forEach((card, index) => {
      const cardX = 92 + index * 342;

      if (
        !card.owned &&
        x >= cardX + 78 &&
        x <= cardX + 248 &&
        y >= 418 &&
        y <= 478
      ) {
        arcadeAudio.unlock();
        coreBridge.buyCabala(card.cabala.id);
        this.lastBoughtCabalaId = card.cabala.id;
        this.selectedCabalaId = card.cabala.id;
        this.render();
        this.fx.emit("shop:buy", {
          x: cardX + 155,
          y: 416,
          targetX: 180,
          targetY: 604,
          color: card.tagColor,
          label: "ACTIVA"
        });
      }
    });
  };

  private render(): void {
    this.children.removeAll(true);
    const snapshot = coreBridge.getSnapshot();

    coreBridge.syncDebug("shop");
    const animateCards = this.firstRender;

    this.cameras.main.setBackgroundColor(COLORS.void);
    drawShopFrame(this);
    this.add.text(88, 50, "CAJÓN DE CÁBALAS", {
      color: COLORS.mufaSoft,
      fontFamily: FONTS.title,
      fontSize: "30px",
      fontStyle: "900"
    });
    this.add.text(88, 88, "Comprá build. Jugá distinto.", {
      color: COLORS.textDim,
      fontFamily: FONTS.mono,
      fontSize: "14px",
      fontStyle: "900"
    });

    snapshot.shopCards.forEach((card, index) => {
      this.drawPedestal(92 + index * 342, 130, card, animateCards);
    });

    new CabalaSlots(this, 86, 548, snapshot, {
      selectedCabalaId: this.selectedCabalaId,
      showHint: true
    });
    this.drawSelectedCabalaControls(snapshot);
    this.drawPostBuyCallout(snapshot);
    this.drawActionBanner(snapshot);
    this.drawRerollLever(snapshot);
    this.drawButton(1094, 602, "SEGUIR");
    drawArcadeToggles(this);
    drawSpeakerPulse(this);
    this.firstRender = false;
  }

  private drawPedestal(
    x: number,
    y: number,
    card: ArcadeShopCard,
    animate: boolean
  ): void {
    const owned = card.owned;
    const tagColor = card.tagColor;
    const frame = this.add
      .rectangle(x, y, 310, 370, 0x1a120f, 1)
      .setOrigin(0)
      .setStrokeStyle(5, owned ? PALETTE.muted : tagColor, owned ? 0.7 : 0.95);
    const pedestal = this.add
      .rectangle(x + 155, y + 286, 238, 38, PALETTE.disabled, 1)
      .setStrokeStyle(2, PALETTE.cabinetTrim);
    const glow = this.add.circle(x + 155, y + 116, 66, tagColor, 0.16);
    const iconBack = this.add
      .circle(x + 155, y + 116, 54, 0x09070a, 1)
      .setStrokeStyle(4, card.rarityColor, 0.9);
    const icon = drawCabalaGlyph(
      this,
      x + 155,
      y + 116,
      card.cabala,
      tagColor
    ).setScale(1.65);

    this.add
      .text(x + 155, y + 26, card.shortTag, {
        color: "#15100b",
        fontFamily: FONTS.title,
        fontSize: "15px",
        fontStyle: "900",
        backgroundColor: `#${tagColor.toString(16).padStart(6, "0")}`,
        padding: { x: 12, y: 4 }
      })
      .setOrigin(0.5, 0);
    this.add
      .text(x + 155, y + 188, card.cabala.name.slice(0, 21), {
        color: COLORS.text,
        fontFamily: FONTS.title,
        fontSize: "20px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(x + 155, y + 222, card.effect, {
        align: "center",
        color: COLORS.textWarm,
        fontFamily: FONTS.mono,
        fontSize: "15px",
        fontStyle: "900",
        wordWrap: { width: 250 }
      })
      .setOrigin(0.5, 0);
    this.add
      .text(x + 212, y + 340, card.marketHint, {
        color: COLORS.textDim,
        fontFamily: FONTS.mono,
        fontSize: "13px",
        fontStyle: "900"
      })
      .setOrigin(0.5);

    this.add
      .text(x + 78, y + 340, `CARGAS ${chargeLabel(card)}`, {
        color: COLORS.money,
        fontFamily: FONTS.mono,
        fontSize: "12px",
        fontStyle: "900"
      })
      .setOrigin(0.5);

    if (card.discounted) {
      this.add
        .text(x + 238, y + 24, "CÁBALA", {
          color: COLORS.textWarm,
          fontFamily: FONTS.mono,
          fontSize: "11px",
          fontStyle: "900"
        })
        .setOrigin(0.5)
        .setAngle(-9);
    }

    if (card.bossReward) {
      this.add
        .rectangle(x + 238, y + 58, 74, 28, PALETTE.warningDark, 0.95)
        .setStrokeStyle(2, PALETTE.money);
      this.add
        .text(x + 238, y + 49, "JEFE", {
          color: COLORS.money,
          fontFamily: FONTS.title,
          fontSize: "14px",
          fontStyle: "900"
        })
        .setOrigin(0.5, 0);
    }

    this.drawBuyButton(x + 155, y + 286, card);

    if (owned) {
      this.add
        .rectangle(x + 155, y + 116, 156, 54, 0x140f16, 0.82)
        .setStrokeStyle(2, PALETTE.mufa);
      this.add
        .text(x + 155, y + 100, card.equipped ? "ACTIVA" : "COMPRADA", {
          color: COLORS.mufaSoft,
          fontFamily: FONTS.title,
          fontSize: "18px",
          fontStyle: "900"
        })
        .setOrigin(0.5, 0);
    }

    if (animate) {
      frame.setAlpha(0.7);
      this.fx.payoutCascadeStep(frame, Math.round((x - 92) / 342));
    }

    void frame;
    void pedestal;
    void glow;
    void iconBack;
    void icon;
  }

  private drawBuyButton(x: number, y: number, card: ArcadeShopCard): void {
    const disabled = card.owned;
    const label = disabled ? "ACTIVA" : `COMPRAR ${card.price}`;

    this.add
      .rectangle(x, y, 170, 60, disabled ? 0x2f2334 : PALETTE.warning, 1)
      .setStrokeStyle(4, disabled ? PALETTE.muted : PALETTE.money);
    this.add
      .text(x, y, label, {
        color: disabled ? "#a991b0" : COLORS.textWarm,
        fontFamily: FONTS.title,
        fontSize: "18px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
  }

  private drawSelectedCabalaControls(snapshot: ArcadeSnapshot): void {
    const slot = this.selectedSlot(snapshot);

    this.add
      .rectangle(610, 630, 386, 76, PALETTE.panelDeep, 0.94)
      .setStrokeStyle(2, slot?.cabala ? slot.buildColor : PALETTE.muted, 0.8);

    if (!slot?.cabala) {
      this.add
        .text(610, 612, "Tocá una cábala activa", {
          color: COLORS.textDim,
          fontFamily: FONTS.mono,
          fontSize: "16px",
          fontStyle: "900"
        })
        .setOrigin(0.5, 0);
      return;
    }

    const upgradeLabel = slot.upgraded
      ? "MEJORADA"
      : slot.upgradeCost
        ? `MEJORAR ${slot.upgradeCost}`
        : "SIN MEJORA";
    const upgradeColor = slot.canUpgrade
      ? PALETTE.successDark
      : PALETTE.disabled;

    this.add
      .rectangle(512, 630, 176, 54, upgradeColor, 1)
      .setStrokeStyle(
        3,
        slot.canUpgrade ? PALETTE.crtGreen : PALETTE.cabinetTrim
      );
    this.add
      .text(512, 630, upgradeLabel, {
        color: slot.canUpgrade ? COLORS.textWarm : COLORS.textDim,
        fontFamily: FONTS.title,
        fontSize: "15px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .rectangle(700, 630, 176, 54, PALETTE.warningDark, 1)
      .setStrokeStyle(3, PALETTE.warning, 0.9);
    this.add
      .text(700, 620, `QUEMAR +${Math.round(slot.burnValue ?? 0)}`, {
        color: COLORS.warningSoft,
        fontFamily: FONTS.title,
        fontSize: "15px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(700, 640, "saldo/reroll", {
        color: COLORS.textDim,
        fontFamily: FONTS.mono,
        fontSize: "11px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
  }

  private drawPostBuyCallout(snapshot: ArcadeSnapshot): void {
    const bought = snapshot.cabalaSlots.find(
      (slot) => slot.cabala?.id === this.lastBoughtCabalaId
    );

    if (!bought?.cabala) {
      return;
    }

    this.add
      .rectangle(640, 508, 520, 68, PALETTE.mufaDark, 0.96)
      .setStrokeStyle(3, bought.buildColor, 0.95);
    this.add
      .text(640, 497, `Cábala activa · ${snapshot.buildIdentity.label}`, {
        color: COLORS.textWarm,
        fontFamily: FONTS.title,
        fontSize: "17px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
    const buildHint = cabalaMarketHint(bought.tag ?? undefined);

    this.add
      .text(640, 518, bought.effect, {
        color: COLORS.mufaSoft,
        fontFamily: FONTS.mono,
        fontSize: "13px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
    this.add
      .text(640, 530, buildHint, {
        color: COLORS.money,
        fontFamily: FONTS.mono,
        fontSize: "12px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
  }

  private drawRerollLever(snapshot: ArcadeSnapshot): void {
    this.add
      .rectangle(880, 602, 176, 78, PALETTE.disabled, 1)
      .setStrokeStyle(4, PALETTE.mufa);
    drawLever(this, 822, 602, true).setScale(0.7);
    this.add
      .text(900, 587, "REROLL", {
        color: COLORS.mufaSoft,
        fontFamily: FONTS.title,
        fontSize: "19px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
    this.add
      .text(900, 613, `${snapshot.shopRerollCost} SALDO`, {
        color: COLORS.money,
        fontFamily: FONTS.mono,
        fontSize: "13px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
  }

  private drawButton(x: number, y: number, label: string): void {
    this.add
      .rectangle(x, y, 200, 78, PALETTE.warning, 1)
      .setStrokeStyle(5, PALETTE.money);
    this.add
      .text(x, y, label, {
        color: COLORS.textWarm,
        fontFamily: FONTS.title,
        fontSize: "25px",
        fontStyle: "900"
      })
      .setOrigin(0.5);
  }

  private drawActionBanner(snapshot: ArcadeSnapshot): void {
    const label = snapshot.lastError ?? "Elegí una cábala";
    const color = snapshot.lastError ? PALETTE.warning : PALETTE.mufa;

    this.add
      .rectangle(875, 82, 310, 34, PALETTE.panelDeep, 0.95)
      .setStrokeStyle(2, color, 0.85);
    this.add
      .text(875, 72, label.slice(0, 28), {
        color: snapshot.lastError ? COLORS.warningSoft : COLORS.mufaSoft,
        fontFamily: FONTS.title,
        fontSize: "16px",
        fontStyle: "900"
      })
      .setOrigin(0.5, 0);
  }

  private selectedSlot(snapshot: ArcadeSnapshot) {
    return this.selectedCabalaId
      ? snapshot.cabalaSlots.find(
          (slot) => slot.cabala?.id === this.selectedCabalaId
        )
      : null;
  }
}

function drawShopFrame(scene: Phaser.Scene): void {
  scene.add
    .rectangle(640, 360, 1260, 706, PALETTE.arcadeBlack, 1)
    .setStrokeStyle(5, PALETTE.cabinetEdge);
  scene.add
    .rectangle(640, 336, 1160, 560, PALETTE.cabinetBrown, 1)
    .setStrokeStyle(6, PALETTE.cabinetTrim);
  scene.add
    .rectangle(640, 514, 1080, 30, 0x0a0806, 1)
    .setStrokeStyle(2, PALETTE.cabinetTrim);
  scene.add.text(538, 503, "RIEL DEL CAJÓN", {
    color: "#755b37",
    fontFamily: FONTS.mono,
    fontSize: "12px",
    fontStyle: "900"
  });
}

function cabalaSlotAt(
  x: number,
  y: number,
  snapshot: ArcadeSnapshot
): string | null {
  for (const slot of snapshot.cabalaSlots) {
    if (!slot.cabala) {
      continue;
    }

    const slotX = 86 + 45 + slot.index * 72;
    const slotY = 548 + 56;

    if (
      x >= slotX - 34 &&
      x <= slotX + 34 &&
      y >= slotY - 36 &&
      y <= slotY + 36
    ) {
      return slot.cabala.id;
    }
  }

  return null;
}

function chargeLabel(card: ArcadeShopCard): string {
  const finiteCharges = card.cabala.effects.flatMap((effect) => {
    if (effect.kind === "leg_win_override") {
      return [effect.maxUses];
    }

    if (
      effect.kind === "failed_leg_insurance" ||
      effect.kind === "late_goal_grant"
    ) {
      return [1];
    }

    return [];
  });

  return finiteCharges.length > 0 ? String(Math.max(...finiteCharges)) : "∞";
}
