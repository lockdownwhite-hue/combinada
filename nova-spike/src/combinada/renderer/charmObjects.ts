import * as THREE from 'three';
import type { CharmId, CharmRarity } from '../core/charms';
import type { CabinetMaterials } from './materials';
import { charmPropKind } from './artCatalog';

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string): THREE.Mesh {
  const result = new THREE.Mesh(geometry, material);
  result.name = name;
  result.castShadow = true;
  return result;
}

function materialFor(rarity: CharmRarity, materials: CabinetMaterials): THREE.Material {
  return rarity === 'Cursed' ? materials.cursed : rarity === 'Rare' ? materials.charmRare : rarity === 'Uncommon' ? materials.charmUncommon : materials.charmCommon;
}

function addCoin(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const coin = mesh(new THREE.CylinderGeometry(.31, .31, .1, 12), material, 'coin-body'); coin.rotation.x = Math.PI / 2;
  const mark = mesh(new THREE.TorusGeometry(.16, .025, 6, 12), materials.brass, 'coin-mark'); mark.position.z = .062;
  root.add(coin, mark);
}

function addMagnet(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const arc = mesh(new THREE.TorusGeometry(.28, .085, 6, 12, Math.PI * 1.45), material, 'magnet-arc'); arc.rotation.z = -.72;
  const left = mesh(new THREE.BoxGeometry(.15, .18, .12), materials.stadiumWhite, 'magnet-pole-left'); left.position.set(-.23, -.21, 0);
  const right = left.clone(); right.name = 'magnet-pole-right'; right.position.x = .23;
  root.add(arc, left, right);
}

function addWhistle(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const body = mesh(new THREE.CylinderGeometry(.18, .24, .32, 8), material, 'whistle-body'); body.rotation.z = Math.PI / 2;
  const mouth = mesh(new THREE.BoxGeometry(.3, .12, .14), materials.steel, 'whistle-mouth'); mouth.position.x = .28;
  const loop = mesh(new THREE.TorusGeometry(.11, .03, 6, 10), materials.steel, 'whistle-loop'); loop.position.x = -.24;
  root.add(body, mouth, loop);
}

function addPin(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const loop = mesh(new THREE.TorusGeometry(.19, .045, 6, 12, Math.PI * 1.75), material, 'pin-loop'); loop.rotation.z = -.2;
  const needle = mesh(new THREE.CylinderGeometry(.018, .018, .58, 6), materials.steel, 'pin-needle'); needle.rotation.z = -.75; needle.position.set(.12, -.22, 0);
  root.add(loop, needle);
}

function addStamp(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const base = mesh(new THREE.BoxGeometry(.48, .12, .34), materials.rubber, 'stamp-base'); base.position.y = -.22;
  const neck = mesh(new THREE.CylinderGeometry(.09, .14, .25, 8), materials.steel, 'stamp-neck'); neck.position.y = -.04;
  const handle = mesh(new THREE.SphereGeometry(.19, 8, 6), material, 'stamp-handle'); handle.scale.y = .72; handle.position.y = .18;
  root.add(base, neck, handle);
}

function addBook(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const pages = mesh(new THREE.BoxGeometry(.42, .5, .13), materials.paper, 'book-pages');
  const cover = mesh(new THREE.BoxGeometry(.47, .55, .045), material, 'book-cover'); cover.position.z = .09;
  const spine = mesh(new THREE.BoxGeometry(.07, .56, .18), materials.steel, 'book-spine'); spine.position.x = -.23;
  root.add(pages, cover, spine);
}

function addKey(root: THREE.Group, material: THREE.Material): void {
  const ring = mesh(new THREE.TorusGeometry(.17, .045, 6, 12), material, 'key-ring'); ring.position.y = .17;
  const shaft = mesh(new THREE.BoxGeometry(.08, .42, .08), material, 'key-shaft'); shaft.position.y = -.13;
  const tooth = mesh(new THREE.BoxGeometry(.2, .09, .08), material, 'key-tooth'); tooth.position.set(.07, -.34, 0);
  root.add(ring, shaft, tooth);
}

