# COMBINADA — PS1 Asset and Art Production

## Outcome

This pass changes art and presentation only. Result / Goals / Cards, truth, payout, currencies, economy, Shops, Charms, Parlay Lines, Matchdays, seeds and ledgers are unchanged.

The visual target is an abandoned stadium betting booth after hours: cool concrete, worn painted metal, off-white paper/plastic, pitch green, club-color accents and localized amber payoff light. The booth now has foreground ticket debris and counter glass, a functional midground console, and stadium/fixture structure in the background instead of an empty black stage.

## Modeling pipeline

Blender was checked once and was unavailable. Production therefore uses deterministic Three.js geometry: beveled ExtrudeGeometry housings, lathed/cylindrical mechanisms, TubeGeometry cable and phone cord, custom grouped silhouettes, CanvasTexture labels, and InstancedMesh for lamps, fittings, printer vents, crowd, debris, sockets and repeated hardware.

`scripts/art/generate-combinada-art.mjs` is the reproducible source for runtime textures and `public/assets/combinada/art-manifest.json`. The manifest contains 37 production entries: 23 geometry systems and 14 texture families, each with source, scale/dimensions, material family, dependencies, usage and status.

Authored system objects include the booth shell, broadcast console, fluorescent rig, stadium aperture, conduit/cables, posters, physical Market Values and Parlay Lines housings, fixture plate, three prediction modules, printer/scanner, KICK OFF, Reserve, target machine, phone, five-bay drawer, rack, fusion press, event terminal and call-history surface.

## Texture and material pipeline

Fourteen palette-limited PNG textures are generated at 64–256 px with deterministic chips, contact grime, material-specific wear and nearest filtering: concrete, chipped metal, oxidized steel, cream plastic, thermal paper, rubber, dusty glass, composite, fluorescent panel, green board, faded decals, grime mask, club plate and pitch.

The shared material kit applies these textures by physical role. The first material review caught double-darkening from multiplying dark albedo by dark material tint; the source palettes and shared tints were corrected instead of hiding the problem with bloom. Premier crests retain recognizable silhouettes and are mounted as pixel-filtered fixture plates.

## Charm, Shop, phone and Reserve art

All 27 base and four fused Charm IDs map to a production prop factory; fallback is now error-only. Silhouettes include magnet, coin, whistle, glove, pin, stamp, boot, book, key, football, ticket, binoculars, line badge, printer, rail, hook and referee card. Rarity continues to control the shared material accent while each prop keeps a functional silhouette and trigger motion.

The Shop uses five physical wells/bays with actual Charm objects, a drawer lip, stock plate and one compact inspector. Phone now has a handset, speaker, keypad, coiled cord and ring lamp. Reserve has a separate chassis, screen, guarded cash slot, interest arc, keypad and coverage lamps. The thermal printer gained rollers, vents, cutter, scanner beam and paper motion. These three systems no longer share one generic panel language.

## PS1 render stack and interaction

- fixed 640×360 internal buffer and nearest pixel-aware upscale;
- antialiasing off, capped DPR 1 in measured runs;
- palette-constrained low-resolution textures and ordered scene dither;
- flat-shaded low-poly forms, restrained fog and ACES tone mapping;
- one shadow-casting light, cool fill, local CRT/club practicals;
- zero bloom and zero postprocess passes;
- semantic text remains outside the PS1 treatment;
- event-only phone, printer, board, Charm, fusion and payout motion.

Three browser review rounds were captured under `reports/combinada-art-production/reviews/`: silhouette, materials and readability. The final 12-state set covers Run Select, Center, both boards, Shop, Charm inspect, phone, Reserve, fusion, Bank, Perfect Parlay and final result.

## Performance and verification

Measured reveal range across 1280×720, 1600×900 and 1920×1080:

- 289–291 draw calls; 12,280–12,920 triangles;
- 159 geometries, 23 textures, 35 materials;
- one shadow light, zero post passes, DPR 1, 640×360 buffer;
- zero overflow and zero console/page errors.

Selection snapshots use 247 calls and 11,432 triangles. Repeated fluorescent fixtures and printer vents were instanced after the first audit exceeded the 300-call contract.

Verification: Svelte/TypeScript **0 errors / 0 warnings**; Vitest **204/204** across 35 files; focused visual Playwright **14/14**; production build **passed**; three-viewport render audit **passed**. The existing Combinada chunk warning remains at 788.73 kB / 214.35 kB gzip. Tauri was not built.

## Visual scorecard and remaining debt

Self-score, before → after: art direction 1→2; console/hero surface 1→2; prediction modules 1→2; rewards/interactables 1→2; environment 1→2; materials 1→2; lighting 1→2; motion/VFX 2→2; UI/HUD 1→2; performance evidence 2→3. Average after: **2.1/3**. This is an authored production foundation, not a premium-final claim.

Top remaining debt:

1. Center selection still relies on a large semantic DOM layer, so the 3D prediction hardware is less visible than Shop/phone/Reserve.
2. Static board text is intentionally chunky but some distant PS1 glyphs remain too degraded outside focus view.
3. Run result is a mounted scoreboard treatment, but still reads flatter than the room’s physical Shop and Reserve interactions.
4. Charm props are recognizable low-poly factories, not bespoke hand-authored GLBs with unique UVs.
5. Headless Chromium reports 23–27 FPS during the audit despite the low geometry load; actual-GPU desktop smoothness still needs a manual frame-time capture.
