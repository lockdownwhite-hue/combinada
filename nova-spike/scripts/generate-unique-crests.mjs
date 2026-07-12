import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { deflateSync } from 'node:zlib';

const SIZE = 256;
const OUTPUT = resolve('public/assets/unique/crests');
const clubs = [
  ['greyport-rovers', '#102a46', '#2fa7a2', 'shield', 'anchor'],
  ['ironvale-athletic', '#25282b', '#e87525', 'notched', 'furnace'],
  ['red-quarry-fc', '#b62d2d', '#17191b', 'hex', 'hammer'],
  ['saint-bruma', '#ede7d5', '#6e2637', 'bell', 'bell'],
  ['cobalt-city', '#1648a5', '#d6b13f', 'star', 'star'],
  ['lantern-united', '#d79222', '#183a2a', 'lantern', 'lantern'],
  ['northline-04', '#29b7d2', '#111416', 'rail', 'rail'],
  ['marrowgate-town', '#742b42', '#eadfbd', 'gate', 'gate'],
  ['ash-coast-fc', '#767b7d', '#a82938', 'gull', 'gull'],
  ['blackwater-rovers', '#111315', '#35b7b2', 'round', 'wave'],
  ['crown-borough', '#5c347d', '#d5ae3d', 'crown', 'crown'],
  ['dock-nine-athletic', '#a54d2f', '#e9dfc4', 'dock', 'crane'],
];

const hex = (value) => {
  const clean = value.slice(1);
  return [Number.parseInt(clean.slice(0, 2), 16), Number.parseInt(clean.slice(2, 4), 16), Number.parseInt(clean.slice(4, 6), 16), 255];
};

const crcTable = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  return value >>> 0;
});
const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
};
const chunk = (name, data = Buffer.alloc(0)) => {
  const type = Buffer.from(name);
  const length = Buffer.alloc(4); length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4); checksum.writeUInt32BE(crc32(Buffer.concat([type, data])));
  return Buffer.concat([length, type, data, checksum]);
};

function raster() {
  const pixels = Buffer.alloc(SIZE * SIZE * 4);
  const set = (x, y, color) => {
    const px = Math.round(x); const py = Math.round(y);
    if (px < 0 || px >= SIZE || py < 0 || py >= SIZE) return;
    const offset = (py * SIZE + px) * 4;
    pixels[offset] = color[0]; pixels[offset + 1] = color[1]; pixels[offset + 2] = color[2]; pixels[offset + 3] = color[3];
  };
  const polygon = (points, color) => {
    const minY = Math.max(0, Math.floor(Math.min(...points.map((point) => point[1]))));
    const maxY = Math.min(SIZE - 1, Math.ceil(Math.max(...points.map((point) => point[1]))));
    for (let y = minY; y <= maxY; y += 1) {
      const crossings = [];
      for (let index = 0; index < points.length; index += 1) {
        const [x1, y1] = points[index]; const [x2, y2] = points[(index + 1) % points.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) crossings.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1));
      }
      crossings.sort((a, b) => a - b);
      for (let index = 0; index < crossings.length; index += 2) for (let x = Math.ceil(crossings[index]); x <= Math.floor(crossings[index + 1]); x += 1) set(x, y, color);
    }
  };
  const circle = (cx, cy, radius, color) => {
    for (let y = Math.floor(cy - radius); y <= Math.ceil(cy + radius); y += 1) for (let x = Math.floor(cx - radius); x <= Math.ceil(cx + radius); x += 1) if ((x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2) set(x, y, color);
  };
  const rect = (x, y, width, height, color) => {
    for (let py = y; py < y + height; py += 1) for (let px = x; px < x + width; px += 1) set(px, py, color);
  };
  const line = (x1, y1, x2, y2, width, color) => {
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let step = 0; step <= steps; step += 1) circle(x1 + (x2 - x1) * step / steps, y1 + (y2 - y1) * step / steps, width / 2, color);
  };
  return { pixels, set, polygon, circle, rect, line };
}

function starPoints(cx, cy, outer, inner, count = 8) {
  return Array.from({ length: count * 2 }, (_, index) => {
    const angle = -Math.PI / 2 + index * Math.PI / count;
    const radius = index % 2 ? inner : outer;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  });
}

function silhouette(kind) {
  const shapes = {
    shield: [[48, 44], [208, 44], [202, 154], [170, 208], [128, 230], [86, 208], [54, 154]],
    notched: [[42, 58], [82, 58], [94, 40], [162, 40], [174, 58], [214, 58], [200, 178], [128, 226], [56, 178]],
    hex: [[68, 34], [188, 34], [222, 96], [188, 202], [128, 230], [68, 202], [34, 96]],
    bell: [[128, 30], [190, 58], [210, 158], [174, 214], [128, 232], [82, 214], [46, 158], [66, 58]],
    lantern: [[94, 30], [162, 30], [190, 66], [190, 196], [164, 226], [92, 226], [66, 196], [66, 66]],
    rail: [[52, 44], [176, 44], [212, 82], [204, 204], [80, 226], [42, 184]],
    gate: [[42, 54], [214, 54], [214, 212], [166, 228], [90, 228], [42, 212]],
    gull: [[38, 82], [86, 42], [128, 70], [170, 42], [218, 82], [194, 208], [128, 232], [62, 208]],
    crown: [[38, 62], [82, 90], [104, 40], [128, 88], [156, 36], [176, 90], [218, 62], [194, 210], [128, 232], [62, 210]],
    dock: [[58, 34], [198, 34], [222, 90], [204, 216], [128, 232], [52, 216], [34, 90]],
  };
  return shapes[kind] ?? shapes.shield;
}

