SUPERSEDED — See `docs/COMBINADA_DIRECTION_V2.md`.

# Combinada Reboot Masterplan

Status: design authority for the next implementation passes.  
Product name: **Combinada**. No product subtitle is used or displayed.  
Language: English-first UI, system names, content, and feedback.  
Target: local desktop prototype, 16:9, keyboard and pointer playable.

## Direction

Combinada is a football gambling roguelite played through a physical 2D/2.5D betting cabinet. The player reads visible chances, builds one classic three-leg ticket, pulls a real lever, watches three short football reveals, and decides whether to bank a Cash Out or hold for the full payout. Between Matchdays, the player buys and combines Charms that reshape payout, protection, combo bonuses, Cash Out, and run momentum without changing match truth.

The reboot does not ask the player to become a football analyst. Team identity supplies flavor; the cabinet exposes the information required to make a decision:

- six visible chance pips;
- decimal odds;
- `Safe`, `Value`, or `Longshot`;
- the ticket's combined chance and return;
- one active Combo Bonus;
- every relevant Charm trigger.

The central fantasy is not “predict correctly because you know hidden football data.” It is “build a dangerous machine, lock it, and watch whether it pays.”

## Design pillars

1. **One readable bet.** Every Matchday produces one player-authored three-leg ticket. No secondary tickets or advanced markets in the first full version.
2. **Risk has a visible job.** Safe protects the run, Value connects combinations, and Longshot creates nonlinear upside and Charm fuel.
3. **Truth stays fair.** Fixture truth is planned independently of selections, Charms, animation speed, Cash Out, and run performance.
4. **The cabinet reacts.** A selection must depress a key, stamp the ticket, and update its Combo rail in under 250 ms.
5. **Live is the payoff.** Three concise reveals replace a ninety-minute simulation. One leg is always in focus.
6. **Cash Out is a sacrifice.** The cabinet compares guaranteed Bankroll with the exact upside being surrendered. It never recommends an answer.
7. **Charms author the run.** Three starting sockets create memorable builds; a costly late shop service can install a fourth.
8. **Runs are short and repeatable.** A complete six-Matchday run targets 10–15 minutes at x1 and materially less at x2/x4.

## Full run

A run contains exactly six Matchdays.

1. Choose `SAFE RUN` or `RANDOM RUN`.
2. Read five fixtures.
3. Select exactly three outcomes from different fixtures.
4. Set a stake and preview chance, odds, Combo Bonus, and full return.
5. Pull `LOCK & PLAY`.
6. Watch Leg 1, Leg 2, then Leg 3.
7. If the first two legs hit, pause for one Cash Out decision.
8. Settle the ticket and reconcile Bankroll.
9. After Matchdays 1–5, open the Charm Shop.
10. Buy, replace, upgrade, reroll, or save Bankroll.
11. After Matchday 6, compare Bankroll with the Run Goal.
12. Show the build, best payout, Cash Out history, decisive loss, and `RUN IT BACK`.

### Provisional Level 1 tuning

- Starting Bankroll: `$100`.
- Run Goal: `$250`.
- Matchdays: `6`.
- Fixtures per Matchday: `5`.
- Ticket legs: exactly `3`.
- Stake: `$5` minimum, `$10` default, `$40` hard cap, never above current Bankroll.
- Shops: after Matchdays 1–5.
- Starting Charm sockets: `3`.
- Optional fourth socket: one expensive service that can appear after Matchday 3.

These values are simulation hypotheses, not design promises. They may move only through disclosed tuning.

## The key decision economy

Each fixture distributes exactly six chance pips across Home, Draw, and Away. A single outcome can hold one to four pips.

| Pips | Role | Base odds hypothesis | Player meaning |
|---:|---|---:|---|
| 4/6 | Safe | 1.45× | Best survival chance, lowest ceiling |
| 3/6 | Value | 1.85× | Flexible connector with efficient return |
| 2/6 | Value | 2.75× | Stronger return with real exposure |
| 1/6 | Longshot | 5.25× | Low hit rate, highest scaling and jackpot access |

The ticket exposes both the combined hit chance and possible return. A Safe loss therefore reads as an understood risk, not a betrayal: `29% ticket chance · the 4/6 Home leg missed; Away landed`.

Longshots are tempting for four transparent reasons:

1. higher decimal odds;
2. stronger Combo Bonuses;
3. more Charm triggers and permanent run scaling;
4. target pressure—late rounds state how much a conservative ticket would leave short.

Safe remains correct when Bankroll is fragile or the goal is close. Value is the default combo glue and should own the best median outcomes. Longshot owns the top-end distribution, not the median.

## Combo Bonuses

