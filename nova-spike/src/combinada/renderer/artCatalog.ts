import type { CharmId } from '../core/charms';

export type CharmPropKind = 'magnet' | 'coin' | 'whistle' | 'glove' | 'pin' | 'stamp' | 'boot' | 'book' | 'key' | 'ball' | 'ticket' | 'binoculars' | 'printer' | 'line-badge' | 'rail' | 'hook' | 'card' | 'fallback';

export const ART_ASSET_IDS = [
  'booth-shell', 'broadcast-console', 'fluorescent-worklight', 'stadium-aperture',
  'conduit-kit', 'cable-kit', 'ticket-debris', 'fixture-posters',
  'market-values-board', 'parlay-lines-board', 'fixture-plate', 'prediction-module',
  'ticket-printer', 'ticket-scanner', 'kickoff-control', 'reserve-terminal',
  'target-machine', 'bookie-phone', 'five-bay-shop', 'charm-rack',
  'fusion-press', 'event-terminal', 'call-history-strip',
] as const;

const PROP_BY_ID: Record<CharmId, CharmPropKind> = {
  DRAW_MAGNET: 'magnet', DOUBLE_VISION: 'binoculars', SPLIT_TICKET: 'line-badge',
  GOAL_RUSH: 'ball', KEEPERS_GLOVE: 'glove', EXTRA_TIME: 'ball',
  LOOSE_REF: 'whistle', GOLDEN_WHISTLE: 'whistle', CLEAN_RECORD: 'boot',
  AWAY_STREAK: 'boot', ROAD_TRIP: 'ticket', GIANT_KILLER: 'stamp',
  SAFETY_PIN: 'pin', WILD_CARD: 'coin', SPARE_KEY: 'key',
  STREAK_BOOK: 'book', ECHO: 'printer', FREEZE_TAG: 'pin',
  LUCKY_DRAWER: 'stamp', TWIN_HOOK: 'hook', BRASS_RAIL: 'rail',
  HOME_FORM: 'boot', HOME_ROAR: 'whistle', DRAW_LEDGER: 'book',
  CLEAN_SHEET: 'glove', FAIR_PLAY: 'card', QUIET_STAND: 'whistle',
  MIRROR_MAGNET: 'magnet', GOAL_STORM: 'whistle', ROAD_KING: 'boot', IRON_TICKET: 'ticket',
};

export function charmPropKind(id: CharmId): CharmPropKind {
  return PROP_BY_ID[id] ?? 'fallback';
}

export interface ArtAssetEntry {
  readonly id: string;
  readonly file: string;
  readonly type: 'procedural-geometry' | 'texture';
  readonly dimensions?: readonly [number, number];
  readonly scale?: readonly [number, number, number];
  readonly materialFamily: string;
  readonly textureDependencies: readonly string[];
  readonly sourceScript: string;
  readonly usage: string;
  readonly status: 'production' | 'fallback';
}

export interface ArtManifest { readonly version: 1; readonly generatedAt: string; readonly assets: readonly ArtAssetEntry[] }

export function validateArtManifest(manifest: ArtManifest): string[] {
  const errors: string[] = [];
  if (manifest.version !== 1) errors.push('manifest version must be 1');
  const ids = new Set<string>();
  for (const asset of manifest.assets) {
    if (!asset.id || ids.has(asset.id)) errors.push(`duplicate or missing id: ${asset.id}`);
    ids.add(asset.id);
    if (!asset.file || !asset.materialFamily || !asset.sourceScript || !asset.usage) errors.push(`incomplete asset: ${asset.id}`);
    if (asset.type === 'texture' && (!asset.dimensions || asset.dimensions.some((value) => value > 256))) errors.push(`invalid low-res texture: ${asset.id}`);
  }
  for (const asset of manifest.assets) for (const dependency of asset.textureDependencies) if (!ids.has(dependency)) errors.push(`${asset.id} missing dependency ${dependency}`);
  return errors;
}
