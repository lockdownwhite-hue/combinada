import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const sourceDir = path.join(root, 'src-tauri', 'icon-source');
const svg = await readFile(path.join(sourceDir, 'combinada-icon.svg'));
await mkdir(sourceDir, { recursive: true });
await sharp(svg, { density: 240 })
  .resize(1024, 1024, { fit: 'contain' })
  .png({ compressionLevel: 9, palette: true, quality: 100 })
  .toFile(path.join(sourceDir, 'combinada-icon.png'));
