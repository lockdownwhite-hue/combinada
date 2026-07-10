import sharp from "sharp";

import {
  analysisJsonPath,
  categoryFolder,
  cropJsonPath,
  ensureAssetOrchestrationFolders,
  orchestrationReportPath,
  processedJsonPath,
  processedRoot,
  readJson,
  referenceOnlyRoot,
  rejectedRoot,
  reportsRoot,
  slugify,
  toProjectRelative,
  toPublicAssetPath,
  writeJson
} from "./asset-orchestration-lib";

import {
  copyFile,
  mkdir,
  readFile,
  readdir,
  writeFile
} from "node:fs/promises";
import { basename, join } from "node:path";

import type {
  AssetAnalysisRecord,
  CandidateCropRecord,
  ProcessedAssetRecord
} from "./asset-orchestration-lib";

async function main(): Promise<void> {
  await ensureAssetOrchestrationFolders();

  const analysis =
    await readJson<readonly AssetAnalysisRecord[]>(analysisJsonPath);
  const processed: ProcessedAssetRecord[] = [];
  const candidateCrops: CandidateCropRecord[] = [];

  for (const record of analysis) {
    if (record.action === "process_single") {
      processed.push(await processSingleAsset(record));
      continue;
    }

    if (record.action === "candidate_grid") {
      const candidate = await createCandidateGrid(record);

      candidateCrops.push(candidate);
      processed.push({
        id: slugify(record.filename),
        sourceFilename: record.filename,
        sourceRelativePath: record.relativePath,
        category: record.category,
        classification: record.classification,
        outputRelativePath: candidate.folderRelativePath,
        outputAbsolutePath: null,
        status: "candidate_crop",
        recommendedUse: record.recommendedUse,
        reason: candidate.reason
      });
      continue;
    }

    processed.push({
      id: slugify(record.filename),
      sourceFilename: record.filename,
      sourceRelativePath: record.relativePath,
      category: record.category,
      classification: record.classification,
      outputRelativePath: null,
      outputAbsolutePath: null,
      status: record.action === "reject" ? "rejected" : "reference_only",
      recommendedUse: record.recommendedUse,
      reason: record.reason
    });
  }

  await ensureRuntimeLogo(processed);
  await writeJson(processedJsonPath, processed);
  await writeJson(cropJsonPath, candidateCrops);
  await writeIndexFiles(processed);
  await buildCropPreview(candidateCrops);
  await appendProcessingOutcome(processed, candidateCrops);

  console.log(
    `Processed ${processed.filter((item) => item.status === "processed_not_integrated" || item.status === "integrated").length} single assets.`
  );
  console.log(`Candidate crop sets: ${candidateCrops.length}`);
}

async function appendProcessingOutcome(
  processed: readonly ProcessedAssetRecord[],
  candidateCrops: readonly CandidateCropRecord[]
): Promise<void> {
  const marker = "## Processing Outcome";
  const existing = await readFile(orchestrationReportPath, "utf8");
  const base = existing.split(marker)[0]?.trimEnd() ?? existing.trimEnd();
  const counts = countBy(processed, (record) => record.status);
  const integrated = processed.filter(
    (record) => record.status === "integrated"
  );
  const outcome = [
    marker,
    "",
    `- Integrated runtime assets: ${counts.integrated ?? 0}`,
    `- Processed but not integrated: ${counts.processed_not_integrated ?? 0}`,
    `- Candidate crop groups: ${candidateCrops.length}`,
    `- Reference only: ${counts.reference_only ?? 0}`,
    `- Rejected: ${counts.rejected ?? 0}`,
    "",
    "Integrated assets:",
    ...integrated.map(
      (record) =>
        `- ${record.id}: ${record.outputRelativePath ?? "no output"} (${record.reason})`
    ),
    "",
    "Candidate crops were not promoted automatically. The crop preview keeps labels/background visible enough that runtime use would be risky without manual cleanup.",
    ""
  ];

  await writeFile(orchestrationReportPath, `${base}\n\n${outcome.join("\n")}`);
}

function countBy<T>(
  values: readonly T[],
  getKey: (value: T) => string
): Record<string, number> {
  return values.reduce<Record<string, number>>((counts, value) => {
    const key = getKey(value);

    counts[key] = (counts[key] ?? 0) + 1;

    return counts;
  }, {});
}

await main();

async function processSingleAsset(
  record: AssetAnalysisRecord
): Promise<ProcessedAssetRecord> {
  const id = slugify(record.filename);
  const folder = categoryFolder(record.category);
  const outputAbsolutePath = join(processedRoot, folder, `${id}.png`);

  await mkdir(join(processedRoot, folder), { recursive: true });
  await sharp(record.absolutePath)
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 8 })
    .extend({
      top: 10,
      bottom: 10,
      left: 10,
      right: 10,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .png()
    .toFile(outputAbsolutePath);

  return {
    id,
    sourceFilename: record.filename,
    sourceRelativePath: record.relativePath,
    category: record.category,
    classification: record.classification,
    outputRelativePath: toPublicAssetPath(outputAbsolutePath),
    outputAbsolutePath,
    status: "processed_not_integrated",
    recommendedUse: record.recommendedUse,
    reason:
      "Auto-trimmed from transparent single asset; runtime use still requires visual review"
  };
}

async function createCandidateGrid(
  record: AssetAnalysisRecord
): Promise<CandidateCropRecord> {
  const id = slugify(record.filename);
  const outputFolder = join(processedRoot, "_candidate_crops", id);
  const columns = 4;
  const rows = 3;
  const cellWidth = Math.floor(record.width / columns);
  const cellHeight = Math.floor(record.height / rows);

  await mkdir(outputFolder, { recursive: true });

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const index = row * columns + column + 1;
      const left = column * cellWidth;
      const top = row * cellHeight;
      const output = join(
        outputFolder,
        `item-${String(index).padStart(2, "0")}.png`
      );

      await sharp(record.absolutePath)
        .extract({
          left,
          top,
          width: column === columns - 1 ? record.width - left : cellWidth,
          height: row === rows - 1 ? record.height - top : cellHeight
        })
        .png()
        .toFile(output);
    }
  }

  return {
    sourceFilename: record.filename,
    itemCount: columns * rows,
    folderRelativePath: toPublicAssetPath(outputFolder),
    previewRelativePath: null,
    promoted: false,
    reason:
      "Regular 4x3 crop candidates only. Not promoted because automated crop cannot confirm labels/background cleanliness."
  };
}

