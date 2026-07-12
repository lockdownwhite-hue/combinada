# COMBINADA — Implementation Handoff

Date: 2026-07-12  
Status: complete local game, human-UX convergence complete, and rebuilt for Windows.

> Latest release authority: `docs/COMBINADA_HUMAN_UX_CONVERGENCE_REPORT.md`. The current build fixes real pointer ownership, Shop click stability, board/text readability, progressive Charm inspection, Bank-window explanation, concise Run Select/loss/settlement screens, and the final 2026-07-12 Windows artifacts. Gameplay truth and economy remain unchanged.

## Latest human-UX convergence handoff

The latest human playtest overruled earlier automated optimism. The implementation now has a documented 0/10/20/30/40/50/90 layer map; all nine outcomes own their visible centers; decorative elements cannot intercept clicks; Shop hover cannot replace a clicked offer; equipped Charms are readable and progressively inspectable; Market Values and Parlay Lines use crisp exact text; the ticket explains why Bank is waiting/available/lost; and Run Select hides Safe blueprints until Build Lab is opened.

Use `?uxDebug=1` only for QA. It exposes DOM boxes, projected Three.js hotspots, focus, hover, selected object, topmost pointer owner, z-index and disabled/actionable state.

Final real-EXE evidence is under `reports/combinada-human-ux/exe/`. The actual 1600×900 mouse smoke covered Random and Safe entry, both side boards, selections/KICK OFF, Bank/Let It Play, Perfect Parlay, Matchday close, Shop stable selection and purchase, rack inspection, Bookie Call, continuation and clean close.

## Purpose

This document hands the current `nova-spike/` implementation to another ChatGPT or developer. It summarizes the last four major passes:

1. Complete Game Build
2. Cabinet Production Pass
3. Balance, Build and Self-Play Pass
4. Final Local Release and Windows Build

The active product is **COMBINADA**. `docs/COMBINADA_DIRECTION_V2.md` remains the product/design authority. Do not revive superseded Nova, Classic, or Pizarra rules as requirements.

## Current playable product

The default route is a complete English-first football gambling roguelite:

`Run Select → 6 Matchdays × 3 Plays → target payment → Shop after Matchdays 1–5 → final win/loss → Run It Back`

Each Play loads one Premier League fixture and presents three six-token reels:

- RESULT: Home / Draw / Away
- GOALS: 0–1 / 2–3 / 4+
- CARDS: 0–3 / 4–5 / 6+

The player selects one outcome per prediction module, prints a ticket, and presses the physical/semantic **KICK OFF** control. Immutable deterministic truth is presented as one short coherent football match. If Result and Goals both hit, the player chooses:

- **BANK NOW**: secure the displayed value and close the Play.
- **LET IT PLAY**: risk the banked amount for the full Perfect Parlay.

The renderer never owns truth, payouts, timing decisions, or ledgers.

## Pass 1 — Complete Game Build

### Architecture

The new game lives in `src/combinada/` and does not import Classic or Pizarra domain rules.

- `core/`: pure deterministic state, RNG streams, token bags, joint match truth, payout, economy, targets, ledger, Shop, rack, and 21 Charm hooks.
- `content/`: frozen club catalog, Charm definitions, Safe Run blueprints, tuning.
- `app/`: typed orchestration, public projections, clocks, commands, serialization.
- `ui/`: Svelte semantic interface and accessibility mirror.
- `renderer/`: read-only fixed-camera Three.js cabinet.
- `audio/`: phase-owned procedural WebAudio cues.
- `simulation/`: deterministic policy and fuzz runners.

State is versioned and JSON-serializable. Fixtures, truth, Shop, and flavor use isolated seeded RNG streams. Speed, audio, animation, Bank/Hold, and reduced motion cannot alter locked truth.

### Premier League catalog

- Dataset: `PL_2026_07_11`.
- All 20 clubs and frozen gameplay ratings were imported.
- Crest PNGs were extracted from `premier.zip` into individual runtime assets.
- Unicode and the zero-width Ipswich filename were normalized.
- Typed manifests and procedural fallback shields were added.
- The ZIP and network are not runtime dependencies.

