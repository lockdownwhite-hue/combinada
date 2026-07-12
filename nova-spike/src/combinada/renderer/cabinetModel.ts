import * as THREE from 'three';
import type { CabinetMaterials } from './materials';

export interface CabinetModel {
  readonly root: THREE.Group;
  readonly predictionModules: readonly THREE.Group[];
  readonly moduleSignals: readonly THREE.InstancedMesh[];
  readonly moduleIndicators: readonly THREE.Mesh[];
  readonly kickoffButton: THREE.Group;
  readonly kickoffCap: THREE.Mesh;
  readonly kickoffHitTargets: readonly THREE.Object3D[];
  readonly scannerBeam: THREE.Mesh;
  readonly paper: THREE.Mesh;
  readonly paperRoll: THREE.Mesh;
  readonly cutter: THREE.Mesh;
  readonly drawer: THREE.Group;
  readonly drawerObjects: readonly THREE.Group[];
  readonly pitchScreen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  readonly pitchBall: THREE.Mesh;
  readonly pitchPlayers: readonly THREE.Mesh[];
  readonly pitchReferee: THREE.Mesh;
  readonly pitchGoals: readonly [THREE.Group, THREE.Group];
  readonly sockets: readonly THREE.Mesh[];
  readonly rackProps: readonly THREE.Group[];
  readonly rackRail: THREE.Group;
  readonly bankButton: THREE.Mesh;
  readonly holdButton: THREE.Mesh;
  readonly shutters: readonly [THREE.Mesh, THREE.Mesh];
  readonly fixturePlates: readonly [THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>, THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>];
  readonly teamLightBars: readonly [THREE.Mesh, THREE.Mesh];
  readonly phone: THREE.Group;
  readonly phoneLight: THREE.Mesh;
  readonly marketBoard: THREE.Group;
  readonly parlayBoard: THREE.Group;
  readonly marketBoardScreen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly parlayBoardScreen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly marketBoardCanvas: HTMLCanvasElement;
  readonly parlayBoardCanvas: HTMLCanvasElement;
  readonly reserveScreen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  readonly reserve: THREE.Group;
  readonly reserveCanvas: HTMLCanvasElement;
  readonly reserveLamps: readonly THREE.Mesh[];
  readonly fusionPress: THREE.Group;
  readonly fusionRollers: readonly [THREE.Mesh, THREE.Mesh];
  readonly charmSignalPath: THREE.Group;
  readonly marketRowLamps: readonly THREE.Mesh[];
  readonly parlayLineLamps: readonly THREE.Mesh[];
  readonly highlightObjects: readonly THREE.Object3D[];
  readonly targetDisplay: THREE.Group;
  readonly fixturePlateHousing: THREE.Mesh;
}

function box(width: number, height: number, depth: number, material: THREE.Material, name: string, bevel = 0): THREE.Mesh {
  let geometry: THREE.BufferGeometry;
  if (bevel > 0) {
    const shape = new THREE.Shape(); const w = width / 2; const h = height / 2;
    shape.moveTo(-w + bevel, -h); shape.lineTo(w - bevel, -h); shape.lineTo(w, -h + bevel); shape.lineTo(w, h - bevel); shape.lineTo(w - bevel, h); shape.lineTo(-w + bevel, h); shape.lineTo(-w, h - bevel); shape.lineTo(-w, -h + bevel); shape.closePath();
    geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }); geometry.translate(0, 0, -depth / 2);
  } else geometry = new THREE.BoxGeometry(width, height, depth);
  const result = new THREE.Mesh(geometry, material); result.name = name; result.receiveShadow = true; return result;
}

function cylinder(radius: number, length: number, material: THREE.Material, name: string, segments = 10): THREE.Mesh {
  const result = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, segments), material); result.name = name; result.receiveShadow = true; return result;
}

function labelTexture(text: string, foreground = '#e9eee8', background = '#111917', accent = '#85db6d'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 64;
  const context = canvas.getContext('2d')!; context.imageSmoothingEnabled = false;
  context.fillStyle = background; context.fillRect(0, 0, 256, 64);
  context.fillStyle = accent; context.fillRect(0, 0, 7, 64); context.fillRect(0, 58, 256, 6);
  context.fillStyle = foreground; context.font = '700 26px ui-monospace, monospace'; context.textAlign = 'center'; context.textBaseline = 'middle'; context.fillText(text, 132, 29, 224);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.magFilter = THREE.NearestFilter; texture.minFilter = THREE.NearestFilter; return texture;
}

function labelPlate(text: string, width: number, height: number, name: string, accent = '#85db6d'): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> {
  const result = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: labelTexture(text, '#e9eee8', '#101716', accent) }));
  result.name = name; return result;
}

