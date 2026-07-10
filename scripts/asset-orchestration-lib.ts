import sharp from "sharp";

import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export type AssetCategory =
  | "logos"
  | "badges"
  | "icons"
  | "cabalas"
  | "ui"
  | "stamps"
  | "banners"
  | "screens"
  | "textures"
  | "reference";

export type AssetClassification =
  | "single asset"
  | "asset sheet"
  | "full screen"
  | "logo"
  | "texture"
  | "reference board"
  | "unusable/mockup";

export type AssetAction =
  "process_single" | "candidate_grid" | "reference_only" | "reject";

export interface AssetAnalysisRecord {
  readonly filename: string;
  readonly relativePath: string;
  readonly absolutePath: string;
  readonly sizeBytes: number;
  readonly width: number;
  readonly height: number;
  readonly hasAlpha: boolean;
  readonly transparentPixelRatio: number;
  readonly edgeTransparentRatio: number;
  readonly contentAreaRatio: number;
  readonly apparentBackground: string;
  readonly aspectRatio: number;
  readonly category: AssetCategory;
  readonly classification: AssetClassification;
  readonly recommendedUse: string;
  readonly action: AssetAction;
  readonly reason: string;
}

export interface ProcessedAssetRecord {
  readonly id: string;
  readonly sourceFilename: string;
  readonly sourceRelativePath: string;
  readonly category: AssetCategory;
  readonly classification: AssetClassification;
  readonly outputRelativePath: string | null;
  readonly outputAbsolutePath: string | null;
  readonly status:
    | "integrated"
    | "processed_not_integrated"
    | "candidate_crop"
    | "reference_only"
    | "rejected";
  readonly recommendedUse: string;
  readonly reason: string;
}

export interface CandidateCropRecord {
  readonly sourceFilename: string;
  readonly itemCount: number;
  readonly folderRelativePath: string;
  readonly previewRelativePath: string | null;
  readonly promoted: boolean;
  readonly reason: string;
}

const scriptDir = dirname(fileURLToPath(import.meta.url));

export const projectRoot = resolve(scriptDir, "..");
export const assetRoot = join(projectRoot, "public", "assets", "combinada");
export const rawRoot = join(
  assetRoot,
  "raw-lotes-1-7",
  "unpacked",
  "combinada_assets_lotes_1_7_raw"
);
export const processedRoot = join(assetRoot, "processed");
export const rejectedRoot = join(assetRoot, "rejected");
export const referenceOnlyRoot = join(assetRoot, "reference-only");
export const reportsRoot = join(projectRoot, "reports", "asset-orchestration");
export const analysisJsonPath = join(reportsRoot, "analysis.json");
export const processedJsonPath = join(reportsRoot, "processed-assets.json");
export const cropJsonPath = join(reportsRoot, "candidate-crops.json");
export const orchestrationReportPath = join(
  projectRoot,
  "docs",
  "ASSET_ORCHESTRATION_REPORT.md"
);

export const processedFolders: readonly string[] = [
  "logos",
  "badges",
  "icons",
  "cabalas",
  "ui",
  "stamps",
  "banners",
  "screens",
  "textures",
  "_candidate_crops"
];

export async function ensureAssetOrchestrationFolders(): Promise<void> {
  await Promise.all([
    mkdir(processedRoot, { recursive: true }),
    mkdir(rejectedRoot, { recursive: true }),
    mkdir(referenceOnlyRoot, { recursive: true }),
    mkdir(reportsRoot, { recursive: true }),
    ...processedFolders.map((folder) =>
      mkdir(join(processedRoot, folder), { recursive: true })
    )
  ]);
}

export async function listPngFiles(root: string): Promise<readonly string[]> {
  const files: string[] = [];

  async function visit(folder: string): Promise<void> {
    const entries = await readdir(folder, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = join(folder, entry.name);

      if (entry.isDirectory()) {
        await visit(fullPath);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".png")) {
        files.push(fullPath);
      }
    }
  }

  await visit(root);

  return files.sort((left, right) => left.localeCompare(right));
}

