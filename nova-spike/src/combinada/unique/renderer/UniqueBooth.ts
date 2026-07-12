import * as THREE from 'three';

export class UniqueBooth {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(34, 16 / 9, .1, 100);
  private readonly observer: ResizeObserver;
  private readonly root: HTMLElement | null;

  constructor(host: HTMLElement) {
    this.root = host.parentElement;
    this.renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.35));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.BasicShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.scene.background = new THREE.Color(0x071016);
    this.scene.fog = new THREE.Fog(0x071016, 9, 25);
    this.camera.position.set(0, 4.7, 13.5);
    this.camera.lookAt(0, 2.2, 0);
    this.buildRoom();
    this.observer = new ResizeObserver(() => this.resize(host));
    this.observer.observe(host);
    this.resize(host);
  }

  private material(color: number, roughness = .82, metalness = .18): THREE.MeshStandardMaterial {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: true });
  }

  private box(name: string, size: [number, number, number], position: [number, number, number], color: number): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), this.material(color));
    mesh.name = name; mesh.position.set(...position); mesh.castShadow = true; mesh.receiveShadow = true; this.scene.add(mesh); return mesh;
  }

  private buildRoom(): void {
    this.box('floor', [18, .3, 11], [0, -.2, 0], 0x172126);
    this.box('rear-wall', [18, 8, .4], [0, 3.7, -3.9], 0x202a2e);
    this.box('desk', [10.8, 1.8, 3.2], [0, .85, 1.4], 0x26353a);
    this.box('desk-lip', [11.4, .25, 3.65], [0, 1.82, 1.25], 0xc7c3ad);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.45), new THREE.MeshStandardMaterial({ color: 0x1f5b36, roughness: .9, flatShading: true }));
    pitch.name = 'desk-pitch'; pitch.rotation.x = -Math.PI / 2; pitch.position.set(0, 1.96, .8); pitch.receiveShadow = true; this.scene.add(pitch);
    const pitchLineMaterial = new THREE.MeshBasicMaterial({ color: 0xd7e5d6 });
    const halfway = new THREE.Mesh(new THREE.PlaneGeometry(.045, 2.25), pitchLineMaterial); halfway.rotation.x = -Math.PI / 2; halfway.position.set(0, 1.975, .8); this.scene.add(halfway);
    const centerCircle = new THREE.Mesh(new THREE.RingGeometry(.42, .46, 20), pitchLineMaterial); centerCircle.rotation.x = -Math.PI / 2; centerCircle.position.set(0, 1.98, .8); this.scene.add(centerCircle);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.16, 1), this.material(0xe6e8df, .65, .05)); ball.name = 'match-ball'; ball.position.set(0, 2.14, .8); ball.castShadow = true; this.scene.add(ball);
    this.box('left-board', [3.8, 4.2, .35], [-6.2, 3.25, -2.3], 0x153a2b);
    this.box('right-ticket', [3.8, 4.2, .35], [6.2, 3.25, -2.3], 0x434a50);
    this.box('center-terminal', [7.2, 3.8, .5], [0, 3.3, -2.55], 0x101d22);
    this.box('printer', [3.2, 1.1, 2.2], [4, 2.15, .45], 0xd1cbb5);
    this.box('fixture-bay', [4.7, .55, .9], [0, 5.65, -2.1], 0x34454a);
    for (let index = 0; index < 9; index += 1) this.box(`lamp-${index}`, [.32, .16, .15], [-3.2 + index * .8, 1.97, .1], index % 3 === 0 ? 0x81d43a : 0xc6cfbf);
    const fluorescent = new THREE.Mesh(new THREE.BoxGeometry(6, .16, .45), new THREE.MeshBasicMaterial({ color: 0xe8f6ef }));
    fluorescent.position.set(0, 7.1, -.8); this.scene.add(fluorescent);
    const light = new THREE.DirectionalLight(0xd8fff1, 2.2); light.position.set(-3, 8, 5); light.castShadow = true; light.shadow.mapSize.set(512, 512); this.scene.add(light);
    this.scene.add(new THREE.HemisphereLight(0x7799aa, 0x172018, 1.2));
    const stadium = new THREE.Group();
    for (let index = 0; index < 18; index += 1) { const pillar = this.box(`stadium-${index}`, [.18, 1.2 + (index % 3) * .3, .2], [-8.2 + index, 5.1, -3.55], index % 2 ? 0x46636a : 0x243b42); stadium.add(pillar); }
    this.scene.add(stadium);
  }

  private resize(host: HTMLElement): void {
    const width = Math.max(1, host.clientWidth); const height = Math.max(1, host.clientHeight);
    this.renderer.setSize(width, height, false); this.camera.aspect = width / height; this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
    if (this.root) {
      this.root.style.backgroundImage = `url("${this.renderer.domElement.toDataURL('image/png')}")`;
      this.root.style.backgroundSize = '100% 100%';
      this.root.style.backgroundRepeat = 'no-repeat';
    }
  }

  dispose(): void { this.observer.disconnect(); this.scene.traverse((object) => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; materials.forEach((material) => material.dispose()); } }); this.renderer.dispose(); if (this.root) { this.root.style.removeProperty('background-image'); this.root.style.removeProperty('background-size'); this.root.style.removeProperty('background-repeat'); } }
}
