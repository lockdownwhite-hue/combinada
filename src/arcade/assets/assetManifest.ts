const BASE = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/assets/combinada`;

export type ArcadeAssetCategory =
  | "logos"
  | "badges"
  | "icons"
  | "cabalas"
  | "ui"
  | "stamps"
  | "banners"
  | "screens"
  | "textures"
  | "audio";

export type ArcadeAssetStatus =
  "integrated" | "processed_not_integrated" | "reference_only" | "rejected";

export interface ArcadeAsset {
  readonly id: string;
  readonly key: string;
  readonly category: ArcadeAssetCategory;
  readonly path: string;
  readonly sourceFilename: string;
  readonly fallback: string;
  readonly status: ArcadeAssetStatus;
}

export const logoAssets = {
  combinadaWide: asset("logo-combinada-wide", "processed/logos/logo_main.png", {
    category: "logos",
    sourceFilename: "logo_main.png",
    fallback: "procedural text logo",
    status: "integrated"
  })
} as const;

export const arcadeAudioAssets = {
  click: audioAsset("audio-click", "audio/click_001.ogg"),
  snap: audioAsset("audio-snap", "audio/click_003.ogg"),
  success: audioAsset("audio-success", "audio/confirmation_001.ogg"),
  fail: audioAsset("audio-fail", "audio/error_001.ogg"),
  glitch: audioAsset("audio-glitch", "audio/glitch_001.ogg"),
  drop: audioAsset("audio-drop", "audio/drop_001.ogg")
} as const;

export const arcadeImageAssets: readonly ArcadeAsset[] = [
  ...Object.values(logoAssets)
];

export const arcadeSoundAssets: readonly ArcadeAsset[] =
  Object.values(arcadeAudioAssets);

function audioAsset(key: string, relativePath: string): ArcadeAsset {
  return asset(key, relativePath, {
    category: "audio",
    sourceFilename: filenameFromPath(relativePath),
    fallback: "procedural WebAudio",
    status: "integrated"
  });
}

function asset(
  key: string,
  relativePath: string,
  metadata: Omit<ArcadeAsset, "id" | "key" | "path">
): ArcadeAsset {
  return {
    id: key,
    key,
    path: `${BASE}/${relativePath}`,
    ...metadata
  };
}

function filenameFromPath(path: string): string {
  return path.split("/").pop() ?? path;
}
