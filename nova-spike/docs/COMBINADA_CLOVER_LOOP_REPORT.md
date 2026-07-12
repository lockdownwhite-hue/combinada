# COMBINADA — Clover Loop Integration Report

## Scope and preserved checkpoint

The paused spatial-overhaul tree was preserved. The five Parlay Lines, three camera anchors, physical Market Values / Parlay Lines boards, spatial Charm objects, rapid highlight feed, removed persistent TV, and bounded transient audio remain intact. No Tauri or release packaging was run.

## Implemented loop

After a settled Play with enough Cash plus Reserve to cover the target, the game now pauses at `MATCHDAY_DECISION`:

- **Close Matchday** pays the target immediately and grants one Ticket per unused normal Play.
- **Keep Playing** advances without protecting the target; subsequent pull or Shop costs may remove coverage.
- Bonus Plays never create unused-Play Tickets.
- The final available Play still leads to mandatory target payment.

All target, Reserve and reward movements are typed ledger entries.

## Reserve

A physical Reserve/ATM control is available before KICK OFF. Deposits are explicit, cannot leave less than the next pull cost, are locked until Matchday close, and count toward target coverage. Closing returns Reserve, adds `floor(Reserve × 10%)` interest capped at 5 Cash, then debits the target. Reserve is deterministic and JSON-serializable.

## Shop rerolls

Rerolls now cost 3, 5, 8, then 12 Cash for every later reroll in the same Shop. The counter resets next Matchday. The next cost is always displayed. Reserve is a separate locked currency and cannot be spent by rerolls.

## Momentum / Second Wind

Zero-payout Plays add Momentum; positive payouts remove one unless Second Wind is already ready. At 3/3, the public meter remains ready until used. Before lock, Second Wind moves one token from the largest non-selected outcome to a selected outcome in the same market, keeps six tokens total, displays the before/after change, then resets Momentum. It cannot alter locked truth.

## Multiplicative build layers

Settlement now records and displays:

1. Outcome Value;
2. Result / Goals / Cards Market Multipliers;
3. strongest completed Parlay Line Multiplier;
4. Global Parlay Multiplier.

Market Multipliers affect successful outcome values, partial payout and Bank. Parlay Line and Global multipliers apply only to a held Perfect Parlay. Fixed-basis-point arithmetic and explicit flooring are used for Parlay layers. Ticket, Market Values, Parlay Lines and settlement views expose the layers.

## Permanent Bookie Calls

The old minor service call was replaced by eight data-defined permanent offers using an isolated RNG stream: Home Advantage, Back the Draw, Open League, Loose League, Sharp Lines, Market Boost, Free Stock and All In. Calls show benefit, downside, exact projected Cash/Tickets, optional market choice, persist in call history, affect future public bags/economy only, and appear in the final recap. Safe Run offers remain reproducible.

## Spatial usability fixes

- Raised the center camera control above the action rail.
- Moved the Safe build card away from the focused left-board header.
- Raised Charm replacement above the physical Shop drawer.
- Added compact Reserve, Momentum, multiplier and call-history readouts.
- Updated old browser routes for Matchday decisions, two-stage phone flow and the highlight-feed DOM.

## Bounded audit — 600 Random Runs

- Reconciled ledgers: **600/600**
- Clears: **138/600 (23.0%)**
- Reserve deposits / interest events: **214 / 214**
- Momentum ready / Second Wind used: **175 / 175**
- One-token selections: **8,299**
- Completed Parlay selections: **3,234**
- Phone offers / accepted: **2,398 / 234**
- Market Boost / Sharp Lines accepted: **40 / 18**
- Unused-Play Tickets: **1,224**
- Reroll spend: **855 Cash**
- Average decision Play: **1.44**

Policy clear rates: High+Close 5.3%, Low+Hold 33.3%, Mixed+Bank 33.3%, Parlay+Hold 29.3%, Reserve+Close 6.7%, Shop Greed 20.0%, Phone Build 17.3%, Random 38.7%. These policies are intentionally simple probes, not optimal agents.

## Verification

- Svelte/TypeScript: 0 errors, 0 warnings.
- Vitest: 175/175 across 27 files.
- Focused Combinada Playwright: 24/24.
- Production build: passed; existing 724.9 kB Combinada chunk warning remains.
- 600-run audit: completed with no softlocks and exact Cash/Tickets/Reserve reconciliation.

## Remaining problems and next pass

1. Early Close is mechanically clear but currently underpowered in simple conservative policies; its Ticket reward and target timing need a dedicated balance/comprehension pass.
2. Reserve is useful for protection but its opportunity cost is not yet visually contrasted strongly enough with upcoming Shop/phone spending.
3. Permanent calls are structurally meaningful, but Random policies do not yet evaluate their long-run synergy intelligently; acceptance metrics are behavioral probes only.

**Exact next recommended pass:** a bounded economy balance and human-comprehension pass for Close/Keep, Reserve opportunity cost, and permanent-call valuation, followed by the deferred final spatial art pass—not Tauri packaging yet.
