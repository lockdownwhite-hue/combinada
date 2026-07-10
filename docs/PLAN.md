# Combinada Plan

## Current Rule

Combinada is now a Phaser arcade-first prototype. The current pressure model is objective de cierre plus limited boleto attempts, not a real-time countdown.

This document defines the path to a browser-playable prototype. Every milestone must preserve the boundary between pure game rules, UI presentation, and renderer code.

## Milestone 1: Pure TypeScript Core Systems

Goal: make the game playable as deterministic data without React, DOM, Three.js, browser APIs, or assets.

Scope:

- Seeded RNG.
- Fictional team model.
- Match generation.
- Market definitions.
- Probability and odds generation.
- Ticket building and payout calculation.
- Cábala effect interface.
- Run state model.
- Match resolver.

Acceptance criteria:

- Core modules live under `src/game/core`.
- Core code imports no React, DOM, Zustand, Three.js, or browser-only APIs.
- Same seed produces the same teams, fecha, odds, tickets, results, and run events.
- Run state is JSON-serializable.
- Unit tests cover RNG determinism, match probability generation, ticket payout calculation, cábala effects, and run progression.
- At least 8 fictional teams and 5 market types can be loaded from data.

## Milestone 2: Graybox React UI

Goal: expose the core loop in a plain playable browser UI before room polish.

Scope:

- App shell.
- Terminal-style matchday screen.
- Ticket builder.
- Results view.
- Shop placeholder.
- Debug panel.
- Zustand store that wraps serializable run state.

Acceptance criteria:

- A player can start a run, inspect a fecha, create a boleto, close it, resolve it, and continue or lose.
- First boleto flow can be completed quickly without tutorial text.
- UI uses flavor-first labels before raw numbers.
- Debug panel shows seed, run phase, saldo, objective, selected ticket, and resolver output.
- No Three.js dependency is required to play the graybox loop.

## Milestone 3: Arcade Cabina Presentation

Goal: put the loop inside a Phaser arcade-first betting machine without changing core rules.

Scope:

- Fixed 16:9 Phaser canvas.
- Central combinada machine.
- Physical boleto surface.
- CRT event display.
- Cábala slots.
- Objective and boleto-attempt pressure.
- No scrolling dashboard layout.

Acceptance criteria:

- Canvas renders in browser with stable desktop performance.
- Player can start, pick markets, close boletos, and resolve from the arcade screen.
- Phaser scene does not own core game state.
- Main gameplay has no scroll and no dashboard/card layout.
- Visual layout is original and does not copy another game's machine, UI, or story.

## Milestone 4: Shop And Cábalas

Goal: make between-fecha choices feel like roguelite rule bending.

Scope:

- Shop inventory generation.
- At least 10 cábalas.
- Cábala purchase/use flow.
- Clear rule text.
- Stack and timing rules.
- Basic backlash/mufa hooks.

Acceptance criteria:

- Each cábala is defined as data plus engine-recognized effect behavior.
- Adding a simple cábala does not require editing UI layout code.
- Player can buy and use cábalas between fechas.
- Every cábala explains what rule it bends.
- Tests cover representative cábala effects and edge cases.

## Milestone 5: Run Progression And Fail/Win

Goal: turn isolated boletos into a short run with pressure, closure, and endings.

Scope:

- Escalating objective de cierre targets.
- Limited boleto attempts per fecha.
- Boss dates and final boss date.
- Run phases.
- Phone call events.
- Loss explanations.
- First win state.
- Restart flow.

Acceptance criteria:

- A run can be won or lost without manual debug actions.
- Missing a cierre produces a specific fail explanation.
- Losing a boleto explains which leg failed.
- Running out of boletos below the objective fails the run.
- Advancing fechas increases pressure in visible ways.
- Restarting with the same seed reproduces the same run structure.

## Milestone 6: Balance Simulator

Goal: make odds, payouts, and run pressure tunable with repeatable evidence.

Scope:

- Script to simulate many runs.
- Configurable seed range and strategy assumptions.
- Aggregate reports for survival rate, average payout, bust reasons, cábala use, and run length.
- Balance report document updates.

Acceptance criteria:

- `scripts/simulate.ts` or equivalent can run without browser APIs.
- Simulator outputs deterministic results for a fixed config.
- Report highlights overpowered cábalas, dead markets, impossible targets, and boring dominant strategies.
- Balance targets are documented in `docs/BALANCE.md`.

## Milestone 7: Arcade Juice Visual Pass

Goal: give the prototype a strong original cursed-machine identity after the loop works.

Scope:

- Pixel/CRT treatment.
- CRT terminal treatment.
- Ticket printer feedback.
- Phone call presentation.
- Audio placeholders.
- Late goal/VAR drama juice.
- Payout breakdown and combo feedback.

Acceptance criteria:

- The game reads as one oppressive cabina with a central machine/terminal.
- Visual pass supports gameplay clarity.
- PS1 style is original and not a clone of another game's room, UI, or items.
- Core loop remains playable with visual effects disabled for debugging.
- Browser smoke test confirms the scene renders and the terminal is reachable.

## Milestone 8: Future Multiplayer-Ready Architecture

Goal: leave room for future social or multiplayer experiments without implementing multiplayer in the MVP.

Scope:

- Stable run seed and replay concepts.
- Serializable decisions/events.
- Content IDs instead of hardcoded display text in saves.
- Clear separation between local run simulation and presentation.
- Notes for future friend challenges, async ghosts, or shared seeds.

Acceptance criteria:

- No multiplayer server, lobby, matchmaking, realtime sync, or account system is implemented.
- Run logs can describe player decisions in order.
- A future shared-seed challenge could be built without rewriting core systems.
- Architecture notes live in `docs/FRIENDSLOP_FUTURE.md`.

## Cross-Milestone Verification

Before any implementation milestone is reported done:

- Run `npm run typecheck`.
- Run `npm run test`.
- Run `npm run build`.
- Run Playwright smoke test if available.
- Report commands and results.

If a script is not configured yet, say so directly.