### Modes and content

- **Random Run:** honest deterministic seeded mode, eligible for records.
- **Safe Run — Broken Build Test:** scripted, reproducible, records disabled.
- Four Safe blueprints: Draw Engine, Card Storm, Away Snowball, Hold Fortress.
- 21 data-defined Charms across Draw, Goals, Cards, Away, Protection, Streak, and Shop families.
- Three starting rack sockets, expandable to eight.
- Charm Shops contain three deterministic random Charm offers, upgrades, replacement, rack hardware, and one Cash reroll. One separate optional Bookie Call follows.
- Explicit Cash and Tickets ledgers; no duplicate credits.

Old QA modes remain available only through `?mode=classic` and `?mode=pizarra`.

## Pass 2 — Cabinet Production

The functional prototype cabinet was rebuilt into one authored physical object:

- worn chassis and recessed fixture cartridge bay;
- club crest plates;
- three cylindrical reel assemblies with hubs, axles, stops, glass, and token banks;
- ticket scanner and physical KICK OFF control replacing the former slot-machine lever;
- thermal printer mouth, paper feed, cutter, ticket, and tray;
- CRT inset, Cash/Ticket drums, target and seed plates;
- physical Bank/Hold plungers and decision shutters;
- opening Shop drawer and service bays;
- Charm props and a brass rack that physically extends from three to eight sockets.

Materials use worn black metal, aged cream plastic, dirty brass, thermal paper, rubber, and CRT glass. Lighting uses a warm work light, controlled CRT spill, targeted Charm lighting, one shadow-casting light, ACES tone mapping, sRGB output, and capped DPR.

Mechanical sequences were added for selection, ticket printing, lever pull/return, reel acceleration and three distinct stops, Bank/Hold focus, Shop travel, rack extension, payout rolls, Charm triggers, jackpot flashes, and run resolution. Reduced motion preserves every state transition.

Procedural audio was upgraded with layered lever, motor, stop, printer, crowd, hit, miss, Bank, Hold, jackpot, Charm, rack, Shop, target, and loss cues. Audio has mute/low/high, cooldowns, and phase cleanup.

Measured representative scene profile:

- 188 draw calls
- 31,116 triangles
- 92 geometries
- 7 textures
- 19 materials
- 94 meshes
- 1 shadow-casting light
- 0 post-processing passes
- approximately 58 FPS in the sampled browser run

No critical overflow or console errors were found at 1280×720, 1600×900, or 1920×1080. Production screenshots are in `reports/combinada-production/`.

## Pass 3 — Balance, Builds and Self-Play

### Audit

The headless audit ran 10,005 complete Random Runs across 15 policies. Every ledger reconciled and no simulation softlocked.

Current main tuning:

- Starting Cash: 40
- Pull cost: 5
- Matchday targets: 7 / 9 / 11 / 13 / 17 / 23
- Hit values for 1–5 tokens: 14 / 7 / 3 / 2 / 1
- Bank value: maximum of secured hit values and the public Cards fair-value estimate
- Cash reroll: 3
- Rack expansion prices: 4 / 5 / 6 / 9 / 13 Tickets
- Charm prices, Common / Uncommon / Rare / Cursed: 2 / 3 / 5 / 2 Tickets
- Upgrade prices: 2 / 4 / 6 / 3 Tickets
- Cash services: Extra 4, Reel 3, Debt 3, Spotlight 2

Policy clear rates:

| Policy | Clear rate |
|---|---:|
| High-token frequency | 46.2% |
| Low-token/high-value | 40.3% |
| Mixed value | 48.1% |
| Draw-focused | 32.5% |
| Goals-focused | 39.6% |
| Cards-focused | 36.3% |
| Away-focused | 42.4% |
| Protection-focused | 35.1% |
| Streak-focused | 44.4% |
| Shop/rack-focused | 37.2% |
| Always Bank | 35.8% |
| Always Hold | 39.6% |
| Quota-aware Bank | 39.6% |
| Random beginner | 35.2% |
| Charm-aware optimizer | 42.9% |

