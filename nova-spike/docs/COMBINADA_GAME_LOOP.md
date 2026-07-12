SUPERSEDED — See `docs/COMBINADA_DIRECTION_V2.md`.

# Combinada Game Loop

## Screen flow

```text
BOOT / ATTRACT
  → RUN SELECT
  → MATCHDAY BOARD
  → LOCK & PLAY
  → LIVE: LEG 1
  → LIVE: LEG 2
  → CASH OUT, if eligible
  → LIVE: LEG 3
  → TICKET SETTLEMENT
  → CHARM SHOP, Matchdays 1–5
  → NEXT MATCHDAY
  → RUN RESULT, after Matchday 6
  → RUN IT BACK
```

No separate tutorial screen is required. The first Matchday teaches through disabled states, short causal labels, and physical response.

## 1. Boot and Run Select

The attract screen shows the cabinet powering on, `COMBINADA`, and two large controls:

- `SAFE RUN` — choose a build family and use a curated lab seed.
- `RANDOM RUN` — generate or enter a reproducible seed.

Secondary controls: seed entry, audio level, reduced motion, and controls. No lore paragraph.

## 2. Matchday Board

Five fixture cartridges occupy the cabinet's dominant surface. Each cartridge shows:

- supplied club crest or fallback shield;
- Home and Away club names;
- Home / Draw / Away keys;
- six visible chance pips distributed across the three outcomes;
- decimal odds;
- `Safe`, `Value`, or `Longshot`;
- a short Combo consequence when relevant.

Example key:

```text
DRAW
2/6 · VALUE
2.75×
COMPLETES FULL SET
```

The player selects exactly three outcomes from three different fixtures. Clicking the selected key removes it. Clicking another outcome in the same fixture replaces it.

The cabinet responds immediately:

1. key depresses;
2. probability chip travels to the ticket;
3. ticket line stamps;
4. Combo rail updates;
5. combined chance and return count to the new value.

## 3. Ticket

The thermal ticket is always visible during construction. It shows only decision-critical information:

- three legs;
- individual odds and chance pips;
- combined odds;
- combined ticket chance;
- active Combo Bonus;
- active Charm modifiers;
- stake;
- full return;
- Bankroll after stake;
- projected Bankroll if it hits;
- distance from the Run Goal.

The stake defaults to `$10` and changes in `$5` steps. Legality and payout live in the core, never in Svelte.

## 4. Lever: Lock & Play

The lever is the commitment ritual.

- It remains mechanically blocked until three legal legs and a legal stake exist.
- Pointer users click or drag it through one short arc.
- Keyboard users focus it and press Enter or Space.
- The accessible control is a semantic button regardless of its physical rendering.
- Pulling debits the stake exactly once, locks all selections, prints the ticket, shutters the Match Board, and powers the CRT.
- The same pull cannot be repeated and animation interruption cannot duplicate the debit.

The lever label is `LOCK & PLAY`. It never uses ambiguous verbs such as “submit” or “confirm.”

## 5. Live resolution

The ticket resolves one leg at a time. The full normal sequence should last approximately 9–12 seconds before an untimed Cash Out pause.

### Leg rhythm

Each leg uses four concise beats:

1. `SETUP` — clubs, selected result, and required outcome lock into focus.
2. `ATTACK` — a top-down highlight begins.
3. `DANGER` — ball, camera, crowd, and ticket lamp build pressure.
4. `REVEAL` — result lands and the ticket receives `HIT` or `MISS`.

Leg 1 targets 2.5 seconds, Leg 2 targets 3 seconds, and Leg 3 targets 4 seconds. x2 and x4 change timing only. Instant mode is test-only.

The CRT always states:

```text
LEG 2 OF 3
NEEDS DRAW
2/6 · 2.75×
```

After the reveal:

```text
HIT
DRAW LANDED
TICKET STILL LIVE
```

or:

```text
MISS
HOME LANDED
TICKET BROKEN
```

If a leg misses, the natural ticket is dead. Remaining results still reveal for clarity and Charm triggers, but `SKIP RESULTS` becomes available.

## 6. Cash Out

There is at most one offer per ticket. It appears only when:

- Leg 1 hit;
- Leg 2 hit;
- Leg 3 remains unrevealed.

This timing produces a simple, emotionally honest question: sell the live ticket or risk everything on one last outcome.

The CRT freezes completely. The unresolved ticket lamp remains lit above two physical choices:

### Bank now

- exact Cash Out amount;
- Bankroll after accepting;
- whether it reaches the Run Goal;
- `TICKET CLOSES`.

### Hold

- `$0` natural return if the last leg misses, unless a named Charm says otherwise;
- full return if it hits;
- Bankroll after a hit;
- last-leg pips and odds;
- active Combo and hold-specific Charm modifiers.

Buttons are `BANK $N` and `HOLD FOR $N`. No expected value, recommendation, timer, “safe,” or “best” label appears.

The quote uses public information only: stake, locked odds, first two public hits, last-leg visible probability, full return, and declared Charm modifiers. It cannot receive the hidden result.

## 7. Settlement

The ticket tray slides forward and resolves in order:

1. `STAKE -$N`;
2. each leg with selected result, actual result, and `HIT/MISS`;
3. Combo Bonus status;
4. Charm triggers in activation order;
5. `PAYOUT`, `CASHED OUT`, `REFUND`, or `$0`;
6. Bankroll before → after;
7. Run Goal gap.

The player may skip the animation after the first second. Skipping cannot change ledger entries or Charm trigger order.

## 8. Charm Shop

After Matchdays 1–5, a physical drawer opens inside the cabinet. It contains:

- three deterministic Charm offers;
- one service slot;
- current Bankroll and Run Goal gap;
- three starting sockets and any installed fourth socket;
- one reroll control paid with Bankroll.

Player actions:

- buy and equip into an empty socket;
- replace an equipped Charm when full;
- buy one offered upgrade for an owned Charm;
- reroll the three Charm offers;
- install a fourth socket when that late service appears;
- leave without buying.

The shop never forces a purchase. Every offer states one short build direction and one exact rule.

## 9. Matchday and run result

The crown displays `MATCHDAY 1/6` through `6/6`, Bankroll, Goal, gap, seed, and equipped Charms.

After Matchday 6:

- Bankroll at or above the goal: cabinet vault opens and displays `RUN CLEARED`.
- Below goal: cabinet loses power in stages and displays `THE HOUSE WINS`.

The recap shows:

- starting and final Bankroll;
- best natural payout;
- Cash Outs taken and declined;
- Charms and upgrades;
- most valuable trigger;
- strongest Combo;
- decisive failed leg if the run lost;
- seed;
- `RUN IT BACK`.

## Loop comprehension rules

- One dominant action per phase.
- Primary labels stay under four words where possible.
- No tutorial paragraphs during play.
- No important state exists only in color, sound, Canvas, or animation.
- The ticket remains the persistent authored object from selection through settlement.
- A Charm that cannot currently trigger is visibly dormant rather than silently ignored.
