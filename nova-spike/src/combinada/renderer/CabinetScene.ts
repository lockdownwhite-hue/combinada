import * as THREE from 'three';
import type { RunEvent } from '../core/run';
import type { CombinadaView } from '../app/view';
import { createCabinetModel, type CabinetModel } from './cabinetModel';
import { createCabinetMaterials, disposeMaterials, type CabinetMaterials } from './materials';
import { clearCharmObject, createCharmObject } from './charmObjects';
import type { PublicMatchFrame } from '../app/matchPresentation';
import { FOCUS_TARGETS, FocusController, findHotspotIntent, ps1BufferSize, type CameraAnchor, type HotspotIntent } from './spatial';
import { paintMarketValues, paintParlayLines, paintReserve } from './boardTextures';

declare global {
  interface Window {
    __COMBINADA_DIAGNOSTICS__?: {
      phase: string;
      calls: number;
      triangles: number;
      geometries: number;
      textures: number;
      materials: number;
      meshes: number;
      dpr: number;
      rackCapacity: number;
      shadowLights: number;
      postPasses: number;
      fps: number;
      bufferWidth: number;
      bufferHeight: number;
      reservePhysical: boolean;
      phonePhysical: boolean;
      fusionVisible: boolean;
      kickoffDispatches: number;
      kickoffScreen: readonly [number, number];
      cameraAnchor: CameraAnchor;
      hoveredHotspot: HotspotIntent | null;
      hotspots: Readonly<Partial<Record<HotspotIntent, readonly [number, number]>>>;
    };
  }
}

interface Particle {
  readonly position: THREE.Vector3;
  velocity: THREE.Vector3;
  life: number;
  readonly initialLife: number;
  readonly color: THREE.Color;
}

interface TravellingCharm { readonly mesh: THREE.Mesh; readonly start: THREE.Vector3; readonly target: THREE.Vector3; progress: number; }