Bank eligibility settled near 25%, with an average Bank/full-parlay ratio around 53%. Neither always-Bank nor always-Hold dominates every objective.

Charm fixes included a functional visible token mutation for Spare Key, removal of duplicate service rerolls, a cap for Streak Book, broader Keeper’s Glove relevance, visible Wild Card downside, visible Shop triggers, and protection against late Safe Shops sabotaging their scripted builds. All 21 Charms appeared and triggered in plausible runs; Clean Record, Giant Killer, and Spare Key remain the narrowest.

### Safe Run stress results

All blueprints build visibly toward a Matchday 4 breakpoint, fill eight rack sockets, and stress large-number presentation:

| Blueprint | Maximum pull | Final Cash | Notable stress |
|---|---:|---:|---|
| Draw Engine | 8.1M | 65.7M | 9 queued triggers |
| Card Storm | 4.2M | 36.0M | 10 late Perfects |
| Away Snowball | 5.7M | 53.1M | escalating Away chain |
| Hold Fortress | 3.0M | 14.4M | protected Hold payoff |

Browser self-play covered 20 full Random Runs: 13 clears, 7 losses, 319 pulls, 54 Bank offers, 14 Banks, 40 Holds, 88 Shops, 79 purchases, and 30 rack expansions. Every run restarted; there were no console errors or softlocks. All four Safe blueprints cleared through the UI, and three exact-seed replays reproduced correctly.

## Pass 4 — Windows Local Release

A minimal Tauri 2 wrapper was added under `src-tauri/`. Gameplay remains entirely in the Svelte/Vite frontend; Rust packages the web game only.

Desktop configuration:

- Product: Combinada 0.1.0
- Identifier: `com.combinada.local`
- Initial window: 1600×900, centered and resizable
- Minimum window: 960×540
- Dark preload background
- Release developer tools disabled
- Local HTTPS asset scheme

Scripts:

- `npm run desktop`
- `npm run desktop:build`
- `npm run assets:desktop-icon`

A clean custom icon source and generated Tauri icon sizes live under `src-tauri/icon-source/` and `src-tauri/icons/`.

Desktop-safe additions include seed copy with clipboard fallback, persisted audio and reduced-motion preferences, semantic keyboard equivalents, and release-safe local asset paths.

Important keyboard shortcuts:

- `Alt+R` / `Alt+S`: Random / Safe Run
- `Alt+H`, `Alt+D`, `Alt+A`: Result selection
- `Alt+1`, `Alt+2`, `Alt+4`: Goals selection
- `Alt+3`, `Alt+5`, `Alt+6`: Cards selection
- `Alt+K`: KICK OFF
- `Alt+B` / `Alt+P`: Bank Now / Let It Play
- `Alt+N`: continue
- `Esc`: close modal

### Human-response consolidation verification

- Svelte/TypeScript check: 0 errors, 0 warnings
- Vitest: 158/158 passing across 24 files
- Focused Combinada Playwright: 23/23 passing
- Human-response UI batch: 9/9, containing 20 Random runs, four Safe runs and three exact replays
- 5,010-run audit: every ledger reconciled, zero softlocks
- Production web and Tauri release builds: passed
- Main Combinada JS chunk: 693.87 kB minified / 186.35 kB gzip; advisory only
- Actual WebView2 smoke: Random KICK OFF/Live/decision/Shop/Bookie plus Safe/Perfect and clean close

The desktop smoke covered title/start, a Random pull, a complete six-Matchday Safe Run, Bank and Hold, target payment, Shop, Charm purchase/inspection, large payouts through 10.8M display, final recap, Run It Back with a fresh seed, and clean close.

### Release artifacts

- Portable executable: `src-tauri/target/release/combinada.exe` — 16.94 MB
- Recommended installer: `src-tauri/target/release/bundle/nsis/Combinada_0.1.0_x64-setup.exe` — 12.11 MB
- MSI: `src-tauri/target/release/bundle/msi/Combinada_0.1.0_x64_en-US.msi` — 13.10 MB

## Most important files

