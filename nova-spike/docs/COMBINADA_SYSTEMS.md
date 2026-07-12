SUPERSEDED — See `docs/COMBINADA_DIRECTION_V2.md`.

# Combinada Systems

## Domain model

The reboot uses one versioned deterministic run state and typed commands.

```text
transition(state, command, privateTruth)
  → nextState
  → domainEvents
  → ledgerEntries
```

The renderer receives a sanitized public snapshot. It cannot dispatch game commands, inspect future truth, calculate payouts, or advance time.

### Core entities

- `RunState`
- `RunMode`
- `Matchday`
- `Fixture`
- `OutcomeMarket`
- `DraftTicket`
- `LockedTicket`
- `TruthPlan`
- `PublicRevealState`
- `CashOutQuote`
- `TicketSettlement`
- `CharmDefinition`
- `CharmInstance`
- `CharmTrigger`
- `ShopState`
- `LedgerEntry`

All persisted state is data-only and JSON serializable.

## RNG and seed behavior

The root seed derives isolated streams:

- `fixtures:{matchday}`
- `truth:{matchday}`
- `presentation:{matchday}`
- `shop:{shopIndex}`
- `reroll:{shopIndex}:{count}`
- `flavor:{phase}`

Changing animation speed, audio, selections, stake, Cash Out, shop purchase, or Charm order cannot consume the truth stream. Same seed plus same commands reproduces the run.

Random Run creates a 64-bit printable seed such as `R7K2-MP9Q`. Safe Run uses named curated seeds such as `SAFE-LONGSHOT-01`. The visible short seed maps to a canonical internal seed.

## Fixture and ticket system

Each Matchday contains five fixtures. Home/Draw/Away markets share exactly six probability pips. Team ratings, form recipe, and home advantage feed the distribution; every strategic cue displayed must participate in that model.

The supplied 20-club catalog yields ten distinct clubs per Matchday and never schedules a club twice on the same board. Clubs may reappear on later Matchdays with a newly generated opponent and public probability profile. No live data or network call participates in generation.

The base outcome table is centralized in tuning. Decimal odds use fixed precision and a disclosed house-margin curve. Values are snapshotted into a locked ticket so later shop activity cannot mutate it.

Ticket rules:

- exactly three legs;
- one outcome per fixture;
- three different fixtures;
- stake debited on lock exactly once;
- immutable after lock;
- classic natural settlement: all three hit or natural payout is zero;
- explicit Charm rules may refund, bank, or multiply without changing results.

Payout order:

```text
base return = stake × combined decimal odds
combo return = base return × strongest natural Combo Bonus
charm return = ordered typed Charm hooks
final return = integer currency rounding policy
```

No silent caps or hidden rescues. If a technical maximum is required, it appears on the ticket before lock.

## Combo system

Natural Combo Bonuses are data definitions with requirements, priority, and multipliers. Only the strongest natural Combo applies. Charms can strengthen a named Combo or add a declared secondary modifier.

Priority at equal payout multiplier is:

1. Moonshot
2. Longshot Pair
3. Odds Ladder
4. Full Set
5. Home Double
6. Safe Stack

The UI previews progress for the best reachable Combo after every selection. It does not show six equally loud rules at once.

## Why Safe, Value, and Longshot coexist

### Safe

- highest individual hit chance;
- protects low Bankroll;
- creates the best chance of reaching a nearby goal;
- powers Control Charms;
- low natural ceiling.

### Value

- efficient middle odds;
- required by Odds Ladder;
- common bridge for Home/Draw/Away diversity;
- expected to produce the strongest median strategy before Charms.

### Longshot

- lowest hit chance;
- highest odds;
- nonlinear Pair/Moonshot bonuses;
- strongest permanent Greed scaling;
- useful when the run needs a large recovery;
- expected to have the highest zero rate and top percentile.

Balance must not make all three mathematically equal in every context. It must give each a legible moment where it solves the run.

## Cash Out model

Eligibility is a pure public-state predicate: two public hits and one unresolved leg.

Provisional quote:

```text
fair hold value = full locked return × last-leg public chance
offer = fair hold value × cash-out factor
offer = apply visible Charm modifiers
offer = clamp below full return and above zero
```

Starting cash-out factor hypothesis: `0.72`. The actual value must be simulated. Quote detail records base offer, each Charm delta, and final offer separately.

Accepting:

- credits the displayed amount exactly once;
- marks the ticket `CASHED_OUT`;
- later results cannot add or remove Bankroll.

Holding:

- credits nothing immediately;
- preserves the immutable last-leg truth;
- natural all-or-nothing settlement decides the return;
- hold Charms may add a visible multiplier or rescue.

Run Goal context is presentation-only and never changes the quote.

## Charm framework

The first full pool contains sixteen Charms across four readable families. Rarity affects price and offer weight, not hidden power.

Every Charm definition declares:

- ID and English name;
- family and rarity;
- one-sentence effect;
- typed hook;
- trigger scope and deduplication;
- base and upgraded values;
- conflicts or downside;
- visible event copy.

Charms never change fixture winners or scores.

### Control family

| Charm | Rarity | Base effect | Build role |
|---|---|---|---|
| Blue Chip | Common | Each Safe leg adds +10% to a natural winning payout. | Makes conservative tickets scale |
| Clean Sweep | Uncommon | A winning three-Safe ticket gains +35%. | Dedicated Safe payoff |
| Safety Net | Rare | First ticket each run with exactly one miss refunds 50% of stake. | Visible survival |
| Steady Hand | Uncommon | After a loss, the next ticket gains +8% per Safe leg if it wins. | Bounce-back consistency |

