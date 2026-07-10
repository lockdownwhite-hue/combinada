import Phaser from "phaser";

import { isReducedMotionEnabled } from "../ui/accessibilitySettings";
import { COLORS, FONTS, PALETTE } from "../ui/theme";
import { FxEventBus } from "./FxEvents";
import { FX_COLORS, timing } from "./JuicePresets";
import { ParticleDirector } from "./ParticleDirector";
import {
  bossSlam as bossSlamScreen,
  cameraShake,
  crtFlicker as crtFlickerScreen,
  powerDown as powerDownScreen,
  screenFlash,
  warningBlink as warningBlinkScreen
} from "./ScreenFx";

import type {
  FxEventName,
  FxEventPayloadMap,
  FxJugadaPayload
} from "./FxEvents";

type TweenTarget = Phaser.GameObjects.GameObject & {
  x?: number;
  y?: number;
  setAlpha?: (value: number) => TweenTarget;
  setScale?: (value: number) => TweenTarget;
  setTint?: (value: number) => TweenTarget;
  clearTint?: () => TweenTarget;
};

export interface FlyTarget {
  readonly x: number;
  readonly y: number;
}

export class AnimationDirector {
  readonly events = new FxEventBus();
  readonly particles: ParticleDirector;

  private readonly tempObjects = new Set<Phaser.GameObjects.GameObject>();
  private readonly unsubs: Array<() => void> = [];
  private destroyed = false;

  constructor(private readonly scene: Phaser.Scene) {
    this.particles = new ParticleDirector(scene);
    this.wireDefaultEvents();
    scene.events.once("shutdown", () => this.destroy());
    scene.events.once("destroy", () => this.destroy());
  }

  emit<K extends FxEventName>(
    eventName: K,
    payload: FxEventPayloadMap[K]
  ): void {
    if (!this.destroyed) {
      this.events.emit(eventName, payload);
    }
  }

  pop(target: Phaser.GameObjects.GameObject, scale = 1.12): void {
    const safeTarget = target as TweenTarget;

    if (!isAlive(target) || !safeTarget.setScale) {
      return;
    }

    const reduced = isReducedMotionEnabled();

    this.scene.tweens.add({
      targets: safeTarget,
      scaleX: scale,
      scaleY: scale,
      duration: timing("micro", reduced),
      yoyo: true,
      ease: "Back.Out"
    });
  }

  pulse(
    target: Phaser.GameObjects.GameObject,
    color: number = FX_COLORS.money
  ): void {
    const bounds = boundsFor(target);
    const ring = this.track(
      this.scene.add
        .rectangle(bounds.x, bounds.y, bounds.width, bounds.height, color, 0.1)
        .setStrokeStyle(3, color, 0.75)
        .setDepth(7200)
    );
    const reduced = isReducedMotionEnabled();

    this.scene.tweens.add({
      targets: ring,
      alpha: 0,
      scaleX: reduced ? 1.04 : 1.16,
      scaleY: reduced ? 1.04 : 1.16,
      duration: timing("stamp", reduced),
      ease: "Cubic.Out",
      onComplete: () => this.destroyTracked(ring)
    });
  }

  shake(
    target: Phaser.GameObjects.GameObject | null,
    strength = 6,
    duration = 150
  ): void {
    if (!target || !isAlive(target) || isReducedMotionEnabled()) {
      return;
    }

    const safeTarget = target as TweenTarget;
    const originalX = safeTarget.x ?? 0;

    this.scene.tweens.add({
      targets: safeTarget,
      x: originalX + strength,
      duration: 32,
      yoyo: true,
      repeat: Math.max(1, Math.floor(duration / 64)),
      onComplete: () => {
        if ("x" in safeTarget) {
          safeTarget.x = originalX;
        }
      }
    });
  }

  cameraShake(duration: number, intensity: number): void {
    cameraShake(this.scene, duration, intensity);
  }

  flash(
    target: Phaser.GameObjects.GameObject,
    color: number = FX_COLORS.money
  ): void {
    this.pulse(target, color);
  }

