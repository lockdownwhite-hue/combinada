# AGENTS.md — Combinada

## Current phase

This repo is now a Phaser arcade-first playable prototype. Keep the pure
TypeScript core intact and iterate on the game canvas presentation.

## Combinada Arcade v0.3 rules

- Phaser is the main runtime.
- React is shell/debug only.
- No 3D.
- No return to dashboard/card-heavy DOM UI.
- No countdown timer. Pressure comes from objective + limited boletos + boss dates.
- Combinada is not a strict real betting simulator; it is a roguelite machine game inspired by combinadas.
- Default early boletos should have partial/tiered outcomes.
- All-or-nothing tickets should exist as a riskier mode, not the default first experience.
- No hidden all-or-nothing punishment in Fecha 1.
- Early game must be forgiving enough that the player reaches shop often.
- Core gameplay stays pure TypeScript where possible.
- Generated source sheets are art direction only, not runtime spritesheets.
- Do not crop AI source sheets unless the crop is obviously clean.
- Future visual assets should be individual transparent PNG/SVG files, not giant sheets.
- Do not create ugly placeholder SVG art as final visuals.
- Use clean procedural Phaser shapes only when they improve readability.
- Screenshots are for Codex self-QA only. Do not generate huge screenshot batches unless needed to check visual bugs.
- No long text in gameplay. One short hint line max.
- Always run typecheck, tests, lint, build, and e2e after meaningful changes.

## Project identity

Combinada is an original football parlay roguelite prototype with a trapped-room horror atmosphere.

Tone:

- Spanish-first, natural and lightly street-level.
- Use words like: cábala, mufa, cierre, boleto, combinada, la Casa, fecha, clásico, saldo, dinero, cuota, mercado.
- Avoid excessive Argentine slang: do not lean on guita, pibe, boludo, che, or dense local jokes.
- Avoid stiff neutral Spanish.
- Do not use real betting brands, real teams, real leagues, real clubs, real players, or copied UI from existing betting apps.
- Do not copy CloverPit assets, UI, room layout, item names, or story. We are using the trapped booth, escalating objective, and rule-bending item structure as genre inspiration.

## Tech stack

Use:

- Vite
- TypeScript
- React
- Phaser for the main playable presentation
- Tauri for the local desktop launcher/build
- Zustand for state
- Vitest for unit tests
- Playwright for browser smoke tests

Avoid:

- backend unless explicitly requested
- multiplayer implementation in the MVP
- real sports data APIs
- Three.js in the main playable runtime
- React dashboard/card layout as the main player experience
- free camera, 3D models, gray block prop work, or any 3D main-runtime work
- overly complex physics
- final art before the core loop works

## Architecture rules

- Core gameplay must be pure TypeScript under `src/game/core`.
- Core gameplay must not import React, DOM, Three.js, or browser APIs.
- All randomness must use deterministic seeded RNG.
- Run state must be serializable to JSON.
- Simulation state must be separate from rendering state.
- React may remain only as a shell/debug wrapper; Phaser owns the playable screen.
- Phaser scenes must use `src/arcade/bridge/coreBridge.ts` or another explicit bridge to reach gameplay state.
- Do not duplicate gameplay rules inside Phaser scenes.
- Save data should store run state and content IDs, never renderer objects.
- Add tests for:
  - RNG determinism
  - match probability generation
  - ticket payout calculation
  - cábala effects
  - run progression
- Content should be data-driven.
- Cábala definitions should be easy to add without changing engine code.
- Future multiplayer-ready architecture is allowed as an interface/design constraint, but no multiplayer implementation belongs in the MVP.

## MVP definition

The first playable must include:

- Phaser arcade cabina/machine shell
- terminal open immediately after starting a run
- generated matchday
- ticket builder
- at least 8 fictional teams
- at least 5 market types
- deterministic match resolver
- escalating cierre objectives
- limited boleto attempts per fecha
- boss dates / final boss date
- shop with at least 10 cábalas
- lose/win state
- debug panel
- balance simulation script

## Milestone order

1. Pure TypeScript core systems.
2. Graybox React UI.
3. 2.5D/UI-first cabina.
4. Shop/cábalas.
5. Run progression and fail/win.
6. Balance simulator.
7. UI/cabina visual pass.
8. Future multiplayer-ready architecture, with no multiplayer implementation yet.

## UX rules

- Do not use a real-time countdown as the main pressure system.
- Pressure comes from objective de cierre, limited boleto attempts, boss dates, risk/reward combinadas, and cábala synergies.
- Fecha 1 must teach pressure without surprise punishment.
- Early runs should usually reach the first shop when the player makes readable choices.
- Prefer partial/tiered ticket outcomes early; reserve all-or-nothing tickets for explicit high-risk modes.
- Never overwhelm the player with raw numbers first.
- Use flavor labels and readable hints.
- Keep gameplay copy short: one hint line max in the primary screen.
- Every loss should explain what failed.
- Every cábala should clearly say what rule it bends.
- Prioritize juice: ticket printer, CRT feed, phone calls, terminal flicker, late goals, VAR drama.

## Visual commandments

- Game-first, not dashboard.
- No scrolling in main gameplay.
- Fixed 16:9 canvas for the primary player experience.
- Text budget: max 8 words per primary label.
- No paragraphs in primary gameplay.
- One short hint line max during decision-making.
- Color/icon first.
- Boleto is always visually important.
- Market choices are chips, not cards.
- Screenshots must look like a game at a glance.
- Use screenshots for self-QA, not as a default bulk deliverable.
- Generated AI source sheets are visual direction/reference only.
- Runtime visual assets should be individual transparent PNG/SVG files.
- Do not use giant sheet images directly as runtime spritesheets.
- Do not crop source sheets unless the crop is clean and obvious.
- Procedural Phaser shapes are acceptable when they improve readability.
- Do not treat rough placeholder SVGs as final art.

## Verification

Before reporting done:

- run `npm run typecheck`
- run `npm run test`
- run `npm run lint`
- run `npm run build`
- run `npm run test:e2e`
- report commands and results

If scripts do not exist yet, report that clearly instead of inventing verification.
