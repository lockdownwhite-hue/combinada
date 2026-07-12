# COMBINADA Full Build Report

## Delivered build

COMBINADA now defaults to a complete local Svelte 5 + Three.js game. The playable route is Run Select → six Matchdays with three Plays each → target payments → Shops after Matchdays 1–5 → final victory/defeat → Run It Back. `?mode=classic` and `?mode=pizarra` remain explicit QA routes and share no new domain rules.

## Source architecture

- `src/combinada/core/`: versioned deterministic state, isolated RNG streams, fixtures, token bags, immutable joint truth, payout, 21 Charms, Shop, ledger and run transitions.
- `src/combinada/app/`: typed session commands, sanitized view model and presentation clock.
- `src/combinada/ui/`: semantic Svelte controls, ticket, rack, Shop, Bank/Hold and final recap.
- `src/combinada/renderer/`: read-only fixed-camera Three.js cabinet and material/model factories.
- `src/combinada/audio/`: phase-owned procedural WebAudio cues.
- `src/combinada/content/`: frozen `PL_2026_07_11` club data and generated crest manifest.
- `src/combinada/simulation/`: deterministic full-run fuzz driver.

The renderer receives only public view data and events. It cannot choose outcomes, calculate payouts or inspect future truth.

## Premier asset import

`scripts/import-premier-assets.mjs` extracts the supplied local `premier.zip`, ignores `__MACOSX`, removes zero-width Unicode from the Ipswich filename, maps all 20 clubs, and generates individual 128 px/256 px PNGs plus typed and JSON manifests. Runtime does not read the ZIP or the network. DOM and 3D plates fall back to a procedural shield if a crest fails.

## Rules and economy

Each Play loads one fixture and three six-token reels: Result, Goals and Cards. Ratings determine visible bags; an isolated truth stream produces a coherent score and card total independent of picks. Hit values are 5→1, 4→2, 3→4, 2→8 and 1→20 Cash. Pulls cost 4 Cash.

Every ordinary hit contributes visible value. Two opening hits pause at Bank/Hold. Banking credits Result + Goals once. Holding risks that amount; a Cards hit pays `(Result + Goals + Cards) × 3`, while a miss pays zero unless an explicit Charm protects it. All Cash and Ticket changes are typed ledger entries.

Random Run starts with 40 Cash. Matchday targets are 6/8/10/12/15/20. Clearing earns 2 Tickets, Perfect Parlay earns 1, and one visible milestone Ticket can be earned per Matchday. Mandatory pull cost and spendable remainder remain visible.

## Run modes

Random Run uses honest deterministic fixture, truth and Shop streams. A displayed/entered seed reproduces the run; outcomes do not adapt to performance.

Safe Run is visibly marked `BROKEN BUILD TEST` and `TEST RUN — RECORDS DISABLED`. Draw Engine, Card Storm, Away Snowball and Hold Fortress curate bags, truth, currency, Shop paths and rack expansion through the same transition and ledger code. Late Safe payouts deliberately exceed seven digits to validate stacked triggers and overflow handling.

## Charms, Shop and rack

The complete 21-Charm catalog spans Draw, Goals, Cards, Away, Protection, Streak and Shop families. Effects alter visible future bags, reel value, saved value, holds, streaks, extra Plays, Tickets, Shop rarity or rack economics; locked truth is never rewritten. Each Charm is inspectable, serializable, upgradable to L2 and reports exact trigger text.

The rack begins at three sockets and expands physically/data-wise to eight. Shops use an isolated deterministic stream, 62/27/9/2 rarity weights, duplicate protection, Rare pity, visible Cursed costs, three offers, one service, upgrades, explicit replacement, one Cash reroll and optional exit.

## Cabinet, feedback and accessibility

The fixed long-lens scene contains an authored worn cabinet shell, crest cartridge, three cylindrical reels, six signals per reel, glass, thermal printer/tray, a real pivoting/drag-enabled lever, expandable brass Charm rail, Shop drawer, CRT, dynamic lights, shadows and event particles. Svelte mirrors every critical control and label. Keyboard play, visible focus, reduced motion, mute/low/high audio and x1/x2/x4 are supported. Procedural cues cover selection, printer, lever, reel motion/stops, hit/miss, Bank, Charm, rack, Shop, target, jackpot and defeat.

## Verification evidence

- Svelte/TypeScript: 0 errors, 0 warnings.
- Vitest: 134/134 passing across 18 files.
- COMBINADA Playwright: 12/12 passing, including complete Random and Safe runs, Bank/Hold, keyboard lever, Shop operations, exact seed replay, speed equivalence, settings and 1280×720 / 1600×900 / 1920×1080 fit.
- Visual actual-UI Safe Run: passed; nine phase screenshots saved under `reports/combinada-full-build/`.
- Production build: passed. Main COMBINADA chunk is 610.23 kB minified / 160.71 kB gzip.
- Fuzz: 1,000/1,000 completed and ledger-reconciled; 0 softlocks; 760 victories, 240 defeats, average final Cash 54.84 and average 17.02 Plays.
- Active instant-clock renderer at 1600×900: 153 calls, 12,752 triangles, 83 geometries, 2 textures, DPR 1, no console errors or page overflow.

## Remaining weaknesses

1. The procedural cabinet and Charm props are cohesive but still below authored final-asset quality.
2. Random Run's 76% simulated clear rate is generous and needs human-informed balance work.
3. The default-route Three.js chunk is above Vite's 500 kB advisory threshold; route-level/vendor splitting is a future optimization.
4. Charm stack ordering is deterministic and tested, but broken combinations need broader human discovery and tuning.
5. Premier names/crests are appropriate only for this private local prototype; distribution would require a licensing/fictionalization decision.
