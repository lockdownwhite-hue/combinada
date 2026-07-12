# COMBINADA — Fixed-Camera 2.5D Visual Foundation

## Scope and preserved game

This pass changes presentation and interaction only. Result / Goals / Cards, immutable truth, Matchdays, Cash, Tickets, Reserve, Market Values, Parlay Lines, Bank / Let It Play, Shops, Charms, Bookie Calls, seeds, serialization and ledgers remain owned by the existing deterministic core.

## Spatial composition

The default route now presents one fixed abandoned-stadium betting booth with foreground, midground and background layers:

- foreground counter glass, desk edge and instanced ticket debris;
- center fixture plate, Premier crests, static football schematic, three prediction modules, thermal ticket/scanner and physical KICK OFF;
- left physical Market Values board and Reserve terminal;
- right physical Parlay Lines board, Charm rail, five-bay Shop drawer and phone/intercom;
- concrete wall, columns, pipes, cables, stadium silhouette and localized fixture lighting.

The static center pitch is a football console schematic, not a persistent mini-match. The rapid highlight feed remains presentation-only during resolution.

Run Select looks into the live booth. Random Run is a single physical control; Safe blueprints read as selectable test tapes/plates rather than two large product cards.

## Focus controller and mouse interaction

`renderer/spatial.ts` now owns one reusable typed focus controller. Nine authored targets are available: Center, Market Values, Parlay Lines, Charm rack, Shop, Reserve, Phone, Bank decision and Final result. Each declares camera position, look target, FOV, semantic label, hover cue, 240 ms eased transition and Center return behavior.

Reduced motion cuts immediately. Escape and the physical `BACK` control return to Center. A/D, arrows and C remain optional shortcuts; discovery no longer depends on them.

Three.js raycasting now resolves the frontmost intersection only, walks to a typed hotspot owner and refuses click-through. Interaction-only proxy geometry lives on a non-rendered layer. Hover adds a localized light lift, pointer cursor and short object label. Physical KICK OFF was moved to a clear desk position after browser QA proved its previous projected point was under a Result button.

Hotspots cover Market Values, Parlay Lines, rack, eight Charm positions, Shop drawer, five offers, Reserve, phone, KICK OFF, Bank, Let It Play, ticket and target plate. Svelte mirrors every critical route for keyboard, screen reader and Playwright use. Renderer callbacks emit intents only; deterministic commands remain in Svelte/session ownership.

## Physical information boards

Market Values and Parlay Lines remain real 3D housings with dynamic nearest-filtered CanvasTextures, emissive lamps and camera-readable focus poses. The Market board paints nine outcomes, six token lamps, effective Cash, market multiplier and latest modifier. The Parlay board paints five lines, explicit Result/Goals/Cards requirements, progress, multiplier and `PERFECT PARLAY ONLY`.

Normal play hides the old large DOM boards. When focused, one narrow exact-value semantic panel appears beside the physical board instead of covering it. Nonfocused center controls dim or hide during side-object inspection.

## Shop, Reserve and phone

The Shop drawer now has five physical wells and five Charm props. Small name/price plates align with the bays; one compact inspector shows the focused rule, connection and purchase action. Hover and physical-object clicks change focus without buying automatically.

Reserve has a dedicated physical screen, cash slot, lamps and keypad. Its exact deposit controls appear only in the Reserve focus. Bookie Call automatically focuses the physical intercom; Answer/Ignore and Accept/Decline remain semantic controls beside it. The Charm rail, target display and ticket are independently focusable objects.

## Render foundation

- 640×360 maximum internal buffer with pixel-aware CSS upscale;
- antialiasing disabled, nearest-filtered dynamic board textures and capped DPR;
- ACES tone mapping, restrained exponential fog and subtle camera quantization;
- one shadow-casting directional light, hemisphere fill and localized practical lights;
- interaction proxies excluded from rendering;
- repeated crowd, lamps, token sockets, keypad and debris use instancing where practical;
- inactive Shop geometry and highlight detail are culled outside their phases;
- no bloom or additional postprocess passes.

The pass deliberately stops before final authored texture and prop production.

## Performance and QA

Representative 1600×900 Center view:

- draw calls: **189** (budget under 200);
- triangles: **10,208** (budget under 250,000);
- textures: **8**;
- internal buffer: **640×360**;
- shadow lights: **1**;
- postprocess passes: **0**.

The visual harness captured nine states under `reports/combinada-visual-foundation/`: Run Select, Center, Market Values, Parlay Lines, Reserve, Charm rack, Shop, Phone and Bank decision. It verified nonblank rendering, every declared hotspot, real physical/semantic KICK OFF equivalence, reduced-motion completion, frontmost focus behavior, Escape return, console safety and no page overflow at 1280×720, 1600×900 and 1920×1080.

## Verification

- Svelte/TypeScript: **0 errors, 0 warnings**.
- Vitest: **201/201 passed across 34 files**.
- Focused Playwright: **13/13 passed**.
- Production build: **passed**.
- Existing bundle warning remains: Combinada chunk **783.12 kB / 212.52 kB gzip**.
- Tauri was not built, as required.

## Top five assets still requiring production

1. Authored low-resolution concrete, painted-metal and counter-surface texture set.
2. Final physical prediction-module labels, icons and wear decals.
3. More distinctive low-poly phone, Reserve terminal and thermal-printer hero props.
4. Production Charm meshes/material variants for every silhouette and rarity.
5. Stadium exterior/crowd backdrop plus restrained poster and booth-signage set.