export async function analyzePng(
  absolutePath: string
): Promise<AssetAnalysisRecord> {
  const metadata = await sharp(absolutePath).metadata();
  const width = metadata.width ?? 0;
  const height = metadata.height ?? 0;
  const info = await stat(absolutePath);
  const alpha = await alphaProfile(absolutePath, width, height);
  const filename = basename(absolutePath);
  const relativePath = toProjectRelative(absolutePath);
  const category = categoryFromFilename(filename);
  const classification = classifyAsset(
    filename,
    width,
    height,
    alpha,
    category
  );
  const action = actionForAsset(classification, alpha, filename, category);
  const recommendedUse = recommendedUseFor(category, classification, action);

  return {
    filename,
    relativePath,
    absolutePath,
    sizeBytes: info.size,
    width,
    height,
    hasAlpha: Boolean(metadata.hasAlpha),
    transparentPixelRatio: alpha.transparentPixelRatio,
    edgeTransparentRatio: alpha.edgeTransparentRatio,
    contentAreaRatio: alpha.contentAreaRatio,
    apparentBackground: apparentBackground(alpha, Boolean(metadata.hasAlpha)),
    aspectRatio: height > 0 ? width / height : 0,
    category,
    classification,
    recommendedUse,
    action,
    reason: reasonForAsset(classification, action, alpha, filename)
  };
}

export function toProjectRelative(absolutePath: string): string {
  return normalizeSlashes(relative(projectRoot, absolutePath));
}

export function toPublicAssetPath(absolutePath: string): string {
  return normalizeSlashes(relative(assetRoot, absolutePath));
}

export function normalizeSlashes(value: string): string {
  return value.replace(/\\/g, "/");
}