  stampIn(
    x: number,
    y: number,
    label: string,
    color: number = FX_COLORS.money
  ): Phaser.GameObjects.Text {
    const reduced = isReducedMotionEnabled();
    const stamp = this.track(
      this.scene.add
        .text(x, y, label, {
          color: `#${color.toString(16).padStart(6, "0")}`,
          fontFamily: FONTS.title,
          fontSize: "22px",
          fontStyle: "900"
        })
        .setOrigin(0.5)
        .setAngle(-10)
        .setScale(reduced ? 1 : 1.45)
        .setDepth(7600)
    );

    this.scene.tweens.add({
      targets: stamp,
      scaleX: 1,
      scaleY: 1,
      duration: timing("stamp", reduced),
      ease: "Back.Out"
    });
    this.scene.tweens.add({
      targets: stamp,
      alpha: 0,
      delay: reduced ? 280 : 720,
      duration: timing("ui", reduced),
      onComplete: () => this.destroyTracked(stamp)
    });

    return stamp;
  }

  flyTo(
    source: FlyTarget,
    target: FlyTarget,
    label = "PATA",
    color: number = FX_COLORS.money
  ): void {
    const reduced = isReducedMotionEnabled();
    const token = this.track(
      this.scene.add
        .text(source.x, source.y, label, {
          color: `#${color.toString(16).padStart(6, "0")}`,
          fontFamily: FONTS.mono,
          fontSize: "17px",
          fontStyle: "900"
        })
        .setOrigin(0.5)
        .setDepth(7600)
    );

    this.scene.tweens.add({
      targets: token,
      x: target.x,
      y: target.y,
      alpha: 0,
      scale: reduced ? 1.1 : 1.7,
      duration: timing("fly", reduced),
      ease: "Cubic.Out",
      onComplete: () => this.destroyTracked(token)
    });
  }

  countUpText(
    text: Phaser.GameObjects.Text,
    from: number,
    to: number,
    prefix = ""
  ): void {
    const reduced = isReducedMotionEnabled();

    this.scene.tweens.addCounter({
      from,
      to,
      duration: timing("cascade", reduced),
      ease: "Cubic.Out",
      onUpdate: (tween) => {
        text.setText(`${prefix}${Math.round(tween.getValue() ?? to)}`);
      }
    });
  }

  coinBurst(x: number, y: number): void {
    this.particles.coinBurst(x, y);
  }

  sparkBurst(x: number, y: number, color: number = FX_COLORS.money): void {
    this.particles.sparkBurst(x, y, color);
  }

  crtFlicker(
    x: number,
    y: number,
    width: number,
    height: number,
    color: number = FX_COLORS.live
  ): void {
    crtFlickerScreen(this.scene, x, y, width, height, color);
  }

  warningBlink(x: number, y: number, label = "!"): void {
    warningBlinkScreen(this.scene, x, y, label);
  }

  bossSlam(title: string, subtitle = ""): void {
    bossSlamScreen(this.scene, title, subtitle);
  }

  powerDown(label = "CRT CORTADO"): void {
    powerDownScreen(this.scene, label);
  }

  payoutCascadeStep(target: Phaser.GameObjects.GameObject, index = 0): void {
    const reduced = isReducedMotionEnabled();
    const safeTarget = target as TweenTarget;

    if (!isAlive(target) || !safeTarget.setAlpha) {
      return;
    }

    safeTarget.setAlpha(0.6);
    this.scene.tweens.add({
      targets: safeTarget,
      alpha: 1,
      scaleX: reduced ? 1 : 1.04,
      scaleY: reduced ? 1 : 1.04,
      duration: timing("ui", reduced),
      delay: reduced ? 0 : index * 45,
      yoyo: !reduced,
      ease: "Back.Out"
    });
  }

  cabalaPulse(x: number, y: number): void {
    this.sparkBurst(x, y, FX_COLORS.cabala);
    this.stampIn(x, y - 36, "CÁBALA", FX_COLORS.cabala);
  }

  invalidBuzz(
    x: number,
    y: number,
    label = "MUFA",
    target?: Phaser.GameObjects.GameObject
  ): void {
    if (target) {
      this.shake(target, 9, 170);
    }

    screenFlash(this.scene, FX_COLORS.invalid, 0.12, 140);
    this.stampIn(x, y, label, FX_COLORS.invalid);
  }

  cancelAll(): void {
    const objects = [...this.tempObjects];

    this.scene.tweens.killTweensOf(objects);
    objects.forEach((object) => this.destroyTracked(object));
  }

