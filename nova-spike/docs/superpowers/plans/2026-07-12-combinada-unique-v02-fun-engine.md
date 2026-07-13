# Combinada Unique 0.2 Fun Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: use `superpowers:executing-plans` inline. This repository explicitly requires single-agent work.

**Goal:** Turn Unique v0.1 into a deterministic v3 roguelite whose fixture choice, tickets, Stamps and future state change meaningfully across a season.

**Architecture:** Keep `unique.ts` as the transition integration point while moving fixture recipes, Stamp runtime/effects, Shop composition and story contribution into four focused pure modules. UI reads serialized state and emits existing commands; renderer, audio production, Base and Tauri remain untouched.

**Tech Stack:** Svelte 5, strict TypeScript, Vitest, Playwright, Vite.

## Global Constraints

- Same v3 seed and command sequence reproduces the full run.
- Every selectable outcome has 1–4 Chance pips and every bag totals six.
- Truth locks before selections; Fixture Bonus, Stamps, Bank and Shop never rewrite it.
- Use targeted Vitest during development; run final gates once and audit no more than 180 complete seasons.
- Do not run Tauri, installer, desktop smoke or screenshot suites.

### Task 1: Fixture Bonus and zero-pip invariant

**Files:** create `core/fixtureBonuses.ts` and test; modify `marketBands.ts`, `unique.ts`, obsolete fixed-recipe tests.

**Interfaces:** produce `generateFixtureBonus(fixture, previous, seed): FixtureBonus`, `fixtureBonusProgress(bonus, selections)` and `fixtureBonusMultiplierBps(chanceBps)`.

- [ ] Add failing tests for positive pips, deterministic generation, variation, trait expression and risk ordering.
- [ ] Run the focused tests and confirm expected missing APIs/5-0-1 failure.
- [ ] Implement isolated recipe selection and attach the pre-Stamp bonus to every scheduled fixture.
- [ ] Re-run focused tests and commit `feat: add dynamic fixture bonuses and stamp engines` after Task 2.

### Task 2: Fifteen levelled Stamp engines

**Files:** create `core/stampEngine.ts` and test; modify `stamps.ts`, `unique.ts`, `stamps.test.ts`.

**Interfaces:** produce `createStampRuntime`, `applyPreLockStampEffects`, `resolveStampEffects`, `stampRuleAtLevel`, `stampUpgradePreview`, and serializable telemetry/contribution types.

- [ ] Add table-driven failing tests for all 45 level rules, locked-truth independence, stores, charges, telemetry and serialization.
- [ ] Implement current/next rules, multiplier basis points, direct Cash, protection, free Play/reroll and discounts through typed results.
- [ ] Integrate ledgers and events, run targeted tests, commit and push the first feature checkpoint.

### Task 3: Shop and fixture offer diversity

**Files:** create `core/shopLogic.ts` and tests; modify `unique.ts` and Shop tests.

**Interfaces:** produce `generateShopOffers(input): StampOffer[]` and `selectFixtureOffers(input): string[]`.

- [ ] Add failing tests for five distinct Shop roles, duplicate upgrade, outside-build option, deterministic replay and three distinct fixture offer intents.
- [ ] Implement role selection and deduplication without player-facing category labels.
- [ ] Integrate reroll isolation and offer refresh, then run focused tests.

### Task 4: Cascade, Bank and progression integration

**Files:** modify `unique.ts` and core tests.

**Interfaces:** centralize perfect settlement as `roundCashBps(baseCash, multiplierBps)` and expose one `ticketMultiplierBps` per Play.

- [ ] Add failing tests for formula order, partial-ticket exclusion, Bank exclusion, free Play, Hold protection and exact ledger reconciliation.
- [ ] Implement one-rounding settlement, runtime reset scopes and v3 serialization.
- [ ] Add final-Matchday state/copy behavior tests and make them green.

### Task 5: Story statistics and minimal UI exposure

**Files:** create `core/storyStats.ts` and test; modify `UniqueApp.svelte`, `unique.css`, `unique.ts`.

**Interfaces:** produce `recordStoryContribution` and `buildSeasonStoryStats`; render fixture recipe, Ticket Multiplier, upgrades, counters, direct payout badges and Final Matchday.

- [ ] Add failing defining-Stamp and Nemesis tests.
- [ ] Implement contribution tracking and history recipe IDs.
- [ ] Update semantic UI without changing booth geometry, palette, fonts or global layout.
- [ ] Remove exact-copy assertions that conflict with provisional UI and run targeted tests.

### Task 6: Audit, smoke and report

**Files:** modify `simulation/audit.ts`, audit tests and focused Unique E2E; create `docs/COMBINADA_UNICA_V02_FUN_ENGINE_REPORT.md`.

- [ ] Add failing metric tests for ticket repetition, recipe diversity, build choices, upgrades, triggers, cascades, payouts, deaths, ledger and softlocks.
- [ ] Run `npm run check`, `npm run test`, `npm run build` once each.
- [ ] Run one audit capped at 180 complete seasons and one focused browser route.
- [ ] Write the report under 1,200 words, commit `feat: diversify fixture choice and print shop`, push and confirm the tree is clean.