function render([id, primaryHex, accentHex, shape, motif]) {
  const r = raster(); const primary = hex(primaryHex); const accent = hex(accentHex); const ink = hex('#eef0df'); const dark = hex('#101719');
  if (shape === 'round') {
    r.circle(128, 128, 102, accent); r.circle(128, 128, 88, primary); r.circle(128, 128, 72, dark);
  } else if (shape === 'star') {
    r.polygon(starPoints(128, 130, 108, 84), accent); r.polygon(starPoints(128, 130, 91, 68), primary);
  } else {
    r.polygon(silhouette(shape), accent);
    const inner = silhouette(shape).map(([x, y]) => [128 + (x - 128) * .83, 132 + (y - 132) * .83]);
    r.polygon(inner, primary);
  }

  if (motif === 'anchor') {
    r.circle(128, 78, 16, ink); r.circle(128, 78, 8, primary); r.line(128, 94, 128, 178, 12, ink); r.line(82, 158, 128, 194, 10, ink); r.line(174, 158, 128, 194, 10, ink); r.line(82, 158, 82, 142, 9, ink); r.line(174, 158, 174, 142, 9, ink);
  } else if (motif === 'furnace') {
    r.rect(78, 86, 100, 100, dark); r.rect(88, 96, 80, 14, ink); r.polygon([[128, 122], [154, 164], [134, 190], [118, 164], [102, 178], [98, 150]], accent);
  } else if (motif === 'hammer') {
    r.line(96, 178, 146, 88, 15, ink); r.polygon([[112, 72], [174, 104], [162, 128], [100, 96]], dark); r.polygon([[118, 76], [168, 102], [160, 116], [110, 90]], ink);
  } else if (motif === 'bell') {
    r.polygon([[128, 74], [164, 94], [174, 164], [188, 184], [68, 184], [82, 164], [92, 94]], accent); r.circle(128, 188, 11, accent); r.rect(116, 64, 24, 14, accent);
  } else if (motif === 'star') {
    r.polygon(starPoints(128, 130, 60, 24), ink);
  } else if (motif === 'lantern') {
    r.polygon([[128, 58], [174, 92], [82, 92]], dark); r.rect(84, 92, 88, 96, dark); r.rect(98, 104, 60, 70, ink); r.line(112, 104, 112, 174, 8, accent); r.line(144, 104, 144, 174, 8, accent); r.line(104, 188, 152, 188, 12, ink);
  } else if (motif === 'rail') {
    r.line(84, 190, 142, 70, 11, ink); r.line(116, 202, 174, 82, 11, ink); for (let i = 0; i < 5; i += 1) r.line(82 + i * 13, 170 - i * 24, 124 + i * 13, 184 - i * 24, 8, accent);
  } else if (motif === 'gate') {
    r.rect(72, 96, 112, 98, ink); r.circle(128, 122, 40, dark); r.rect(88, 122, 80, 78, dark); r.rect(66, 82, 28, 118, ink); r.rect(162, 82, 28, 118, ink);
  } else if (motif === 'gull') {
    r.line(62, 116, 108, 94, 12, ink); r.line(108, 94, 128, 118, 12, ink); r.line(128, 118, 150, 94, 12, ink); r.line(150, 94, 196, 116, 12, ink); r.polygon([[128, 122], [156, 184], [128, 166], [100, 184]], accent);
  } else if (motif === 'wave') {
    for (let row = 0; row < 3; row += 1) for (let section = 0; section < 3; section += 1) r.line(62 + section * 44, 104 + row * 34 + (section % 2) * 12, 106 + section * 44, 116 + row * 34 - (section % 2) * 12, 10, accent);
  } else if (motif === 'crown') {
    r.polygon([[66, 96], [98, 124], [128, 78], [158, 124], [192, 92], [176, 174], [80, 174]], accent); r.rect(80, 178, 96, 18, ink); r.circle(66, 92, 8, ink); r.circle(128, 74, 8, ink); r.circle(194, 88, 8, ink);
  } else if (motif === 'crane') {
    r.line(92, 190, 92, 72, 12, ink); r.line(92, 78, 180, 78, 12, ink); r.line(92, 92, 150, 156, 9, ink); r.line(174, 78, 174, 146, 7, ink); r.line(174, 146, 158, 158, 7, ink); r.rect(64, 188, 104, 16, accent);
  }

  const raw = Buffer.alloc((SIZE * 4 + 1) * SIZE);
  for (let y = 0; y < SIZE; y += 1) {
    const row = y * (SIZE * 4 + 1); raw[row] = 0;
    r.pixels.copy(raw, row + 1, y * SIZE * 4, (y + 1) * SIZE * 4);
  }
  const header = Buffer.alloc(13); header.writeUInt32BE(SIZE, 0); header.writeUInt32BE(SIZE, 4); header[8] = 8; header[9] = 6;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND')]);
  const path = resolve(OUTPUT, `${id}.png`); mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, png);
  return { id, path: `/assets/unique/crests/${id}.png`, width: SIZE, height: SIZE, motif };
}

mkdirSync(OUTPUT, { recursive: true });
const manifest = clubs.map(render);
writeFileSync(resolve(OUTPUT, 'manifest.json'), `${JSON.stringify({ version: 1, generatedBy: 'scripts/generate-unique-crests.mjs', crests: manifest }, null, 2)}\n`);
console.log(`Generated ${manifest.length} deterministic fictional crests.`);
