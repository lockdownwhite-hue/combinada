# AGENTS.md — COMBINADA

This package is isolated from the parent project and legacy runtimes. New game code lives under `src/combinada/` and must not import Classic or Pizarra domain modules.

## Sole design authority

Combinada Unique 0.2 is the current product authority. For Unique, `AGENTS.override.md` and `docs/COMBINADA_UNICA.md` override the Base documents below. Unique remains the default route and Base remains preserved at `?mode=base`.

Current Unique copy, Fixture Bonus recipes and tuning, Stamp behavior, Shop weighting and audit results are provisional product evidence, not immutable contracts. Human play evidence overrides older exact-copy and fixed-recipe tests. During the Fun Engine task, the current Three.js presentation is frozen and Tauri packaging must wait for human gameplay approval.

`docs/COMBINADA_DIRECTION_V2.md` remains the Base authority. The superseded reboot documents and earlier Nova/Pizarra documents are historical reference only and must not drive Unique implementation.

`docs/COMBINADA_HUMAN_PLAYTEST_RESPONSE.md` is the narrow active override for Charm readability, starter discovery, risk rewards, Safe Run communication, and Charm Shop/Bookie Call separation; it does not replace the core game or architecture.

## Locked identity

- The only player-facing product name is **COMBINADA**.
- Player-facing language and system terminology are English-first.
- Never display Nova, Spike, Reboot, Pizarra, Machine, or The Machine as branding.
- The frozen local club dataset is `PL_2026_07_11`; gameplay performs no network requests.

## Non-negotiable game structure

- One fixture drives each Play.
- The player selects exactly one outcome from each reel: Result, Goals, and Cards.
- Every ordinary reel exposes exactly six honest probability tokens.
- Result resolves before Goals; Bank/Hold appears only after both selected outcomes hit; Cards resolves on Hold.
- A run contains six Matchdays and three Plays per Matchday, with a Shop after Matchdays 1–5.
- Cash and Tickets use typed ledger entries. Credits and debits apply exactly once.
- Random Run is honest and reproducible. Safe Run is visibly scripted, excluded from records, and demonstrates broken builds.
- The player begins with three Charm slots; capacity is data-driven through eight.
- Charms may change future bags or explicit rules but never rewrite locked truth.

## Architecture

- Svelte 5 and semantic DOM own critical text, commands, focus, menus, and accessibility.
- One fixed-camera Three.js scene owns the read-only physical cabinet presentation.
- Pure strict TypeScript owns seeded RNG streams, bags, truth, economy, Charms, Shops, transitions, and serialization.
- Renderer timing, speed, audio, and reduced motion never alter results.
- Premier crest imports are build/development tooling outputs; `premier.zip` is not a runtime dependency.

## Working discipline

- Work single-agent unless the user explicitly changes that rule.
- Use targeted tests during implementation and run full Combinada verification once near completion.
- Do not use parent, legacy, Tauri, or obsolete-mode rules to fill gaps.
- Preserve old modes behind explicit QA query parameters when practical.
