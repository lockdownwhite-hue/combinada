# Unique v0.2 Human Gameplay Convergence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use `superpowers:executing-plans` inline. This task explicitly forbids subagents and worktrees.

**Goal:** Validate and converge the existing Fun Engine through real 1600×900 pointer play without adding a major system or changing renderer architecture.

**Architecture:** Preserve the v3 transition core, isolated RNG and current Svelte composition. Add only focused view-state/cadence needed for trigger and payout feedback; keep new gameplay rules in existing pure Unique modules and protect each observed failure with a smallest reproducing test.

**Tech Stack:** Svelte 5, strict TypeScript, Vitest, focused Playwright, Vite.

## Global Constraints

- Continue only on `codex/combinada-unica-v02-fun` and preserve Base at `?mode=base`.
- Use actual pointer movement at 1600×900; observe at least one Matchday at x1 and use x4 for repetition.
- Complete high-Chance, Home, Draw Pot, Away/value, multiplier, replay and four Build Lab routes.
- Maximum eight new screenshots and 120 additional audit runs.
- Do not run Tauri, installers, desktop smoke, screenshot suites or the historical E2E collection.

### Task 1: Human baseline

**Files:** inspect `src/combinada/unique/**`, focused Unique tests and latest human screenshots; create no production changes.

- [ ] Start the local browser build and bind an actual 1600×900 browser tab.
- [ ] Play the first fixture/market/Bank/Shop loop with pointer centers and record failures against the fifteen human questions.
- [ ] Complete one x1 Matchday before using x4.

### Task 2: Choice and Stamp legibility

**Files:** modify `UniqueApp.svelte`, `fun-engine.css`, existing core modules only when a real mechanical cause is found; update focused Vitest/Playwright.

- [ ] Add failing tests for redundant-copy removal, contextual fixture maximum, build fit, visible stores and exact upgrade before/after.
- [ ] Implement the smallest copy/layout/state exposure changes and replay fixture, Home, Draw and Away routes.
- [ ] Verify duplicate upgrade through real pointer interaction and save only the required evidence frame.

### Task 3: Trigger and payout cadence

**Files:** modify settlement view state in `UniqueApp.svelte` plus focused CSS/audio cue selection; do not change truth or renderer.

- [ ] Add failing tests for ordered cascade rows, reduced-motion completeness and named Stamp trigger state.
- [ ] Reveal hit values, perfect ×3, Fixture Bonus, Ticket Multiplier, direct Stamp Cash and final Cash in order.
- [ ] Replay Bank and Hold routes, a miss, a strong cascade and one x1 observation.

### Task 4: Labs, league and finale

**Files:** modify Build Lab blueprint data, focused core/UI tests and minimal headline/final flow.

- [ ] Add four demonstrations: Home Control, Draw Pot, Away Value and Multiplier Chaos using normal rules only.
- [ ] Ensure each lab has an upgrade, three named triggers, a fitting and rejected fixture, and a final cascade.
- [ ] Remove filler headlines, cap story at five causal facts and make Final Matchday/target/final movement explicit.

### Task 5: Feature checkpoint and full human replay

- [ ] Run targeted tests for changed behavior and replay all required human routes with pointer centers.
- [ ] Save at most eight named screenshots in `reports/combinada-unica-v02-human/`.
- [ ] Commit and push `feat: converge unique v0.2 human gameplay`.

### Task 6: Focused verification and report

**Files:** update the focused v0.2 Playwright suite and audit metrics; create `docs/COMBINADA_UNICA_V02_HUMAN_REPORT.md` under 1,200 words.

- [ ] Run once: `npm run check`, `npm run test`, focused v0.2 Playwright, `npm run build`, and an audit no larger than 120 additional runs.
- [ ] Record repetition, unique tickets, build divergence, Bonus variety, triggers, upgrades, stores, multipliers, payouts, Bank/Hold, deaths, ledgers and softlocks.
- [ ] Commit and push `test: verify unique v0.2 fun loop`, then confirm a clean tree.