Only the strongest natural Combo Bonus applies before Charms. This avoids stacked rule clutter while keeping construction meaningful.

| Combo | Requirement | Base multiplier |
|---|---|---:|
| Safe Stack | three Safe legs | 1.10× |
| Home Double | at least two Home picks | 1.15× |
| Full Set | one Home, one Draw, one Away | 1.35× |
| Odds Ladder | one Safe, one Value, one Longshot | 1.50× |
| Longshot Pair | at least two Longshots | 1.75× |
| Moonshot | three Longshots | 2.50× |

Copy is literal: `ODDS LADDER LIVE · PAYOUT ×1.50`. The cabinet always shows the next pick needed to complete a Combo.

## Match truth and football content

All five fixture outcomes are planned from a dedicated truth seed when the Matchday is generated. The planner reads team ratings, form recipe, home advantage, and the visible six-pip distribution. It never reads the player's ticket.

Charms may alter payout, protection, shop terms, Cash Out, or combo evaluation. They may not add goals, change winners, or reroll revealed or unrevealed truth.

`nova-spike/premier.zip` is present and verified. It contains 20 usable transparent PNG crests and 20 ignorable `__MACOSX` metadata entries. The local prototype uses the supplied club names and crests as its primary catalog. A build-time importer must normalize filenames, strip the hidden zero-width character in the Ipswich entry, ignore metadata, generate stable club IDs, and emit individual runtime assets plus a manifest. The ZIP is never a runtime dependency; missing or invalid crests fall back to generated club shields.

## Run modes

### Safe Run

Safe Run is a build laboratory, not a secretly favorable outcome mode.

- The player chooses one family: Control, Longshot, Combo, or Cash Out.
- The run uses a disclosed curated seed for that family.
- One compatible Common Charm is equipped for free.
- Every shop guarantees at least one compatible offer.
- Starting Bankroll is `$140`; the Run Goal remains `$250`.
- Each family preset has a fixed disclosed truth stream; its shop guarantees cannot inspect or modify that truth.
- Safe Run results are marked `LAB RUN` and do not count for future records.

Its purpose is to intentionally test a broken-build path and understand synergy quickly.

### Random Run

- Blank seed creates a new random seed using a platform entropy source.
- Entering a seed reproduces content, truth, shop offers, and flavor.
- No starting Charm.
- Unbiased deterministic shops.
- Starting Bankroll `$100`; Run Goal `$250`.

The seed is always visible in the cabinet crown and final recap and has a copy control.

## What survives from the current spike

### Keep

- Vite, Svelte 5, strict TypeScript, Vitest, Playwright, and PixiJS 8.
- Seeded RNG and isolated derived streams.
- Immutable outcome truth and sanitized public renderer snapshots.
- Centralized x1/x2/x4/instant clock.
- Semantic DOM for every critical label, score, amount, and action.
- Read-only Pixi atmosphere and top-down football vignette capability.
- Audio manager lifecycle, unlock, volume levels, cooldowns, and reduced-motion support.
- Thermal ticket, cabinet material language, deterministic simulations, ledger reconciliation, and keyboard tests.

### Rewrite

- Consolidate duplicated Classic and Pizarra cores into one reboot domain.
- Replace the mutable monolithic session with versioned state, typed commands, domain events, and pure selectors.
- Replace Spanish and invented terms with the English vocabulary in these documents.
- Replace partial Pizarra scoring with a classic all-or-nothing base ticket plus explicit Charm protection.
- Replace current patterns and tuning with the Combo Bonus table above.
- Replace current six hard-coded cábala branches with a typed Charm hook engine.
- Rebuild Match Board, Live, Cash Out, Shop, and final result around phase-specific cabinet composition.
- Retune all probabilities, odds, payout, shop, and target values through simulation.

### Discard

- Classic mode as a shipped comparison feature after reboot parity is proven.
- `Saldo`, `Fecha`, `Jugada`, `Boleto`, `Cábala`, `Pizarra`, `Agencia`, `Mufa`, `Ancla`, `Nexo`, and `Bomba` as player-facing system terminology.
- Old exact QA seeds and prototype totals as balance authority.
- The fixed four-fixture recipe and current extreme multiplier table.
- Current placeholder audio recipes and procedural Charm emblems as final content.
- Any effect that changes match truth or hides a rescue.

## Success gate

The reboot is ready for human playtest only when a new player can answer, without a tutorial wall:

1. What does my ticket need?
2. Why does this Longshot pay more?
3. Which Combo am I building?
4. What did my Charm change?
5. What do I guarantee by cashing out?
6. What do I gain by holding?
7. Why did I win or lose Bankroll?
8. What build would I try in the next run?

The intended emotional answer is: “I can play safer, but I can see the machine I could build if I push it.”