  destroy(): void {
    if (this.destroyed) {
      return;
    }

    this.destroyed = true;
    this.unsubs.forEach((unsubscribe) => unsubscribe());
    this.unsubs.length = 0;
    this.events.clear();
    this.cancelAll();
  }

  private wireDefaultEvents(): void {
    this.listen("market:selected", (payload) => {
      this.popAt(
        payload.x,
        payload.y,
        payload.color ?? FX_COLORS.select,
        "CLAC"
      );
      this.sparkBurst(payload.x, payload.y, payload.color ?? FX_COLORS.select);
      if (payload.target) {
        this.pop(payload.target);
      }
    });
    this.listen("market:deselected", (payload) => {
      this.popAt(payload.x, payload.y, FX_COLORS.deselect, "FUERA");
    });
    this.listen("market:invalid", (payload) => {
      this.invalidBuzz(
        payload.x,
        payload.y,
        payload.label ?? "MUFA",
        payload.target
      );
    });
    this.listen("boleto:leg-added", (payload) => {
      this.flyTo(
        payload,
        { x: payload.targetX, y: payload.targetY },
        payload.label ?? "PATA",
        payload.color
      );
    });
    this.listen("boleto:closed", (payload) => {
      cameraShake(this.scene, 260, 0.006);
      screenFlash(this.scene, FX_COLORS.money, 0.12, 180);
      this.warningBlink(payload.x - 86, payload.y - 64, "!");
    });
    this.listen("boleto:printed", (payload) => {
      this.popAt(payload.x, payload.y, PALETTE.paper, "PRINT");
    });
    this.listen("jugada:reveal-start", (payload) => {
      this.crtFlicker(
        payload.x,
        payload.y,
        680,
        260,
        payload.color ?? FX_COLORS.live
      );
    });
    this.listen("jugada:reveal-event", (payload) => {
      this.handleJugadaEvent(payload);
    });
    this.listen("leg:pego", (payload) => {
      this.stampIn(payload.x, payload.y, "PEGÓ", FX_COLORS.win);
      this.sparkBurst(payload.x, payload.y, FX_COLORS.win);
    });
    this.listen("leg:cayo", (payload) => {
      this.stampIn(payload.x, payload.y, "CAYÓ", FX_COLORS.fail);
      screenFlash(this.scene, FX_COLORS.fail, 0.08, 130);
    });
    this.listen("leg:viva", (payload) => {
      this.popAt(payload.x, payload.y, FX_COLORS.money, "VIVA");
    });
    this.listen("leg:void", (payload) => {
      this.stampIn(
        payload.x,
        payload.y,
        payload.label ?? "VOID",
        FX_COLORS.void
      );
    });
    this.listen("payout:step", (payload) => {
      if (payload.target) {
        this.payoutCascadeStep(payload.target, payload.stepIndex ?? 0);
      }
    });
    this.listen("payout:complete", (payload) => {
      this.coinBurst(payload.x, payload.y);
      screenFlash(this.scene, FX_COLORS.money, 0.1, 200);
    });
    this.listen("cabala:activated", (payload) => {
      this.cabalaPulse(payload.x, payload.y);
      this.flyTo(
        payload,
        { x: payload.targetX, y: payload.targetY },
        payload.label ?? "CÁBALA",
        FX_COLORS.cabala
      );
    });
    this.listen("shop:buy", (payload) => {
      this.sparkBurst(payload.x, payload.y, payload.color ?? FX_COLORS.cabala);
      this.flyTo(
        payload,
        { x: payload.targetX, y: payload.targetY },
        "ACTIVA",
        payload.color ?? FX_COLORS.cabala
      );
    });
    this.listen("shop:burn", (payload) => {
      this.particles.crumbBurst(
        payload.x,
        payload.y,
        payload.color ?? PALETTE.paperInk
      );
      if (payload.target) {
        this.flash(payload.target, FX_COLORS.fail);
      }
    });
    this.listen("shop:upgrade", (payload) => {
      this.stampIn(payload.x, payload.y, "MEJORA", FX_COLORS.money);
      this.sparkBurst(payload.x, payload.y, FX_COLORS.money);
    });
    this.listen("casa:offer", (payload) => {
      this.stampIn(payload.x, payload.y, "ELEGIDA", FX_COLORS.money);
      this.pulseAt(payload.x, payload.y, 180, 90, FX_COLORS.money);
    });
    this.listen("boss:intro", (payload) => {
      this.bossSlam(payload.label ?? "FECHA JEFE", "La Casa aprieta");
    });
    this.listen("game:over", () => {
      this.powerDown("LA CASA TOMA");
    });
    this.listen("run:won", (payload) => {
      this.coinBurst(payload.x, payload.y);
      this.sparkBurst(payload.x, payload.y - 48, FX_COLORS.money);
      screenFlash(this.scene, FX_COLORS.money, 0.12, 240);
    });
  }