export function slugify(filename: string): string {
  return basename(filename, extname(filename))
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

export async function writeJson(path: string, value: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export async function readJson<T>(path: string): Promise<T> {
  return JSON.parse(await readFile(path, "utf8")) as T;
}

export function markdownEscape(value: string): string {
  return value.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  return `${Math.round(bytes / 1024)} KB`;
}

export function categoryFolder(category: AssetCategory): string {
  if (category === "reference") {
    return "reference";
  }

  return category;
}

function categoryFromFilename(filename: string): AssetCategory {
  const name = normalizedName(filename);

  if (/(logo|logotipo)/.test(name)) {
    return "logos";
  }

  if (/(escudo|emblema|distintivo|club|clubes|matriz)/.test(name)) {
    return "badges";
  }

  if (/(icon|icono|iconos|sports-bet|apuestas-deportivas)/.test(name)) {
    return "icons";
  }

  if (
    /(cabala|mistica|mistico|supersticion|var|boleto|camisa|silbato|arbitro|objeto-de-coleccion|carta)/.test(
      name
    )
  ) {
    return "cabalas";
  }

  if (/(sello|etiqueta|cierre-final|la-casa|banner)/.test(name)) {
    return name.includes("wide") || name.includes("banner")
      ? "banners"
      : "stamps";
  }

  if (/(textura|texture)/.test(name)) {
    return "textures";
  }

  if (
    /(maquina|interface|interfaz|pantalla|panel|boton|palanca|barra|marco|hud|tarjeta-bloqueada)/.test(
      name
    )
  ) {
    return "ui";
  }

  return "reference";
}

function classifyAsset(
  filename: string,
  width: number,
  height: number,
  alpha: AlphaProfile,
  category: AssetCategory
): AssetClassification {
  const name = normalizedName(filename);
  const aspect = height > 0 ? width / height : 1;
  const looksLikeSheet =
    /(sheet|grid|matriz|coleccion|collection|conjunto|set-of|twelve|12|layout|hoja-de-recursos|disenos|folletos|guia)/.test(
      name
    );
  const looksLikeSingle =
    /(single|isolated|standalone|centered|boton|palanca|mecanismo|sello-retro|sello-vacio|logo|logotipo|wide-horizontal)/.test(
      name
    );

  if (/(guia|style|estilo|reference|board|mockup)/.test(name)) {
    return "reference board";
  }

  if (category === "textures") {
    return "texture";
  }

  if (category === "logos") {
    return "logo";
  }

  if (looksLikeSheet) {
    return "asset sheet";
  }

  if (width >= 1400 && height >= 900 && aspect > 1.15) {
    return category === "ui" ? "full screen" : "reference board";
  }

  if (looksLikeSingle && alpha.contentAreaRatio <= 0.92) {
    return "single asset";
  }

  if (alpha.transparentPixelRatio > 0.08 && alpha.contentAreaRatio <= 0.86) {
    return "single asset";
  }

  if (category === "ui" && width >= 1200 && height >= 900) {
    return "full screen";
  }

  return category === "reference" ? "reference board" : "unusable/mockup";
}

function actionForAsset(
  classification: AssetClassification,
  alpha: AlphaProfile,
  filename: string,
  category: AssetCategory
): AssetAction {
  const name = normalizedName(filename);
  const cleanTransparency =
    alpha.transparentPixelRatio > 0.02 || alpha.edgeTransparentRatio > 0.3;

  if (classification === "asset sheet") {
    const obviousGrid =
      /(grid-of-12|twelve|12|matriz|collection-of-twelve)/.test(name) &&
      (category === "badges" || category === "icons" || category === "cabalas");

    return obviousGrid ? "candidate_grid" : "reference_only";
  }

  if (classification === "logo") {
    return cleanTransparency ? "process_single" : "reference_only";
  }

  if (classification === "single asset") {
    return cleanTransparency ? "process_single" : "reference_only";
  }

  if (classification === "unusable/mockup") {
    return "reject";
  }

  return "reference_only";
}

function recommendedUseFor(
  category: AssetCategory,
  classification: AssetClassification,
  action: AssetAction
): string {
  if (action === "process_single") {
    if (category === "logos") {
      return "Runtime logo candidate";
    }

    return `Processed ${category} candidate, review before runtime use`;
  }

  if (action === "candidate_grid") {
    return "Candidate crops only; manual review required";
  }

  if (action === "reject") {
    return "Do not use at runtime";
  }

  if (classification === "texture") {
    return "Reference for procedural texture/palette";
  }

  return "Reference only";
}

function reasonForAsset(
  classification: AssetClassification,
  action: AssetAction,
  alpha: AlphaProfile,
  filename: string
): string {
  if (action === "process_single") {
    return "Transparent/trim-safe single image";
  }

  if (action === "candidate_grid") {
    return "Name suggests a regular grid; crops stay candidates until visual review";
  }

  if (action === "reject") {
    return "No reliable alpha/sheet structure for runtime use";
  }

  if (classification === "reference board") {
    return "Looks like a board/mockup/reference composition";
  }

  if (classification === "texture") {
    return "Texture/reference board, safer as procedural reference";
  }

  if (
    normalizedName(filename).includes("transparent") &&
    alpha.transparentPixelRatio < 0.02
  ) {
    return "Filename claims transparency but pixels are effectively opaque";
  }

  return "Not clean enough for automatic runtime integration";
}

function apparentBackground(alpha: AlphaProfile, hasAlpha: boolean): string {
  if (alpha.edgeTransparentRatio > 0.45) {
    return "transparent edges";
  }

  if (hasAlpha && alpha.transparentPixelRatio > 0.02) {
    return "mixed transparency";
  }

  if (alpha.edgeColorDeviation < 9) {
    return "solid/flat edge";
  }

  return "illustrated or baked background";
}

function normalizedName(filename: string): string {
  return basename(filename, extname(filename))
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
}

interface AlphaProfile {
  readonly transparentPixelRatio: number;
  readonly edgeTransparentRatio: number;
  readonly contentAreaRatio: number;
  readonly edgeColorDeviation: number;
}

async function alphaProfile(
  absolutePath: string,
  width: number,
  height: number
): Promise<AlphaProfile> {
  if (width <= 0 || height <= 0) {
    return {
      transparentPixelRatio: 0,
      edgeTransparentRatio: 0,
      contentAreaRatio: 1,
      edgeColorDeviation: 999
    };
  }

  const { data, info } = await sharp(absolutePath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const channels = info.channels;
  let transparent = 0;
  let edgeTransparent = 0;
  let edgePixels = 0;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let edgeR = 0;
  let edgeG = 0;
  let edgeB = 0;
  let edgeR2 = 0;
  let edgeG2 = 0;
  let edgeB2 = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = (y * width + x) * channels;
      const alpha = data[index + 3] ?? 255;
      const isEdge = x < 3 || y < 3 || x >= width - 3 || y >= height - 3;

      if (alpha <= 12) {
        transparent += 1;
      } else {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }

      if (isEdge) {
        const r = data[index] ?? 0;
        const g = data[index + 1] ?? 0;
        const b = data[index + 2] ?? 0;

        edgePixels += 1;
        edgeTransparent += alpha <= 12 ? 1 : 0;
        edgeR += r;
        edgeG += g;
        edgeB += b;
        edgeR2 += r * r;
        edgeG2 += g * g;
        edgeB2 += b * b;
      }
    }
  }

  const contentWidth = maxX >= minX ? maxX - minX + 1 : width;
  const contentHeight = maxY >= minY ? maxY - minY + 1 : height;
  const edgeDeviation =
    edgePixels > 0
      ? Math.sqrt(
          Math.max(0, edgeR2 / edgePixels - (edgeR / edgePixels) ** 2) +
            Math.max(0, edgeG2 / edgePixels - (edgeG / edgePixels) ** 2) +
            Math.max(0, edgeB2 / edgePixels - (edgeB / edgePixels) ** 2)
        )
      : 999;

  return {
    transparentPixelRatio: transparent / (width * height),
    edgeTransparentRatio: edgePixels > 0 ? edgeTransparent / edgePixels : 0,
    contentAreaRatio: (contentWidth * contentHeight) / (width * height),
    edgeColorDeviation: edgeDeviation
  };
}
