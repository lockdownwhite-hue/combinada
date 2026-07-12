# COMBINADA — Current Handoff

Date: 2026-07-12  
Status: Unique v0.1 promoted to default and packaged for local Windows testing.

## Authority and routes

For current work, use `AGENTS.override.md` and `docs/COMBINADA_UNICA.md`. Earlier V2, Clover, Charm and visual reports describe Base Mode or implementation history only.

- Default: Unique Mode (`/` or `?mode=unique`).
- Preserved comparison: Base Mode (`?mode=base`).
- Displayed product name: **COMBINADA**.

## Current product

Unique is a deterministic six-Matchday football gambling roguelite. Every seed selects ten clubs and builds six valid five-fixture rounds. Before each Play, the player chooses one of three unplayed fixtures, reads Model tokens against Crowd percentages, predicts Result/Goals/Cards, and commits a physical ticket. All remaining fixtures auto-resolve when the Matchday closes and update the table, form, pressure and headline.

The build is four physical Stamp positions on the ticket: Result, Goals, Cards and Special. Fifteen Stamps are available through five-offer Print Shops. A selected offer must be pressed through its matching ticket slot; duplicates upgrade and occupied positions require explicit replacement. Unique uses only Controlled Win, Away Heist and Chaos Ticket Bonuses.

Bank Now/Let It Play preserves the unresolved Cards risk. The final `YOUR SEASON` screen selects five seed-specific facts. Build Lab contains Home Control, Away Heist and Chaos Press and is excluded from records.

## Architecture

- `src/combinada/unique/core/unique.ts`: versioned deterministic state, league, Crowd, truth, Stamps, Shop, settlement, ledger, headlines and stories.
- `src/combinada/unique/app/session.ts`: command/session boundary.
- `src/combinada/unique/UniqueApp.svelte`: semantic UI and interaction flow.
- `src/combinada/unique/renderer/UniqueBooth.ts`: read-only Three.js booth.
- `src/combinada/unique/simulation/audit.ts`: bounded policy audit.
- `e2e/combinada-unique*.spec.ts`: pointer, full-season, replay, Build Lab, audio and viewport gates.
- `src/main.ts`: default Unique routing with explicit Base fallback.

Renderer, audio, speed and pointer route do not own or mutate truth. Same seed plus commands reproduces the public run. Cash and Tickets reconcile through exact ledgers.

## Release evidence

- Svelte check: 0 errors, 0 warnings.
- Vitest: 235/235.
- Focused Unique Playwright: 13/13, including ten New Seasons, all three Build Labs, two exact replays and two x1 Matchdays.
- Base regression: Bank/Hold and Shop/rack routes 2/2.
- 100-run audit: 43 clears, 57 insolvencies, 0 softlocks, 0 ledger failures.
- Production web build: passed.
- Tauri EXE, NSIS and MSI: passed.
- Actual release WebView2 smoke: default Unique, fixture choice, Model/Crowd, Stamps, Shop, Bank/Let It Play, headline, broken Build Lab, story, Run It Back, zero console errors and zero stale audio nodes.

Evidence screenshots: `reports/combinada-unica/release/`.

## Next work

Do not reopen architecture. The next useful task is a human balance/art pass based on play sessions. Ticket-Bonus-only play is currently the clearest balance risk. The booth and Stamp silhouettes are coherent but remain production blockouts.