function makePredictionModule(x: number, materials: CabinetMaterials, index: number): { root: THREE.Group; signals: THREE.InstancedMesh; indicator: THREE.Mesh } {
  const root = new THREE.Group(); root.name = `prediction-module-${index}`; root.position.set(x, -1.25, .84);
  const back = box(3.35, 2.08, .38, materials.bodyInset, `prediction-module-${index}-body`, .16); root.add(back);
  const hood = box(3.15, .28, .52, materials.brassDark, `prediction-module-${index}-hood`, .08); hood.position.set(0, .84, .22); root.add(hood);
  const label = labelPlate(['RESULT', 'GOALS', 'CARDS'][index]!, 1.7, .34, `prediction-module-${index}-label`, index === 0 ? '#9eea79' : index === 1 ? '#f0d577' : '#f19e64'); label.position.set(-.55, .86, .52); root.add(label);
  for (let row = 0; row < 3; row += 1) {
    const key = box(2.92, .43, .12, materials.body, `prediction-module-${index}-key-${row}`, .04); key.position.set(0, .39 - row * .55, .28); root.add(key);
    const hinge = cylinder(.055, .14, materials.steel, `prediction-module-${index}-hinge-${row}`, 6); hinge.rotation.x = Math.PI / 2; hinge.position.set(-1.3, .39 - row * .55, .38); root.add(hinge);
  }
  const indicator = box(.58, .18, .08, materials.green, `prediction-module-${index}-live-strip`, .03); indicator.position.set(1.12, .85, .5); root.add(indicator);
  const geometry = new THREE.CylinderGeometry(.075, .075, .045, 8);
  const signals = new THREE.InstancedMesh(geometry, materials.signalTokens, 6); signals.name = `prediction-module-${index}-token-lamps`; signals.rotation.x = Math.PI / 2;
  const matrix = new THREE.Matrix4(); const off = new THREE.Color(0x111a27);
  for (let token = 0; token < 6; token += 1) { matrix.makeTranslation(x - .55 + token * .22, -.42, 1.18); signals.setMatrixAt(token, matrix); signals.setColorAt(token, off); }
  return { root, signals, indicator };
}

function createStadium(root: THREE.Group, materials: CabinetMaterials): void {
  const stand = box(11.4, 1.35, 1.05, materials.bodyInset, 'stadium-stand', .18); stand.position.set(0, 3.05, -.1); stand.rotation.x = -.18; root.add(stand);
  const crowdGeometry = new THREE.BoxGeometry(.13, .18, .12); const crowd = new THREE.InstancedMesh(crowdGeometry, materials.creamDark, 48); crowd.name = 'stadium-crowd-silhouette';
  const matrix = new THREE.Matrix4();
  for (let index = 0; index < 48; index += 1) { const row = Math.floor(index / 16); const x = -5.15 + index % 16 * .69; const y = 2.72 + row * .29 + (index % 3) * .025; matrix.makeTranslation(x, y, .55 + row * .1); crowd.setMatrixAt(index, matrix); }
  root.add(crowd);
  const lampGeometry = new THREE.BoxGeometry(.18, .09, .05); const lamps = new THREE.InstancedMesh(lampGeometry, materials.stadiumWhite, 18); lamps.name = 'stadium-floodlights';
  for (let index = 0; index < 18; index += 1) { matrix.makeTranslation(-5.15 + index * .605, 3.72, .72); lamps.setMatrixAt(index, matrix); } root.add(lamps);
  for (const x of [-5.35, 5.35]) { const mast = box(.16, 2.2, .16, materials.steel, `floodlight-mast-${x}`); mast.position.set(x, 2.93, .15); root.add(mast); }
}

