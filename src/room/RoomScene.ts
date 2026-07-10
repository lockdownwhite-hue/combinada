import * as THREE from "three";

import { applyPsxRenderSettings } from "./psxPostprocess";

import type { RoomInteractionId } from "./interactables";

interface RoomSceneOptions {
  readonly canvas: HTMLCanvasElement;
  readonly onInteract: (id: RoomInteractionId) => void;
  readonly onHover?: (id: RoomInteractionId | null) => void;
}

const ROOM_DEPTH = 5.6;
const ROOM_WIDTH = 6.2;
const ROOM_HEIGHT = 3.2;
const GEOMETRY_JITTER = 0.012;

type TextureStyle =
  | "wall"
  | "floor"
  | "ceiling"
  | "plastic"
  | "screen"
  | "paper"
  | "metal"
  | "wood";

interface PsxMaterialOptions {
  readonly textureStyle?: TextureStyle;
  readonly roughness?: number;
  readonly metalness?: number;
}

interface Wobbler {
  readonly mesh: THREE.Mesh;
  readonly basePosition: THREE.Vector3;
  readonly baseRotation: THREE.Euler;
  readonly phase: number;
  readonly amount: number;
  readonly rotationAmount: number;
  readonly speed: number;
}

interface AnimatedMaterial {
  readonly material: THREE.MeshStandardMaterial;
  readonly baseIntensity: number;
  readonly phase: number;
  readonly range: number;
  readonly speed: number;
}

export class CombinadaRoomScene {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly interactables: THREE.Object3D[] = [];
  private readonly interactableIds = new WeakMap<
    THREE.Object3D,
    RoomInteractionId
  >();
  private readonly wobblers: Wobbler[] = [];
  private readonly animatedMaterials: AnimatedMaterial[] = [];
  private readonly onInteract: (id: RoomInteractionId) => void;
  private readonly onHover?: (id: RoomInteractionId | null) => void;
  private terminalLight: THREE.PointLight | null = null;
  private fluorescentLight: THREE.PointLight | null = null;
  private printerPaper: THREE.Mesh | null = null;
  private printerPaperBasePosition: THREE.Vector3 | null = null;
  private animationFrame = 0;
  private disposed = false;

