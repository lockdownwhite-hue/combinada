# COMBINADA — Charm and Clarity Report

Date: 2026-07-11

## Implemented response

The existing one-fixture, three-reel game and deterministic architecture remain. This pass changes how builds are discovered, understood, and connected to risk.

### Starter and advanced discovery

The catalog remains at 21 Charms but now has two explicit pools:

- Starter (10): Home Crowd, Draw Magnet, Open Game, Loose Ref, Away Streak, Safety Pin, Lucky Coin, Refund Stamp, Extra Time, Double Down.
- Advanced (11): Double Vision, Split Ticket, Keeper's Glove, Golden Whistle, Road Trip, Spare Key, Streak Book, Echo, Freeze Tag, Lucky Drawer, Twin Hook.

The Starter set favors broad pre-lock bag movement, understandable rescue, extra Plays, and a visible high-roll rule. Matchdays 1–2 teach through Starter offers. Later deterministic Shops mix both pools; Rare pity can introduce an Advanced Charm earlier.

Owned Charms are always buttons. Their inspection now shows exact rule, current counter/state, next trigger, latest trigger, base versus upgraded behavior, discovery pool, and affected reel/system.

### Trigger visibility

Pre-lock bag changes now enter the same ordered trigger queue as settlement effects. Numeric effects report the affected outcome and before → after value. Outcome buttons retain their source annotation, the rack exposes current state, settlement retains the queue, and ledger rewards use matching reasons.

The UI no longer treats a socketed Charm as a decorative object. It remains above decision overlays and can be inspected by pointer or keyboard. Spare Key, future-bag movers, payout changes, protection, streak rules, and Shop effects all provide visible feedback.

### Low-token incentive

The first selected one-token outcome that hits each Play immediately awards **+1 Ticket**, even if the later Perfect Parlay fails. It is capped at one per Play. Selection buttons, the thermal ticket, reveal trigger, settlement, Ticket counter, and ledger all expose the reward.

The selection ticket also compares Perfect Parlay Cash with the current Matchday target: `TARGET COVERED` or the exact remaining shortfall. High-token play still protects Cash; low-token hits now accelerate Charm purchases and rack growth.

### Safe Run communication

All four existing blueprints remain scripted and record-ineligible. Their persistent build strip now exposes target, step, next purchase, connection to an owned Charm, expected Matchday 4 breakpoint, and one of four states:

`STARTING → ASSEMBLING → SYNERGY ONLINE → BROKEN`

SYNERGY ONLINE appears before the first giant payout. Large Safe payouts retain their ordered Charm contributions rather than replacing them with only the final number. All four stress runs still clear, reconcile, reach an eight-slot rack, and cross their advertised Matchday 4 breakpoint.

### Charm Shop and Bookie Call

The Charm Shop now contains only Charm offers, inspection, purchase/upgrade/replacement, rack hardware when rolled, one Charm reroll, and Close Shop.

Cash services move to a separate post-Shop **Bookie Call**. A physical phone/intercom presents one optional deterministic offer with its exact cost, effect, and Cash after purchase. Accept and decline are explicit. Shop rerolls preserve the pending service and cannot change gameplay truth.

## 5,010-run audit

- Exact ledger reconciliation: 5,010 / 5,010
- Softlocks: 0
- Starter / Advanced offer mix: 44,537 / 18,364 (70.8% Starter)
- One-token selections: 49,092
- One-token hit rate: 16.6%
- Three/four-token hit rate: 52.8%
- Longshot Hit Tickets: 7,201, or 1.44 per run
- High-token policy: 44% clear; 12.71 Tickets earned/run
- Low-token policy: 35% clear; 13.81 Tickets earned/run
- Random beginner: 29% clear
- Visible Charm trigger records: 48,830
- Bookie Calls: 15,685 offered; 4,635 accepted (29.6%)

Every Starter Charm appeared, was purchased, and triggered in plausible runs. Starter trigger counts ranged from 235 for Lucky Coin to 11,278 for Draw Magnet. Double Down remained rare (765 appearances) but produced 453 visible Perfect/Bank-lock triggers. The Ticket incentive improved low-token purchasing power without overtaking high-token Cash survival.

## Verification

- Targeted deterministic core and application tests: passed during implementation.
- Safe stress: four blueprints cleared; maximum payout 8.1M; all ledgers reconciled.
- Svelte/TypeScript check: 0 errors and 0 warnings.
- Vitest: 154/154 tests passing across 23 files.
- Focused Combinada Playwright: 20/20 passing with one serialized WebGL worker.
- Production Vite build: passed; the existing large-chunk advisory remains.

## Remaining gameplay issues

1. The low-token Ticket advantage is meaningful but intentionally modest; another human test should determine whether +1.10 Tickets/run is felt strongly enough.
2. Advanced sequence Charms remain less immediately legible than the Starter pool and rely on inspection plus trigger history.
3. Bookie Call acceptance is healthy in simulation, but service desirability remains uneven because Debt Delay and Extra Play depend heavily on current Cash and target context.
