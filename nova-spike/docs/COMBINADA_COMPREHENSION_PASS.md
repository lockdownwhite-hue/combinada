# COMBINADA — Comprehension Pass

## Outcome

This pass preserves the existing fixture, Result / Goals / Cards, truth, run, economy, spatial room and build systems. It changes how the current decision is projected and explained. No tutorial screen, new mode or new gameplay loop was added.

## Bank Now / Let It Play

The decision now keeps the live ticket readable and explicitly names the two hits plus the unresolved Cards prediction. The unresolved block shows its selected band, public card count when the presentation has one, required state, visible tokens, Parlay Line, protection and one-token Ticket reward. The two actions now compare exact secured Cash, Cash after banking, target status, Bank at risk, total Perfect payout, additional upside and exact miss payout. It never invents a card count or presents expected value.

## Selection and side boards

The center has one `CURRENT PLAN` strip. It shows only the strongest completed line, the closest still-compatible line and its missing outcome, or `NO LINE YET`. A pure rules helper rejects recipes made impossible by already selected outcomes.

Market Values now opens with a direct build sentence such as `MORE DRAWS · REFUNDS · RESULT ×2`. Rows settle to outcome, tokens, effective Cash, market multiplier and one modifier; temporary before/after changes remain visible only during the change.

Parlay Lines uses three explicit Result / Goals / Cards slots. Incompatible recipes dim, the closest recipe receives one restrained highlight, a 2/3 recipe says `ONE PICK AWAY`, and every recipe says `PERFECT PARLAY ONLY`.

## Economy and Matchday decisions

The permanent HUD now contains Cash, Tickets, Target, Reserve and Matchday / Play; `Spendable` was removed. Shop and Bookie spending surfaces use the same explicit calculation:

`Cash − target coverage − mandatory pull cost = free Cash`.

Shop rerolls are now rejected by the core—not only disabled in UI—when they would consume target or mandatory-pull Cash. Close Matchday shows target payment, Reserve interest, unused-Play Tickets and remaining Cash. Keep Playing shows Plays left, required pull cost, remaining rewards and the exposed target.

## Five-offer Charm Shop

Every Shop now has five unique deterministic offers. In Shops 1–2, the first three positions have an 82% Starter weight; the remaining two use the full 58% Starter / eligible Advanced mix. From Shop 3, all five use the normal mix. Rerolls replace all five and preserve duplicate, rarity and pity rules.

One focused physical inspection area shows `WHAT IT DOES`, `CHANGES NOW`, `NEXT TRIGGER`, `WORKS WITH` and exact `UPGRADE`. The old generic `Full details` action was removed. The first rack expansion is now eligible from Matchday 3, aligning discovery with the intended Matchday 3–4 timing.

## First-run help

The first Random Run can show at most five dismissible one-line prompts at relevant interactions. Tips can be disabled, use local preference storage only, never affect deterministic state, and stop after the first completed Random Run.

## Bounded audit — 400 Random Runs

- Reconciled ledgers: **400/400**; softlocks: **0**.
- Clears: **109/400 (27.3%)**; this pass did not target win-rate tuning.
- Shop visits with five offers: **1,562/1,562**.
- Purchases: **1,518**; selected offer share: **19.4%**.
- Purchases by Matchday 1–5: **386 / 380 / 326 / 257 / 169**.
- First three-slot rack fill: **Matchday 3.23 average**.
- Pre-adjustment first expansion average: **2.26**; eligibility was then moved to Matchday 3 and locked by a deterministic test without exceeding the 400-run cap.
- Rerolls paid / blocked to protect commitments: **167 / 156**; spend **501 Cash**.
- Token selections: **1-token 2,463; 2-token 4,567; 3-token 5,379; 4-token 1,286**.
- Parlay Lines completed: **1,763**; Bank / Let It Play: **388 / 386**.
- Longshot Tickets: **339**; Reserve interest events: **174**.

Five offers improve discovery while automated policies still buy roughly one object per Shop rather than converging on an automatic complete build.

## Verification

- Svelte / TypeScript: **0 errors, 0 warnings**.
- Vitest: **191/191**, 33 files.
- New comprehension Playwright: **6/6**.
- Complete Combinada Playwright run: **38 passed**, then exposed three obsolete text/detail selectors. Those contracts were updated and re-run: **3/3 passed**. The entire ten-minute suite was not repeated after selector-only changes.
- Production build: **passed**. Existing large Combinada chunk warning remains: **761.00 kB / 206.35 kB gzip**.

## Remaining comprehension debt

1. `CURRENT PLAN` chooses by progress and multiplier when multiple untouched routes tie; human play may prefer a probability-aware tiebreak later.
2. Shop explanations are substantially clearer, but five physical objects plus five detail fields remain dense at 1280×720.
3. Reserve opportunity cost is now numerically reconciled, but first-run players may still need a clearer reason to deposit before they have seen one target close.