  constructor(options: RoomSceneOptions) {
    this.canvas = options.canvas;
    this.onInteract = options.onInteract;
    this.onHover = options.onHover;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance"
    });

    applyPsxRenderSettings(this.renderer);
    this.setupCamera();
    this.buildRoom();
    this.addEvents();
    this.resize();
    this.render();
  }

  dispose(): void {
    this.disposed = true;
    window.removeEventListener("resize", this.resize);
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    cancelAnimationFrame(this.animationFrame);
    this.scene.traverse((object: THREE.Object3D) => {
      if (isDisposableMesh(object)) {
        object.geometry.dispose();
        disposeMaterial(object.material);
      }
    });
    this.renderer.dispose();
  }

  private setupCamera(): void {
    this.camera.position.set(0, 1.42, 5.4);
    this.camera.lookAt(0, 1.12, 0);
  }

  private buildRoom(): void {
    this.scene.background = new THREE.Color("#060605");
    this.scene.fog = new THREE.Fog("#060605", 2.7, 7.4);

    const ambient = new THREE.HemisphereLight("#5d563d", "#050403", 0.28);
    this.scene.add(ambient);

    const terminalLight = new THREE.PointLight("#56ff8f", 1.7, 3.2);
    terminalLight.position.set(0, 1.25, 1.25);
    this.terminalLight = terminalLight;
    this.scene.add(terminalLight);

    const fluorescentLight = new THREE.PointLight("#b7f1cf", 0.9, 5.2);
    fluorescentLight.position.set(-0.25, 2.88, 0.55);
    this.fluorescentLight = fluorescentLight;
    this.scene.add(fluorescentLight);

    const amberLight = new THREE.PointLight("#ffb347", 0.74, 3.8);
    amberLight.position.set(-1.55, 2.45, 1.3);
    this.scene.add(amberLight);

    this.addRoomShell();
    this.addFluorescentFixture();
    this.addTerminal();
    this.addPrinter();
    this.addCrt();
    this.addPhone();
    this.addShopDrawer();
    this.addDoor();
    this.addFixtureBoard();
    this.addAltarShelf();
  }

  private addRoomShell(): void {
    const floorMaterial = material("#17130f", "#000000", 0, {
      textureStyle: "floor"
    });
    const wallMaterial = material("#1b1813", "#000000", 0, {
      textureStyle: "wall"
    });
    const ceilingMaterial = material("#100f0c", "#000000", 0, {
      textureStyle: "ceiling"
    });

    this.addBox({
      size: [ROOM_WIDTH, 0.08, ROOM_DEPTH],
      position: [0, -0.04, 0],
      material: floorMaterial
    });
    this.addBox({
      size: [ROOM_WIDTH, ROOM_HEIGHT, 0.08],
      position: [0, ROOM_HEIGHT / 2, -ROOM_DEPTH / 2],
      material: wallMaterial
    });
    this.addBox({
      size: [0.08, ROOM_HEIGHT, ROOM_DEPTH],
      position: [-ROOM_WIDTH / 2, ROOM_HEIGHT / 2, 0],
      material: wallMaterial
    });
    this.addBox({
      size: [0.08, ROOM_HEIGHT, ROOM_DEPTH],
      position: [ROOM_WIDTH / 2, ROOM_HEIGHT / 2, 0],
      material: wallMaterial
    });
    this.addBox({
      size: [ROOM_WIDTH, 0.08, ROOM_DEPTH],
      position: [0, ROOM_HEIGHT, 0],
      material: ceilingMaterial
    });

    for (let index = 0; index < 7; index += 1) {
      this.addBox({
        size: [0.04, 0.04, ROOM_DEPTH],
        position: [-2.8 + index * 0.9, 0.012, 0],
        material: material(
          index % 2 === 0 ? "#221d17" : "#120f0d",
          "#000000",
          0,
          {
            textureStyle: "floor"
          }
        )
      });
    }
  }

  private addFluorescentFixture(): void {
    this.addBox({
      size: [1.24, 0.05, 0.16],
      position: [-0.18, 3.08, 0.62],
      material: material("#58605a", "#b7f1cf", 0.28, {
        textureStyle: "metal",
        metalness: 0.12
      }),
      wobble: {
        amount: 0.002,
        rotationAmount: 0.0008,
        speed: 5.1
      }
    });
    this.addBox({
      size: [0.94, 0.035, 0.06],
      position: [-0.18, 3.03, 0.62],
      material: this.trackAnimatedMaterial(
        material("#b9e9c9", "#b9ffe1", 0.48, {
          textureStyle: "screen"
        }),
        0.48,
        0.28,
        21
      )
    });
  }

  private addTerminal(): void {
    this.addBox({
      id: "terminal",
      size: [1.35, 0.85, 0.56],
      position: [0, 0.74, 0.35],
      material: material("#24211b", "#000000", 0, {
        textureStyle: "plastic"
      }),
      wobble: {
        amount: 0.004,
        rotationAmount: 0.001,
        speed: 1.7
      }
    });
    this.addBox({
      id: "terminal",
      size: [1.04, 0.48, 0.04],
      position: [0, 0.98, 0.66],
      material: this.trackAnimatedMaterial(
        material("#12351f", "#67ff91", 0.88, {
          textureStyle: "screen"
        }),
        0.88,
        0.22,
        13
      ),
      wobble: {
        amount: 0.003,
        rotationAmount: 0.0008,
        speed: 2.4
      }
    });
    this.addBox({
      size: [1.7, 0.18, 0.92],
      position: [0, 0.32, 0.44],
      material: material("#16120f", "#000000", 0, {
        textureStyle: "plastic"
      })
    });
  }

  private addPrinter(): void {
    this.addBox({
      id: "printer",
      size: [0.74, 0.32, 0.38],
      position: [1.1, 0.54, 0.7],
      material: material("#c6bea6", "#e8ddbd", 0.08, {
        textureStyle: "plastic"
      }),
      wobble: {
        amount: 0.003,
        rotationAmount: 0.0012,
        speed: 2.9
      }
    });
    this.printerPaper = this.addBox({
      id: "printer",
      size: [0.62, 0.06, 0.1],
      position: [1.1, 0.38, 0.92],
      material: material("#f2e9cf", "#fff2c2", 0.12, {
        textureStyle: "paper"
      })
    });
    this.printerPaperBasePosition = this.printerPaper.position.clone();
  }

  private addCrt(): void {
    this.addBox({
      id: "crt",
      size: [0.94, 0.68, 0.48],
      position: [-1.35, 1.03, 0.18],
      material: material("#151718", "#000000", 0, {
        textureStyle: "plastic"
      }),
      wobble: {
        amount: 0.004,
        rotationAmount: 0.0016,
        speed: 1.25
      }
    });
    this.addBox({
      id: "crt",
      size: [0.62, 0.4, 0.04],
      position: [-1.35, 1.05, 0.44],
      material: this.trackAnimatedMaterial(
        material("#173a34", "#7bd7b4", 0.5, {
          textureStyle: "screen"
        }),
        0.5,
        0.18,
        9.5
      )
    });
  }

  private addPhone(): void {
    this.addBox({
      id: "phone",
      size: [0.9, 0.34, 0.56],
      position: [-1.34, 0.58, 1.36],
      material: material("#7e1b19", "#ff5147", 0.12, {
        textureStyle: "plastic"
      }),
      wobble: {
        amount: 0.003,
        rotationAmount: 0.001,
        speed: 2.2
      }
    });
    this.addBox({
      id: "phone",
      size: [0.92, 0.16, 0.18],
      position: [-1.34, 0.88, 1.36],
      material: material("#a52522", "#ff5147", 0.14, {
        textureStyle: "plastic"
      })
    });
  }

  private addShopDrawer(): void {
    this.addBox({
      id: "shop",
      size: [1.3, 0.68, 0.56],
      position: [1.42, 0.56, 0.72],
      material: material("#2a2117", "#000000", 0, {
        textureStyle: "wood"
      }),
      wobble: {
        amount: 0.0025,
        rotationAmount: 0.001,
        speed: 1.5
      }
    });
    this.addBox({
      id: "shop",
      size: [1.05, 0.16, 0.06],
      position: [1.42, 0.65, 1.03],
      material: material("#5b4229", "#000000", 0, {
        textureStyle: "wood"
      })
    });
  }

  private addDoor(): void {
    this.addBox({
      id: "door",
      size: [1.0, 2.18, 0.08],
      position: [2.22, 1.09, -2.75],
      material: material("#211810", "#000000", 0, {
        textureStyle: "wood"
      })
    });
    this.addBox({
      id: "door",
      size: [0.12, 0.12, 0.08],
      position: [1.86, 1.05, -2.68],
      material: material("#b58a42", "#d7b56d", 0.18, {
        textureStyle: "metal",
        metalness: 0.18
      })
    });
  }

  private addFixtureBoard(): void {
    this.addBox({
      id: "fixtureBoard",
      size: [1.35, 0.82, 0.06],
      position: [-2.05, 1.76, -2.72],
      material: material("#2e2b23", "#000000", 0, {
        textureStyle: "wood"
      })
    });
    for (let row = 0; row < 4; row += 1) {
      this.addBox({
        id: "fixtureBoard",
        size: [1.04, 0.04, 0.03],
        position: [-2.05, 1.54 + row * 0.14, -2.66],
        material: material("#c8b98d", "#c8b98d", 0.08, {
          textureStyle: "paper"
        })
      });
    }
  }

  private addAltarShelf(): void {
    this.addBox({
      id: "altar",
      size: [1.1, 0.12, 0.42],
      position: [0.84, 1.82, -2.56],
      material: material("#3b2b1e", "#000000", 0, {
        textureStyle: "wood"
      })
    });
    this.addBox({
      id: "altar",
      size: [0.16, 0.44, 0.16],
      position: [0.44, 2.08, -2.42],
      material: this.trackAnimatedMaterial(
        material("#f2d892", "#ffcf6b", 0.26, {
          textureStyle: "paper"
        }),
        0.26,
        0.08,
        6.2
      )
    });
    this.addBox({
      id: "altar",
      size: [0.2, 0.26, 0.14],
      position: [0.92, 2.0, -2.42],
      material: material("#9a8b6e", "#000000", 0, {
        textureStyle: "plastic"
      })
    });
  }

  private addBox(input: {
    readonly id?: RoomInteractionId;
    readonly size: readonly [number, number, number];
    readonly position: readonly [number, number, number];
    readonly material: THREE.MeshStandardMaterial;
    readonly wobble?: {
      readonly amount: number;
      readonly rotationAmount: number;
      readonly speed: number;
    };
  }): THREE.Mesh {
    const geometry = new THREE.BoxGeometry(...input.size);
    roughenGeometry(geometry, GEOMETRY_JITTER);
    const mesh = new THREE.Mesh(geometry, input.material);
    mesh.position.set(...input.position);

    if (input.id) {
      this.interactables.push(mesh);
      this.interactableIds.set(mesh, input.id);
    }

    if (input.wobble) {
      this.wobblers.push({
        mesh,
        basePosition: mesh.position.clone(),
        baseRotation: mesh.rotation.clone(),
        phase: hashNumber(input.position.join(":")) * Math.PI * 2,
        amount: input.wobble.amount,
        rotationAmount: input.wobble.rotationAmount,
        speed: input.wobble.speed
      });
    }

    this.scene.add(mesh);

    return mesh;
  }

  private trackAnimatedMaterial(
    materialToTrack: THREE.MeshStandardMaterial,
    baseIntensity: number,
    range: number,
    speed: number
  ): THREE.MeshStandardMaterial {
    this.animatedMaterials.push({
      material: materialToTrack,
      baseIntensity,
      phase: this.animatedMaterials.length * 1.37,
      range,
      speed
    });

    return materialToTrack;
  }

  private addEvents(): void {
    window.addEventListener("resize", this.resize);
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    this.canvas.addEventListener("pointermove", this.handlePointerMove);
  }

  private resize = (): void => {
    const width = Math.max(1, this.canvas.clientWidth);
    const height = Math.max(1, this.canvas.clientHeight);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  };

  private handlePointerDown = (event: PointerEvent): void => {
    const id = this.pickInteractable(event);

    if (id) {
      this.onInteract(id);
    }
  };

  private handlePointerMove = (event: PointerEvent): void => {
    const id = this.pickInteractable(event);
    this.canvas.style.cursor = id ? "pointer" : "default";
    this.onHover?.(id);
  };

  private pickInteractable(event: PointerEvent): RoomInteractionId | null {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);

    const hit = this.raycaster.intersectObjects(this.interactables, false)[0];

    if (!hit) {
      return null;
    }

    return this.interactableIds.get(hit.object) ?? null;
  }

  private render = (): void => {
    if (this.disposed) {
      return;
    }

    this.animateScene(performance.now() * 0.001);
    this.renderer.render(this.scene, this.camera);
    this.animationFrame = requestAnimationFrame(this.render);
  };

  private animateScene(time: number): void {
    for (const wobbler of this.wobblers) {
      const wave = Math.sin(time * wobbler.speed + wobbler.phase);
      const slowWave = Math.sin(time * (wobbler.speed * 0.41) + wobbler.phase);
      wobbler.mesh.position.y = wobbler.basePosition.y + wave * wobbler.amount;
      wobbler.mesh.rotation.z =
        wobbler.baseRotation.z + slowWave * wobbler.rotationAmount;
    }

    const badTubeDrop = Math.sin(time * 41.0) > 0.94 ? 0.42 : 0;
    const fluorescentFlicker = 0.8 + Math.sin(time * 19.0) * 0.08 - badTubeDrop;
    const terminalFlicker =
      0.94 + Math.sin(time * 13.0) * 0.08 + Math.sin(time * 37.0) * 0.04;

    if (this.fluorescentLight) {
      this.fluorescentLight.intensity = Math.max(0.16, fluorescentFlicker);
    }

    if (this.terminalLight) {
      this.terminalLight.intensity = Math.max(1.0, 1.7 * terminalFlicker);
    }

    for (const item of this.animatedMaterials) {
      const flicker =
        item.baseIntensity +
        Math.sin(time * item.speed + item.phase) * item.range +
        (Math.sin(time * item.speed * 4.1 + item.phase) > 0.96
          ? item.range
          : 0);
      item.material.emissiveIntensity = Math.max(0, flicker);
    }

    if (this.printerPaper && this.printerPaperBasePosition) {
      const pulse = (Math.sin(time * 5.6) + 1) * 0.5;
      this.printerPaper.position.z =
        this.printerPaperBasePosition.z + pulse * 0.08;
      this.printerPaper.scale.z = 1 + pulse * 1.15;
    }
  }
}

