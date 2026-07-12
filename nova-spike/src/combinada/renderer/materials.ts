import * as THREE from 'three';

export interface CabinetMaterials {
  readonly body: THREE.MeshStandardMaterial;
  readonly bodyInset: THREE.MeshStandardMaterial;
  readonly steel: THREE.MeshStandardMaterial;
  readonly brass: THREE.MeshStandardMaterial;
  readonly brassDark: THREE.MeshStandardMaterial;
  readonly cream: THREE.MeshStandardMaterial;
  readonly creamDark: THREE.MeshStandardMaterial;
  readonly paper: THREE.MeshStandardMaterial;
  readonly rubber: THREE.MeshStandardMaterial;
  readonly glass: THREE.MeshPhysicalMaterial;
  readonly pitch: THREE.MeshStandardMaterial;
  readonly stadiumWhite: THREE.MeshStandardMaterial;
  readonly green: THREE.MeshStandardMaterial;
  readonly red: THREE.MeshStandardMaterial;
  readonly purple: THREE.MeshStandardMaterial;
  readonly cursed: THREE.MeshStandardMaterial;
  readonly signalOff: THREE.MeshStandardMaterial;
  readonly signalTokens: THREE.MeshStandardMaterial;
  readonly charmCommon: THREE.MeshStandardMaterial;
  readonly charmUncommon: THREE.MeshStandardMaterial;
  readonly charmRare: THREE.MeshStandardMaterial;
}

