import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(scriptDir, "..");
const assetRoot = join(projectRoot, "public", "assets", "combinada");
const sourceRoot = join(
  assetRoot,
  "source-sheets",
  "combinada_asset_pack_generated"
);
const processedRoot = join(assetRoot, "processed");

const processedFolders = [
  "logos",
  "badges",
  "icons",
  "cabalas",
  "ui",
  "stamps",
  "banners",
  "screens",
  "textures"
] as const;

const logoCrop = {
  label: "wide logo",
  source: "a_dark_themed_brand_asset_board_image_like_a_logo_8_batch_8.png",
  fallbackSource: "a_high_resolution_pixel_art_8_bit_style_logo_ban_1.png",
  crop: "900x230+36+126",
  destination: join("logos", "combinada-wide.png")
} as const;

async function main(): Promise<void> {
  await Promise.all(
    processedFolders.map((folder) =>
      mkdir(join(processedRoot, folder), { recursive: true })
    )
  );

  const files = await readdir(sourceRoot);
  const imageFiles = files.filter((file) =>
    file.toLowerCase().endsWith(".png")
  );

  await processLogoCrop();

  console.log("\nSource sheet inventory:");

  for (const file of imageFiles.sort()) {
    const info = await stat(join(sourceRoot, file));

    console.log(`- ${file} (${Math.round(info.size / 1024)} KB)`);
  }

  console.log(
    "\nNo automatic sprite slicing was performed. See docs/ASSET_INTEGRATION.md for the manual crop plan."
  );
}

await main();

async function processLogoCrop(): Promise<void> {
  const sourcePath = join(sourceRoot, logoCrop.source);
  const destinationPath = join(processedRoot, logoCrop.destination);
  const result = spawnSync(
    "magick",
    [sourcePath, "-crop", logoCrop.crop, "+repage", destinationPath],
    {
      stdio: "pipe"
    }
  );

  if (result.status === 0) {
    console.log(`Cropped ${logoCrop.label}: ${logoCrop.destination}`);
    return;
  }

  if (existsSync(destinationPath)) {
    console.warn(
      `ImageMagick not available; kept existing ${logoCrop.destination}.`
    );
    return;
  }

  await copyFile(join(sourceRoot, logoCrop.fallbackSource), destinationPath);
  console.warn(
    `ImageMagick not available; copied fallback ${logoCrop.destination}.`
  );
}
