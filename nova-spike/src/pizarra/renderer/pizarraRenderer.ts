import { Application, Container, Graphics } from 'pixi.js';
import type {
  PizarraHighlightTemplate,
  PizarraLegVisualResult,
  PizarraPublicScene,
} from '../app/pizarraViewContracts';

export const PIZARRA_RENDER_WIDTH = 1280;
export const PIZARRA_RENDER_HEIGHT = 720;

export interface PizarraRenderer {
  mount(host: HTMLElement): Promise<void>;
  resize(width: number, height: number): void;
  render(scene: PizarraPublicScene): void;
  setReducedMotion(reduced: boolean): void;
  dispose(): void;
}

interface DisplayLayers {
  viewport: Container;
  machine: Graphics;
  camera: Container;
  pitch: Graphics;
  action: Graphics;
  lighting: Graphics;
  particles: Graphics;
  ticketLamps: Graphics;
  glass: Graphics;
}

interface Point {
  x: number;
  y: number;
}

const COLORS = {
  void: 0x090705,
  tar: 0x15110d,
  brown: 0x2b1d15,
  rust: 0x5a3421,
  gold: 0xc39a45,
  paleGold: 0xf0d38a,
  pitch: 0x163c2b,
  pitchDark: 0x0b251d,
  phosphor: 0x75e0a2,
  cream: 0xe8dcb7,
  mufa: 0x9f65bd,
  red: 0xd44b3f,
  crowdBlue: 0x334c5e,
} as const;

const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));

const easeOutCubic = (value: number): number => {
  const t = clamp01(value);
  return 1 - (1 - t) ** 3;
};

const easeInOut = (value: number): number => {
  const t = clamp01(value);
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};

const mix = (from: number, to: number, amount: number): number => from + (to - from) * amount;

/** FNV-1a provides stable visual variation without consuming gameplay RNG. */
const stableHash = (value: string): number => {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
};

const hashUnit = (key: string): number => stableHash(key) / 0xffffffff;
const hashRange = (key: string, min: number, max: number): number => mix(min, max, hashUnit(key));

const resultColor = (result: PizarraLegVisualResult): number => {
  if (result === 'hit') return COLORS.phosphor;
  if (result === 'miss') return COLORS.red;
  return COLORS.gold;
};

const ballRoute = (highlight: PizarraHighlightTemplate): readonly [Point, Point, Point] => {
  switch (highlight) {
    case 'local-goal':
      return [{ x: 405, y: 392 }, { x: 700, y: 235 }, { x: 1037, y: 350 }];
    case 'visitor-goal':
      return [{ x: 865, y: 286 }, { x: 590, y: 472 }, { x: 241, y: 355 }];
    case 'save':
      return [{ x: 420, y: 447 }, { x: 685, y: 265 }, { x: 1016, y: 344 }];
    case 'shot-off-target':
      return [{ x: 390, y: 408 }, { x: 715, y: 210 }, { x: 1081, y: 303 }];
    case 'late-equalizer':
      return [{ x: 825, y: 438 }, { x: 574, y: 220 }, { x: 244, y: 348 }];
    case 'var-reversal':
      return [{ x: 390, y: 420 }, { x: 690, y: 238 }, { x: 1037, y: 350 }];
    case 'comeback-goal':
      return [{ x: 390, y: 322 }, { x: 695, y: 486 }, { x: 1037, y: 350 }];
    case 'scoreless-final':
    case 'idle':
    default:
      return [{ x: 595, y: 365 }, { x: 640, y: 345 }, { x: 685, y: 365 }];
  }
};

const quadraticPoint = (start: Point, control: Point, end: Point, amount: number): Point => {
  const t = clamp01(amount);
  const inverse = 1 - t;
  return {
    x: inverse * inverse * start.x + 2 * inverse * t * control.x + t * t * end.x,
    y: inverse * inverse * start.y + 2 * inverse * t * control.y + t * t * end.y,
  };
};

class PixiPizarraRenderer implements PizarraRenderer {
  private app: Application | null = null;
  private host: HTMLElement | null = null;
  private layers: DisplayLayers | null = null;
  private currentScene: PizarraPublicScene | null = null;
  private reducedMotion = false;
  private mountVersion = 0;

