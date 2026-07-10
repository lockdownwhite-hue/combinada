import { existsSync, readdirSync, rmSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const distAssetsRoot = resolve("dist", "assets", "combinada");
const pruneTargets = [
  "raw-lotes-1-7",
  "source-sheets",
  "reference-only",
  "rejected",
  join("processed", "_candidate_crops")
] as const;

let removedBytes = 0;

for (const relativeTarget of pruneTargets) {
  const target = resolve(distAssetsRoot, relativeTarget);
  if (!target.startsWith(distAssetsRoot)) {
    throw new Error(`Refusing to prune outside dist assets: ${target}`);
  }
  if (!existsSync(target)) {
    continue;
  }

  removedBytes += sizeOf(target);
  rmSync(target, { recursive: true, force: true });
  console.log(`pruned ${target}`);
}

console.log(`dist asset prune removed ${formatBytes(removedBytes)}`);

function sizeOf(path: string): number {
  const stat = statSync(path);
  if (stat.isFile()) {
    return stat.size;
  }

  let total = 0;
  for (const entry of readdirSync(path)) {
    total += sizeOf(join(path, entry));
  }
  return total;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KiB`;
  }
  return `${(bytes / 1024 / 1024).toFixed(1)} MiB`;
}