function createPitch(root: THREE.Group, materials: CabinetMaterials): { screen: CabinetModel['pitchScreen']; ball: THREE.Mesh; players: THREE.Mesh[]; referee: THREE.Mesh; goals: [THREE.Group, THREE.Group]; lightBars: CabinetModel['teamLightBars'] } {
  const bezel = box(7.5, 3.25, .5, materials.bodyInset, 'broadcast-screen-bezel', .24); bezel.position.set(-.5, 1.28, .72); root.add(bezel);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(6.92, 2.7), materials.pitch.clone()); screen.name = 'broadcast-pitch-screen'; screen.position.set(-.5, 1.28, 1.06); root.add(screen);
  const lineMaterial = materials.stadiumWhite;
  const top = box(6.45, .035, .02, lineMaterial, 'pitch-line-top'); top.position.set(-.5, 2.46, 1.09);
  const bottom = top.clone(); bottom.name = 'pitch-line-bottom'; bottom.position.y = .1;
  const left = box(.035, 2.38, .02, lineMaterial, 'pitch-line-left'); left.position.set(-3.72, 1.28, 1.09);
  const right = left.clone(); right.name = 'pitch-line-right'; right.position.x = 2.72;
  const center = box(.035, 2.38, .02, lineMaterial, 'pitch-center-line'); center.position.set(-.5, 1.28, 1.09);
  const circle = new THREE.Mesh(new THREE.TorusGeometry(.43, .025, 5, 14), lineMaterial); circle.name = 'pitch-center-circle'; circle.position.set(-.5, 1.28, 1.11);
  root.add(top, bottom, left, right, center, circle);
  const players: THREE.Mesh[] = [];
  const homePlayerMaterial = materials.green.clone(); const awayPlayerMaterial = materials.stadiumWhite.clone();
  for (let index = 0; index < 10; index += 1) { const player = cylinder(.075, .16, index < 5 ? homePlayerMaterial : awayPlayerMaterial, `pitch-player-${index}`, 6); player.rotation.x = Math.PI / 2; player.position.set(-2.9 + index % 5 * 1.35, .6 + Math.floor(index / 5) * 1.3, 1.18); players.push(player); root.add(player); }
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(.085, 0), materials.stadiumWhite); ball.name = 'pitch-ball'; ball.position.set(-.5, 1.28, 1.2); root.add(ball);
  const refereeMaterial = materials.brass.clone(); refereeMaterial.color.setHex(0xf2d23f); refereeMaterial.emissive.setHex(0x5b4706); refereeMaterial.emissiveIntensity = .35;
  const referee = cylinder(.085, .18, refereeMaterial, 'pitch-referee', 6); referee.rotation.x = Math.PI / 2; referee.position.set(-.35, 1.05, 1.18); root.add(referee);
  const makeGoal = (x: number, name: string): THREE.Group => {
    const goal = new THREE.Group(); goal.name = name; goal.position.set(x, 1.28, 1.14);
    const upper = box(.08, .72, .06, materials.stadiumWhite, `${name}-crossbar`); upper.rotation.z = Math.PI / 2;
    const top = box(.08, .55, .06, materials.stadiumWhite, `${name}-post-top`); top.position.y = .36;
    const bottomPost = top.clone(); bottomPost.name = `${name}-post-bottom`; bottomPost.position.y = -.36;
    goal.add(upper, top, bottomPost); root.add(goal); return goal;
  };
  const goals: [THREE.Group, THREE.Group] = [makeGoal(-3.72, 'home-goal'), makeGoal(2.72, 'away-goal')];
  const homeBar = box(3.12, .13, .08, materials.green.clone(), 'home-club-light'); homeBar.position.set(-2.12, 2.72, 1.1);
  const awayBar = box(3.12, .13, .08, materials.stadiumWhite.clone(), 'away-club-light'); awayBar.position.set(1.12, 2.72, 1.1); root.add(homeBar, awayBar);
  return { screen, ball, players, referee, goals, lightBars: [homeBar, awayBar] };
}

function makeBoardTexture(title: string, rows: readonly string[], accent: string): { texture: THREE.CanvasTexture; canvas: HTMLCanvasElement } {
  const canvas = document.createElement('canvas'); canvas.width = 768; canvas.height = 1024;
  const context = canvas.getContext('2d')!;
  context.imageSmoothingEnabled = false;
  context.fillStyle = '#071018'; context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = accent; context.fillRect(0, 0, canvas.width, 12); context.fillRect(0, 104, canvas.width, 4);
  context.font = '900 42px ui-monospace, monospace'; context.fillStyle = '#eef6ed'; context.fillText(title, 28, 70);
  context.font = '700 22px ui-monospace, monospace';
  for (const [index, row] of rows.entries()) {
    const y = 146 + index * Math.floor(585 / rows.length);
    context.fillStyle = index % 2 ? '#0d1b26' : '#101f2b'; context.fillRect(18, y - 31, 476, 48);
    context.fillStyle = '#cbd8d4'; context.fillText(row, 34, y);
    context.fillStyle = accent; context.fillRect(450, y - 19, 18, 18);
  }
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.magFilter = THREE.LinearFilter; texture.minFilter = THREE.LinearFilter;
  return { texture, canvas };
}