  async mount(host: HTMLElement): Promise<void> {
    if (this.app) this.dispose();

    const version = ++this.mountVersion;
    const app = new Application();
    await app.init({
      width: PIZARRA_RENDER_WIDTH,
      height: PIZARRA_RENDER_HEIGHT,
      background: COLORS.void,
      backgroundAlpha: 0,
      antialias: false,
      autoStart: false,
      resolution: 1,
      preference: 'webgl',
    });

    if (version !== this.mountVersion) {
      app.destroy(true, { children: true });
      return;
    }

    this.app = app;
    this.host = host;
    const canvas = app.canvas as HTMLCanvasElement;
    canvas.dataset.pizarraRenderer = 'true';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.setAttribute('role', 'presentation');
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.objectFit = 'contain';
    canvas.style.imageRendering = 'pixelated';
    host.prepend(canvas);

    this.layers = this.createDisplayTree(app.stage);
    const bounds = host.getBoundingClientRect();
    this.resize(bounds.width || PIZARRA_RENDER_WIDTH, bounds.height || PIZARRA_RENDER_HEIGHT);
    if (this.currentScene) this.draw(this.currentScene);
    else this.draw({
      phase: 'build',
      sceneKey: 'pizarra-idle',
      activeLegIndex: null,
      outcome: 'pending',
      legResults: ['pending', 'pending', 'pending'],
      highlight: 'idle',
      progress: 0,
    });
  }

  resize(width: number, height: number): void {
    if (!this.app || !this.layers) return;
    const safeWidth = Math.max(1, Math.round(width));
    const safeHeight = Math.max(1, Math.round(height));
    this.app.renderer.resize(safeWidth, safeHeight);

    const scale = Math.min(safeWidth / PIZARRA_RENDER_WIDTH, safeHeight / PIZARRA_RENDER_HEIGHT);
    this.layers.viewport.scale.set(scale);
    this.layers.viewport.position.set(
      Math.floor((safeWidth - PIZARRA_RENDER_WIDTH * scale) / 2),
      Math.floor((safeHeight - PIZARRA_RENDER_HEIGHT * scale) / 2),
    );
    this.renderNow();
  }

  render(scene: PizarraPublicScene): void {
    this.currentScene = {
      ...scene,
      legResults: [...scene.legResults],
      progress: clamp01(scene.progress),
    };
    if (this.layers) this.draw(this.currentScene);
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (this.currentScene && this.layers) this.draw(this.currentScene);
  }

  dispose(): void {
    this.mountVersion += 1;
    const canvas = this.app?.canvas as HTMLCanvasElement | undefined;
    canvas?.remove();
    this.app?.destroy(false, { children: true });
    this.app = null;
    this.layers = null;
    this.host = null;
  }

  private createDisplayTree(stage: Container): DisplayLayers {
    stage.removeChildren();
    stage.eventMode = 'none';
    stage.sortableChildren = false;

    const viewport = new Container();
    const machine = new Graphics();
    const camera = new Container();
    const pitch = new Graphics();
    const action = new Graphics();
    const lighting = new Graphics();
    const particles = new Graphics();
    const ticketLamps = new Graphics();
    const glass = new Graphics();

    viewport.addChild(machine, camera, ticketLamps, glass);
    camera.addChild(pitch, action, lighting, particles);
    stage.addChild(viewport);
    this.drawStaticMachine(machine);
    this.drawStaticPitch(pitch);
    this.drawStaticGlass(glass);

    return { viewport, machine, camera, pitch, action, lighting, particles, ticketLamps, glass };
  }

  private draw(scene: PizarraPublicScene): void {
    const layers = this.layers;
    if (!layers) return;

    const progress = clamp01(scene.progress);
    const reduced = this.reducedMotion || scene.reducedMotion === true;
    this.setCamera(layers.camera, scene, progress, reduced);
    this.drawAction(layers.action, scene, progress, reduced);
    this.drawLighting(layers.lighting, scene, progress, reduced);
    this.drawParticles(layers.particles, scene, progress, reduced);
    this.drawTicketLamps(layers.ticketLamps, scene, progress);
    this.renderNow();
  }

  private renderNow(): void {
    if (!this.app) return;
    this.app.renderer.render({ container: this.app.stage });
  }

