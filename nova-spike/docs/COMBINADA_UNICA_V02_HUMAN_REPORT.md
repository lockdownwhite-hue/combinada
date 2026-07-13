# Combinada Unique 0.2 — Human Gameplay Report

## Verdict

The Fun Engine now changes actual decisions. At 1600×900, three fixtures presented different context, value, Fixture Bonus and build-fit reads. A Home build, Draw Pot build and Away build chose three different fixtures in five of six Matchdays on the same deterministic seed. The ordinary high-Chance season used six ticket combinations in seven Plays; one exact ticket repeated once (14.3%). `RUN IT BACK` reproduced every pick, settlement and story exactly.

The human verdict is **converged with one audit gate narrowly open**: the real routes diversified, but the bounded Stamp-aware audit averaged 3.8 unique tickets instead of the requested 4.0.

## Human play

Routes were played in the real browser with pointer movement. Matchday 1 was observed at x1; repeated checks used x4 or the instant test clock.

| Route | Decision evidence | Strongest payout |
|---|---|---:|
| High-Chance season | 6 unique tickets / 7 Plays; died on Matchday 5 | 33 Cash |
| Home Control | Home fit, Low Score/Few Cards, Bank then Hold, visible upgrades | 580 Cash |
| Draw Pot | miss stored 2; level 3 paid store twice; High Score/Many Cards chained | 1,682 Cash |
| Away Value | underbacked Away multiplier, Goal Replay, Against the Public | 269 Cash |
| Multiplier Chaos | High Score, Final Whistle and Accumulator streak to ×2.5 | 346 Cash |

All four Build Labs began with one Stamp, rejected at least two offered fixtures, bought visible upgrades, produced at least three named triggers, used normal arithmetic and remained records-disabled.

## Fifteen human questions

1. Three fixtures are genuinely different: **yes**.
2. Builds prefer and reject fixtures: **yes; 5/6 same-seed divergence**.
3. The exact ticket stops repeating: **yes in human play; audit remains slightly short**.
4. Stamp engine is readable without Details: **yes; rule, counter and fit remain on the ticket**.
5. Upgrade is obvious before purchase: **yes; object and slot glow, exact before/after, explicit button**.
6. Level visibly changes the Stamp: **yes; level and new rule update immediately**.
7. Stores, streaks and charges are visible: **yes**.
8. Fixture Bonus tempts without forcing: **yes; the high-Chance route repeatedly rejected recipes**.
9. Ticket Multiplier creates anticipation: **yes, strongest in Multiplier Chaos**.
10. Settlement explains multiplication: **yes; sequential cause cascade and Final Cash reconcile**.
11. Bank remains relevant: **yes; 83 Banks and 104 Holds in audit**.
12. Table affects choice: **yes; form/pressure consequences appear on the relevant fixture**.
13. Final Matchday feels final: **yes; explicit target announcement, final headline, table and story**.
14. Strong run creates a memorable broken payout: **yes; 580 and 1,682 Cash**.
15. Start another season: **yes for build discovery and exact replay; normal balance is still severe**.

## Root causes fixed

- Intermediate context copy could contradict the final market; only final causal values now render.
- An unrelated theoretical ceiling dominated fixture cards; `MAX PERFECT` now prices the shown recipe.
- Some capped Stamps disappeared from fixture comparison; they now show `4/6 → 4/6 · MAX`.
- Settlement exposed all arithmetic at once; perfect payouts now reveal one line at a time, pulse named Stamps and keep reduced-motion completeness.
- Build Lab had three old cartridges; it now has Home Control, Draw Pot, Away Value and Multiplier Chaos.
- Final story named an uncompleted Fixture Bonus instead of the played ticket; the same Away seed was replayed and correctly reported `AWAY · 2–3 · 3–4`.
- Redundant legends, duplicate Ticket/League labels, permanent Public percentages and tiny analytical detail were removed.

## Verification and audit

- `npm run check`: 0 errors, 0 warnings.
- `npm run test`: 47 files, 268 tests passed.
- Focused Playwright: 4/4 passed at 1600×900; pointer, keyboard/base launch, exact replay, overflow and console gates passed.
- `npm run build`: passed; one existing large-chunk warning remains.
- Audit: exactly 120 seasons; 44 clears; 0 ledger failures; 0 softlocks; 4.88 unique tickets/run; 23.3% exact repetition; 726 Fixture Bonus recipes; 78 upgrades; 7 multiplier events; payout p95 40, p99 138; Stamp-aware unique average 3.8.

Browser route: `http://127.0.0.1:5173/?mode=unique&seed=<SEED>`; Base verified at `/?mode=base`. Eight evidence images are in `reports/combinada-unica-v02-human/`.

## Five remaining issues

1. Stamp-aware audit diversity is 3.8, below the 4.0 gate.
2. High-Chance and Always-Bank policies clear only 10%; normal balance is harsh.
3. Normal audit consumed zero Draw/Away stores despite visible human Build Lab consumption.
4. Perfect cascades occurred only 11 times in 120 normal seasons; the memorable ceiling is rare outside Lab.
5. Production build still warns about the 580 kB RollingNumber chunk shared with historical surfaces.
