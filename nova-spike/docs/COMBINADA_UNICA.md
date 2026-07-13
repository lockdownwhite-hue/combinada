# COMBINADA — Unique Product Authority

Status: Unique 0.2 Fun Engine authority.
Displayed name: **COMBINADA**.
Default route: `/` or `?mode=unique`.
Preserved comparison route: `?mode=base`.

## 1. Product promise

COMBINADA is a short deterministic football-gambling roguelite about reading a fictional league, building one three-pick ticket, deciding whether to Bank, and shaping a run with physical Stamps.

**BUILD THE TICKET. READ THE LEAGUE. BEAT THE PUBLIC.**

Unique is an internal label only. It is not shown to players. The interface is English-first, direct and physical; comprehension comes from visible state and short consequences, not tutorial paragraphs or analyst jargon.

## 2. Season structure

- Six Matchdays.
- Three optional Plays per Matchday; the player may close early after covering the target.
- One selected fixture per Play.
- One Result, one Goals and one Total Cards pick per ticket.
- Cash pays for Plays and rerolls. Tickets buy and upgrade Stamps.
- Matchday targets are `7, 9, 11, 18, 28, 42` Cash.
- Print Shop after Matchdays 1–5.
- Final `YOUR SEASON` story after survival or insolvency.
- Build Lab provides four deterministic, records-disabled demonstrations.

The same version, seed and command sequence reproduces fixtures, public information, truth, Shops, table, headline, ledger and story. Speed, motion, audio and rendering never change results.

## 3. Original fictional league

The catalog contains twelve original clubs:

1. Greyport Rovers
2. Ironvale Athletic
3. Red Quarry FC
4. Saint Bruma
5. Cobalt City
6. Lantern United
7. Northline 04
8. Marrowgate Town
9. Ash Coast FC
10. Blackwater Rovers
11. Crown Borough
12. Dock Nine Athletic

Every seed selects ten of the twelve. The six-round schedule has five fixtures per Matchday. Every selected club plays exactly once per round and no pairing repeats in v0.1. Individual transparent crests live under `public/assets/unique/crests/`; Unique does not import official club assets.

Each club has bounded power, attack, defense, discipline, popularity, home advantage and two public traits. Strategic Chance changes come only from readable form, pressure and club matchup rules. Popularity traits may change Public support and payout but never match truth.

## 4. Repeated player action

1. Read the table, form, pressure and headline.
2. Choose one of three unplayed fixtures.
3. Read up to two direct matchup consequences.
4. Compare Chance and payout for all nine options; inspect Public only when it materially changes value.
5. Select Result, Goals and Total Cards.
6. Read the fixture-specific Bonus recipe, Ticket Multiplier and current build.
7. Press `KICK OFF`.
8. Watch Result, Goals and Cards reveal in order.
9. If Result and Goals hit, choose Bank or Let It Play with exact outcomes shown.
10. Read final score, all three hit/miss explanations and the settlement.
11. Close early or continue; then buy, upgrade or replace a Stamp.

## 5. Markets and player language

Each market always contains six Chance pips.

| Market | Outcomes |
|---|---|
| Result | Home, Draw, Away |
| Goals | 0–1, 2–3, 4+ |
| Total Cards | 0–2, 3–4, 5+ |

Player-facing rules:

- Filled pips are Chance; every selectable outcome retains at least one pip.
- `PAYS N CASH` is the exact base value of that pick.
- Strong matchups use bounded six-pip allocations such as 4/1/1; no selectable outcome reaches zero.
- Public shares total 100% per market and never change Chance or truth.
- Ordinary choices omit Public percentage. A payout shift of at least 2 Cash shows `UNDERBACKED +N` or `OVERBACKED −N`; exact Public belongs in Help, focus/details and Against Public inspection.
- No Model, Crowd, token, EV, safe, best or recommended language appears.

## 6. Truth and fairness boundary

1. Generate fixtures without reading player selections.
2. Build public bags from fictional club data.
3. Apply public form, pressure and equipped Stamp changes.
4. Lock immutable truth before the player selects an outcome.
5. Sanitize unrevealed truth from decision UI.
6. Resolve Result, Goals and Cards from the locked record.

Fixture offers, truth, auto-results, Public, Shop and flavor use isolated seeded streams. Bank and rerolls do not consume or alter outcome RNG. Stamps never rewrite a score or winner after lock.

## 7. Fixture Bonus and the physical ticket

The right-side ticket remains visible through selection, reveal, Bank, settlement and Shop. It shows:

- full fictional club names;
- Result, Goals and Total Cards picks;
- `BANK OPENS IF RESULT + GOALS HIT`;
- one deterministic Fixture Bonus and 0/3–3/3 progress;
- one visible per-Play Ticket Multiplier beginning at ×1.0 plus Accumulator;
- Result, Goals, Cards and Special Stamp positions;
- plain-language `YOUR BUILD` lines.

Each fixture receives one deterministic Result/Goals/Cards recipe before Stamps apply. Generation enumerates all 27 combinations, scores trait/context expression, avoids the trivial three highest-pip line, prefers variation from the previous fixture and selects from the best candidates with an isolated RNG stream. Pre-Stamp combined Chance sets the multiplier: at least 18% ×1.5, 10–17.99% ×2, 5–9.99% ×3, below 5% ×5.