### Longshot family

| Charm | Rarity | Base effect | Build role |
|---|---|---|---|
| Rocket Boots | Common | Each Longshot leg adds +20% to a natural winning payout. | Immediate greed |
| Loaded Dice | Uncommon | Every Longshot leg that hits adds +5% to future natural payouts this run, cap +30%, even if the ticket loses. | Permanent run scaling |
| Redline | Rare | Longshot Pair bonus doubles; every Safe leg reduces payout by 10%. | Focused high-risk build |
| Moon Ticket | Cursed | Winning Moonshot pays ×2 again; all other winning tickets pay 25% less. | Broken-build ceiling with disclosed cost |

### Combo family

| Charm | Rarity | Base effect | Build role |
|---|---|---|---|
| Step Ladder | Common | Odds Ladder gains +0.25 multiplier. | Safe/Value/Longshot construction |
| Three Ways | Uncommon | Full Set gains +0.40 multiplier. | Home/Draw/Away construction |
| Copycat | Uncommon | Repeating the previous Matchday's Combo adds +30% payout. | Sequence planning |
| Chain Link | Rare | Each different Combo completed adds +0.10 to future Combo multipliers, cap +0.40. | Discovery and escalation |

### Cash Out family

| Charm | Rarity | Base effect | Build role |
|---|---|---|---|
| Brass Bell | Common | Cash Out offers gain +15%, shown as a separate line. | Reliable exits |
| Diamond Hands | Uncommon | Declining Cash Out adds +35% to the final payout if Leg 3 hits. | Makes holding painful and exciting |
| Exit Voucher | Uncommon | After accepting Cash Out, the next Charm purchase costs $10 less. | Turns exits into shop tempo |
| Last Call | Rare | If the unresolved leg is a Longshot, Cash Out and successful hold payouts each gain +20%. | Magnifies the final-leg dilemma |

### Example broken builds

- **Control:** Blue Chip + Clean Sweep + Safety Net.
- **Moonshot:** Rocket Boots + Redline + Moon Ticket.
- **Combo engine:** Step Ladder + Copycat + Chain Link.
- **Dealer:** Brass Bell + Exit Voucher + Last Call.
- **Pain trade:** Safety Net + Redline + Diamond Hands.
- **Last-leg jackpot:** Moon Ticket + Diamond Hands + Last Call.

The point of “broken” is visible compound scaling earned through constrained slots, not an undocumented exploit.

## Charm Shop

Shop generation is deterministic and weighted by rarity, owned family tags, and duplicate protection. Owned families influence but never fully lock offers.

### Base prices

- Common: `$12`
- Uncommon: `$22`
- Rare: `$36`
- Cursed: `$0`, with a visible downside
- Reroll: `$5`, then +`$5` each reroll in the same shop
- Upgrade service: `$18` plus rarity surcharge
- Fourth socket service: `$45`, eligible after Matchday 3, at most once

The shop shows three Charm offers and one service. A purchased Charm fills the first empty socket. At capacity, the player chooses a replacement; there is no automatic discard.

Each Charm can upgrade once. Upgrades improve its one primary number by roughly 25–40% and keep the same rule. Upgrades never add a paragraph of new behavior.

## Economy and ledger

Bankroll is the only spendable currency. Every mutation has a typed ledger entry:

- `RUN_START`
- `STAKE_DEBIT`
- `NATURAL_PAYOUT`
- `CASH_OUT_PAYOUT`
- `CHARM_REFUND`
- `SHOP_PURCHASE`
- `SHOP_REROLL`
- `CHARM_UPGRADE`
- `SOCKET_INSTALL`

Ledger reconciliation must equal visible Bankroll at every phase. Insolvency occurs only when Bankroll is below the `$5` minimum stake before Matchday 6.

## Mode rules

Safe Run and Random Run share the same truth, payout, Cash Out, and Charm hook code. Safe Run changes only starting conditions and deterministic shop guarantees. It cannot inspect future outcomes to select offers.

## Asset content adapter

Team content is provided through a typed `ClubCatalog` port.

- Primary local catalog: build-time output from the verified `nova-spike/premier.zip` archive.
- Fallback catalog: fictional teams and generated shields committed to the spike.
- Tests use fixture IDs and never depend on crest filenames.
- Missing crest, malformed PNG, unknown team, or absent archive falls back without changing game rules.

## Required balance audit

At least 10,000 deterministic Random Runs across:

- Safe-heavy;
- Value-heavy;
- Longshot-heavy;
- Combo-aware;
- always Cash Out;
- never Cash Out;
- goal-aware Cash Out;
- random beginner;
- each major three-Charm build.

Track:

- goal success;
- insolvency;
- average and percentile Bankroll;
- ticket win rate;
- Cash Out acceptance and offer/full-return ratios;
- pick distribution by role;
- Combo frequency;
- Charm offer, selection, trigger, and contribution;
- socket expansion frequency;
- dominant or dead builds.

Initial gates:

- Random Run goal success: 35–55% for deliberate policies.
- Random beginner materially below the best deliberate policies.
- Early insolvency below 10%.
- No family selected above 45% across unbiased optimal policies.
- Every Charm triggers in plausible runs.
- Safe has the lowest zero rate; Longshot has the highest p99.
- Value has a competitive median.
- Cash Out acceptance is not near 0% or 100% across all policies.