function addGlove(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const palm = mesh(new THREE.BoxGeometry(.38, .42, .16), material, 'glove-palm'); palm.rotation.z = -.12;
  for (let finger = 0; finger < 4; finger += 1) {
    const part = mesh(new THREE.BoxGeometry(.075, .26 + finger % 2 * .05, .13), material, `glove-finger-${finger}`);
    part.position.set(-.14 + finger * .095, .31 + finger % 2 * .02, 0); part.rotation.z = (finger - 1.5) * .06; root.add(part);
  }
  const cuff = mesh(new THREE.BoxGeometry(.44, .14, .2), materials.steel, 'glove-cuff'); cuff.position.y = -.27;
  root.add(palm, cuff);
}

function addBoot(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const upper = mesh(new THREE.BoxGeometry(.25, .48, .18), material, 'boot-upper'); upper.rotation.z = -.28; upper.position.set(-.08, .06, 0);
  const toe = mesh(new THREE.BoxGeometry(.48, .2, .2), material, 'boot-toe'); toe.position.set(.14, -.2, 0);
  const sole = mesh(new THREE.BoxGeometry(.57, .07, .23), materials.rubber, 'boot-sole'); sole.position.set(.1, -.32, 0);
  root.add(upper, toe, sole);
}

function addBall(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const ball = mesh(new THREE.IcosahedronGeometry(.3, 1), materials.stadiumWhite, 'football');
  for (let index = 0; index < 5; index += 1) {
    const stud = mesh(new THREE.CircleGeometry(.045, 5), material, `football-panel-${index}`);
    const angle = index * Math.PI * 2 / 5; stud.position.set(Math.cos(angle) * .24, Math.sin(angle) * .24, .18); root.add(stud);
  }
  root.add(ball);
}

function addCard(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const card = mesh(new THREE.BoxGeometry(.42, .56, .055), material, 'ticket-card');
  const stripe = mesh(new THREE.BoxGeometry(.32, .055, .02), materials.stadiumWhite, 'ticket-stripe'); stripe.position.set(0, .12, .04);
  const second = stripe.clone(); second.position.y = -.04;
  root.add(card, stripe, second);
}

function addBinoculars(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  for (const x of [-.16, .16]) {
    const barrel = mesh(new THREE.CylinderGeometry(.14, .18, .36, 8), material, `lens-barrel-${x}`); barrel.rotation.x = Math.PI / 2; barrel.position.x = x; root.add(barrel);
    const lens = mesh(new THREE.CylinderGeometry(.11, .11, .035, 10), materials.glass, `lens-glass-${x}`); lens.rotation.x = Math.PI / 2; lens.position.set(x, 0, .2); root.add(lens);
  }
  const bridge = mesh(new THREE.BoxGeometry(.22, .11, .14), materials.steel, 'lens-bridge'); root.add(bridge);
}

function addLineBadge(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const plate = mesh(new THREE.BoxGeometry(.5, .48, .08), materials.rubber, 'line-badge-plate');
  for (let index = 0; index < 3; index += 1) { const line = mesh(new THREE.BoxGeometry(.34 - index * .045, .055, .035), material, `line-badge-${index}`); line.position.set(0, .13 - index * .14, .065); root.add(line); }
  root.add(plate);
}

function addCopySlip(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const paper = mesh(new THREE.BoxGeometry(.42, .58, .055), materials.paper, 'copy-slip-paper');
  const clip = mesh(new THREE.BoxGeometry(.24, .09, .09), material, 'copy-slip-clip'); clip.position.set(0, .27, .055);
  const duplicate = mesh(new THREE.BoxGeometry(.36, .5, .035), materials.paper, 'copy-slip-duplicate'); duplicate.position.set(.1, -.08, -.055); duplicate.rotation.z = -.12;
  root.add(duplicate, paper, clip);
}