function createInformationBoard(title: string, rows: readonly string[], x: number, rotationY: number, materials: CabinetMaterials, accent: string): { root: THREE.Group; screen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; canvas: HTMLCanvasElement; lamps: THREE.Mesh[] } {
  const root = new THREE.Group(); root.name = `${title.toLowerCase().replaceAll(' ', '-')}-physical-board`; root.position.set(x, .25, -.05); root.rotation.y = rotationY;
  const frame = box(6.1, 7.15, .5, materials.body, `${root.name}-frame`, .25); frame.castShadow = true; root.add(frame);
  const inset = box(5.65, 6.7, .22, materials.bodyInset, `${root.name}-inset`, .18); inset.position.z = .34; root.add(inset);
  const map = makeBoardTexture(title, rows, accent);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(5.28, 6.28), new THREE.MeshBasicMaterial({ map: map.texture, color: 0xffffff })); screen.name = `${root.name}-screen`; screen.position.z = .48; root.add(screen);
  const lamps: THREE.Mesh[] = [];
  for (let index = 0; index < rows.length; index += 1) {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .055, 8), materials.signalOff); lamp.rotation.x = Math.PI / 2; lamp.position.set(2.3, 2.08 - index * (4.8 / Math.max(1, rows.length - 1)), .54); lamp.name = `${root.name}-lamp-${index}`; lamps.push(lamp); root.add(lamp);
  }
  for (const y of [-3.2, 3.2]) { const bracket = box(6.5, .13, .18, materials.steel, `${root.name}-bracket-${y}`); bracket.position.set(0, y, .2); root.add(bracket); }
  const shade = box(6.45, .34, .78, materials.body, `${root.name}-rain-shade`, .1); shade.position.set(0, 3.48, .12); shade.rotation.x = -.18; root.add(shade);
  for (const [index, corner] of [[-2.82,-3.25],[2.82,-3.25],[-2.82,3.25],[2.82,3.25]].entries()) { const fastener = cylinder(.075, .06, materials.steel, `${root.name}-fastener-${index}`, 6); fastener.rotation.x = Math.PI / 2; fastener.position.set(corner[0]!, corner[1]!, .53); root.add(fastener); }
  return { root, screen, canvas: map.canvas, lamps };
}

function createReserveStation(materials: CabinetMaterials): { root: THREE.Group; screen: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>; canvas: HTMLCanvasElement; lamps: THREE.Mesh[] } {
  const root = new THREE.Group(); root.name = 'reserve-atm-physical'; root.position.set(-12.05, -2.55, .82); root.rotation.y = .2;
  const body = box(2.7, 3.25, .72, materials.body, 'reserve-atm-body', .22); body.castShadow = true; root.add(body);
  const inset = box(2.3, 2.12, .18, materials.bodyInset, 'reserve-atm-screen-inset', .12); inset.position.set(0, .35, .46); root.add(inset);
  const map = makeBoardTexture('RESERVE', [], '#73cfe0');
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.06, 1.84), new THREE.MeshBasicMaterial({ map: map.texture })); screen.position.set(0, .36, .58); screen.name = 'reserve-atm-screen'; root.add(screen);
  const slot = box(1.6, .16, .12, materials.rubber, 'reserve-cash-slot', .04); slot.position.set(0, -.96, .52); root.add(slot);
  const slotGuide = box(1.92, .42, .16, materials.creamDark, 'reserve-slot-guide', .07); slotGuide.position.set(0, -.96, .42); root.add(slotGuide); slot.position.z = .54;
  const interestArc = new THREE.Mesh(new THREE.TorusGeometry(.55, .055, 6, 18, Math.PI), materials.brass); interestArc.name = 'reserve-interest-meter'; interestArc.rotation.z = 0; interestArc.position.set(0, -.62, .54); root.add(interestArc);
  const lamps: THREE.Mesh[] = [];
  for (const [index, x] of [-.62, 0, .62].entries()) { const lamp = cylinder(.11, .07, materials.signalOff, `reserve-lamp-${index}`, 8); lamp.rotation.x = Math.PI / 2; lamp.position.set(x, -1.24, .52); lamps.push(lamp); root.add(lamp); }
  const keypad = new THREE.InstancedMesh(new THREE.BoxGeometry(.17, .12, .06), materials.steel, 6); const matrix = new THREE.Matrix4();
  for (let index = 0; index < 6; index += 1) { matrix.makeTranslation(-.44 + index % 3 * .44, -1.52 - Math.floor(index / 3) * .22, .5); keypad.setMatrixAt(index, matrix); } keypad.name = 'reserve-keypad'; root.add(keypad);
  return { root, screen, canvas: map.canvas, lamps };
}