  private drawStaticMachine(graphics: Graphics): void {
    graphics.clear();
    graphics.rect(0, 0, PIZARRA_RENDER_WIDTH, PIZARRA_RENDER_HEIGHT).fill(COLORS.void);
    graphics.roundRect(42, 38, 1196, 646, 34).fill(COLORS.tar).stroke({ color: COLORS.gold, width: 5, alpha: 0.72 });
    graphics.roundRect(62, 57, 1156, 606, 26).fill(COLORS.brown).stroke({ color: COLORS.rust, width: 9, alpha: 0.85 });
    graphics.roundRect(91, 76, 1098, 566, 20).fill(0x060807).stroke({ color: 0x8b713d, width: 4, alpha: 0.86 });

    // Chunky machine fittings and ticket lamps reinforce the physical cabinet.
    for (const side of [0, 1]) {
      const x = side === 0 ? 72 : 1181;
      for (let index = 0; index < 5; index += 1) {
        const y = 137 + index * 95;
        graphics.circle(x, y, 10).fill(0x080604).stroke({ color: COLORS.gold, width: 3, alpha: 0.75 });
        graphics.circle(x, y, 3).fill(index % 2 === 0 ? COLORS.red : COLORS.phosphor);
      }
    }

    // Deterministic worn-metal specks and scratches.
    for (let index = 0; index < 130; index += 1) {
      const x = hashRange(`machine-x-${index}`, 55, 1224);
      const y = hashRange(`machine-y-${index}`, 45, 674);
      const length = hashRange(`machine-l-${index}`, 2, 14);
      graphics.moveTo(x, y).lineTo(x + length, y + hashRange(`machine-d-${index}`, -1, 1)).stroke({
        color: index % 4 === 0 ? COLORS.gold : 0x6b4b34,
        width: 1,
        alpha: index % 4 === 0 ? 0.12 : 0.18,
      });
    }
  }

  private drawStaticPitch(graphics: Graphics): void {
    graphics.clear();
    // Crowd bands sit behind the glass as chunky, low-resolution silhouettes.
    graphics.roundRect(120, 91, 1040, 102, 18).fill(0x0a0f12).stroke({ color: 0x6c5330, width: 5 });
    for (let index = 0; index < 104; index += 1) {
      const x = 133 + index * 9.8;
      const height = 13 + (stableHash(`crowd-height-${index}`) % 25);
      const color = index % 7 === 0 ? COLORS.paleGold : index % 3 === 0 ? COLORS.crowdBlue : COLORS.mufa;
      graphics.rect(x, 174 - height, 7, height).fill({ color, alpha: 0.42 + hashUnit(`crowd-a-${index}`) * 0.3 });
      graphics.circle(x + 3.5, 154 - height, 3).fill({ color: COLORS.cream, alpha: 0.25 });
    }

    const pitchPoints = [164, 176, 1116, 176, 1170, 606, 110, 606];
    graphics.poly(pitchPoints).fill(COLORS.pitchDark).stroke({ color: COLORS.gold, width: 6, alpha: 0.68 });
    for (let band = 0; band < 8; band += 1) {
      const topY = 181 + band * 52;
      const bottomY = topY + 54;
      const insetTop = band * 6.2;
      const insetBottom = (band + 1) * 6.2;
      graphics.poly([
        161 - insetTop, topY,
        1119 + insetTop, topY,
        1126 + insetBottom, bottomY,
        154 - insetBottom, bottomY,
      ]).fill({ color: band % 2 === 0 ? COLORS.pitch : 0x123424, alpha: 0.96 });
    }

    graphics.moveTo(640, 181).lineTo(640, 602).stroke({ color: COLORS.cream, width: 3, alpha: 0.58 });
    graphics.ellipse(640, 389, 112, 86).stroke({ color: COLORS.cream, width: 3, alpha: 0.58 });
    graphics.circle(640, 389, 5).fill({ color: COLORS.cream, alpha: 0.7 });
    graphics.poly([160, 298, 330, 310, 322, 484, 138, 498]).stroke({ color: COLORS.cream, width: 3, alpha: 0.58 });
    graphics.poly([1120, 298, 950, 310, 958, 484, 1142, 498]).stroke({ color: COLORS.cream, width: 3, alpha: 0.58 });
    graphics.poly([149, 346, 218, 352, 215, 444, 137, 452]).stroke({ color: COLORS.cream, width: 3, alpha: 0.58 });
    graphics.poly([1131, 346, 1062, 352, 1065, 444, 1143, 452]).stroke({ color: COLORS.cream, width: 3, alpha: 0.58 });
  }