function material(
  color: string,
  emissive = "#000000",
  intensity = 0,
  options: PsxMaterialOptions = {}
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: "#ffffff",
    map: createPixelTexture(color, options.textureStyle ?? "plastic"),
    emissive,
    emissiveIntensity: intensity,
    roughness: options.roughness ?? 0.96,
    metalness: options.metalness ?? 0.02
  });
}

function disposeMaterial(
  materialToDispose: THREE.Material | THREE.Material[]
): void {
  if (Array.isArray(materialToDispose)) {
    materialToDispose.forEach((materialItem) => {
      disposeMaterialTexture(materialItem);
      materialItem.dispose();
    });
    return;
  }

  disposeMaterialTexture(materialToDispose);
  materialToDispose.dispose();
}

function disposeMaterialTexture(materialToDispose: THREE.Material): void {
  if (materialToDispose instanceof THREE.MeshStandardMaterial) {
    materialToDispose.map?.dispose();
  }
}

function isDisposableMesh(
  object: THREE.Object3D
): object is THREE.Mesh<
  THREE.BufferGeometry,
  THREE.Material | THREE.Material[]
> {
  return object instanceof THREE.Mesh;
}

function roughenGeometry(geometry: THREE.BufferGeometry, amount: number): void {
  const position = geometry.getAttribute("position");

  if (!(position instanceof THREE.BufferAttribute)) {
    return;
  }

  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const y = position.getY(index);
    const z = position.getZ(index);
    const jitterX = (hashNumber(`${index}:x:${x}:${y}:${z}`) - 0.5) * amount;
    const jitterY = (hashNumber(`${index}:y:${x}:${y}:${z}`) - 0.5) * amount;
    const jitterZ = (hashNumber(`${index}:z:${x}:${y}:${z}`) - 0.5) * amount;

    position.setXYZ(index, x + jitterX, y + jitterY, z + jitterZ);
  }

  position.needsUpdate = true;
  geometry.computeVertexNormals();
}