async function ensureRuntimeLogo(
  processed: ProcessedAssetRecord[]
): Promise<void> {
  const logoCandidates = processed.filter(
    (record) =>
      record.category === "logos" &&
      record.outputAbsolutePath &&
      record.status === "processed_not_integrated"
  );
  const bestLogo = await chooseBestLogo(logoCandidates);
  const runtimeLogoPath = join(processedRoot, "logos", "logo_main.png");
  const legacyLogoPath = join(processedRoot, "logos", "combinada-wide.png");

  if (bestLogo?.outputAbsolutePath) {
    await copyFile(bestLogo.outputAbsolutePath, runtimeLogoPath);
    processed.push({
      id: "logo-main",
      sourceFilename: bestLogo.sourceFilename,
      sourceRelativePath: bestLogo.sourceRelativePath,
      category: "logos",
      classification: "logo",
      outputRelativePath: toPublicAssetPath(runtimeLogoPath),
      outputAbsolutePath: runtimeLogoPath,
      status: "integrated",
      recommendedUse: "Runtime logo",
      reason: "Best transparent logo candidate copied to stable runtime path"
    });
    return;
  }

  await copyFile(legacyLogoPath, runtimeLogoPath);
  processed.push({
    id: "logo-main",
    sourceFilename: basename(legacyLogoPath),
    sourceRelativePath: toProjectRelative(legacyLogoPath),
    category: "logos",
    classification: "logo",
    outputRelativePath: toPublicAssetPath(runtimeLogoPath),
    outputAbsolutePath: runtimeLogoPath,
    status: "integrated",
    recommendedUse: "Runtime logo",
    reason:
      "No safer raw transparent logo found; preserved previous reviewed logo crop"
  });
}

async function chooseBestLogo(
  candidates: readonly ProcessedAssetRecord[]
): Promise<ProcessedAssetRecord | null> {
  let best: ProcessedAssetRecord | null = null;
  let bestScore = -Infinity;

  for (const candidate of candidates) {
    if (!candidate.outputAbsolutePath) {
      continue;
    }

    const metadata = await sharp(candidate.outputAbsolutePath).metadata();
    const width = metadata.width ?? 0;
    const height = metadata.height ?? 1;
    const aspect = width / height;
    const nameScore = candidate.sourceFilename.toLowerCase().includes("logo")
      ? 20
      : 0;
    const score = nameScore + Math.min(12, aspect) + width / 200;

    if (score > bestScore) {
      best = candidate;
      bestScore = score;
    }
  }

  return best;
}

async function writeIndexFiles(
  processed: readonly ProcessedAssetRecord[]
): Promise<void> {
  const referenceOnly = processed.filter(
    (record) => record.status === "reference_only"
  );
  const rejected = processed.filter((record) => record.status === "rejected");

  await writeJson(
    join(referenceOnlyRoot, "reference-only.json"),
    referenceOnly
  );
  await writeJson(join(rejectedRoot, "rejected.json"), rejected);
  await writeFile(
    join(referenceOnlyRoot, "README.md"),
    "Reference-only source assets are tracked in `reference-only.json`. Files are not duplicated here to avoid bloating the repo.\n",
    "utf8"
  );
  await writeFile(
    join(rejectedRoot, "README.md"),
    "Rejected runtime assets are tracked in `rejected.json`. Original files remain in the raw unpacked folder.\n",
    "utf8"
  );
}

async function buildCropPreview(
  candidateCrops: readonly CandidateCropRecord[]
): Promise<void> {
  const cropFolders = candidateCrops.map((candidate) =>
    join(
      processedRoot,
      candidate.folderRelativePath.replace(/^processed\//, "")
    )
  );
  const thumbs: Buffer[] = [];

  for (const folder of cropFolders.slice(0, 6)) {
    const files = (await readdir(folder))
      .filter((file) => file.endsWith(".png"))
      .slice(0, 12);

    for (const file of files) {
      const thumb = await sharp(join(folder, file))
        .resize(96, 96, { fit: "contain", background: "#140f16" })
        .png()
        .toBuffer();

      thumbs.push(thumb);
    }
  }

  if (thumbs.length === 0) {
    return;
  }

  const columns = 12;
  const cell = 104;
  const rows = Math.ceil(thumbs.length / columns);
  const composites = thumbs.map((input, index) => ({
    input,
    left: (index % columns) * cell + 4,
    top: Math.floor(index / columns) * cell + 4
  }));

  await sharp({
    create: {
      width: columns * cell,
      height: rows * cell,
      channels: 4,
      background: "#0b0708"
    }
  })
    .composite(composites)
    .png()
    .toFile(join(processedRoot, "_candidate_crops", "crop-preview.png"));
  await copyFile(
    join(processedRoot, "_candidate_crops", "crop-preview.png"),
    join(reportsRoot, "crop-preview.png")
  );
}