  private drawStaticGlass(graphics: Graphics): void {
    graphics.clear();
    graphics.roundRect(92, 77, 1096, 564, 20).stroke({ color: COLORS.cream, width: 2, alpha: 0.18 });
    graphics.poly([99, 86, 468, 86, 312, 634, 99, 634]).fill({ color: COLORS.cream, alpha: 0.022 });
    graphics.poly([808, 86, 1180, 86, 1180, 634, 966, 634]).fill({ color: COLORS.phosphor, alpha: 0.018 });

    // Fixed dither and scanlines; they never flicker or compete with DOM copy.
    for (let y = 93; y < 632; y += 5) {
      graphics.rect(99, y, 1082, 1).fill({ color: 0x030504, alpha: 0.14 });
    }
    for (let index = 0; index < 260; index += 1) {
      const x = hashRange(`dither-x-${index}`, 100, 1180);
      const y = hashRange(`dither-y-${index}`, 88, 635);
      graphics.rect(Math.floor(x), Math.floor(y), index % 5 === 0 ? 2 : 1, 1).fill({
        color: index % 4 === 0 ? COLORS.cream : COLORS.phosphor,
        alpha: 0.045,
      });
    }
    graphics.roundRect(92, 77, 1096, 564, 20).stroke({ color: 0x030201, width: 18, alpha: 0.44 });
  }

  private setCamera(
    camera: Container,
    scene: PizarraPublicScene,
    progress: number,
    reduced: boolean,
  ): void {
    camera.pivot.set(PIZARRA_RENDER_WIDTH / 2, PIZARRA_RENDER_HEIGHT / 2);
    camera.position.set(PIZARRA_RENDER_WIDTH / 2, PIZARRA_RENDER_HEIGHT / 2);
    camera.rotation = 0;
    camera.scale.set(1);
    if (reduced || scene.phase === 'build') return;

    const revealPunch = scene.phase === 'reveal'
      ? Math.sin(Math.min(1, progress * 3.2) * Math.PI) * 0.016
      : 0;
    const pressureZoom = scene.phase === 'reveal'
      ? easeInOut(clamp01((progress - 0.48) / 0.52)) * 0.034
      : 0;
    const resultPunch = scene.phase === 'result' && progress < 0.35
      ? Math.sin((progress / 0.35) * Math.PI) * (scene.outcome === 'hit' ? 0.025 : 0.012)
      : 0;
    const varJitter = scene.highlight === 'var-reversal' && progress > 0.45 && progress < 0.72
      ? Math.sin(progress * 88) * 3
      : 0;
    camera.scale.set(1 + revealPunch + pressureZoom + resultPunch);
    camera.position.x += varJitter;
    camera.position.y += scene.outcome === 'miss' && scene.phase === 'result'
      ? Math.sin(progress * 50) * 1.5 * (1 - progress)
      : 0;
  }

