SUPERSEDED — See `docs/COMBINADA_DIRECTION_V2.md`.

# Combinada Implementation Plan

## Delivery principle

The reboot must become fully playable early. The first implementation milestone is not a Match Board demo; it is a complete six-Matchday run with provisional visuals. Later milestones deepen Live, Charms, balance, and game feel without changing the basic route.

The current Classic and Pizarra modes remain temporary QA references until reboot parity. They are not product modes and are removed from the final composition after the reboot gate passes.

## Recommended code spine

```text
src/reboot/
  core/
    types.ts
    tuning.ts
    rngStreams.ts
    fixtures.ts
    ticket.ts
    combos.ts
    cashOut.ts
    charms.ts
    shop.ts
    ledger.ts
    transition.ts
  content/
    clubs.ts
    charms.ts
    combos.ts
    copy.ts
  app/
    selectors.ts
    privateTruth.ts
    clock.ts
    ports.ts
  ui/
    RunSelect.svelte
    Cabinet.svelte
    MatchBoard.svelte
    Ticket.svelte
    Lever.svelte
    Live.svelte
    CashOut.svelte
    Settlement.svelte
    CharmShop.svelte
    RunResult.svelte
  renderer/
    liveRenderer.ts
    effectsRenderer.ts
  platform/
    audio.ts
    clubAssets.ts
  simulation/
    balanceAudit.ts
    buildAudit.ts
```

Reuse shared utilities only after their contracts are ported through tests. Do not make `reboot/` import Classic or Pizarra domain types.

## Milestone 0 — authority and migration boundary

Goal: remove contradictory instructions before coding.

- Rewrite `nova-spike/AGENTS.md` for this reboot.
- Declare these five documents the active authority.
- Add a written technical decision for Svelte + PixiJS.
- Build the `premier.zip` inventory/import script, normalized club catalog, generated manifest, and fictional fallback.
- Inventory reusable shared modules: RNG, audio manager, motion helpers, browser clock, test utilities.
- Add the reboot route behind `?mode=reboot`; do not make it default yet.
- Freeze current Classic/Pizarra tests as regression references.

Acceptance:

- no reboot module imports a legacy mode;
- typecheck knows all three compositions temporarily;
- architecture and vocabulary are no longer contradictory.

## Milestone 1 — complete headless run

Goal: all six Matchdays, shops, Charms, Cash Out, and final goal work through pure commands before major UI work.

Implement in this order:

1. versioned run types, commands, events, and tuning;
2. isolated RNG streams;
3. five-fixture generation and immutable truth plans;
4. three-leg ticket validation, odds, Combo Bonuses, and stake debit;
5. public reveal progression and Cash Out;
6. settlement and ledger reconciliation;
7. sixteen data-defined Charms and typed hooks;
8. deterministic shops, purchase, replacement, reroll, upgrade, and fourth socket;
9. Safe Run / Random Run setup;
10. six-Matchday transition and final goal.

Acceptance:

- a command-driven run reaches win or loss;
- same seed and commands reproduce byte-equivalent public state and ledger;
- truth is unchanged by selections, Charms, Cash Out, shop actions, and speed;
- every Charm has direct unit coverage;
- 1,000 fuzzed runs finish or become honestly insolvent without invalid state.

## Milestone 2 — full playable cabinet

Goal: a player can complete the entire run through the browser from the start.

- Implement Run Select, Match Board, Ticket, Lever, basic Live, Cash Out, Settlement, Charm Shop, and Run Result.
- English-only player-facing copy.
- Use the imported local club catalog and supplied crests, with procedural fictional fallback for any failed asset.
- Expose seed, Bankroll, Goal, Matchday, and Charm sockets at all relevant phases.
- Implement pointer and keyboard routes.
- Preserve reduced motion and audio levels.
- Use simple provisional Live graphics; do not block the complete loop on final effects.

Acceptance:

- Playwright completes Safe Run and Random Run;
- six Matchdays, five shops, at least one purchase/replacement, Cash Out and hold, final result, and replay work;
- no primary scroll or clipping at 1280×720 and 960×540;
- no console errors or duplicate ledger entries.

After this milestone passes, make reboot the default route. Keep old modes available only through explicit QA query parameters until Milestone 6.

## Milestone 3 — Live centerpiece

Goal: watching is fast, clear, and emotionally worth doing.

- Rewrite the Pixi Live renderer around 12 highlight templates.
- Implement one focused leg, persistent ticket lamps, and setup/attack/danger/reveal beats.
- Add x1/x2/x4 and instant test clock.
- Add goal, save, miss, VAR, and final-leg audiovisual punctuation.
- Allow skip only after a ticket dies or the Cash Out decision resolves.
- Keep every required outcome and state in DOM.

Acceptance:

- player can identify focused match, required outcome, ticket state, and event consequence in every frame;
- x1/x2/x4 settle identically;
- no unrevealed truth appears in public snapshots or renderer inputs;
- normal ticket resolution stays within 9–12 seconds plus decision time.

## Milestone 4 — Cash Out and economy balance

Goal: `BANK` and `HOLD` both have defensible run-level reasons.

