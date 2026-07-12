# Unique Human Gameplay Convergence Implementation Plan

> **For agentic workers:** Implement inline in this session. The direct brief
> prohibits subagents and worktrees. Use test-driven-development for every
> behavior change and run the full verification matrix once at completion.

**Goal:** Make the existing Unique game understandable, fictional,
football-specific, build-driven, and survivable through visible deterministic
rules.

**Architecture:** Preserve the pure transition/session/Svelte/read-only Three.js
boundaries. Add focused Unique-only content and rule modules, retain compatible
internal outcome IDs where Base shares types, and expose all changed semantics
through typed public state.

**Tech Stack:** Svelte 5, strict TypeScript, Three.js, Vitest, Playwright, Tauri.

## Global Constraints

- Work only in `nova-spike`; keep `/` and `?mode=unique` on Unique and
  `?mode=base` on Base.
- Six Matchdays, three normal Plays, three fixture offers, Result/Goals/Cards,
  four Stamp positions, five Shop offers, exact ledgers and isolated RNG remain.
- No network runtime, external generation API, worktree, subagent, or Base
  gameplay refactor.
- Pips affect truth; Public affects payout only.
- Generate at most 12 screenshots and simulate at most 300 complete seasons.

---

### Task 1: Fictional league and Cards semantics

**Files:** create `src/combinada/unique/content/fictionalClubs.ts`,
`src/combinada/unique/core/marketBands.ts`, and focused tests; create
`scripts/generate-unique-crests.mjs`, PNGs, and a manifest; modify
`src/combinada/unique/core/unique.ts`.

- [ ] Add failing tests for the 12-club catalog, deterministic ten-club season,
  original crest paths, six-pip bags, new Cards labels/ranges, trait effects,
  rating calibration, truth frequency, and Public independence.
- [ ] Run the focused tests and confirm they fail for the missing Unique catalog
  and old Cards semantics.
- [ ] Implement the minimal modules and version bump, generate assets, and make
  focused tests pass.

### Task 2: Direct bonuses, Stamps, Shop flow, and build summary

**Files:** create `src/combinada/unique/core/stamps.ts` and
`src/combinada/unique/core/ticketBonuses.ts`; modify core, Stamp tests, Svelte,
and CSS.

- [ ] Add failing tests for all direct names/rules, recipes, automatic empty-slot
  installation, upgrades, explicit replacement, exact before/after, and build
  summaries.
- [ ] Confirm failures, implement minimal behavior, and make focused tests pass.

### Task 3: Reveal, settlement, Bank explanation, and league consequence

**Files:** modify `core/unique.ts`, `UniqueApp.svelte`, `unique.css`, and focused
core/Playwright tests; inspect only the authorized Base presentation/audio files
for reusable transient cues.

- [ ] Add failing tests for Bank available/skipped states, full-time facts,
  selection explanations, full-name headlines, and next-fixture consequences.
- [ ] Confirm failures, implement three-beat reveal and direct settlement copy,
  then make focused tests pass.

### Task 4: Economy, audit, and Build Lab

**Files:** modify core constants/settlement, `simulation/audit.ts`, its tests,
Build Lab UI/tests, and direct recipe copy.

- [ ] Add failing tests for affordability/build progression metrics and all six
  reported policy metrics.
- [ ] Confirm failures, tune transparently, run at most 300 seasons total, and
  retain exact ledger/softlock checks.

### Task 5: Human gates, documentation, and release

**Files:** update the two Unique Playwright specs, required authority/handoff/
release/known-issues docs, and create
`docs/COMBINADA_UNICA_HUMAN_GAMEPLAY_REPORT.md`.

- [ ] Exercise three random seasons, high-pip, Public-value, Stamp-aware, all
  three Build Labs, and exact replay with real pointers at 1600×900.
- [ ] Capture/review at most 12 named screenshots and correct comprehension,
  interaction, overflow, or console defects.
- [ ] Close `combinada.exe`; run Svelte/TypeScript, full Vitest, focused Unique
  Playwright, Base regression, production build, bounded audit, Tauri build, and
  rebuilt EXE smoke once.
- [ ] Record exact evidence and five honest remaining issues.