  private drawAction(
    graphics: Graphics,
    scene: PizarraPublicScene,
    progress: number,
    reduced: boolean,
  ): void {
    graphics.clear();
    const stagedProgress = clamp01((progress - 0.12) / 0.76);
    const motion = reduced ? (progress >= 0.58 ? 1 : 0) : easeInOut(stagedProgress);
    const key = `${scene.sceneKey}:${scene.activeLegIndex ?? 'none'}:${scene.highlight}`;

    // Players are deliberately marker-like: readable silhouettes over tactical detail.
    for (let team = 0; team < 2; team += 1) {
      for (let index = 0; index < 7; index += 1) {
        const row = Math.floor(index / 2);
        const lane = index % 2;
        const baseX = team === 0 ? 245 + row * 105 : 1035 - row * 105;
        const baseY = 244 + lane * 204 + (index % 3) * 18;
        const driftX = hashRange(`${key}:px:${team}:${index}`, -22, 22) * motion;
        const driftY = hashRange(`${key}:py:${team}:${index}`, -18, 18) * motion;
        const x = baseX + driftX;
        const y = baseY + driftY;
        const color = team === 0 ? COLORS.paleGold : COLORS.mufa;
        graphics.ellipse(x + 4, y + 7, 16, 8).fill({ color: 0x020201, alpha: 0.42 });
        graphics.circle(x, y, 11).fill(0x10110e).stroke({ color, width: 4, alpha: 0.92 });
        graphics.circle(x - 3, y - 3, 2).fill({ color: COLORS.cream, alpha: 0.74 });
      }
    }

    // Goalkeepers sit at the converging ends of the perspective field.
    for (const [x, color] of [[190, COLORS.paleGold], [1090, COLORS.mufa]] as const) {
      graphics.ellipse(x + 3, 390, 20, 10).fill({ color: 0x020201, alpha: 0.4 });
      graphics.roundRect(x - 9, 374, 18, 28, 4).fill(color).stroke({ color: 0x11100b, width: 3 });
    }

    const [start, control, end] = ballRoute(scene.highlight);
    let ballProgress = motion;
    if (scene.highlight === 'var-reversal' && progress > 0.62) {
      ballProgress = 1 - easeOutCubic((progress - 0.62) / 0.38) * 0.36;
    } else if (scene.highlight === 'save') {
      ballProgress = progress < 0.72
        ? easeOutCubic(progress / 0.72)
        : 1 - easeOutCubic((progress - 0.72) / 0.28) * 0.18;
    }
    const ball = quadraticPoint(start, control, end, ballProgress);
    const previous = quadraticPoint(start, control, end, Math.max(0, ballProgress - 0.09));
    graphics.moveTo(previous.x, previous.y).lineTo(ball.x, ball.y).stroke({
      color: COLORS.cream,
      width: 3,
      alpha: scene.phase === 'build' ? 0.2 : 0.58,
    });
    graphics.circle(ball.x + 3, ball.y + 5, 7).fill({ color: 0x020201, alpha: 0.4 });
    graphics.circle(ball.x, ball.y, 6).fill(COLORS.cream).stroke({ color: 0x191712, width: 2 });
    graphics.circle(ball.x - 2, ball.y - 2, 1.5).fill(0x191712);

    if (scene.phase === 'reveal' && progress > 0.54) {
      const danger = easeOutCubic((progress - 0.54) / 0.46);
      const ringRadius = 58 - danger * 28;
      graphics.circle(end.x, end.y, ringRadius).stroke({
        color: progress > 0.84 ? COLORS.red : COLORS.paleGold,
        width: progress > 0.84 ? 6 : 4,
        alpha: 0.2 + danger * 0.62,
      });
      graphics.circle(end.x, end.y, Math.max(8, ringRadius - 14)).stroke({
        color: COLORS.cream,
        width: 2,
        alpha: 0.12 + danger * 0.34,
      });
      if (!reduced && progress > 0.84) {
        const tremor = Math.sin(progress * 95) * 3;
        graphics.moveTo(end.x - 78 + tremor, end.y - 52).lineTo(end.x - 42 + tremor, end.y - 25).stroke({ color: COLORS.red, width: 5, alpha: 0.68 });
        graphics.moveTo(end.x - 82 - tremor, end.y + 48).lineTo(end.x - 44 - tremor, end.y + 24).stroke({ color: COLORS.red, width: 5, alpha: 0.68 });
      }
    }

    if (scene.highlight === 'var-reversal' && progress > 0.4 && progress < 0.8) {
      const intensity = Math.sin(((progress - 0.4) / 0.4) * Math.PI);
      for (let index = 0; index < 7; index += 1) {
        const y = 210 + index * 55 + hashRange(`${key}:var:${index}`, -8, 8);
        const offset = (index % 2 === 0 ? 1 : -1) * 16 * intensity;
        graphics.rect(145 + offset, y, 990, 5).fill({
          color: index % 2 === 0 ? COLORS.mufa : COLORS.phosphor,
          alpha: 0.12 * intensity,
        });
      }
    }
  }

