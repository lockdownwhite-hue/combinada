import * as THREE from 'three';

export type CameraAnchor = 'LEFT' | 'CENTER' | 'RIGHT' | 'RACK' | 'SHOP' | 'RESERVE' | 'PHONE' | 'BANK' | 'FINAL';
export type HotspotIntent =
  | 'MARKET_VALUES' | 'PARLAY_LINES' | 'CHARM_RACK' | 'SHOP_DRAWER' | 'RESERVE' | 'PHONE' | 'FIXTURE' | 'CENTER_CONSOLE'
  | 'KICK_OFF' | 'BANK_NOW' | 'LET_IT_PLAY' | 'TICKET' | 'TARGET'
  | `CHARM_${number}` | `SHOP_OFFER_${number}`;

export const PHYSICAL_OBJECT_INTENTS: readonly HotspotIntent[] = Object.freeze([
  'MARKET_VALUES', 'PARLAY_LINES', 'SHOP_DRAWER', 'CHARM_RACK', 'RESERVE', 'PHONE',
  'FIXTURE', 'CENTER_CONSOLE', 'KICK_OFF', 'TICKET', 'TARGET', 'BANK_NOW', 'LET_IT_PLAY',
]);

export interface FocusTarget {
  readonly id: CameraAnchor;
  readonly position: THREE.Vector3;
  readonly target: THREE.Vector3;
  readonly fov: number;
  readonly semanticLabel: string;
  readonly hoverCue: string;
  readonly durationMs: number;
  readonly returnTo: 'CENTER';
}

function target(id: CameraAnchor, position: readonly [number, number, number], look: readonly [number, number, number], fov: number, semanticLabel: string, hoverCue: string): FocusTarget {
  return Object.freeze({ id, position: new THREE.Vector3(...position), target: new THREE.Vector3(...look), fov, semanticLabel, hoverCue, durationMs: 240, returnTo: 'CENTER' });
}

export const FOCUS_TARGETS: Readonly<Record<CameraAnchor, FocusTarget>> = Object.freeze({
  LEFT: target('LEFT', [-10.2, 3.7, 14.5], [-10.1, .15, .1], 31, 'Open Market Values', 'MARKET VALUES'),
  CENTER: target('CENTER', [0, 7.8, 18.2], [0, -.15, .1], 33, 'Return to center console', 'CENTER CONSOLE'),
  RIGHT: target('RIGHT', [10.2, 3.7, 14.5], [10.1, .15, .1], 31, 'Open Parlay Lines', 'PARLAY LINES'),
  RACK: target('RACK', [6.1, 5.25, 11.7], [4.1, 3.35, .95], 30, 'Inspect Charm rack', 'CHARM RACK'),
  SHOP: target('SHOP', [0, .15, 13.1], [0, -3.55, .58], 35, 'Inspect Charm Shop drawer', 'CHARM SHOP'),
  RESERVE: target('RESERVE', [-10.6, -.45, 11.8], [-12.05, -2.2, .82], 30, 'Open Reserve terminal', 'RESERVE'),
  PHONE: target('PHONE', [10.6, -.3, 11.6], [11.8, -2.25, .92], 29, 'Answer Bookie Call', 'BOOKIE CALL'),
  BANK: target('BANK', [0, 1.2, 12.7], [-.55, -1.35, 1.05], 31, 'Choose Bank Now or Let It Play', 'BANK / LET IT PLAY'),
  FINAL: target('FINAL', [0, 6.4, 17.3], [0, -.35, .25], 32, 'Inspect final result', 'FINAL RESULT'),
});

export const CAMERA_ANCHORS = FOCUS_TARGETS;

export interface FocusSample {
  readonly id: CameraAnchor;
  readonly position: THREE.Vector3;
  readonly target: THREE.Vector3;
  readonly fov: number;
  readonly progress: number;
}

export class FocusController {
  private id: CameraAnchor;
  private from: FocusSample;
  private destination: FocusTarget;
  private startedAt = 0;
  private cut = true;

  constructor(initial: CameraAnchor = 'CENTER') {
    this.id = initial;
    this.destination = FOCUS_TARGETS[initial];
    this.from = { id: initial, position: this.destination.position.clone(), target: this.destination.target.clone(), fov: this.destination.fov, progress: 1 };
  }

  focus(id: CameraAnchor, reducedMotion: boolean, now = performance.now()): void {
    this.from = this.sample(now);
    this.id = id;
    this.destination = FOCUS_TARGETS[id];
    this.startedAt = now;
    this.cut = reducedMotion;
  }

  sample(now = performance.now()): FocusSample {
    const linear = this.cut ? 1 : THREE.MathUtils.clamp((now - this.startedAt) / this.destination.durationMs, 0, 1);
    const progress = 1 - Math.pow(1 - linear, 3);
    return {
      id: this.id,
      position: this.from.position.clone().lerp(this.destination.position, progress),
      target: this.from.target.clone().lerp(this.destination.target, progress),
      fov: THREE.MathUtils.lerp(this.from.fov, this.destination.fov, progress),
      progress,
    };
  }
}

export function findHotspotIntent(intersections: readonly THREE.Intersection[]): HotspotIntent | null {
  const nearest = intersections[0]?.object;
  if (!nearest) return null;
  let object: THREE.Object3D | null = nearest;
  while (object) {
    if (typeof object.userData.hotspot === 'string') return object.userData.hotspot as HotspotIntent;
    object = object.parent;
  }
  return null;
}

export function ps1BufferSize(cssWidth: number, cssHeight: number): { readonly width: number; readonly height: number } {
  const width = Math.max(1, Math.floor(cssWidth));
  const height = Math.max(1, Math.floor(cssHeight));
  const scale = Math.min(1, 640 / width, 360 / height);
  return { width: Math.max(1, Math.floor(width * scale)), height: Math.max(1, Math.floor(height * scale)) };
}