function proceduralTexture(kind: 'metal' | 'plastic' | 'paper' | 'pitch'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const context = canvas.getContext('2d')!;
  const base = kind === 'metal' ? '#39433f' : kind === 'plastic' ? '#cbd3d7' : kind === 'paper' ? '#e9e4d2' : '#286b46';
  context.fillStyle = base;
  context.fillRect(0, 0, 64, 64);
  for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) {
    const value = (x * 13 + y * 7 + (x ^ y)) % 11;
    if (value > 7) {
      context.fillStyle = kind === 'paper' ? 'rgba(55,47,37,.08)' : kind === 'pitch' ? 'rgba(145,240,172,.055)' : 'rgba(255,255,255,.035)';
      context.fillRect(x, y, 1, 1);
    } else if (value === 0) {
      context.fillStyle = 'rgba(0,0,0,.07)';
      context.fillRect(x, y, 1, 1);
    }
  }
  if (kind === 'metal') {
    context.strokeStyle = 'rgba(140,175,205,.1)';
    for (let y = 4; y < 64; y += 13) { context.beginPath(); context.moveTo(0, y); context.lineTo(64, y); context.stroke(); }
  }
  if (kind === 'paper') {
    context.strokeStyle = 'rgba(45,45,38,.08)';
    for (let y = 3; y < 64; y += 4) { context.beginPath(); context.moveTo(0, y); context.lineTo(64, y); context.stroke(); }
  }
  if (kind === 'pitch') {
    context.fillStyle = 'rgba(255,255,255,.035)';
    for (let x = 0; x < 64; x += 16) context.fillRect(x, 0, 8, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(kind === 'metal' ? 5 : 2, kind === 'metal' ? 4 : 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapNearestFilter;
  texture.anisotropy = 1;
  return texture;
}

function artTexture(file: string, fallback: THREE.Texture, repeat: readonly [number, number]): THREE.Texture {
  const texture = new THREE.TextureLoader().load(`/assets/combinada/textures/${file}.png`, undefined, undefined, () => undefined);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestMipmapNearestFilter;
  texture.anisotropy = 1;
  texture.userData.fallback = fallback;
  return texture;
}

export function createCabinetMaterials(): CabinetMaterials {
  const fallbackMetal = proceduralTexture('metal');
  const fallbackPlastic = proceduralTexture('plastic');
  const fallbackPaper = proceduralTexture('paper');
  const fallbackPitch = proceduralTexture('pitch');
  const metalMap = artTexture('chipped-metal', fallbackMetal, [5, 4]);
  const plasticMap = artTexture('cream-plastic', fallbackPlastic, [3, 3]);
  const paperMap = artTexture('thermal-paper', fallbackPaper, [2, 3]);
  const pitchMap = artTexture('pitch', fallbackPitch, [4, 3]);
  const steelMap = artTexture('oxidized-steel', fallbackMetal, [4, 4]);
  const concreteMap = artTexture('concrete', fallbackMetal, [5, 3]);
  const rubberMap = artTexture('rubber', fallbackMetal, [2, 2]);
  const glassMap = artTexture('dusty-glass', fallbackPlastic, [2, 2]);
  return {
    body: new THREE.MeshStandardMaterial({ color: 0xcbd4d0, map: metalMap, roughness: .76, metalness: .48, flatShading: true }),
    bodyInset: new THREE.MeshStandardMaterial({ color: 0xaab4ae, map: concreteMap, roughness: .94, metalness: .1, flatShading: true }),
    steel: new THREE.MeshStandardMaterial({ color: 0xbfc7c2, map: steelMap, roughness: .56, metalness: .74, flatShading: true }),
    brass: new THREE.MeshStandardMaterial({ color: 0xc89b3c, roughness: .42, metalness: .78, flatShading: true }),
    brassDark: new THREE.MeshStandardMaterial({ color: 0x53615b, map: metalMap, roughness: .62, metalness: .68, flatShading: true }),
    cream: new THREE.MeshStandardMaterial({ color: 0xdbe1df, map: plasticMap, roughness: .78, metalness: .02, flatShading: true }),
    creamDark: new THREE.MeshStandardMaterial({ color: 0x7c8984, map: plasticMap, roughness: .83, metalness: .04, flatShading: true }),
    paper: new THREE.MeshStandardMaterial({ color: 0xeee9d7, map: paperMap, roughness: .98, metalness: 0 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x101514, map: rubberMap, roughness: .98, metalness: .01 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x7299b2, map: glassMap, roughness: .28, metalness: .04, transmission: .08, transparent: true, opacity: .31, clearcoat: .35, depthWrite: false }),
    pitch: new THREE.MeshStandardMaterial({ color: 0x23734a, map: pitchMap, roughness: .9, metalness: 0, flatShading: true }),
    stadiumWhite: new THREE.MeshStandardMaterial({ color: 0xe7efee, emissive: 0x23353b, emissiveIntensity: .28, roughness: .58, flatShading: true }),
    green: new THREE.MeshStandardMaterial({ color: 0x9bf45c, emissive: 0x3b9b28, emissiveIntensity: 1.45, roughness: .38, flatShading: true }),
    red: new THREE.MeshStandardMaterial({ color: 0xe34b43, emissive: 0x67110e, emissiveIntensity: 1.05, roughness: .46, flatShading: true }),
    purple: new THREE.MeshStandardMaterial({ color: 0x7394a8, emissive: 0x19384a, emissiveIntensity: .36, roughness: .44, flatShading: true }),
    cursed: new THREE.MeshStandardMaterial({ color: 0x8e4ca0, emissive: 0x47154e, emissiveIntensity: 1.25, roughness: .38, flatShading: true }),
    signalOff: new THREE.MeshStandardMaterial({ color: 0x111a27, emissive: 0x02050a, emissiveIntensity: .08, roughness: .86 }),
    signalTokens: new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, emissive: 0x223526, emissiveIntensity: .32, roughness: .48, metalness: .2, flatShading: true }),
    charmCommon: new THREE.MeshStandardMaterial({ color: 0xb8c4c7, roughness: .58, metalness: .38, flatShading: true }),
    charmUncommon: new THREE.MeshStandardMaterial({ color: 0x55c889, emissive: 0x18482f, emissiveIntensity: .45, roughness: .48, flatShading: true }),
    charmRare: new THREE.MeshStandardMaterial({ color: 0xecd067, emissive: 0x6f5514, emissiveIntensity: .58, roughness: .4, metalness: .28, flatShading: true }),
  };
}

export function disposeMaterials(materials: CabinetMaterials): void {
  const textures = new Set<THREE.Texture>();
  for (const material of Object.values(materials)) {
    if (material.map) textures.add(material.map);
    material.dispose();
  }
  for (const texture of textures) texture.dispose();
}
