import {
  analyzePng,
  analysisJsonPath,
  ensureAssetOrchestrationFolders,
  formatBytes,
  listPngFiles,
  markdownEscape,
  orchestrationReportPath,
  rawRoot,
  writeJson
} from "./asset-orchestration-lib";

import { writeFile } from "node:fs/promises";

import type { AssetAnalysisRecord } from "./asset-orchestration-lib";

async function main(): Promise<void> {
  await ensureAssetOrchestrationFolders();

  const imagePaths = await listPngFiles(rawRoot);
  const records: AssetAnalysisRecord[] = [];

  for (const imagePath of imagePaths) {
    records.push(await analyzePng(imagePath));
  }

  await writeJson(analysisJsonPath, records);
  await writeFile(
    orchestrationReportPath,
    buildMarkdownReport(records),
    "utf8"
  );

  console.log(`Analyzed ${records.length} PNG assets.`);
  console.log(`Report: ${orchestrationReportPath}`);
}

await main();

function buildMarkdownReport(records: readonly AssetAnalysisRecord[]): string {
  const counts = countBy(records, (record) => record.action);
  const classificationCounts = countBy(
    records,
    (record) => record.classification
  );
  const lines = [
    "# Asset Orchestration Report",
    "",
    "Generated from `public/assets/combinada/raw-lotes-1-7/unpacked/`.",
    "",
    "Rules:",
    "- Process only clean single assets with real transparency.",
    "- Keep sheets, boards, mockups, and text-heavy images as reference unless crops are obvious.",
    "- Candidate crops are not runtime assets until visual review promotes them.",
    "",
    "## Summary",
    "",
    `- PNG files scanned: ${records.length}`,
    `- Process single: ${counts.process_single ?? 0}`,
    `- Candidate grids: ${counts.candidate_grid ?? 0}`,
    `- Reference only: ${counts.reference_only ?? 0}`,
    `- Rejected: ${counts.reject ?? 0}`,
    "",
    "## Classification Counts",
    "",
    ...Object.entries(classificationCounts).map(
      ([classification, count]) => `- ${classification}: ${count}`
    ),
    "",
    "## Asset Table",
    "",
    "| filename | size | classification | recommended use | action |",
    "|---|---:|---|---|---|",
    ...records.map(
      (record) =>
        `| ${markdownEscape(record.filename)} | ${record.width}x${record.height}, ${formatBytes(
          record.sizeBytes
        )} | ${record.classification}, ${record.apparentBackground} | ${markdownEscape(
          record.recommendedUse
        )} | ${record.action} |`
    ),
    "",
    "## Notes",
    "",
    "- `reference_only` does not mean bad art. It means unsafe to crop or integrate automatically.",
    "- Rejected files are not deleted. They are documented and kept out of runtime.",
    "- The runtime should prefer procedural Phaser fallbacks over uncertain crops."
  ];

  return `${lines.join("\n")}\n`;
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
