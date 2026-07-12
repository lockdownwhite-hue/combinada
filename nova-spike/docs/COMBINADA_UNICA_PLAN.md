# COMBINADA UNIQUE — Implementation Plan

**Goal:** Deliver Unique Mode at `?mode=unique` while preserving the complete current game at `?mode=base`; promote Unique to default only after human acceptance.

**Architecture:** Keep Base Mode frozen in `src/combinada/`. Build Unique under `src/unique/` with pure deterministic core, typed content, Svelte orchestration/UI and a read-only Three.js presentation adapter. Reuse the club catalog, immutable assets, generic RNG primitives and booth materials deliberately; never import Base gameplay rules into Unique core.

**Stack:** Svelte 5, strict TypeScript, Three.js, Vitest, Playwright and Tauri.

## 1. Isolation and routing

- Add explicit `base` and `unique` routing in the composition root.
- Keep current `CombinadaApp` unchanged behind `?mode=base`.
- Add an empty Unique composition root behind `?mode=unique`; do not make it default.
- Add route contract tests proving Base loads and unknown/default routing remains conservative.
- Gate: Base screenshots and semantic start route are unchanged.

## 2. State, version and RNG

- Define versioned `UniqueRunState`, typed commands/events, JSON codec and sanitized public projection.
- Derive isolated streams for league selection, schedule, Crowd, player-fixture truth, auto-results, fixture offers, Print Shop, headlines and presentation.
- Add exact Cash/Ticket ledger entries and credit-once guards.
- Gate: same seed plus command list byte-reproduces public state and ledger.

## 3. Mini-league

- Select 10 clubs deterministically from `PL_2026_07_11`.
- Generate six valid round-robin rounds with five fixtures, one match per club per round and no repeated pairings.
- Resolve all fixtures, maintain position/points/GD/last-three/pressure, and generate one deterministic headline per Matchday.
- Test standings tie-breaks, bounded form/pressure shifts and auto-resolution independence from player choices.

## 4. Fixture choice

- Track played/unplayed Matchday fixtures and offer three deterministic unplayed choices before every Play.
- Expose only crests, names, positions, form, context badge, compact disagreement and payout ceiling.
- Ensure offers cannot inspect future truth and closing the Matchday resolves every remainder exactly once.
- Gate: three choices remain understandable with no Best/Safe/Recommended copy.

## 5. Model and Crowd

- Produce six-token base bags from ratings plus public league context.
- Generate fixed Matchday Crowd percentages from model, popularity, home bias, position, form and bounded Crowd RNG; normalize each market to exactly 100%.
- Implement configurable fixed-precision value-factor payout formula and exact rounding.
- Test token totals, percentage totals, deterministic noise, payout examples and Crowd/truth independence.

## 6. Stamp ticket

- Define four typed positions and the 15 data-defined Stamps with levels, counters, eligibility, before/after effects and trigger events.
- Apply Stamps to public bags/rules before truth lock; never after lock.
- Implement click Stamp → click position → confirm replacement; duplicate purchase upgrades in place.
- Test every base/upgrade effect, six-token preservation, trigger deduplication, serialization and locked-truth immutability.

## 7. Print Shop

- Add five deterministic offers after Matchdays 1–5, Ticket prices, Cash reroll, duplicate upgrades and explicit replacement.
- Keep Shop RNG isolated and click selection persistent across hover movement.
- Expose one compact current-impact Details projection without internal taxonomy.
- Gate: real-pointer regression buys the originally clicked Stamp after crossing another offer.

## 8. Ticket Bonuses

- Implement Controlled Win, Away Heist and Chaos as data.
- Detect only strongest completion; preview completed, closest compatible or none.
- Apply multiplier only to a held Perfect Ticket, never Bank or partial settlement.
- Test compatibility, priority, rounding, Double Print and Bank exclusion.

## 9. UI and booth integration

- Recompose the current fixed booth: fixture chooser/markets at Center, league board at Left, large stamped ticket at Right.
- Hide Base-only rack, Reserve, Momentum, phone, Fusion and five-line board in Unique.
- Add crisp Model/Crowd rows, four physical Stamp sockets, rapid highlights and existing Bank decision.
- Add actual-pointer bounding-box/topmost-owner tests at 1280×720, 1600×900 and 1920×1080.

## 10. Build Lab

- Script Home Control, Away Heist and Chaos Press with curated fixtures, Crowd, Shops, Stamp path and truth while using normal commands/ledger.
- Mark records disabled and show ordered Model → payout → Ticket Bonus → Stamp contributions.
- Gate: every build visibly assembles before its broken payoff and reproduces by seed.

## 11. Run Story

- Record compact run facts without leaking private truth.
- Rank facts by meaning and render at most five under Your Season, plus seed and Run It Back.
- Test champion, nemesis, lowest-Crowd hit, most-used prediction, largest payout, defining Stamp and survival-margin selection.

## 12. Tests and release gate

- During work, run only task-focused Vitest/Playwright routes.
- At completion run once: Svelte/TypeScript check, full Vitest, focused Base+Unique Playwright, production build, bounded policy simulation and Tauri build.
- Human gate: complete one Random Unique run, all three Build Lab paths, exact replay, Base Mode, mouse-only critical path and keyboard accessibility.
- Capture actual EXE screenshots for Run Select, fixture choice, Model/Crowd, stamped ticket, Bank/Let It Play, Print Shop, league table, Build Lab payoff and Your Season.
- Promote Unique to default only after all acceptance gates in `COMBINADA_UNICA.md` pass; otherwise keep explicit routes.

