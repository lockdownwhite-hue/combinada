# COMBINADA — Current Handoff

Date: 2026-07-12  
Status: Unique v0.1 human-gameplay convergence implemented, packaged and smoke-verified.

## Authority and routes

Use `AGENTS.override.md` and `docs/COMBINADA_UNICA.md`. Earlier V2, Clover, Charm and visual reports are Base history only.

- Default: `/` or `?mode=unique`.
- Preserved Base: `?mode=base`.
- Displayed product name: **COMBINADA**.

## Product now

Unique is a deterministic six-Matchday football-gambling roguelite. Every seed selects ten clubs from a twelve-club original catalog. Every Matchday contains five non-repeating fixtures; the player chooses from three offers, reads Chance pips and Public payout support, predicts Result/Goals/Total Cards and commits one physical ticket.

The ticket exposes three direct Perfect Bonus recipes and four Stamp positions. Fifteen Stamps use plain names and one-sentence effects. Empty positions auto-install; duplicates upgrade; occupied positions require explicit comparison and replacement. Bank/Hold shows exact hit and miss outcomes. Every settlement explains score, goals, cards and the Bank path. The league update and final story use full fictional names.

## Important implementation locations

- `src/combinada/unique/content/fictionalClubs.ts`: twelve clubs, ratings, traits and crest paths.
- `src/combinada/unique/core/marketBands.ts`: Result/Goals/Cards Chance bags and visible labels.
- `src/combinada/unique/core/stamps.ts`: typed 15-Stamp catalog.
- `src/combinada/unique/core/ticketBonuses.ts`: three direct Perfect Bonus recipes.
- `src/combinada/unique/core/unique.ts`: v2 schedule, truth, economy, ledger, Shop, Bank, table and story.
- `src/combinada/unique/UniqueApp.svelte`: semantic human-facing flow.
- `src/combinada/unique/renderer/UniqueBooth.ts`: static Three.js booth rendered behind DOM.
- `src/combinada/unique/simulation/audit.ts`: six bounded policies and telemetry.
- `e2e/combinada-unique-human-gameplay.spec.ts`: human interaction and exact screenshot evidence.

Renderer, audio, speed, pointer and screenshot presentation do not own truth. Cash and Tickets reconcile through typed ledger entries.

## Evidence completed

- Human Playwright convergence: 7/7.
- Release policy routes: 5/5, covering six New Season policies, three Build Labs, exact replay, ×1 cadence and audio cleanup.
- Existing Unique routes: 7/8 passed on first run; the single outdated Bank-copy contract was updated and its focused rerun passed.
- Viewports 1280×720, 1600×900 and 1920×1080: no document overflow or console errors.
- Final 120-season v2 audit: 52 clears, zero deaths before Matchday 4, 120/120 first Shops affordable, 466 purchases, 72 upgrades, 210 Bank offers, 32 Perfect Bonuses, zero ledger failures and zero softlocks.
- Exactly twelve reviewed 1600×900 PNGs: `reports/combinada-unica-human-gameplay/`.

- Svelte check: 0 errors and 0 warnings.
- Vitest: 42 files and 255 tests passed.
- Production Vite build: passed; the shared 580.30 kB chunk advisory remains documented.
- Tauri release: EXE, NSIS and MSI built successfully.
- Packaged WebView2 full-flow smoke: every gameplay flag true, zero console/page errors and audio at 0/0/0. This ran immediately before the literal ten-of-twelve scope correction.
- Rebuilt final EXE scope smoke: default Unique, exactly 10 selected rows, three fixtures, original crest paths, Chance/Public, all Cards bands, zero errors and audio at 0/0/0.
- Final EXE SHA-256: `FD32B1C59059A5781E01F123A712E16D3F272A91850C5F6B21FFE6EDDF2F5ED5`.

## Next work

Do not reopen the architecture or reintroduce official content. The next useful work is external human comprehension/balance feedback, final art replacement and a save design that separates private truth from public serialized state.
