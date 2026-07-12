import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CAMERA_ANCHORS, FOCUS_TARGETS, FocusController, PHYSICAL_OBJECT_INTENTS, findHotspotIntent, ps1BufferSize } from './spatial';

describe('spatial booth presentation', () => {
  it('keeps three authored and distinct camera anchors', () => {
    expect(Object.keys(CAMERA_ANCHORS)).toEqual(expect.arrayContaining(['LEFT', 'CENTER', 'RIGHT']));
    expect(CAMERA_ANCHORS.LEFT.position.x).toBeLessThan(-5);
    expect(CAMERA_ANCHORS.RIGHT.position.x).toBeGreaterThan(5);
    expect(CAMERA_ANCHORS.CENTER.position.x).toBe(0);
  });

  it('declares every authored physical focus with a semantic return contract', () => {
    expect(Object.keys(FOCUS_TARGETS)).toEqual(['LEFT', 'CENTER', 'RIGHT', 'RACK', 'SHOP', 'RESERVE', 'PHONE', 'BANK', 'FINAL']);
    for (const target of Object.values(FOCUS_TARGETS)) {
      expect(target.semanticLabel.length).toBeGreaterThan(4);
      expect(target.durationMs).toBeGreaterThanOrEqual(200);
      expect(target.durationMs).toBeLessThanOrEqual(300);
      expect(target.returnTo).toBe('CENTER');
    }
  });

  it('cuts immediately for reduced motion and otherwise eases without overshoot', () => {
    const controller = new FocusController('CENTER');
    controller.focus('RESERVE', false, 1000);
    const middle = controller.sample(1120);
    expect(middle.id).toBe('RESERVE');
    expect(middle.progress).toBeGreaterThan(0);
    expect(middle.progress).toBeLessThan(1);
    expect(middle.position.x).toBeGreaterThanOrEqual(Math.min(FOCUS_TARGETS.CENTER.position.x, FOCUS_TARGETS.RESERVE.position.x));
    expect(middle.position.x).toBeLessThanOrEqual(Math.max(FOCUS_TARGETS.CENTER.position.x, FOCUS_TARGETS.RESERVE.position.x));
    controller.focus('PHONE', true, 1200);
    expect(controller.sample(1200).progress).toBe(1);
    expect(controller.sample(1200).position).toEqual(FOCUS_TARGETS.PHONE.position);
  });

  it('resolves only the frontmost physical hotspot and never clicks through it', () => {
    const foreground = new THREE.Object3D(); foreground.name = 'foreground-blocker';
    const market = new THREE.Object3D(); market.userData.hotspot = 'MARKET_VALUES';
    expect(findHotspotIntent([{ object: foreground }, { object: market }] as THREE.Intersection[])).toBeNull();
    const child = new THREE.Object3D(); market.add(child);
    expect(findHotspotIntent([{ object: child }] as THREE.Intersection[])).toBe('MARKET_VALUES');
  });

  it('caps the internal PS1 render buffer while preserving aspect', () => {
    expect(ps1BufferSize(1920, 1080)).toEqual({ width: 640, height: 360 });
    expect(ps1BufferSize(1280, 720)).toEqual({ width: 640, height: 360 });
    expect(ps1BufferSize(960, 540)).toEqual({ width: 640, height: 360 });
    expect(ps1BufferSize(320, 180)).toEqual({ width: 320, height: 180 });
  });

  it('exposes the fixture and center console as discoverable mouse objects', () => {
    expect(PHYSICAL_OBJECT_INTENTS).toEqual(expect.arrayContaining(['FIXTURE', 'CENTER_CONSOLE', 'KICK_OFF', 'TICKET', 'TARGET', 'BANK_NOW', 'LET_IT_PLAY']));
    expect(new Set(PHYSICAL_OBJECT_INTENTS).size).toBe(PHYSICAL_OBJECT_INTENTS.length);
  });
});