function addRoomKit(root: THREE.Group, materials: CabinetMaterials): void {
  const pipeMaterial = materials.steel;
  for (const [index, x] of [-12.8, -8.3, 8.3, 12.8].entries()) {
    const pipe = cylinder(.11 + index % 2 * .035, 8.6, pipeMaterial, `booth-pipe-${index}`, 8); pipe.position.set(x, .25, -1.02); root.add(pipe);
    const joint = new THREE.Mesh(new THREE.TorusGeometry(.18, .055, 6, 10), materials.brassDark); joint.position.set(x, 2.75 - index * 1.35, -.85); root.add(joint);
  }
  const cableMaterial = materials.rubber;
  for (let index = 0; index < 3; index += 1) {
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-6.4 + index * 6.4, 4.25, -.65), new THREE.Vector3(-5.8 + index * 5.8, 3.3, -.52), new THREE.Vector3(-4.8 + index * 4.8, 2.75, -.4)]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, .04, 5, false), cableMaterial); cable.name = `booth-cable-${index}`; root.add(cable);
  }
  const ceiling = box(28.5, .42, 2.2, materials.body, 'booth-ceiling-beam', .08); ceiling.position.set(0, 4.55, -.65); root.add(ceiling);
  const fixtureGeometry = new THREE.BoxGeometry(4.1, .28, .62); const fixtures = new THREE.InstancedMesh(fixtureGeometry, materials.steel, 3); fixtures.name = 'fluorescent-fixtures';
  const tubeGeometry = new THREE.BoxGeometry(3.55, .13, .12); const tubes = new THREE.InstancedMesh(tubeGeometry, materials.stadiumWhite, 3); tubes.name = 'fluorescent-tubes';
  const fixtureMatrix = new THREE.Matrix4();
  for (const [index, x] of [-7.4, 0, 7.4].entries()) { fixtureMatrix.makeTranslation(x, 4.25, .28); fixtures.setMatrixAt(index, fixtureMatrix); fixtureMatrix.makeTranslation(x, 4.16, .62); tubes.setMatrixAt(index, fixtureMatrix); }
  root.add(fixtures, tubes);
  for (const [index, x] of [-10.5, 8.8].entries()) {
    const poster = labelPlate(index === 0 ? 'MATCHDAY 06' : 'NO CREDIT', 2.4, 1.2, `fixture-poster-${index}`, index === 0 ? '#8bbf66' : '#c96658');
    poster.position.set(x, 1.8, -.84); poster.rotation.z = index === 0 ? -.04 : .06; root.add(poster);
    const tape = box(2.55, .08, .02, materials.paper, `fixture-poster-tape-${index}`); tape.position.set(x, 2.38, -.8); tape.rotation.z = poster.rotation.z; root.add(tape);
  }
  const deskEdge = box(18.6, .66, 1.1, materials.body, 'foreground-desk-edge', .12); deskEdge.position.set(0, -4.25, 2.25); root.add(deskEdge);
  const glass = box(17.2, .08, .72, materials.glass, 'foreground-counter-glass', .02); glass.position.set(0, -3.88, 2.42); glass.rotation.x = -.08; root.add(glass);
  const debris = new THREE.InstancedMesh(new THREE.BoxGeometry(.85, .3, .025), materials.paper, 7); debris.name = 'ticket-debris';
  const debrisMatrix = new THREE.Matrix4(); const debrisPosition = new THREE.Vector3(); const debrisRotation = new THREE.Quaternion(); const debrisScale = new THREE.Vector3();
  for (let index = 0; index < 7; index += 1) {
    debrisPosition.set(-7.2 + index * 2.25, -3.8 + index % 2 * .08, 2.82 + index % 3 * .1);
    debrisRotation.setFromAxisAngle(new THREE.Vector3(0, 0, 1), -.18 + index * .07); debrisScale.set(.72 + index % 3 * .2, 1, 1);
    debrisMatrix.compose(debrisPosition, debrisRotation, debrisScale); debris.setMatrixAt(index, debrisMatrix);
  }
  root.add(debris);
}

function createPhone(materials: CabinetMaterials): { root: THREE.Group; light: THREE.Mesh } {
  const phone = new THREE.Group(); phone.name = 'bookie-call-intercom'; phone.position.set(11.8, -2.55, .92); phone.rotation.z = -.08;
  const body = box(1.05, 1.55, .42, materials.bodyInset, 'intercom-body', .16);
  const handset = new THREE.Group(); handset.name = 'intercom-handset';
  const grip = cylinder(.1, .72, materials.rubber, 'handset-grip', 8); grip.rotation.z = Math.PI / 2;
  const left = cylinder(.2, .18, materials.rubber, 'handset-left', 8); left.rotation.x = Math.PI / 2; left.position.x = -.43;
  const right = left.clone(); right.name = 'handset-right'; right.position.x = .43; handset.add(grip, left, right); handset.position.set(0, .42, .32);
  const speaker = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, .05, 12), materials.steel); speaker.rotation.x = Math.PI / 2; speaker.position.set(0, -.37, .25);
  const keypad = new THREE.InstancedMesh(new THREE.BoxGeometry(.1, .1, .045), materials.creamDark, 9); keypad.name = 'phone-keypad'; const matrix = new THREE.Matrix4();
  for (let index = 0; index < 9; index += 1) { matrix.makeTranslation(-.22 + index % 3 * .22, -.23 - Math.floor(index / 3) * .18, .28); keypad.setMatrixAt(index, matrix); }
  const cordCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(-.48,.25,.18),new THREE.Vector3(-.78,-.1,.12),new THREE.Vector3(-.48,-.72,.14),new THREE.Vector3(-.12,-.78,.18)]);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 18, .035, 5, false), materials.rubber); cord.name = 'phone-coiled-cord';
  const light = new THREE.Mesh(new THREE.CylinderGeometry(.11, .11, .07, 8), materials.red); light.rotation.x = Math.PI / 2; light.position.set(.36, -.58, .3); light.name = 'bookie-call-ring-light';
  phone.add(body, handset, speaker, keypad, cord, light); return { root: phone, light };
}

