# COMBINADA — Charm Engine Report

## Outcome

The existing Result / Goals / Cards game, Clover loop, spatial boards, economy, deterministic truth, and ledger were preserved. Charms now describe visible build engines: the rack exposes the dominant family mix, Market Values shows token/value changes, Parlay Lines shows Perfect-only engines, and every trigger persists in inspection and the final recap.

## Functional families and pools

The 21 base Charms are classified as **Frequency, Value, Multiplier, Parlay, Protection, Economy,** or **Active**. The catalog is still 12 Starter / 9 Advanced. Shops 1–2 favor broad Starter effects without guaranteeing a family; Shop 3 restores the full distribution.

Starter effects cover recurring token movement, visible stored value, Let It Play protection, pull refunds, repeated Goals value, extra Plays, and streak value. Advanced effects contain charged actions, Parlay retriggers, line/global multipliers, narrower protection, and Shop/rack rules. In the 800-run audit, 71.2% of offers were Starter (6,515 of 9,144).

## Active Charms

- **Lucky Coin:** one confirmed Wild token on a selected market per Matchday.
- **Spare Key:** deterministically regenerates one selected market from its isolated pre-lock RNG stream and requires the player to review that selection again.
- **Freeze Tag:** arms protection for the next streak-breaking miss.

Each has a physical pre-lock control, charge count, confirmation step, keyboard route, visible before/after trigger, and post-lock rejection. **RECHARGE** is a permanent Bookie Call: it restores one charge to every Active Charm and adds 3 Cash to the next target.

## Parlay and economy engines

Parlay Charms now preview their consequences before KICK OFF:

- **Line Booster:** +0.5 line multiplier.
- **Double Print:** first completed line each Matchday retriggers.
- **Copy Slip:** repeating the previous line adds Global Parlay multiplier.
- **Chaos Stamp:** boosts CHAOS and disables Bank for that Play.

Economy hooks are explicit: Streak Book raises the Reserve interest cap, Refund Stamp improves the first unused-Play close reward, Copy Slip discounts rack expansion, and Chaos Stamp grants the first Shop reroll free. These changes are surfaced in the affected board or control rather than only in payout math.

## Fusion Press

After Matchday 3, an eligible rare Shop service can consume two owned Charms for 5 Tickets and create one deterministic, serializable fused Charm:

- Draw Magnet + Double Vision → **Mirror Magnet**
- Open Game + Golden Whistle → **Goal Storm**
- Away Momentum + Giant Killer → **Road King**
- Safety Pin + Keeper's Glove → **Iron Ticket**

The Shop previews inputs, output rule, family, price, and rack impact. No automatic discard occurs.

## Safe Run communication

All four blueprints now expose `BUILD TARGET`, current step, next purchase, next permanent call, connection reason, and breakpoint. Their curated paths include an Active Charm or Fusion and preserve the existing `STARTING → ASSEMBLING → SYNERGY ONLINE → BROKEN` progression.

Safe stress remained deterministic and ledger-clean. Representative maximum payouts were: Draw Engine 72.9M, Card Storm 5.1M, Away Snowball 157.5M, and Hold Fortress 6M; all reached Matchday 4 breakpoints, rack capacity 8, and at least 11 queued triggers in the strongest case.

## Bounded Random audit

800 complete runs across eight policies produced:

- clears: 234/800 (29.3%);
- ledger reconciliation: 800/800;
- purchases: 3,181;
- Active uses: 114;
- Fusions: 8;
- completed Parlay Lines: 4,414;
- Bookie Calls accepted: 548/3,048 offers;
- largest audited rack: 5;
- dead base Charms: 0.

The current dominant trio is **Away Momentum, Refund Stamp, and Draw Magnet**. Frequency purchases (1,499) substantially exceed Value (423), Economy (394), Protection (317), Parlay (264), Active (185), and Multiplier (99); this is the clearest remaining tuning concern.

## Verification

- Svelte/TypeScript check: 0 errors, 0 warnings.
- Vitest: 183/183 passed across 30 files.
- Focused Combinada Playwright: 27/27 passed.
- Production build: passed; the existing Combinada application chunk remains large at 736.60 kB (199.15 kB gzip).
- 800-run Charm audit: passed with exact reconciliation.

## Remaining build issues

1. Frequency engines are bought far more often than Multiplier and Active engines; those rarer families need later human balance validation without flattening their identity.
2. Fusion is appropriately special but only occurred in 1% of automated runs; discoverability in ordinary play may be too low.
3. Random clear rate was 29.3%, below the earlier deliberate-policy target band; this pass did not retune the wider Cash/target economy.