- `AGENTS.md` — local implementation rules and active authority.
- `docs/COMBINADA_DIRECTION_V2.md` — sole active product/design specification.
- `src/combinada/core/` — deterministic game rules and ledger.
- `src/combinada/content/` — clubs, Charms, tuning, Safe blueprints.
- `src/combinada/app/` — run orchestration and desktop helpers.
- `src/combinada/ui/` — Svelte game flow and accessible controls.
- `src/combinada/renderer/` — Three.js cabinet and mechanical presentation.
- `src/combinada/audio/` — procedural audio system.
- `src/combinada/simulation/` — fuzz and policy audits.
- `src-tauri/` — Windows wrapper and release metadata.
- `docs/COMBINADA_FULL_BUILD_REPORT.md`
- `docs/COMBINADA_CABINET_PRODUCTION_REPORT.md`
- `docs/COMBINADA_BALANCE_AND_QA_REPORT.md`
- `docs/COMBINADA_LOCAL_RELEASE.md`
- `docs/COMBINADA_KNOWN_ISSUES.md`

## Known limitations

- Windows binaries are unsigned, so SmartScreen may warn.
- WebView2 is required; the installer can bootstrap it.
- Runs are not saved mid-run; only audio and motion preferences persist.
- There is no dedicated in-game fullscreen toggle; maximize the window.
- Premier names and crests are for this private local prototype only.
- The 694 kB main JavaScript chunk could benefit from lazy loading.
- Audio and many Charm props remain procedural rather than final authored assets.
- Random seven/eight-slot racks are intentionally rare.
- Draw-focused and Shop/rack-focused policies remain below the strongest deliberate policy band.
- There is no updater, telemetry, backend, or network dependency.
- The MSI exists but has not received enterprise deployment testing.

## Handoff guidance

Do not rebuild the foundations before evaluating the shipped game. Start by launching the release executable or NSIS-installed build and playing one Random Run plus one Safe blueprint.

Recommended next work is a focused human playtest response pass, not another architectural reboot. Prioritize only evidence-backed issues involving:

1. first-pull comprehension and Bank/Hold hesitation;
2. Charm readability and discovery during a Random Run;
3. cabinet readability and performance on the target tester’s actual Windows hardware;
4. final authored audio/Charm props if the mechanics survive playtesting;
5. code splitting and signing only when distribution becomes relevant.

Preserve deterministic truth, isolated RNG streams, exact ledgers, semantic controls, and the one-fixture/three-reel repeated action. Do not allow renderer timing or presentation code to mutate game state.

## Final convergence — Clover adaptation and PS1 spatial release

The default route now integrates early Close/Keep, Reserve, escalating rerolls,
Momentum/Second Wind, four payout layers, permanent Bookie mutations, seven
Charm families, Active Charms and Fusion with the three-anchor PS1 booth.

Final evidence:

- 800 Random simulations: 800 reconciled, zero softlocks, 26.5% aggregate
  clears, 1,572 Bank offers, 778 Banks and 794 Holds.
- Policy clears: High 26%, Low 19%, Mixed 29%, Parlay Line 31%, Economy/Reserve
  13%, Charm-aware 19%, Always Bank 31%, Always Hold 44%.
- Parlay Line reached p99 Cash 812 versus High-token p99 60; the audit recorded
  734 Longshot Tickets.
- 12 distinct UI Random runs plus two exact replays: four clears, eight losses,
  9 Banks, 16 Holds and 12 successful restarts.
- All four UI Safe blueprints cleared between 6.6M and 129.3M Cash.
- 186 Vitest and 35 focused Playwright tests passed.
- Production render: 119 calls, 5,716 triangles, 11 textures, 640×360 buffer,
  one shadow light, no post-process and zero viewport overflow.
- Rebuilt EXE, NSIS and MSI. Actual WebView2 smoke completed Random loss, Safe
  clear, Fusion, cameras, boards, Bank/Hold, Shop/phone, Run It Back and zero
  surviving audio nodes.

The build is ready for local human testing, not public distribution. The next
decision should come from humans playing Random Run on target hardware.