Only a perfect ticket matching that exact recipe receives the Fixture Bonus. Stamps can improve its public Chance but never its locked truth. Final perfect payout is `(HIT VALUES ×3) × FIXTURE BONUS × TICKET MULTIPLIER + DIRECT STAMP CASH`, using centralized basis-point arithmetic and one rounding step. Partial tickets receive hit values and direct effects only. Bank excludes unresolved Fixture Bonus value.

## 8. Bank and settlement

Bank opens only when Result and Goals hit. The paused decision shows:

- exact current score;
- the two resolved hits;
- unresolved Cards pick and Chance;
- exact Bank amount;
- exact Let It Play hit and miss Cash;
- Perfect Bonus, protection and Ticket gain;
- target impact.

Settlement always shows final score, total goals, total cards and one direct explanation per pick. It distinguishes:

- `BANKED N CASH · CARDS NOT PLAYED`;
- `BANK OFFER DECLINED · CARDS PLAYED`;
- `BANK SKIPPED · RESULT MISSED`;
- `BANK SKIPPED · GOALS MISSED`.

A perfect payout reveals one cause at a time: Hit Values, Perfect Ticket, Fixture Bonus, Stamp Multiplier, named Stamp effects, Stamp Cash and Final Cash. Reduced motion keeps the same complete arithmetic without timed reveals. Misses resolve immediately.

## 9. Stamp engines and Print Shop

The ticket has one position for Result, Goals, Cards and Special. Buying into an empty position installs automatically. A duplicate upgrades in place. A different Stamp in an occupied position opens an explicit current/new comparison before replacement.

All Stamps have levels 1–3, exact current/next rules, serialized runtime counters and named trigger telemetry. Visible catalog:

| Position | Stamps |
|---|---|
| Result | Home Bias, Draw Pot, Away Streak |
| Goals | Low Score, High Score, Goal Replay |
| Cards | Few Cards, Many Cards, Final Whistle |
| Special | Refund, Safety Net, Double Bonus, Against the Public, Accumulator, Early Close |

Each offer shows object, name, rarity, Ticket price and exact current/next rule. Five deterministic and distinct offers fill connection, eligible duplicate upgrade, economy/protection, random and outside-build needs without exposing those categories. No Shop may collapse into one predetermined recipe. Duplicates show `UPGRADE AVAILABLE`, an exact `LV1 → LV2` preview and a distinct upgrade event.

Fixture offers are also build-aware: strongest equipped-Stamp fit, highest Fixture Bonus ceiling and strongest underbacked opportunity are selected and deduplicated. With no Stamps, offers favor different Result targets and risk tiers rather than a simple shuffle.

## 10. Build Lab

Build Lab is scripted, reproducible and excluded from records:

- `HOME CONTROL`
- `DRAW POT`
- `AWAY VALUE`
- `MULTIPLIER CHAOS`

Each route starts with one Stamp, offers visible duplicates and connections, and resolves through the ordinary Fixture Bonus, Ticket Multiplier and Stamp rules. The ticket visibly progresses through `FIRST STAMP`, `TICKET TAKES SHAPE`, `PERFECT BONUS READY` and `BROKEN TICKET`. Hidden Build Lab multipliers are forbidden.

## 11. League consequences, Final Matchday and story

The default table shows only position, full club name, form and points. Fixture cards show direct form/pressure Chance changes rather than permanent tiny analytics. Closing a Matchday resolves every unplayed fixture, updates all ten selected table rows and shows:

- the last played score and cards;
- up to three position movements;
- one full-name headline;
- a short next-fixture consequence when relevant.

Progress reads `1 · 2 · 3 · 4 · 5 · FINAL`. Matchday 6 is announced as `FINAL MATCHDAY`; after target payment the game shows the final table, champion, strongest ticket, defining Stamp, largest cascade and season story.

Story uses at most five facts from recorded contribution: Cash and trigger count per Stamp, stores consumed, Fixture Bonuses completed and club-specific Result reads/failures. Defining Stamp is the highest real contributor; Nemesis is the club involved in the most failed Result picks. The strongest line names the actual played ticket and names its Fixture Bonus recipe only when that bonus completed.

## 12. Presentation and accessibility

- Fixed-camera PS1-inspired booth; no free movement.
- Three.js renders the static booth offscreen and applies its raster as the root background, avoiding WebView compositor overlap while preserving the composition.
- Critical state and controls remain semantic DOM.
- Original crests are individual transparent PNGs.
- Pointer and keyboard interaction are supported with visible focus.
- x1/x2/x4 affect cadence only.
- Reduced motion, mute/low/high audio and 1280×720, 1600×900 and 1920×1080 no-overflow layouts are verified.

## 13. Scope locks

Unique includes the fictional league, nine markets, Cash, Tickets, targets, early close, Bank/Hold, Stamps, Shop, Perfect Bonuses, Build Lab, deterministic replay and final story.

Unique excludes Base Charms, rack, Fusion, Reserve, Momentum, Bookie Calls, old Parlay Lines, official clubs, live data, players, transfers, multiplayer, backend services and free-camera 3D. Base remains preserved at `?mode=base`.

## 14. Acceptance evidence

Unique 0.2 acceptance requires deterministic core tests, a maximum 180-run policy audit, production browser build and one focused browser smoke. Three.js and Tauri packaging are frozen pending human gameplay approval. Findings belong in `docs/COMBINADA_UNICA_V02_FUN_ENGINE_REPORT.md`.