  private listen<K extends FxEventName>(
    eventName: K,
    handler: (payload: FxEventPayloadMap[K]) => void
  ): void {
    this.unsubs.push(this.events.on(eventName, handler));
  }

  private handleJugadaEvent(payload: FxJugadaPayload): void {
    const color = payload.color ?? FX_COLORS.live;

    this.crtFlicker(payload.x, payload.y, 680, 260, color);
    this.popAt(
      payload.x,
      payload.y,
      color,
      payload.label ?? eventLabel(payload.kind)
    );

    if (
      payload.kind === "var" ||
      payload.kind === "late" ||
      payload.important
    ) {
      cameraShake(
        this.scene,
        payload.kind === "late" ? 180 : 110,
        payload.kind === "late" ? 0.006 : 0.003
      );
    }
  }

  private popAt(x: number, y: number, color: number, label: string): void {
    const reduced = isReducedMotionEnabled();
    const circle = this.track(
      this.scene.add
        .circle(x, y, reduced ? 14 : 20, color, 0.58)
        .setStrokeStyle(3, color, 0.95)
        .setDepth(7600)
    );
    const text = this.track(
      this.scene.add
        .text(x, y, label, {
          color: COLORS.textWarm,
          fontFamily: FONTS.title,
          fontSize: "14px",
          fontStyle: "900"
        })
        .setOrigin(0.5)
        .setDepth(7601)
    );

    this.scene.tweens.add({
      targets: [circle, text],
      scale: reduced ? 1.2 : 1.65,
      alpha: 0,
      duration: timing("stamp", reduced),
      ease: "Cubic.Out",
      onComplete: () => {
        this.destroyTracked(circle);
        this.destroyTracked(text);
      }
    });
  }

  private pulseAt(
    x: number,
    y: number,
    width: number,
    height: number,
    color: number
  ): void {
    const rect = this.track(
      this.scene.add
        .rectangle(x, y, width, height, color, 0.1)
        .setStrokeStyle(3, color, 0.8)
        .setDepth(7600)
    );
    const reduced = isReducedMotionEnabled();

    this.scene.tweens.add({
      targets: rect,
      alpha: 0,
      scaleX: reduced ? 1.03 : 1.22,
      scaleY: reduced ? 1.03 : 1.22,
      duration: timing("stamp", reduced),
      ease: "Cubic.Out",
      onComplete: () => this.destroyTracked(rect)
    });
  }

  private track<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.tempObjects.add(object);
    object.once("destroy", () => {
      this.tempObjects.delete(object);
    });

    return object;
  }

  private destroyTracked(object: Phaser.GameObjects.GameObject): void {
    this.tempObjects.delete(object);
    if (isAlive(object)) {
      object.destroy();
    }
  }
}

function boundsFor(target: Phaser.GameObjects.GameObject): {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
} {
  const withBounds = target as Phaser.GameObjects.GameObject & {
    getBounds?: () => Phaser.Geom.Rectangle;
    readonly x?: number;
    readonly y?: number;
    readonly width?: number;
    readonly height?: number;
  };
  const bounds = withBounds.getBounds?.();

  if (bounds) {
    return {
      x: bounds.centerX,
      y: bounds.centerY,
      width: bounds.width,
      height: bounds.height
    };
  }

  return {
    x: withBounds.x ?? 640,
    y: withBounds.y ?? 360,
    width: withBounds.width ?? 120,
    height: withBounds.height ?? 42
  };
}

function isAlive(object: Phaser.GameObjects.GameObject): boolean {
  return object.scene !== undefined && object.active;
}

function eventLabel(kind: string | undefined): string {
  switch (kind) {
    case "goal":
      return "GOL";
    case "late":
      return "90+";
    case "var":
      return "VAR";
    case "card":
      return "TARJ";
    case "summary":
      return "FINAL";
    default:
      return "LIVE";
  }
}