export class CabinetScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(33, 16 / 9, 0.1, 80);
  private readonly materials: CabinetMaterials;
  private readonly model: CabinetModel;
  private readonly resizeObserver: ResizeObserver;
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private lastFrameMs = performance.now();
  private elapsedSeconds = 0;
  private readonly particles: Particle[] = [];
  private readonly particleMesh: THREE.InstancedMesh;
  private readonly particleMatrix = new THREE.Matrix4();
  private readonly particleScale = new THREE.Vector3();
  private readonly particleRotation = new THREE.Quaternion();
  private readonly particleAxis = new THREE.Vector3(0, 0, 1);
  private travellingCharm: TravellingCharm | null = null;
  private readonly textureLoader = new THREE.TextureLoader();
  private animationFrame = 0;
  private view: CombinadaView | null = null;
  private previousPhase = '';
  private reducedMotion = false;
  private kickoffImpulse = 0;
  private cabinetImpulse = 0;
  private cutterImpulse = 0;
  private paperFeed = 0;
  private drawerOpen = 0;
  private rackExtension = 0;
  private readonly moduleWasRevealed = [false, false, false];
  private kickoffCommandLatched = false;
  private previousCharmCount = 0;
  private previousRackCapacity = 3;
  private fps = 60;
  private pointerCaptured = false;
  private capturedHotspot: HotspotIntent | null = null;
  private drawerOfferKey = '';
  private rackCharmKey = '';
  private fixtureKey = '';
  private presentationFrame: PublicMatchFrame | null = null;
  private previousPresentationIndex = -1;
  private pitchFlash = 0;
  private pitchFlashColor = new THREE.Color(0x9bf45c);
  private readonly basePitchEmissive = new THREE.Color(0x123e28);
  private disposed = false;
  private cameraAnchor: CameraAnchor = 'CENTER';
  private readonly focusController = new FocusController('CENTER');
  private readonly cameraLook = FOCUS_TARGETS.CENTER.target.clone();
  private hoveredHotspot: HotspotIntent | null = null;
  private readonly hotspotObjects = new Map<HotspotIntent, THREE.Object3D>();
  private readonly hoverLight = new THREE.PointLight(0xa7ff7c, 0, 3.2, 2);
  private readonly hotspotMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
  private phonePulse = 0;
  private lastTriggerKey = '';
  private boardPaintKey = '';
  private previousParlayKey = '';
  private charmPathPulse = 0;
  private fusionPulse = 0;
  private kickoffDispatches = 0;
  private readonly onWindowBlur = (): void => { this.pointerCaptured = false; };
  private readonly instantMode = new URLSearchParams(window.location.search).get('clock') === 'instant';

  constructor(private readonly host: HTMLElement, private readonly onKickoff: () => void, private readonly onHotspot: (intent: HotspotIntent) => void = () => undefined, private readonly onHover: (intent: HotspotIntent | null, label: string | null) => void = () => undefined) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance', precision: 'mediump' });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.shadowMap.enabled = !this.instantMode;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setPixelRatio(1);
    this.renderer.domElement.style.imageRendering = 'pixelated';
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    this.host.append(this.renderer.domElement);

    this.scene.background = new THREE.Color(0x101716);
    this.scene.fog = new THREE.FogExp2(0x111a18, 0.019);
    this.camera.position.copy(FOCUS_TARGETS.CENTER.position);
    this.camera.lookAt(FOCUS_TARGETS.CENTER.target);

    this.materials = createCabinetMaterials();
    this.model = createCabinetModel(this.materials);
    this.model.root.rotation.x = -0.09;
    this.scene.add(this.model.root);
    this.raycaster.layers.enable(2);
    this.registerHotspots();
    this.particleMesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.065, 0), new THREE.MeshBasicMaterial({ vertexColors: true }), 48);
    this.particleMesh.name = 'pooled-event-particles'; this.particleMesh.frustumCulled = false; this.particleMesh.count = 0; this.scene.add(this.particleMesh);

    const key = new THREE.DirectionalLight(0xddeeff, 3.15);
    key.position.set(-5, 8, 11);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -9;
    key.shadow.camera.right = 9;
    key.shadow.camera.top = 7;
    key.shadow.camera.bottom = -7;
    const fill = new THREE.HemisphereLight(0xb8cec4, 0x101813, 1.72);
    const crtLight = new THREE.PointLight(0x7adf9b, 4.4, 8, 2);
    crtLight.position.set(-.5, 1.4, 4.0);
    this.scene.add(key, fill, crtLight);

    const homePractical = new THREE.PointLight(0x3a86ff, 1.1, 6, 2.2); homePractical.position.set(-3.2, 2.8, 2.6);
    const awayPractical = new THREE.PointLight(0xe7efee, .75, 5, 2.2); awayPractical.position.set(2.2, 2.8, 2.6);
    this.scene.add(homePractical, awayPractical, this.hoverLight);

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 22), new THREE.MeshStandardMaterial({ color: 0x111b18, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -4.55;
    floor.receiveShadow = true;
    this.scene.add(floor);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    this.resize();
    this.bindPointer();
    if (this.instantMode) this.renderer.render(this.scene, this.camera);
    else this.animate();
  }

  update(view: CombinadaView, events: readonly RunEvent[], reducedMotion: boolean, frame: PublicMatchFrame | null = null, anchor: CameraAnchor = 'CENTER'): void {
    this.view = view;
    this.reducedMotion = reducedMotion;
    this.presentationFrame = frame;
    if (anchor !== this.cameraAnchor) {
      this.cameraAnchor = anchor;
      this.focusController.focus(anchor, reducedMotion || this.instantMode);
    }
    if (frame && frame.index !== this.previousPresentationIndex) {
      const goal = frame.template.includes('GOAL') || frame.template === 'LATE_EQUALIZER' || frame.template === 'LATE_WINNER';
      const card = frame.template === 'YELLOW_CARD' || frame.template === 'RED_CARD';
      this.pitchFlash = goal ? 1 : card ? .65 : frame.template === 'VAR_REVERSAL' ? .45 : .2;
      this.pitchFlashColor.setHex(goal ? (frame.focus === 'AWAY' ? 0x5ea4ff : 0x9bf45c) : card ? (frame.template === 'RED_CARD' ? 0xff454c : 0xf2d23f) : 0x8ed9e6);
      if (goal) { this.cabinetImpulse = .95; if (!this.instantMode) this.burst(this.pitchFlashColor.getHex(), 22); }
      else if (card) { this.cabinetImpulse = .45; if (!this.instantMode) this.burst(this.pitchFlashColor.getHex(), 8); }
      else if (frame.template === 'FULL_TIME') this.cabinetImpulse = .6;
      this.previousPresentationIndex = frame.index;
    }
    if (!frame) this.previousPresentationIndex = -1;
    const boardPaintKey = JSON.stringify({
      reels: view.reels.map((reel) => [reel.marketMultiplier, ...reel.choices.map((choice) => [choice.id, choice.tokens, choice.value, choice.selected, choice.changes.at(-1)])]),
      lines: view.parlayLines.map((line) => [line.id, line.progress, line.complete, line.multiplier]),
      global: view.globalParlayMultiplier,
      labels: view.parlayCharmLabels,
      reserve: [view.hud.cash, view.hud.reserve, view.reserve.interest, view.reserve.targetCovered],
    });
    if (boardPaintKey !== this.boardPaintKey) {
      this.boardPaintKey = boardPaintKey;
      paintMarketValues(this.model.marketBoardCanvas, view);
      paintParlayLines(this.model.parlayBoardCanvas, view);
      paintReserve(this.model.reserveCanvas, view);
      this.model.marketBoardScreen.material.map!.needsUpdate = true;
      this.model.parlayBoardScreen.material.map!.needsUpdate = true;
      this.model.reserveScreen.material.map!.needsUpdate = true;
    }
    if (view.phase === 'SELECT' && view.canPull) this.kickoffCommandLatched = false;
    if (this.fixtureKey !== view.fixture?.id) {
      this.fixtureKey = view.fixture?.id ?? '';
      if (view.fixture) {
        this.loadCrest(this.model.fixturePlates[0], view.fixture.home.crest);
        this.loadCrest(this.model.fixturePlates[1], view.fixture.away.crest);
        this.applyFixtureColors(view.fixture.home.id, view.fixture.away.id);
      }
    }
    for (const [reelIndex, reel] of view.reels.entries()) {
      const selected = reel.choices.find((choice) => choice.selected);
      const activeTokens = selected?.tokens ?? Math.max(...reel.choices.map((choice) => choice.tokens));
      const signalBank = this.model.moduleSignals[reelIndex]!;
      const activeColor = new THREE.Color(selected ? 0xa6f56a : 0xe8f0ef); const offColor = new THREE.Color(0x111a27);
      for (let index = 0; index < 6; index += 1) signalBank.setColorAt(index, index < activeTokens ? activeColor : offColor);
      if (signalBank.instanceColor) signalBank.instanceColor.needsUpdate = true;
      if (reel.revealed && reel.actual) {
        if (!this.moduleWasRevealed[reelIndex]) {
          this.model.predictionModules[reelIndex]!.userData.pulse = 1;
          this.cabinetImpulse = reel.hit ? .45 : .7;
        }
        this.model.moduleIndicators[reelIndex]!.material = reel.hit ? this.materials.green : this.materials.red;
      }
      this.moduleWasRevealed[reelIndex] = reel.revealed;
    }
    const marketChoices = view.reels.flatMap((reel) => reel.choices);
    for (const [index, lamp] of this.model.marketRowLamps.entries()) {
      const choice = marketChoices[index];
      lamp.material = choice?.selected ? this.materials.green : choice?.changes.length ? this.materials.brass : this.materials.signalOff;
      lamp.scale.setScalar(choice?.selected ? 1.35 : choice?.changes.length ? 1.15 : 1);
    }
    for (const [index, lamp] of this.model.parlayLineLamps.entries()) {
      const line = view.parlayLines[index];
      lamp.material = line?.complete ? this.materials.brass : line && line.progress > 0 ? this.materials.green : this.materials.signalOff;
      lamp.scale.setScalar(line?.complete ? 1.5 : line && line.progress > 0 ? 1.15 : 1);
    }
    for (const [index, lamp] of this.model.reserveLamps.entries()) {
      lamp.material = index === 0 ? (view.reserve.canDeposit ? this.materials.green : this.materials.signalOff) : index === 1 ? (view.hud.reserve > 0 ? this.materials.brass : this.materials.signalOff) : view.reserve.targetCovered ? this.materials.green : this.materials.red;
    }
    for (const [index, socket] of this.model.sockets.entries()) {
      socket.visible = index < view.rackCapacity;
      const rarity = view.charms[index]?.rarity;
      socket.material = rarity === 'Cursed' ? this.materials.cursed : rarity === 'Rare' ? this.materials.charmRare : rarity === 'Uncommon' ? this.materials.charmUncommon : index < view.charms.length ? this.materials.charmCommon : index < view.rackCapacity ? this.materials.signalOff : this.materials.bodyInset;
    }
    const rackKey = view.charms.map((charm) => `${charm.id}:${charm.level}:${charm.rarity}`).join('|');
    if (rackKey !== this.rackCharmKey) {
      const previousRackKey = this.rackCharmKey;
      this.rackCharmKey = rackKey;
      for (const [index, holder] of this.model.rackProps.entries()) {
        clearCharmObject(holder);
        const charm = view.charms[index];
        if (charm) holder.add(createCharmObject(charm.id, charm.rarity as 'Common' | 'Uncommon' | 'Rare' | 'Cursed', this.materials));
      }
      if (previousRackKey && ['MIRROR_MAGNET', 'GOAL_STORM', 'ROAD_KING', 'IRON_TICKET'].some((id) => rackKey.includes(id) && !previousRackKey.includes(id))) {
        this.fusionPulse = 1;
        this.cabinetImpulse = .85;
        if (!this.instantMode) this.burst(0xefc85b, 24);
      }
    }
    const triggerKey = view.triggers.map((trigger) => `${trigger.charmId}:${trigger.message}`).join('|');
    if (triggerKey && triggerKey !== this.lastTriggerKey) {
      const sourceId = view.triggers.at(-1)?.charmId;
      const sourceIndex = view.charms.findIndex((charm) => charm.id === sourceId);
      if (sourceIndex >= 0) this.model.rackProps[sourceIndex]!.userData.triggerPulse = 1;
      this.cabinetImpulse = Math.max(this.cabinetImpulse, .42);
      this.charmPathPulse = 1;
    }
    this.lastTriggerKey = triggerKey;
    const parlayKey = view.activeParlayLine ? `${view.activeParlayLine.id}:${view.activeParlayLine.multiplier}` : '';
    if (parlayKey && parlayKey !== this.previousParlayKey) { this.cabinetImpulse = .72; if (!this.instantMode) this.burst(0xefc85b, 18); }
    this.previousParlayKey = parlayKey;
    const offerKey = view.shop?.offers.map((offer) => `${offer.charmId}:${offer.rarity}`).join('|') ?? '';
    if (offerKey !== this.drawerOfferKey) {
      this.drawerOfferKey = offerKey;
      for (const [index, holder] of this.model.drawerObjects.entries()) {
        clearCharmObject(holder);
        const offer = view.shop?.offers[index];
        if (offer) holder.add(createCharmObject(offer.charmId, offer.rarity as 'Common' | 'Uncommon' | 'Rare' | 'Cursed', this.materials));
      }
    }
    if (!this.instantMode && view.charms.length > this.previousCharmCount) {
      this.travellingCharm?.mesh.removeFromParent();
      const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(.18, 0), this.materials.charmUncommon);
      mesh.position.set(0, -3.15, 2.15); this.scene.add(mesh);
      this.travellingCharm = { mesh, start: mesh.position.clone(), target: new THREE.Vector3(1.9 + (view.charms.length - 1) * .58, 3.55, 1.42), progress: 0 };
    }
    if (view.rackCapacity > this.previousRackCapacity) { this.cabinetImpulse = .5; if (!this.instantMode) this.burst(0xd6a74c, 14); }
    this.previousCharmCount = view.charms.length; this.previousRackCapacity = view.rackCapacity;
    this.rackExtension = Math.max(.38, view.rackCapacity / 8);
    if (view.phase === 'REVEAL' && this.previousPhase === 'SELECT') { this.kickoffImpulse = 1; this.cabinetImpulse = .48; this.cutterImpulse = 1; }
    for (const event of events) {
      if (!this.instantMode && event.type === 'REEL_REVEALED') this.burst(event.hit ? 0x4bd384 : 0xc84a3e, event.hit ? 12 : 7);
      if (!this.instantMode && event.type === 'PLAY_SETTLED' && view.settlement?.perfecta) this.burst(0xe1b34d, 28);
      if (!this.instantMode && event.type === 'TARGET_PAID') this.burst(0xe1b34d, 18);
      if (!this.instantMode && event.type === 'CHARM_TRIGGERED') this.burst(event.trigger.name.includes('Cursed') ? 0x9e4aaa : 0x8fe36b, 9);
      if (!this.instantMode && event.type === 'RUN_ENDED') { this.cabinetImpulse = event.won ? 1 : .45; this.burst(event.won ? 0xe1b34d : 0xc84a3e, event.won ? 36 : 10); }
    }
    this.model.pitchScreen.material.color.set(view.phase === 'FINAL' && !view.final?.won ? 0x28121a : view.phase === 'BANK_DECISION' ? 0x31582d : 0x23734a);
    this.model.pitchScreen.material.emissive.set(view.phase === 'FINAL' && !view.final?.won ? 0x5f1518 : view.phase === 'BANK_DECISION' ? 0x557d20 : 0x123e28);
    this.model.pitchScreen.material.emissiveIntensity = .34;
    this.model.bankButton.material = view.phase === 'BANK_DECISION' ? this.materials.brass : this.materials.brassDark;
    this.model.holdButton.material = view.phase === 'BANK_DECISION' ? this.materials.red : this.materials.brassDark;
    this.model.kickoffCap.material = view.canPull ? this.materials.green : this.materials.signalOff;
    this.model.scannerBeam.visible = view.phase === 'SELECT' && view.canPull || view.phase === 'REVEAL';
    this.model.phone.visible = true;
    this.model.phoneLight.visible = view.phase === 'BOOKIE_CALL';
    if (view.phase === 'BOOKIE_CALL' && this.previousPhase !== 'BOOKIE_CALL') this.phonePulse = 1;
    const showHighlight = view.phase === 'SELECT' || view.phase === 'REVEAL' || view.phase === 'BANK_DECISION' || view.phase === 'SETTLED';
    for (const object of this.model.highlightObjects) object.visible = view.phase === 'REVEAL';
    for (const name of ['pitch-line-top', 'pitch-line-bottom', 'pitch-line-left', 'pitch-line-right', 'pitch-center-line', 'pitch-center-circle']) {
      const object = this.model.root.getObjectByName(name); if (object) object.visible = showHighlight;
    }
    this.model.drawer.visible = view.phase === 'SHOP';
    const reserveKeypad = this.model.root.getObjectByName('reserve-keypad'); if (reserveKeypad) reserveKeypad.visible = anchor === 'LEFT' || anchor === 'RESERVE';
    this.model.fusionPress.visible = view.phase === 'SHOP' && Boolean(view.shop?.fusion) || this.fusionPulse > 0;
    this.model.pitchScreen.visible = view.phase !== 'SHOP' && view.phase !== 'BOOKIE_CALL' && view.phase !== 'FINAL';
    for (const shutter of this.model.shutters) shutter.visible = view.phase === 'BANK_DECISION';
    if (this.instantMode) {
      const focus = this.focusController.sample();
      this.camera.position.copy(focus.position); this.cameraLook.copy(focus.target); this.camera.fov = focus.fov; this.camera.updateProjectionMatrix(); this.camera.lookAt(this.cameraLook);
      this.paperFeed = view.phase === 'SELECT' ? 0 : 1;
      this.drawerOpen = view.phase === 'SHOP' ? 1 : 0;
      this.model.drawer.position.y = THREE.MathUtils.lerp(-4.55, -3.55, this.drawerOpen);
      this.model.paper.position.y = THREE.MathUtils.lerp(-2.7, -2.28, this.paperFeed);
      this.model.rackRail.scale.x = this.rackExtension;
    }
    this.previousPhase = view.phase;
    this.publishDiagnostics();
    if (this.instantMode) this.renderer.render(this.scene, this.camera);
  }

  private applyFixtureColors(homeId: string, awayId: string): void {
    const palette = [0xe63946, 0x3a86ff, 0x00a676, 0xf4d35e, 0xf2f2f2, 0xff7b00, 0x7b2cbf, 0x00b4d8] as const;
    const pick = (id: string, offset: number): number => palette[([...id].reduce((sum, character) => sum + character.charCodeAt(0), offset)) % palette.length]!;
    const colors = [pick(homeId, 0), pick(awayId, 3)] as const;
    for (const [index, bar] of this.model.teamLightBars.entries()) {
      const material = bar.material as THREE.MeshStandardMaterial;
      material.color.setHex(colors[index]!);
      material.emissive.setHex(colors[index]!);
      material.emissiveIntensity = .65;
    }
    for (const [index, player] of this.model.pitchPlayers.entries()) {
      const source = index < 5 ? colors[0] : colors[1];
      const material = player.material as THREE.MeshStandardMaterial;
      material.color.setHex(source);
      material.emissive.setHex(source);
      material.emissiveIntensity = .18;
    }
  }

  private loadCrest(plate: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>, url: string): void {
    this.textureLoader.load(url, (texture) => {
      const canvas = document.createElement('canvas'); canvas.width = canvas.height = 64;
      const context = canvas.getContext('2d')!; context.imageSmoothingEnabled = true; context.drawImage(texture.image as CanvasImageSource, 0, 0, 64, 64);
      const pixels = context.getImageData(0, 0, 64, 64);
      for (let index = 0; index < pixels.data.length; index += 4) {
        if (pixels.data[index + 3]! < 12) continue;
        pixels.data[index] = Math.round(pixels.data[index]! / 51) * 51;
        pixels.data[index + 1] = Math.round(pixels.data[index + 1]! / 51) * 51;
        pixels.data[index + 2] = Math.round(pixels.data[index + 2]! / 51) * 51;
      }
      context.putImageData(pixels, 0, 0);
      const posterized = new THREE.CanvasTexture(canvas);
      posterized.colorSpace = THREE.SRGBColorSpace;
      posterized.magFilter = THREE.NearestFilter;
      posterized.minFilter = THREE.NearestFilter;
      texture.dispose();
      plate.material.map?.dispose();
      plate.material.map = posterized;
      plate.material.color.set(0xffffff);
      plate.material.needsUpdate = true;
    }, undefined, () => {
      plate.material.map = null;
      plate.material.color.set(0xb89a52);
      plate.material.needsUpdate = true;
    });
  }

  private bindPointer(): void {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointermove', (event) => this.updateHover(event));
    canvas.addEventListener('pointerleave', () => this.setHoveredHotspot(null));
    canvas.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      const intent = this.hotspotAt(event);
      if (!intent || intent === 'KICK_OFF' && (!this.view?.canPull || this.kickoffCommandLatched)) return;
      this.pointerCaptured = true;
      this.capturedHotspot = intent;
      canvas.setPointerCapture(event.pointerId);
      if (intent === 'KICK_OFF') this.model.kickoffButton.position.z = .9;
    });
    const release = (event: PointerEvent): void => {
      if (!this.pointerCaptured) return;
      this.pointerCaptured = false;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
      this.model.kickoffButton.position.z = 1.03;
      const captured = this.capturedHotspot; this.capturedHotspot = null;
      if (!captured || this.hotspotAt(event) !== captured) return;
      if (captured === 'KICK_OFF') {
        if (!this.kickoffCommandLatched) { this.kickoffCommandLatched = true; this.kickoffDispatches += 1; this.onKickoff(); }
      } else this.onHotspot(captured);
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    window.addEventListener('blur', this.onWindowBlur);
  }

  private hotspotAt(event: PointerEvent): HotspotIntent | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    return findHotspotIntent(this.raycaster.intersectObject(this.model.root, true));
  }

  private updateHover(event: PointerEvent): void { this.setHoveredHotspot(this.hotspotAt(event)); }

  private setHoveredHotspot(intent: HotspotIntent | null): void {
    if (intent === this.hoveredHotspot) return;
    this.hoveredHotspot = intent;
    this.renderer.domElement.style.cursor = intent ? 'pointer' : 'default';
    const object = intent ? this.hotspotObjects.get(intent) : null;
    if (object) { object.getWorldPosition(this.hoverLight.position); this.hoverLight.position.z += .8; this.hoverLight.intensity = 1.8; }
    else this.hoverLight.intensity = 0;
    this.onHover(intent, object?.userData.hotspotLabel ?? null);
  }

  private registerHotspots(): void {
    const register = (object: THREE.Object3D, intent: HotspotIntent, label: string, hitbox?: readonly [number, number, number]): void => {
      object.userData.hotspot = intent; object.userData.hotspotLabel = label; this.hotspotObjects.set(intent, object);
      if (hitbox) { const proxy = new THREE.Mesh(new THREE.BoxGeometry(...hitbox), this.hotspotMaterial); proxy.name = `${intent.toLowerCase()}-hitbox`; proxy.layers.set(2); object.add(proxy); }
    };
    register(this.model.marketBoard, 'MARKET_VALUES', 'Market Values', [6.4, 7.4, .8]);
    register(this.model.parlayBoard, 'PARLAY_LINES', 'Parlay Lines', [6.4, 7.4, .8]);
    register(this.model.rackRail, 'CHARM_RACK', 'Charm rack', [5.4, 1.1, 1]);
    this.model.rackProps.forEach((object, index) => register(object, `CHARM_${index}`, `Inspect Charm ${index + 1}`, [.55, .8, .7]));
    register(this.model.drawer, 'SHOP_DRAWER', 'Charm Shop', [10.7, 2.1, 1.2]);
    this.model.drawerObjects.forEach((object, index) => register(object, `SHOP_OFFER_${index}`, `Inspect Shop offer ${index + 1}`, [1.25, 1.25, 1]));
    register(this.model.reserve, 'RESERVE', 'Reserve terminal', [3, 3.5, 1]);
    register(this.model.phone, 'PHONE', 'Bookie Call', [1.6, 2.3, 1]);
    register(this.model.fixturePlateHousing, 'FIXTURE', 'Current fixture', [4.8, 1.1, .8]);
    register(this.model.pitchScreen, 'CENTER_CONSOLE', 'Center station', [7.2, 3.1, .35]);
    register(this.model.kickoffButton, 'KICK_OFF', 'Kick off', [1.5, 1.3, .8]);
    register(this.model.bankButton, 'BANK_NOW', 'Bank now', [.9, .9, .5]);
    register(this.model.holdButton, 'LET_IT_PLAY', 'Let it play', [.9, .9, .5]);
    register(this.model.paper, 'TICKET', 'Inspect ticket', [3, 1.8, .35]);
    register(this.model.targetDisplay, 'TARGET', 'Inspect Matchday target', [2.8, 1.2, .7]);
  }

  private burst(color: number, count: number): void {
    if (this.reducedMotion) count = Math.min(4, count);
    for (let index = 0; index < count && this.particles.length < 48; index += 1) {
      const angle = index * 2.399963;
      const life = .65 + index % 4 * .08;
      this.particles.push({ position: new THREE.Vector3(0, -.3, 2.4), velocity: new THREE.Vector3(Math.cos(angle) * (1.2 + index % 3 * .2), 1.4 + index % 5 * .25, Math.sin(angle) * .35), life, initialLife: life, color: new THREE.Color(color) });
    }
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.animationFrame = requestAnimationFrame(this.animate);
    const now = performance.now();
    const delta = Math.min(0.05, Math.max(0, (now - this.lastFrameMs) / 1000));
    this.lastFrameMs = now;
    this.elapsedSeconds += delta;
    this.fps += ((delta > 0 ? 1 / delta : 60) - this.fps) * .05;
    const elapsed = this.elapsedSeconds;
    const focus = this.focusController.sample(now);
    this.camera.position.copy(focus.position); this.cameraLook.copy(focus.target); this.camera.fov = focus.fov; this.camera.updateProjectionMatrix();
    if (!this.reducedMotion && focus.progress < 1) {
      this.camera.position.set(
        Math.round(this.camera.position.x * 180) / 180,
        Math.round(this.camera.position.y * 180) / 180,
        Math.round(this.camera.position.z * 180) / 180,
      );
    }
    this.camera.lookAt(this.cameraLook);
    if (!this.pointerCaptured && this.kickoffImpulse > 0) {
      this.kickoffImpulse = Math.max(0, this.kickoffImpulse - delta * 2.8);
      this.model.kickoffButton.position.z = 1.03 - Math.sin((1 - this.kickoffImpulse) * Math.PI) * .16;
    } else if (!this.pointerCaptured) this.model.kickoffButton.position.z += (1.03 - this.model.kickoffButton.position.z) * Math.min(1, delta * 15);
    this.paperFeed += (((this.view?.phase ?? 'SELECT') === 'SELECT' ? 0 : 1) - this.paperFeed) * Math.min(1, delta * 7);
    this.drawerOpen += ((this.view?.phase === 'SHOP' ? 1 : 0) - this.drawerOpen) * Math.min(1, delta * 5);
    this.model.drawer.position.y = THREE.MathUtils.lerp(-4.55, -3.55, this.drawerOpen);
    this.model.paper.position.y = THREE.MathUtils.lerp(-2.7, -2.28, this.paperFeed);
    this.model.paper.scale.y = .58 + this.paperFeed * .42;
    this.model.paperRoll.rotation.x += delta * this.paperFeed * 2.6;
    this.model.rackRail.scale.x += (this.rackExtension - this.model.rackRail.scale.x) * Math.min(1, delta * 6);
    for (const [index, prop] of this.model.drawerObjects.entries()) prop.position.y = .18 + this.drawerOpen * (.26 + index * .025) + Math.sin(elapsed * 1.7 + index) * .025;
    for (const prop of this.model.rackProps) {
      const pulse = Number(prop.userData.triggerPulse ?? 0);
      if (pulse > 0) {
        prop.userData.triggerPulse = Math.max(0, pulse - delta * 2.5);
        const scale = .62 + Math.sin(pulse * Math.PI) * .16;
        prop.scale.setScalar(scale);
      } else prop.scale.setScalar(prop.scale.x + (.62 - prop.scale.x) * Math.min(1, delta * 12));
    }
    this.charmPathPulse = Math.max(0, this.charmPathPulse - delta * 2.2);
    this.model.charmSignalPath.visible = this.charmPathPulse > 0;
    if (this.model.charmSignalPath.visible) {
      const signal = .72 + Math.sin(elapsed * 28) * .22;
      for (const [index, node] of this.model.charmSignalPath.children.entries()) node.scale.setScalar(index / 6 < this.charmPathPulse ? signal : .35);
    }
    this.fusionPulse = Math.max(0, this.fusionPulse - delta * 1.4);
    if (this.model.fusionPress.visible) {
      this.model.fusionRollers[0].rotation.x += delta * (this.fusionPulse > 0 ? 15 : .7);
      this.model.fusionRollers[1].rotation.x -= delta * (this.fusionPulse > 0 ? 15 : .7);
      const pressScale = 1 + Math.sin(this.fusionPulse * Math.PI) * .12;
      this.model.fusionPress.scale.setScalar(pressScale);
    }
    this.phonePulse = Math.max(0, this.phonePulse - delta * .7);
    if (this.model.phoneLight.visible) {
      const ring = .8 + Math.sin(elapsed * 11) * .35;
      this.model.phoneLight.scale.setScalar(ring);
      (this.model.phoneLight.material as THREE.MeshStandardMaterial).emissiveIntensity = 1.1 + Math.max(this.phonePulse, .2) * .9;
      this.model.phone.rotation.z = -.08 + (this.reducedMotion ? 0 : Math.sin(elapsed * 18) * .025);
    } else this.model.phone.rotation.z += (-.08 - this.model.phone.rotation.z) * Math.min(1, delta * 8);
    if (this.travellingCharm) {
      const travel = this.travellingCharm; travel.progress = Math.min(1, travel.progress + delta * 2.8);
      const eased = 1 - Math.pow(1 - travel.progress, 3);
      travel.mesh.position.lerpVectors(travel.start, travel.target, eased);
      travel.mesh.position.z += Math.sin(travel.progress * Math.PI) * 1.2; travel.mesh.rotation.y += delta * 8;
      if (travel.progress >= 1) { this.scene.remove(travel.mesh); travel.mesh.geometry.dispose(); this.travellingCharm = null; }
    }
    if (this.cutterImpulse > 0) { this.cutterImpulse = Math.max(0, this.cutterImpulse - delta * 3.8); this.model.cutter.rotation.z = Math.sin(this.cutterImpulse * Math.PI) * .055; }
    for (const [index, module] of this.model.predictionModules.entries()) {
      const pulse = Number(module.userData.pulse ?? 0);
      if (pulse > 0) {
        module.userData.pulse = Math.max(0, pulse - delta * 2.8);
        module.position.z = .84 + Math.sin(pulse * Math.PI) * .09;
      } else module.position.z += (.84 - module.position.z) * Math.min(1, delta * 10);
    }
    const live = this.view?.phase === 'REVEAL';
    const frame = this.presentationFrame;
    const attackDirection = frame?.focus === 'AWAY' ? -1 : 1;
    const goalEvent = Boolean(frame && (frame.template.includes('GOAL') || frame.template === 'LATE_EQUALIZER' || frame.template === 'LATE_WINNER'));
    const ballRange = live ? goalEvent ? 2.9 : 2.05 : .18;
    this.model.pitchBall.position.x = -.5 + Math.sin(elapsed * (live ? 2.4 : .55)) * ballRange * attackDirection;
    this.model.pitchBall.position.y = 1.28 + Math.cos(elapsed * (live ? 1.65 : .7)) * (live ? .76 : .08);
    for (const [index, player] of this.model.pitchPlayers.entries()) {
      const side = index < 5 ? -1 : 1; const lane = index % 5;
      const focusPush = frame?.focus === (index < 5 ? 'HOME' : 'AWAY') ? .28 * attackDirection : 0;
      player.position.x = -3 + lane * 1.25 + focusPush + Math.sin(elapsed * (live ? 1.35 : .35) + index) * (live ? .22 : .04) * side;
      player.position.y = .62 + Math.floor(index / 5) * 1.3 + Math.cos(elapsed * (live ? 1.1 : .3) + index * .7) * (live ? .18 : .03);
    }
    this.model.pitchReferee.position.x = -.35 + Math.sin(elapsed * .8) * (live ? .32 : .04);
    this.model.pitchReferee.position.y = 1.05 + Math.cos(elapsed * .65) * (live ? .24 : .03);
    this.pitchFlash = Math.max(0, this.pitchFlash - delta * (this.reducedMotion ? 4 : 1.8));
    this.model.pitchScreen.material.emissive.copy(this.pitchFlash > 0 ? this.pitchFlashColor : this.basePitchEmissive);
    this.model.pitchScreen.material.emissiveIntensity = .34 + this.pitchFlash * (this.reducedMotion ? .25 : 1.1);
    if (!this.reducedMotion) {
      const vibration = this.cabinetImpulse > 0 ? Math.sin(elapsed * 46) * this.cabinetImpulse * .035 : 0;
      this.cabinetImpulse = Math.max(0, this.cabinetImpulse - delta * 1.8);
      this.model.root.position.y = Math.round((Math.sin(elapsed * 0.65) * .008 + vibration) * 120) / 120;
      this.model.root.rotation.z = vibration * .12;
    } else {
      this.model.root.position.y = 0; this.model.root.rotation.z = 0;
    }
    for (let index = this.particles.length - 1; index >= 0; index -= 1) {
      const particle = this.particles[index]!;
      particle.life -= delta;
      particle.velocity.y -= delta * 3.4;
      particle.position.addScaledVector(particle.velocity, delta);
      if (particle.life <= 0) {
        this.particles.splice(index, 1);
      }
    }
    this.particleMesh.count = this.particles.length;
    for (const [index, particle] of this.particles.entries()) {
      this.particleScale.setScalar(Math.max(0, particle.life / particle.initialLife));
      this.particleRotation.setFromAxisAngle(this.particleAxis, elapsed * 5 + index);
      this.particleMatrix.compose(particle.position, this.particleRotation, this.particleScale);
      this.particleMesh.setMatrixAt(index, this.particleMatrix); this.particleMesh.setColorAt(index, particle.color);
    }
    if (this.particles.length) { this.particleMesh.instanceMatrix.needsUpdate = true; if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true; }
    this.renderer.render(this.scene, this.camera);
  };

  private resize(): void {
    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    const buffer = ps1BufferSize(width, height);
    this.renderer.setSize(buffer.width, buffer.height, false);
    this.renderer.domElement.style.width = `${width}px`;
    this.renderer.domElement.style.height = `${height}px`;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.instantMode) this.renderer.render(this.scene, this.camera);
  }

  private publishDiagnostics(): void {
    const info = this.renderer.info;
    this.scene.updateMatrixWorld(true);
    const kickoffPoint = new THREE.Vector3();
    this.model.kickoffHitTargets[0]!.getWorldPosition(kickoffPoint).project(this.camera);
    const kickoffScreen: readonly [number, number] = [(kickoffPoint.x + 1) * this.host.clientWidth / 2, (1 - kickoffPoint.y) * this.host.clientHeight / 2];
    const hotspots: Partial<Record<HotspotIntent, readonly [number, number]>> = {};
    for (const [intent, object] of this.hotspotObjects) {
      const point = new THREE.Vector3(); object.getWorldPosition(point).project(this.camera);
      hotspots[intent] = [(point.x + 1) * this.host.clientWidth / 2, (1 - point.y) * this.host.clientHeight / 2];
    }
    const materials = new Set<THREE.Material>(); let meshes = 0;
    this.scene.traverse((object) => { if (object instanceof THREE.Mesh) { meshes += 1; const list = Array.isArray(object.material) ? object.material : [object.material]; list.forEach((material) => materials.add(material)); } });
    const buffer = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    window.__COMBINADA_DIAGNOSTICS__ = { phase: this.view?.phase ?? 'NONE', calls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures, materials: materials.size, meshes, dpr: this.renderer.getPixelRatio(), rackCapacity: this.view?.rackCapacity ?? 0, shadowLights: 1, postPasses: 0, fps: Math.round(this.fps), bufferWidth: buffer.x, bufferHeight: buffer.y, reservePhysical: Boolean(this.model.root.getObjectByName('reserve-atm-physical')), phonePhysical: Boolean(this.model.phone), fusionVisible: this.model.fusionPress.visible, kickoffDispatches: this.kickoffDispatches, kickoffScreen, cameraAnchor: this.cameraAnchor, hoveredHotspot: this.hoveredHotspot, hotspots };
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.animationFrame);
    this.resizeObserver.disconnect();
    window.removeEventListener('blur', this.onWindowBlur);
    this.renderer.domElement.remove();
    this.renderer.dispose();
    this.hotspotMaterial.dispose();
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) object.geometry.dispose();
    });
    disposeMaterials(this.materials);
    this.particleMesh.geometry.dispose(); (this.particleMesh.material as THREE.Material).dispose();
    for (const plate of this.model.fixturePlates) plate.material.map?.dispose();
    this.model.marketBoardScreen.material.map?.dispose(); this.model.marketBoardScreen.material.dispose();
    this.model.parlayBoardScreen.material.map?.dispose(); this.model.parlayBoardScreen.material.dispose();
    this.model.reserveScreen.material.map?.dispose(); this.model.reserveScreen.material.dispose();
    if (this.travellingCharm) { this.scene.remove(this.travellingCharm.mesh); this.travellingCharm.mesh.geometry.dispose(); this.travellingCharm = null; }
  }
}
