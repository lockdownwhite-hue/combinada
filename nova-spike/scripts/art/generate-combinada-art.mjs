import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const output = new URL('../../public/assets/combinada/', import.meta.url);
const textures = new URL('textures/', output);
await mkdir(textures, { recursive: true });

const specs = [
  ['concrete', 128, [66, 72, 71], 'concrete'], ['chipped-metal', 128, [102, 113, 111], 'painted metal'],
  ['oxidized-steel', 128, [112, 123, 120], 'steel'], ['cream-plastic', 128, [191, 193, 181], 'plastic'],
  ['thermal-paper', 128, [224, 216, 190], 'paper'], ['rubber', 64, [24, 28, 29], 'rubber'],
  ['dusty-glass', 128, [70, 91, 94], 'glass'], ['composite', 128, [46, 52, 51], 'composite'],
  ['fluorescent-panel', 64, [205, 219, 204], 'light'], ['green-board', 128, [23, 68, 49], 'board'],
  ['faded-decals', 256, [126, 123, 103], 'decal'], ['grime-mask', 128, [78, 69, 56], 'grime'],
  ['club-plate', 128, [105, 109, 103], 'badge plate'], ['pitch', 128, [35, 104, 65], 'pitch'],
];

function pixels(name, size, base) {
  const data = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = (y * size + x) * 4;
    const hash = (x * 73 + y * 151 + name.length * 41 + ((x ^ y) * 17)) & 255;
    const contact = Math.max(0, 1 - Math.min(x, y, size - x - 1, size - y - 1) / 12);
    const chip = hash > 244 ? -42 : hash < 9 ? 22 : 0;
    const stripe = name === 'pitch' && Math.floor(x / 16) % 2 ? 8 : 0;
    const paper = name === 'thermal-paper' && y % 7 === 0 ? -7 : 0;
    const concrete = name === 'concrete' ? (hash % 11) - 5 : 0;
    const grime = Math.round(contact * (name.includes('glass') ? -10 : -18));
    data[i] = Math.max(0, Math.min(255, base[0] + chip + stripe + paper + concrete + grime));
    data[i + 1] = Math.max(0, Math.min(255, base[1] + chip + stripe + paper + concrete + grime));
    data[i + 2] = Math.max(0, Math.min(255, base[2] + chip + stripe + paper + concrete + grime));
    data[i + 3] = 255;
  }
  return data;
}

const assets = [];
for (const [name, size, base, family] of specs) {
  const file = `textures/${name}.png`;
  await sharp(pixels(name, size, base), { raw: { width: size, height: size, channels: 4 } }).png({ palette: true, colours: 32 }).toFile(fileURLToPath(new URL(file, output)));
  assets.push({ id: `texture-${name}`, file: `/assets/combinada/${file}`, type: 'texture', dimensions: [size, size], materialFamily: family, textureDependencies: [], sourceScript: 'scripts/art/generate-combinada-art.mjs', usage: `${family} shared low-resolution surface`, status: 'production' });
}

const geometry = [
  ['booth-shell','concrete'],['broadcast-console','painted metal'],['fluorescent-worklight','light'],['stadium-aperture','concrete'],['conduit-kit','steel'],['cable-kit','rubber'],['ticket-debris','paper'],['fixture-posters','decal'],
  ['market-values-board','board'],['parlay-lines-board','board'],['fixture-plate','badge plate'],['prediction-module','painted metal'],['ticket-printer','painted metal'],['ticket-scanner','rubber'],['kickoff-control','painted metal'],['reserve-terminal','painted metal'],['target-machine','painted metal'],['bookie-phone','plastic'],['five-bay-shop','painted metal'],['charm-rack','steel'],['fusion-press','steel'],['event-terminal','dusty glass'],['call-history-strip','paper'],
];
for (const [id, family] of geometry) {
  const dependency = specs.find(([name,, , itemFamily]) => itemFamily === family)?.[0] ?? 'chipped-metal';
  assets.push({ id, file: 'src/combinada/renderer/cabinetModel.ts', type: 'procedural-geometry', scale: [1,1,1], materialFamily: family, textureDependencies: [`texture-${dependency}`], sourceScript: 'src/combinada/renderer/cabinetModel.ts', usage: id.replaceAll('-', ' '), status: 'production' });
}

await writeFile(new URL('art-manifest.json', output), JSON.stringify({ version: 1, generatedAt: '2026-07-11', assets }, null, 2));
console.log(`Generated ${specs.length} textures and ${geometry.length} geometry manifest entries.`);
