import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CHARM_CATALOG, FUSED_CHARM_CATALOG } from '../core/charms';
import { ART_ASSET_IDS, charmPropKind, validateArtManifest, type ArtManifest } from './artCatalog';

describe('Combinada authored art catalog', () => {
  const manifest = JSON.parse(readFileSync('public/assets/combinada/art-manifest.json', 'utf8')) as ArtManifest;

  it('declares every required authored system surface and valid dependencies', () => {
    expect(validateArtManifest(manifest)).toEqual([]);
    expect(new Set(manifest.assets.map((asset) => asset.id)).size).toBe(manifest.assets.length);
    for (const id of ART_ASSET_IDS) expect(manifest.assets.some((asset) => asset.id === id)).toBe(true);
  });

  it('maps every base and fused Charm to a recognizable production prop', () => {
    for (const charm of [...CHARM_CATALOG, ...FUSED_CHARM_CATALOG]) {
      expect(charmPropKind(charm.id)).not.toBe('fallback');
    }
  });

  it('ships the complete low-resolution material family', () => {
    const textures = manifest.assets.filter((asset) => asset.type === 'texture');
    expect(textures.length).toBeGreaterThanOrEqual(12);
    expect(textures.every((asset) => asset.status === 'production' && asset.file.endsWith('.png'))).toBe(true);
  });
});