function createPixelTexture(
  color: string,
  textureStyle: TextureStyle
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  const size = 32;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("No se pudo crear textura procedural.");
  }

  const baseColor = new THREE.Color(color);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const noise = hashNumber(`${textureStyle}:${x}:${y}`);
      const stripe = y % 4 === 0 ? -0.1 : 0;
      const floorLine =
        textureStyle === "floor" && (x % 8 === 0 || y % 8 === 0);
      const screenLine = textureStyle === "screen" && y % 3 === 0;
      const paperSpeck = textureStyle === "paper" && noise > 0.86;
      let brightness = 0.86 + noise * 0.24 + stripe;

      if (floorLine) {
        brightness -= 0.22;
      }

      if (screenLine) {
        brightness += 0.18;
      }

      if (paperSpeck) {
        brightness -= 0.18;
      }

      if (textureStyle === "wall" && noise > 0.72) {
        brightness -= 0.1;
      }

      context.fillStyle = colorToRgb(baseColor, brightness);
      context.fillRect(x, y, 1, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;

  return texture;
}

function colorToRgb(color: THREE.Color, brightness: number): string {
  const r = Math.round(clamp(color.r * brightness * 255, 0, 255));
  const g = Math.round(clamp(color.g * brightness * 255, 0, 255));
  const b = Math.round(clamp(color.b * brightness * 255, 0, 255));

  return `rgb(${r}, ${g}, ${b})`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function hashNumber(value: string): number {
  let hash = 2_166_136_261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }

  return (hash >>> 0) / 0xffff_ffff;
}
