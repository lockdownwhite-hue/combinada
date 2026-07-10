import {
  analysisJsonPath,
  formatBytes,
  processedJsonPath,
  readJson,
  reportsRoot
} from "./asset-orchestration-lib";

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import type {
  AssetAnalysisRecord,
  ProcessedAssetRecord
} from "./asset-orchestration-lib";

async function main(): Promise<void> {
  const analysis =
    await readJson<readonly AssetAnalysisRecord[]>(analysisJsonPath);
  const processed =
    await readJson<readonly ProcessedAssetRecord[]>(processedJsonPath);
  const processedBySource = new Map(
    processed.map((record) => [record.sourceFilename, record])
  );
  const htmlPath = join(reportsRoot, "gallery.html");

  await mkdir(reportsRoot, { recursive: true });
  await writeFile(
    htmlPath,
    buildGalleryHtml(analysis, processedBySource),
    "utf8"
  );

  console.log(`Gallery: ${htmlPath}`);
}

await main();

function buildGalleryHtml(
  analysis: readonly AssetAnalysisRecord[],
  processedBySource: ReadonlyMap<string, ProcessedAssetRecord>
): string {
  const cards = analysis
    .map((record) => {
      const processed = processedBySource.get(record.filename);
      const processedImage =
        processed?.outputRelativePath && processed.status !== "candidate_crop"
          ? publicImage(processed.outputRelativePath)
          : null;

      return `<article class="card status-${processed?.status ?? "unknown"}">
  <div class="media">
    <figure>
      <img src="${projectImage(record.relativePath)}" loading="lazy" alt="${escapeHtml(
        record.filename
      )}">
      <figcaption>raw</figcaption>
    </figure>
    ${
      processedImage
        ? `<figure><img src="${processedImage}" loading="lazy" alt="processed ${escapeHtml(
            record.filename
          )}"><figcaption>processed</figcaption></figure>`
        : `<div class="empty">no processed output</div>`
    }
  </div>
  <h2>${escapeHtml(record.filename)}</h2>
  <dl>
    <dt>size</dt><dd>${record.width}x${record.height}, ${formatBytes(
      record.sizeBytes
    )}</dd>
    <dt>class</dt><dd>${record.classification}</dd>
    <dt>background</dt><dd>${record.apparentBackground}</dd>
    <dt>use</dt><dd>${escapeHtml(record.recommendedUse)}</dd>
    <dt>status</dt><dd>${processed?.status ?? record.action}</dd>
    <dt>reason</dt><dd>${escapeHtml(processed?.reason ?? record.reason)}</dd>
  </dl>
</article>`;
    })
    .join("\n");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Combinada Asset Orchestration Gallery</title>
  <style>
    :root {
      color-scheme: dark;
      font-family: Inter, system-ui, sans-serif;
      background: #0b0708;
      color: #f2dfb8;
    }
    body { margin: 0; padding: 24px; }
    header { max-width: 1040px; margin: 0 auto 24px; }
    h1 { margin: 0 0 8px; font-size: 28px; }
    p { color: #bfae8a; }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 16px;
    }
    .card {
      border: 2px solid #4d3a27;
      background: #17100d;
      padding: 12px;
      min-width: 0;
    }
    .status-integrated { border-color: #79c36a; }
    .status-processed_not_integrated { border-color: #d6b653; }
    .status-candidate_crop { border-color: #af6bd6; }
    .status-reference_only { border-color: #5d6471; }
    .status-rejected { border-color: #b84135; }
    .media { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    figure {
      margin: 0;
      min-height: 150px;
      background: #090608;
      display: grid;
      place-items: center;
      border: 1px solid #30241a;
    }
    img {
      max-width: 100%;
      max-height: 190px;
      object-fit: contain;
      image-rendering: auto;
    }
    figcaption, .empty {
      color: #83745e;
      font-size: 12px;
      padding: 4px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .empty {
      display: grid;
      place-items: center;
      min-height: 150px;
      border: 1px dashed #4d3a27;
    }
    h2 {
      font-size: 15px;
      overflow-wrap: anywhere;
      color: #f3c86b;
    }
    dl {
      display: grid;
      grid-template-columns: 92px 1fr;
      gap: 4px 8px;
      font-size: 13px;
    }
    dt { color: #a48b63; }
    dd { margin: 0; overflow-wrap: anywhere; }
  </style>
</head>
<body>
  <header>
    <h1>Combinada Asset Orchestration Gallery</h1>
    <p>Generated local QA gallery. Candidate crops are not runtime assets until manually promoted.</p>
  </header>
  <main class="grid">
    ${cards}
  </main>
</body>
</html>
`;
}

function projectImage(projectRelativePath: string): string {
  return normalizeForHtml(
    `../../${projectRelativePath.replace(/^public\//, "public/")}`
  );
}

function publicImage(publicAssetPath: string): string {
  return normalizeForHtml(`../../public/assets/combinada/${publicAssetPath}`);
}

function normalizeForHtml(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
