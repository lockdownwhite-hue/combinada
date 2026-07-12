# COMBINADA — Visual Convergence and Windows Release

Date: 2026-07-12  
Verdict: **ready for local Windows human playtesting**.

## Visual and interaction convergence

The authored abandoned-stadium booth remains the single direction. Core gameplay, truth, payouts, economy, Matchdays, Shops, Charms and Parlay Lines are unchanged.

The final interaction audit added physical fixture and center-station hotspots, hover labels, restrained hover/focus transients and camera-focus feedback. Market Values, Parlay Lines, rack/Charms, Shop objects, Reserve, phone, fixture, KICK OFF, ticket, target, Bank and Let It Play retain semantic keyboard mirrors. Escape, the physical Back control and Center return all work. A DOM fixture mirror that intercepted the physical plate was made presentation-only, and the fixture raycast is now reachable.

Two overlap faults found by full self-play were corrected: the visible Charm trigger queue no longer intercepts prediction buttons, and Active Charm controls sit in the right peripheral system area instead of over Cards choices. Reserve's dedicated focus route is used consistently by browser and desktop QA.

The Perfect Parlay receipt was reduced to a physical right-side scoreboard/receipt. It keeps all three confirmations, outcome values, Market multipliers, base Perfect multiplier, Parlay Line, Global multiplier, Charm chain and final Cash while leaving more than half of the booth visible. Run clear now also drives a short cabinet impulse and controlled burst. Reduced motion keeps all text and arithmetic while suppressing the heavy response.

## Assets and PS1 pipeline

The production asset set remains reproducible from `scripts/art/generate-combinada-art.mjs` and `public/assets/combinada/art-manifest.json`: 23 authored geometry systems, 14 deterministic low-resolution texture families, 27 base Charm mappings and four fused props. Five physical Shop bays, the separate Reserve terminal, phone/intercom, fusion press, thermal printer and expandable rack remain the spatial anchors.

The render stack is fixed at 640×360, nearest upscale, palette-limited textures, ordered dither, flat low-poly forms, restrained fog, one shadow light, ACES output and no bloom/post chain. Critical semantic text is not pixel-filtered.

## Audio and game feel

Continuous hum remains removed. Audio uses only bounded sources with phase ownership, mute/low/high buses, cooldowns and cleanup. The production cue map now explicitly covers hover, physical button, camera focus, board update, token movement and phone answer in addition to KICK OFF, printer, goal/VAR/cards, Shop, Charm, Reserve, Bank/Hold, Parlay Line, Perfect, Matchday close, target and run result.

Legacy thin sine recipes are normalized to fuller triangle transients. No persistent oscillator or crowd loop was added. The actual WebView2 smoke ended at `SRC 0 · OSC 0 · LOOP 0 · OWNER NONE` after a complete Safe run.

Feedback hierarchy remains event-based: selection/token motion is small; board/Charm/phone/Reserve/Fusion/Matchday events are medium; Bank, Perfect, BROKEN and run clear receive the strongest short response. There is no constant shake or flashing.

## Human-like browser gate

The final Playwright pass completed 52/52 tests in one serial run. It included:

- 12 complete Random Runs across policies plus two exact seed replays;
- all four complete Safe blueprints through assembled BROKEN states;
- x1 football-highlight inspection, x2/x4 deterministic equivalence;
- mouse raycasts, semantic keyboard route and desktop Alt shortcuts;
- five-offer Shop, replacement, upgrade, rack expansion, Active Charms and Fusion;
- Reserve, Close/Keep, Momentum, Bookie Call, Bank and Let It Play;
- mute, unavailable audio, reduced motion, Run It Back and console safety;
- 1280×720, 1600×900 and 1920×1080 without page overflow.

The highlight feed remains rapid and ticket-led; it does not restore a persistent TV or match simulation.

## Performance and deterministic smoke

Three-viewport production audit passed with zero overflow and zero console errors:

- reveal: 291 calls, 12,408–12,760 triangles;
- 159 geometries, 23 textures, 35 materials, 229 meshes;
- DPR 1, one shadow light, zero post passes, 640×360 buffer;
- headless Chromium sample: 24–25 FPS (software/headless evidence, not an actual-GPU benchmark).

The bounded 100-run deterministic smoke completed 100/100 with zero softlocks and 100 reconciled ledgers: 32 wins, 68 losses, 28.91 average final Cash and 14.73 average Plays.

Final verification: Svelte check 0 errors/0 warnings; Vitest 207/207 across 35 files; Playwright 52/52; web build passed; Tauri release/NSIS/MSI passed.

## Windows artifacts and smoke

- Portable: `src-tauri/target/release/combinada.exe` — 17.00 MB.
- NSIS: `src-tauri/target/release/bundle/nsis/Combinada_0.1.0_x64-setup.exe` — 12.17 MB.
- MSI: `src-tauri/target/release/bundle/msi/Combinada_0.1.0_x64_en-US.msi` — 13.16 MB.

The actual release EXE completed Random, side-board focus, Reserve, Shop inspection, run loss and Run It Back; then Safe Draw Engine, Charm purchase/inspection, Fusion, BROKEN, 67,505,184 Cash, audio cleanup and Run It Back. It closed through the normal window close path.

## Remaining issues

1. The center prediction layer is still more DOM-heavy than Shop, Reserve and phone.
2. The 790.75 kB main chunk remains above Vite's advisory threshold.
3. Headless performance is 24–25 FPS; actual tester-GPU frame-time evidence is still needed.
4. Charm props are procedural factories rather than unique hand-authored GLBs/UVs.
5. The unsigned local build may trigger SmartScreen and remains unsuitable for public distribution.