  private drawLighting(
    graphics: Graphics,
    scene: PizarraPublicScene,
    progress: number,
    reduced: boolean,
  ): void {
    graphics.clear();
    const result = scene.phase === 'result' ? scene.outcome : 'pending';
    const lightColor = resultColor(result);
    const revealPulse = scene.phase === 'reveal' ? Math.sin(clamp01(progress * 1.4) * Math.PI) : 0;
    const pressure = scene.phase === 'reveal' ? easeInOut(clamp01((progress - 0.5) / 0.5)) : 0;
    const resultPulse = scene.phase === 'result' ? Math.sin(clamp01(progress * 1.6) * Math.PI) : 0;
    const pulse = reduced ? (scene.phase === 'result' ? 0.32 : 0.12) : revealPulse * 0.2 + resultPulse * 0.36;

    graphics.poly([130, 165, 640, 236, 1150, 165, 1080, 598, 200, 598]).fill({
      color: scene.phase === 'cashout' ? COLORS.gold : lightColor,
      alpha: scene.phase === 'build' ? 0.025 : 0.045 + pulse * 0.16 + pressure * 0.09,
    });
    graphics.circle(640, 360, 190 + pulse * 100).fill({ color: pressure > 0.75 ? COLORS.red : lightColor, alpha: 0.025 + pulse * 0.04 + pressure * 0.025 });

    if (scene.phase === 'cashout') {
      graphics.rect(102, 84, 1076, 550).fill({ color: 0x080401, alpha: 0.34 });
      graphics.poly([530, 111, 750, 111, 702, 220, 578, 220]).fill({ color: COLORS.gold, alpha: 0.1 });
    }

    if (scene.highlight === 'scoreless-final') {
      graphics.rect(110, 176, 1060, 430).fill({ color: COLORS.crowdBlue, alpha: 0.045 });
    }
  }

  private drawParticles(
    graphics: Graphics,
    scene: PizarraPublicScene,
    progress: number,
    reduced: boolean,
  ): void {
    graphics.clear();
    if (reduced || scene.phase === 'build' || scene.phase === 'cashout') return;

    const shouldBurst = scene.outcome !== 'pending' || scene.highlight.includes('goal') || scene.highlight === 'late-equalizer';
    if (!shouldBurst) return;

    const burst = Math.sin(clamp01(progress) * Math.PI);
    const origin = scene.highlight === 'visitor-goal' || scene.highlight === 'late-equalizer'
      ? { x: 230, y: 355 }
      : { x: 1050, y: 355 };
    const color = scene.outcome === 'miss' ? COLORS.red : COLORS.paleGold;
    const key = `${scene.sceneKey}:particles:${scene.activeLegIndex ?? 0}`;
    for (let index = 0; index < 34; index += 1) {
      const angle = hashRange(`${key}:angle:${index}`, -Math.PI, Math.PI);
      const distance = hashRange(`${key}:distance:${index}`, 22, 240) * easeOutCubic(progress);
      const x = origin.x + Math.cos(angle) * distance;
      const y = origin.y + Math.sin(angle) * distance * 0.62;
      const size = index % 5 === 0 ? 5 : 2 + (stableHash(`${key}:size:${index}`) % 3);
      graphics.rect(Math.round(x), Math.round(y), size, size).fill({
        color: index % 4 === 0 ? COLORS.phosphor : color,
        alpha: burst * hashRange(`${key}:alpha:${index}`, 0.35, 0.88),
      });
    }
  }

  private drawTicketLamps(graphics: Graphics, scene: PizarraPublicScene, progress: number): void {
    graphics.clear();
    const active = scene.activeLegIndex;
    for (let index = 0; index < 3; index += 1) {
      const result = scene.legResults[index] ?? 'pending';
      const x = 470 + index * 170;
      const isActive = active === index && scene.phase === 'reveal';
      const pulse = isActive ? 0.72 + Math.sin(progress * Math.PI * 4) * 0.2 : 0.46;
      graphics.roundRect(x - 50, 615, 100, 25, 6).fill(0x0a0705).stroke({
        color: resultColor(result),
        width: isActive ? 5 : 3,
        alpha: pulse,
      });
      graphics.circle(x, 627, isActive ? 7 : 5).fill({ color: resultColor(result), alpha: pulse });
    }
  }
}

export const createPizarraRenderer = (): PizarraRenderer => new PixiPizarraRenderer();