function addPrinter(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const body = mesh(new THREE.BoxGeometry(.54, .34, .3), material, 'double-printer-body');
  const mouth = mesh(new THREE.BoxGeometry(.38, .06, .08), materials.rubber, 'double-printer-mouth'); mouth.position.set(0, -.08, .18);
  const paperA = mesh(new THREE.BoxGeometry(.28, .3, .025), materials.paper, 'double-printer-paper-a'); paperA.position.set(-.1, -.26, .18); paperA.rotation.z = -.08;
  const paperB = paperA.clone(); paperB.name = 'double-printer-paper-b'; paperB.position.x = .12; paperB.rotation.z = .09;
  root.add(body, mouth, paperA, paperB);
}

function addIronTicket(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  addCopySlip(root, material, materials);
  const brace = mesh(new THREE.BoxGeometry(.56, .09, .14), materials.steel, 'iron-ticket-brace'); brace.position.set(0, -.23, .08); root.add(brace);
  const rivet = mesh(new THREE.CylinderGeometry(.045, .045, .04, 6), materials.brass, 'iron-ticket-rivet'); rivet.rotation.x = Math.PI / 2; rivet.position.set(.19, -.23, .17); root.add(rivet);
}

function addRail(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  const beam = mesh(new THREE.BoxGeometry(.58, .12, .13), material, 'rail-beam');
  const footA = mesh(new THREE.BoxGeometry(.12, .34, .18), materials.steel, 'rail-foot-a'); footA.position.set(-.2, -.14, 0);
  const footB = footA.clone(); footB.name = 'rail-foot-b'; footB.position.x = .2;
  for (const x of [-.22, 0, .22]) { const rivet = mesh(new THREE.CylinderGeometry(.035, .035, .035, 6), materials.brass, `rail-rivet-${x}`); rivet.rotation.x = Math.PI / 2; rivet.position.set(x, .02, .08); root.add(rivet); }
  root.add(beam, footA, footB);
}

function addHook(root: THREE.Group, material: THREE.Material, materials: CabinetMaterials): void {
  for (const x of [-.13, .13]) { const hook = mesh(new THREE.TorusGeometry(.18, .045, 6, 10, Math.PI * 1.35), material, `calm-hook-${x}`); hook.position.x = x; hook.rotation.z = -.38; root.add(hook); }
  const bridge = mesh(new THREE.BoxGeometry(.34, .1, .1), materials.steel, 'calm-hook-bridge'); bridge.position.y = .22; root.add(bridge);
}

export function createCharmObject(id: CharmId, rarity: CharmRarity, materials: CabinetMaterials): THREE.Group {
  const root = new THREE.Group(); root.name = `charm-prop-${id.toLowerCase()}`;
  const material = materialFor(rarity, materials);
  const kind = charmPropKind(id);
  if (kind === 'magnet') addMagnet(root, material, materials);
  else if (kind === 'whistle') addWhistle(root, material, materials);
  else if (kind === 'pin') addPin(root, material, materials);
  else if (kind === 'coin') addCoin(root, material, materials);
  else if (kind === 'stamp') addStamp(root, material, materials);
  else if (kind === 'boot') addBoot(root, material, materials);
  else if (kind === 'glove') addGlove(root, material, materials);
  else if (id === 'IRON_TICKET') addIronTicket(root, material, materials);
  else if (kind === 'key') addKey(root, material);
  else if (kind === 'book') addBook(root, material, materials);
  else if (kind === 'ball') addBall(root, material, materials);
  else if (kind === 'binoculars') addBinoculars(root, material, materials);
  else if (kind === 'line-badge') addLineBadge(root, material, materials);
  else if (kind === 'ticket') addCopySlip(root, material, materials);
  else if (kind === 'printer') addPrinter(root, material, materials);
  else if (kind === 'rail') addRail(root, material, materials);
  else if (kind === 'hook') addHook(root, material, materials);
  else addCard(root, material, materials);
  root.rotation.x = -.16;
  return root;
}

export function clearCharmObject(root: THREE.Group): void {
  for (const child of [...root.children]) {
    child.traverse((object) => { if (object instanceof THREE.Mesh) object.geometry.dispose(); });
    root.remove(child);
  }
}
