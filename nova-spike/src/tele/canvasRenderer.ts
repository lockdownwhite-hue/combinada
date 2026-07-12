import type { MatchEventType } from '../core/timeline';
import type { TeleViewModel } from '../app/teleSession';

const MAX_DEVICE_PIXEL_RATIO = 1.5;

const BURST_DURATION_MS: Readonly<Partial<Record<MatchEventType, number>>> = Object.freeze({
  GOL: 720,
  VAR: 620,
  TARJETA: 480,
  FINAL: 560,
  OCASIÓN: 420,
  DESCANSO: 360,
});

function deterministicUnit(seed: number, index: number): number {
  let value = (seed + Math.imul(index + 1, 0x9e3779b1)) | 0;
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
  return ((value ^ (value >>> 16)) >>> 0) / 0xffffffff;
}

function prefersReducedMotion(): boolean {
  return typeof globalThis.matchMedia === 'function'
    && globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function burstDuration(type: MatchEventType): number {
  return BURST_DURATION_MS[type] ?? 320;
}

/**
 * Read-only broadcast atmosphere. All scores, event names, and ticket meaning
 * remain in semantic DOM; this renderer only reacts to an already-public view.
 */
export class TeleCanvasRenderer {
  private readonly context: CanvasRenderingContext2D;
  private animationFrame: number | null = null;
  private currentView: TeleViewModel | null = null;
  private currentEventKey = '';
  private burstStartedAt = 0;
  private reducedMotion = prefersReducedMotion();
  private disposed = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (context === null) throw new Error('Canvas 2D no disponible.');
    this.context = context;
  }

  render(view: TeleViewModel): void {
    if (this.disposed) return;
    this.currentView = view;
    const eventKey = `${view.event.checkpointIndex}:${view.eventType}`;
    if (eventKey !== this.currentEventKey) {
      this.currentEventKey = eventKey;
      this.startBurst();
      return;
    }
    if (this.animationFrame === null) this.paint(view, 1);
  }

  setReducedMotion(reducedMotion: boolean): void {
    if (this.reducedMotion === reducedMotion) return;
    this.reducedMotion = reducedMotion;
    if (reducedMotion) {
      this.cancelBurst();
      if (this.currentView !== null) this.paint(this.currentView, 1);
    } else if (this.currentView !== null) {
      this.startBurst();
    }
  }

  dispose(): void {
    this.disposed = true;
    this.cancelBurst();
    this.currentView = null;
  }

  private startBurst(): void {
    this.cancelBurst();
    const view = this.currentView;
    if (view === null) return;
    if (this.reducedMotion || typeof globalThis.requestAnimationFrame !== 'function') {
      this.paint(view, 1);
      return;
    }

    const duration = burstDuration(view.eventType);
    this.burstStartedAt = globalThis.performance?.now() ?? Date.now();
    const frame = (now: number): void => {
      if (this.disposed || this.currentView === null) {
        this.animationFrame = null;
        return;
      }
      const progress = Math.min(1, Math.max(0, (now - this.burstStartedAt) / duration));
      this.paint(this.currentView, progress);
      if (progress < 1) this.animationFrame = globalThis.requestAnimationFrame(frame);
      else this.animationFrame = null;
    };
    this.animationFrame = globalThis.requestAnimationFrame(frame);
  }

  private cancelBurst(): void {
    if (this.animationFrame !== null && typeof globalThis.cancelAnimationFrame === 'function') {
      globalThis.cancelAnimationFrame(this.animationFrame);
    }
    this.animationFrame = null;
  }

  private paint(view: TeleViewModel, progress: number): void {
    const cssWidth = Math.max(1, Math.floor(this.canvas.clientWidth));
    const cssHeight = Math.max(1, Math.floor(this.canvas.clientHeight));
    const devicePixelRatio = Math.max(1, globalThis.devicePixelRatio || 1);
    const scale = Math.min(MAX_DEVICE_PIXEL_RATIO, devicePixelRatio);
    const width = Math.floor(cssWidth * scale);
    const height = Math.floor(cssHeight * scale);
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    const ctx = this.context;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, cssWidth, cssHeight);
    this.drawBackdrop(ctx, cssWidth, cssHeight);
    this.drawCrowd(ctx, cssWidth, cssHeight, view, progress);
    this.drawPitch(ctx, cssWidth, cssHeight);
    this.drawEventResponse(ctx, cssWidth, cssHeight, view, progress);
    this.drawBroadcastFrame(ctx, cssWidth, cssHeight);
    this.drawScanlines(ctx, cssWidth, cssHeight);
    this.drawVignette(ctx, cssWidth, cssHeight);
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    const background = ctx.createLinearGradient(0, 0, 0, height);
    background.addColorStop(0, '#07100b');
    background.addColorStop(0.45, '#0a1b11');
    background.addColorStop(1, '#020503');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, width, height);

    const phosphor = ctx.createRadialGradient(width * 0.5, height * 0.52, 0, width * 0.5, height * 0.52, Math.max(width, height) * 0.62);
    phosphor.addColorStop(0, 'rgba(91, 176, 103, 0.14)');
    phosphor.addColorStop(0.55, 'rgba(35, 89, 49, 0.07)');
    phosphor.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = phosphor;
    ctx.fillRect(0, 0, width, height);
  }

  private drawCrowd(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    view: TeleViewModel,
    progress: number,
  ): void {
    const seed = Math.imul(view.event.checkpointIndex + 1, 131) + view.minute * 17;
    const pulse = Math.sin(Math.PI * progress);
    ctx.fillStyle = 'rgba(5, 7, 5, 0.82)';
    ctx.fillRect(0, 0, width, height * 0.25);
    for (let row = 0; row < 3; row += 1) {
      const y = height * (0.075 + row * 0.052);
      const cellWidth = 9 + row * 3;
      const cells = Math.ceil(width / cellWidth);
      for (let index = 0; index < cells; index += 1) {
        const energy = deterministicUnit(seed + row * 211, index);
        const alpha = 0.07 + energy * 0.14 + pulse * (index % 7 === 0 ? 0.12 : 0);
        ctx.fillStyle = index % 5 === 0
          ? `rgba(205, 168, 76, ${alpha})`
          : `rgba(103, 174, 111, ${alpha})`;
        const barHeight = 2 + energy * (4 + pulse * 5);
        ctx.fillRect(index * cellWidth, y - barHeight, Math.max(2, cellWidth - 3), barHeight);
      }
    }
  }

  private drawPitch(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    const horizon = height * 0.22;
    const floor = height * 0.98;
    const topLeft = width * 0.36;
    const topRight = width * 0.64;
    const bottomLeft = width * 0.07;
    const bottomRight = width * 0.93;

    ctx.beginPath();
    ctx.moveTo(topLeft, horizon);
    ctx.lineTo(topRight, horizon);
    ctx.lineTo(bottomRight, floor);
    ctx.lineTo(bottomLeft, floor);
    ctx.closePath();
    ctx.fillStyle = 'rgba(31, 91, 47, 0.18)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(133, 200, 136, 0.28)';
    ctx.lineWidth = 1;
    ctx.stroke();

    for (let line = 1; line < 7; line += 1) {
      const depth = line / 7;
      const easedDepth = depth * depth;
      const y = horizon + (floor - horizon) * easedDepth;
      const left = topLeft + (bottomLeft - topLeft) * easedDepth;
      const right = topRight + (bottomRight - topRight) * easedDepth;
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.strokeStyle = `rgba(121, 184, 126, ${0.08 + depth * 0.13})`;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(width * 0.5, horizon);
    ctx.lineTo(width * 0.5, floor);
    ctx.strokeStyle = 'rgba(146, 207, 148, 0.22)';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(width * 0.5, height * 0.65, width * 0.1, height * 0.045, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  private drawEventResponse(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    view: TeleViewModel,
    progress: number,
  ): void {
    const pulse = Math.sin(Math.PI * progress);
    const seed = view.event.checkpointIndex * 409 + view.minute * 31;
    switch (view.eventType) {
      case 'GOL':
        this.drawGoalBurst(ctx, width, height, seed, pulse);
        break;
      case 'VAR':
        this.drawVarTear(ctx, width, height, seed, pulse);
        break;
      case 'TARJETA':
        this.drawCardFlash(ctx, width, height, pulse);
        break;
      case 'FINAL':
        this.drawSignalCut(ctx, width, height, progress, pulse);
        break;
      case 'OCASIÓN':
        this.drawChanceSweep(ctx, width, height, progress, pulse);
        break;
      case 'DESCANSO':
        ctx.fillStyle = `rgba(0, 0, 0, ${0.2 + pulse * 0.2})`;
        ctx.fillRect(0, height * 0.42, width, height * 0.18);
        break;
      default:
        break;
    }
  }

  private drawGoalBurst(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    seed: number,
    pulse: number,
  ): void {
    const centerX = width * 0.5;
    const centerY = height * 0.55;
    ctx.strokeStyle = `rgba(232, 193, 86, ${0.16 + pulse * 0.5})`;
    ctx.lineWidth = 1 + pulse * 2;
    for (let ray = 0; ray < 14; ray += 1) {
      const angle = deterministicUnit(seed, ray) * Math.PI * 2;
      const distance = Math.max(width, height) * (0.24 + deterministicUnit(seed + 97, ray) * 0.34);
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(centerX + Math.cos(angle) * distance, centerY + Math.sin(angle) * distance);
      ctx.stroke();
    }
    for (let particle = 0; particle < 24; particle += 1) {
      const x = deterministicUnit(seed + 197, particle) * width;
      const y = deterministicUnit(seed + 263, particle) * height;
      const size = 1 + deterministicUnit(seed + 331, particle) * (2 + pulse * 4);
      ctx.fillStyle = particle % 3 === 0
        ? `rgba(235, 196, 88, ${0.18 + pulse * 0.65})`
        : `rgba(126, 205, 133, ${0.12 + pulse * 0.38})`;
      ctx.fillRect(x, y, size, size);
    }
  }

  private drawVarTear(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    seed: number,
    pulse: number,
  ): void {
    for (let stripe = 0; stripe < 8; stripe += 1) {
      const y = deterministicUnit(seed, stripe) * height;
      const stripeHeight = 2 + deterministicUnit(seed + 71, stripe) * 7;
      const offset = (stripe % 2 === 0 ? -1 : 1) * width * (0.015 + pulse * 0.06);
      ctx.fillStyle = stripe % 2 === 0
        ? `rgba(138, 210, 142, ${0.09 + pulse * 0.22})`
        : `rgba(145, 72, 151, ${0.07 + pulse * 0.18})`;
      ctx.fillRect(offset, y, width * (0.9 + pulse * 0.08), stripeHeight);
    }
    ctx.strokeStyle = `rgba(218, 228, 190, ${0.12 + pulse * 0.34})`;
    ctx.strokeRect(width * 0.18, height * 0.18, width * 0.64, height * 0.64);
  }

  private drawCardFlash(ctx: CanvasRenderingContext2D, width: number, height: number, pulse: number): void {
    ctx.save();
    ctx.translate(width * 0.77, height * 0.56);
    ctx.rotate(-0.12);
    ctx.fillStyle = `rgba(224, 184, 63, ${0.1 + pulse * 0.42})`;
    ctx.strokeStyle = `rgba(244, 214, 99, ${0.28 + pulse * 0.5})`;
    ctx.lineWidth = 2;
    ctx.fillRect(-width * 0.055, -height * 0.16, width * 0.11, height * 0.32);
    ctx.strokeRect(-width * 0.055, -height * 0.16, width * 0.11, height * 0.32);
    ctx.restore();
  }

  private drawChanceSweep(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    progress: number,
    pulse: number,
  ): void {
    const x = width * (0.2 + progress * 0.6);
    const y = height * (0.72 - Math.sin(progress * Math.PI) * 0.22);
    ctx.beginPath();
    ctx.arc(x, y, 3 + pulse * 5, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(231, 198, 96, ${0.18 + pulse * 0.6})`;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(width * 0.18, height * 0.72);
    ctx.quadraticCurveTo(width * 0.5, height * 0.28, width * 0.82, height * 0.72);
    ctx.strokeStyle = `rgba(135, 204, 139, ${0.12 + pulse * 0.35})`;
    ctx.stroke();
  }

  private drawSignalCut(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    progress: number,
    pulse: number,
  ): void {
    ctx.fillStyle = `rgba(0, 0, 0, ${0.52 + pulse * 0.25})`;
    ctx.fillRect(0, 0, width, height);
    const lineWidth = width * (0.18 + (1 - progress) * 0.7);
    ctx.fillStyle = `rgba(208, 226, 190, ${0.34 + pulse * 0.45})`;
    ctx.fillRect((width - lineWidth) / 2, height * 0.5, lineWidth, 2 + pulse * 3);
  }

  private drawBroadcastFrame(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    const inset = Math.max(10, Math.min(width, height) * 0.045);
    const arm = Math.max(18, Math.min(width, height) * 0.08);
    ctx.strokeStyle = 'rgba(177, 199, 152, 0.18)';
    ctx.lineWidth = 1;
    for (const [x, y, horizontal, vertical] of [
      [inset, inset, arm, arm],
      [width - inset, inset, -arm, arm],
      [inset, height - inset, arm, -arm],
      [width - inset, height - inset, -arm, -arm],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x + horizontal, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + vertical);
      ctx.stroke();
    }
  }

  private drawScanlines(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    for (let y = 1; y < height; y += 4) ctx.fillRect(0, y, width, 1);
  }

  private drawVignette(ctx: CanvasRenderingContext2D, width: number, height: number): void {
    const vignette = ctx.createRadialGradient(width * 0.5, height * 0.5, Math.min(width, height) * 0.16, width * 0.5, height * 0.5, Math.max(width, height) * 0.68);
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(0.72, 'rgba(0, 0, 0, 0.08)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.62)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }
}