- Implement public-only quote breakdown and goal context.
- Add Cash Out Charm modifiers as separate lines.
- Generate QA seeds for attractive Bank, attractive Hold, and ambiguous states.
- Run at least 5,000 Cash Out opportunities and full-run policies.
- Tune Bankroll, Goal, odds, stake cap, quote factor, and shop prices together.

Acceptance:

- offer never leaks or changes truth;
- accepted payout is credited once;
- hold preserves the same result;
- quote/full-return and quote/stake distributions avoid trivial decisions in most runs;
- always-Bank and never-Bank are not universally dominant.

## Milestone 5 — Charm builds and shop depth

Goal: runs acquire recognizable identities and broken combinations.

- Complete all sixteen objects, upgrades, rarity weights, trigger effects, and cross-family feedback.
- Implement three sockets, replacement, and optional fourth socket service.
- Add build label derived from equipped hooks, not hand-authored pair names.
- Make every trigger visible at source and payout.
- Add Safe Run family guarantees.
- Run the 10,000-run build audit.

Acceptance:

- every Charm appears, is selected, and triggers in plausible runs;
- no dead offers in public-state optimizer audit;
- each major family changes selection, stake, Cash Out, or shop behavior;
- at least four three-Charm builds produce distinct pick distributions;
- no one build dominates all median, survival, and p99 metrics.

## Milestone 6 — cabinet game-feel pass

Goal: make the complete loop feel like one premium game object.

- Finalize cabinet phase transformations, lever, paper feed, shutters, score drums, particles, lighting, and Charm drawer.
- Produce or author individual Charm objects and reviewed club assets.
- Improve procedural audio recipes or add clearly licensed local cues.
- Add payout cadence, vault unlock, loss power-down, and fast replay.
- Remove obsolete product-facing Classic/Pizarra routes after comparison QA.

Acceptance:

- first viewport reads as a game without interaction;
- every action produces immediate mechanical response;
- effects never hide critical copy;
- reduced motion preserves comprehension;
- supported desktop sizes pass visual self-QA.

## Milestone 7 — self-play and human gate

Goal: decide whether to continue production, not merely whether tests pass.

- Run at least 50 complete actual-UI runs across distinct policies and seeds.
- Record selection mix, Combo, stake, Cash Out, Charm build, goal result, duration, console errors, and softlocks.
- Run directed human tests with first-time players.
- Ask players to explain why they chose each leg, Cash Out, and Charm.
- Fix only P0/P1 clarity, fairness, ledger, clipping, or obviously broken tuning issues.

Gate questions:

1. Does a player understand the ticket without a tutorial?
2. Does Value compete with Safe and Longshot?
3. Does Live create anticipation rather than waiting?
4. Does Cash Out cause hesitation?
5. Can the player name their build after Matchday 4?
6. Does a loss explain itself?
7. Does the player voluntarily choose `RUN IT BACK`?

## Test plan

### Unit and property tests

- RNG determinism and stream isolation;
- pip distributions and odds bounds;
- truth independence from selections and Charms;
- ticket validation and immutable lock;
- Combo detection and priority;
- fixed-precision payout and ledger reconciliation;
- Cash Out public-state isolation and bounds;
- accept/hold credit-once behavior;
- every Charm base and upgraded hook;
- hook ordering, stacking, conflicts, and deduplication;
- deterministic shop offers and rerolls;
- socket purchase/replacement/expansion;
- Safe Run guarantees without truth changes;
- Random Run seed reproduction;
- six-Matchday progression, insolvency, goal win/loss, replay;
- JSON round trip and schema version migration.

### Simulation

- 10,000+ full runs;
- strategy and build distribution reports;
- dead-choice and dominant-build gates;
- Cash Out distributions;
- shop reach and insolvency;
- exact ledger reconciliation for every run.

### Playwright

- first-run comprehension;
- build, replace, stake, lever, and immutable ticket;
- each reveal state and speed;
- Cash Out accept and hold;
- dead-ticket skip;
- shop buy, replace, upgrade, reroll, and fourth socket;
- one Safe Run family path;
- seeded Random Run reproduction;
- run win, loss, insolvency, and replay;
- keyboard-critical route;
- audio and reduced motion;
- 960×540, 1280×720, 1600×900, 1920×1080;
- no console errors, primary scroll, or critical overlap.

## First versus later

### Implement first

- full deterministic six-Matchday state machine;
- one currency and exact ledger;
- five fixtures, three legs, Combo Bonuses;
- lever, Live, one Cash Out, settlement;
- all sixteen Charm definitions and hook contracts;
- three sockets and basic Shop;
- Safe Run, Random Run, visible seed;
- complete browser route and tests.

### Leave until the loop proves itself

- online services and leaderboards;
- public distribution/licensing work;
- live football data;
- campaign map, bosses, phone, narrative, or daily challenge;
- advanced betting markets;
- multiple simultaneous tickets;
- permanent unlock trees;
- more than one optional extra socket;
- final high-resolution asset production;
- Tauri packaging.

The next coding pass should execute Milestones 0 and 1 together: establish the authority boundary and deliver the complete headless run before touching final presentation.