export function createCabinetModel(materials: CabinetMaterials): CabinetModel {
  const root = new THREE.Group(); root.name = 'combinada-football-console';
  const market = createInformationBoard('MARKET VALUES', ['RESULT · HOME', 'RESULT · DRAW', 'RESULT · AWAY', 'GOALS · 0–1', 'GOALS · 2–3', 'GOALS · 4+', 'CARDS · 0–3', 'CARDS · 4–5', 'CARDS · 6+'], -10.1, .18, materials, '#7ce698');
  const parlay = createInformationBoard('PARLAY LINES', ['CONTROLLED HOME', 'TENSE DRAW', 'AWAY HEIST', 'OPEN MATCH', 'CHAOS'], 10.1, -.18, materials, '#f0c859');
  root.add(market.root, parlay.root);
  const backWall = box(27.6, 9.2, .48, materials.bodyInset, 'booth-concrete-wall', .1); backWall.position.set(0, -.05, -1.15); root.add(backWall);
  addRoomKit(root, materials);
  for (const x of [-6.9, 6.9]) { const column = box(.52, 9.1, .72, materials.steel, `booth-column-${x}`, .08); column.position.set(x, 0, -.52); root.add(column); }
  const shell = box(13.2, 8.35, 1.45, materials.body, 'broadcast-console-shell', .34); shell.position.z = -.42; shell.castShadow = true; root.add(shell);
  for (const side of [-1, 1]) { const cheek = box(1.1, 7.3, 1.55, materials.steel, `console-cheek-${side}`, .22); cheek.position.set(side * 6.18, -.05, -.12); cheek.rotation.z = side * -.035; root.add(cheek); }
  const workface = box(12.45, 7.55, .32, materials.bodyInset, 'broadcast-console-workface', .22); workface.position.z = .44; root.add(workface);
  createStadium(root, materials);
  const pitch = createPitch(root, materials);
  const lowerDeck = box(11.8, 2.55, .55, materials.brassDark, 'prediction-desk', .18); lowerDeck.position.set(-.25, -1.2, .35); lowerDeck.rotation.x = -.035; root.add(lowerDeck);

  const predictionModules: THREE.Group[] = []; const moduleSignals: THREE.InstancedMesh[] = []; const moduleIndicators: THREE.Mesh[] = [];
  for (const [index, x] of [-4.15, -.55, 3.05].entries()) { const module = makePredictionModule(x, materials, index); predictionModules.push(module.root); moduleSignals.push(module.signals); moduleIndicators.push(module.indicator); root.add(module.root, module.signals); }

  const cartridgeBay = box(4.35, .78, .36, materials.body, 'match-presentation-plate', .14); cartridgeBay.position.set(-.45, 3.1, .86); root.add(cartridgeBay);
  const makeFixturePlate = (x: number): THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> => { const plate = new THREE.Mesh(new THREE.PlaneGeometry(.58, .58), new THREE.MeshBasicMaterial({ color: 0xdce4e5, transparent: true })); plate.position.set(x, 3.1, 1.08); root.add(plate); return plate; };
  const fixturePlates: CabinetModel['fixturePlates'] = [makeFixturePlate(-1.55), makeFixturePlate(.65)];
  const targetDisplay = new THREE.Group(); targetDisplay.name = 'physical-target-display'; targetDisplay.position.set(4.55, 3.08, .92);
  const targetBody = box(2.45, .82, .42, materials.body, 'target-display-body', .12);
  const targetWindow = box(1.95, .48, .08, materials.brassDark, 'target-display-window', .04); targetWindow.position.z = .27;
  const targetLamp = cylinder(.09, .06, materials.green, 'target-display-lamp', 8); targetLamp.rotation.x = Math.PI / 2; targetLamp.position.set(.88, .25, .3);
  const targetLabel = labelPlate('TARGET', 1.1, .28, 'target-display-label', '#e2ad46'); targetLabel.position.set(-.36, .27, .24); targetDisplay.add(targetBody, targetWindow, targetLamp, targetLabel); root.add(targetDisplay);

  const printer = box(3.55, 1.35, .7, materials.bodyInset, 'ticket-scanner-printer', .16); printer.position.set(4.62, -2.68, .65); root.add(printer);
  const scannerSlot = box(2.75, .18, .12, materials.rubber, 'ticket-scanner-slot', .04); scannerSlot.position.set(4.62, -2.18, 1.12); root.add(scannerSlot);
  const scannerBeam = box(2.52, .055, .045, materials.green, 'ticket-scanner-beam'); scannerBeam.position.set(4.62, -2.18, 1.2); root.add(scannerBeam);
  const paperRoll = cylinder(.28, 2.8, materials.paper, 'ticket-paper-roll', 12); paperRoll.rotation.z = Math.PI / 2; paperRoll.position.set(4.62, -2.88, .95); root.add(paperRoll);
  const cutter = box(2.78, .1, .12, materials.steel, 'ticket-cutter'); cutter.position.set(4.62, -2.07, 1.24); root.add(cutter);
  const ventGeometry = new THREE.BoxGeometry(.34, .05, .035); const vents = new THREE.InstancedMesh(ventGeometry, materials.steel, 5); vents.name = 'printer-vents'; const ventMatrix = new THREE.Matrix4();
  for (let index = 0; index < 5; index += 1) { ventMatrix.makeTranslation(3.82 + index * .39, -2.92, 1.08); vents.setMatrixAt(index, ventMatrix); } root.add(vents);
  const paper = box(2.55, 1.48, .045, materials.paper, 'scanned-ticket', .04); paper.position.set(4.62, -3.02, 1.14); paper.rotation.x = -.08; root.add(paper);

  const kickoffButton = new THREE.Group(); kickoffButton.name = 'kickoff-control'; kickoffButton.position.set(-7.45, -3.38, 1.35);
  const kickoffBase = cylinder(.63, .22, materials.steel, 'kickoff-button-base', 12); kickoffBase.rotation.x = Math.PI / 2;
  const kickoffCap = cylinder(.47, .18, materials.green, 'kickoff-button-cap', 12); kickoffCap.rotation.x = Math.PI / 2; kickoffCap.position.z = .13; kickoffButton.add(kickoffBase, kickoffCap); root.add(kickoffButton);
  const kickoffMark = new THREE.Mesh(new THREE.RingGeometry(.18, .28, 10), materials.stadiumWhite); kickoffMark.name = 'kickoff-football-mark'; kickoffMark.position.set(0, 0, .235); kickoffButton.add(kickoffMark);

  const bankButton = cylinder(.34, .16, materials.brassDark, 'physical-bank-button', 12); bankButton.rotation.x = Math.PI / 2; bankButton.position.set(-1.2, -3.18, 1.08); root.add(bankButton);
  const holdButton = cylinder(.34, .16, materials.brassDark, 'physical-hold-button', 12); holdButton.rotation.x = Math.PI / 2; holdButton.position.set(.08, -3.18, 1.08); root.add(holdButton);

  const rackRail = new THREE.Group(); rackRail.name = 'expandable-charm-shelf'; rackRail.position.set(1.55, 3.42, .72);
  const railBody = box(4.8, .58, .36, materials.brassDark, 'rack-shelf-body', .1); railBody.position.x = 2.4; rackRail.add(railBody); root.add(rackRail);
  const sockets: THREE.Mesh[] = []; const rackProps: THREE.Group[] = [];
  for (let index = 0; index < 8; index += 1) {
    const socket = new THREE.Mesh(new THREE.TorusGeometry(.21, .055, 6, 12), materials.signalOff); socket.position.set(1.9 + index * .58, 3.4, 1.02); socket.name = `charm-socket-${index + 1}`; sockets.push(socket); root.add(socket);
    const prop = new THREE.Group(); prop.name = `rack-charm-prop-${index + 1}`; prop.position.set(1.9 + index * .58, 3.55, 1.28); prop.scale.setScalar(.62); rackProps.push(prop); root.add(prop);
  }

  const drawer = new THREE.Group(); drawer.name = 'physical-charm-drawer'; drawer.position.set(0, -4.7, .18);
  const drawerBody = box(10.4, 1.72, 1.0, materials.body, 'shop-drawer-body', .18); const drawerLip = box(10.7, .24, .26, materials.steel, 'shop-drawer-lip', .06); drawerLip.position.y = .84; drawer.add(drawerBody, drawerLip);
  const shopLabel = labelPlate('CHARM STOCK', 2.5, .42, 'shop-drawer-label', '#dfbd59'); shopLabel.position.set(0, .93, .66); drawer.add(shopLabel);
  const drawerObjects: THREE.Group[] = [];
  for (let slot = 0; slot < 5; slot += 1) { const x = -4 + slot * 2; const bay = box(1.55, 1.18, .16, materials.bodyInset, `shop-bay-${slot}`, .09); bay.position.set(x, -.08, .46); drawer.add(bay); const well = cylinder(.43, .13, materials.signalOff, `charm-display-well-${slot}`, 12); well.rotation.x = Math.PI / 2; well.position.set(x, -.08, .6); drawer.add(well); const prop = new THREE.Group(); prop.name = `drawer-charm-${slot}`; prop.position.set(x, .18, .9); prop.scale.setScalar(.78); drawerObjects.push(prop); drawer.add(prop); }
  root.add(drawer);
  const fusionPress = new THREE.Group(); fusionPress.name = 'fusion-press-physical'; fusionPress.position.set(4.25, .08, .72); fusionPress.visible = false;
  const pressFrame = box(1.45, 1.18, .52, materials.steel, 'fusion-press-frame', .1);
  const fusionRollers: [THREE.Mesh, THREE.Mesh] = [cylinder(.18, .86, materials.brassDark, 'fusion-roller-a', 10), cylinder(.18, .86, materials.brassDark, 'fusion-roller-b', 10)];
  fusionRollers[0].rotation.z = Math.PI / 2; fusionRollers[1].rotation.z = Math.PI / 2; fusionRollers[0].position.y = .2; fusionRollers[1].position.y = -.22;
  const pressLamp = cylinder(.1, .06, materials.green, 'fusion-press-lamp', 8); pressLamp.rotation.x = Math.PI / 2; pressLamp.position.set(.55, .42, .32);
  fusionPress.add(pressFrame, ...fusionRollers, pressLamp); drawer.add(fusionPress);

  const charmSignalPath = new THREE.Group(); charmSignalPath.name = 'charm-source-effect-path'; charmSignalPath.visible = false;
  for (let segment = 0; segment < 6; segment += 1) { const node = box(.38, .055, .035, materials.green, `charm-path-${segment}`); node.position.set(3.1 - segment * .5, 3.12 - segment * .42, 1.55); node.rotation.z = -.7; charmSignalPath.add(node); }
  root.add(charmSignalPath);

  const shutters: [THREE.Mesh, THREE.Mesh] = [box(3.35, 2.08, .15, materials.body, 'left-decision-mask', .12), box(3.35, 2.08, .15, materials.body, 'right-decision-mask', .12)];
  shutters[0].position.set(-4.15, -1.25, 1.18); shutters[1].position.set(-.55, -1.25, 1.18); shutters.forEach((item) => { item.visible = false; root.add(item); });

  const phone = createPhone(materials); root.add(phone.root);
  const reserve = createReserveStation(materials); root.add(reserve.root);
  const boltGeometry = new THREE.CylinderGeometry(.06, .06, .05, 6); const bolts = new THREE.InstancedMesh(boltGeometry, materials.steel, 20); bolts.rotation.x = Math.PI / 2; const matrix = new THREE.Matrix4();
  for (let index = 0; index < 20; index += 1) { matrix.makeTranslation(-5.9 + index % 10 * 1.3, index < 10 ? 3.78 : -3.72, .8); bolts.setMatrixAt(index, matrix); } bolts.name = 'console-fasteners'; root.add(bolts);

  return { root, predictionModules, moduleSignals, moduleIndicators, kickoffButton, kickoffCap, kickoffHitTargets: [kickoffCap], scannerBeam, paper, paperRoll, cutter, drawer, drawerObjects, pitchScreen: pitch.screen, pitchBall: pitch.ball, pitchPlayers: pitch.players, pitchReferee: pitch.referee, pitchGoals: pitch.goals, sockets, rackProps, rackRail, bankButton, holdButton, shutters, fixturePlates, teamLightBars: pitch.lightBars, phone: phone.root, phoneLight: phone.light, marketBoard: market.root, parlayBoard: parlay.root, marketBoardScreen: market.screen, parlayBoardScreen: parlay.screen, marketBoardCanvas: market.canvas, parlayBoardCanvas: parlay.canvas, reserve: reserve.root, reserveScreen: reserve.screen, reserveCanvas: reserve.canvas, reserveLamps: reserve.lamps, fusionPress, fusionRollers, charmSignalPath, marketRowLamps: market.lamps, parlayLineLamps: parlay.lamps, highlightObjects: [pitch.ball, pitch.referee, ...pitch.players, ...pitch.goals], targetDisplay, fixturePlateHousing: cartridgeBay };
}
