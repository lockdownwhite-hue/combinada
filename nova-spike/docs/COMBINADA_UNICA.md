# COMBINADA — Unique Product Authority

Status: implemented v0.1 authority.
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
- Build Lab provides three deterministic, records-disabled demonstrations.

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
4. Compare Chance, Public support and payout for all nine options.
5. Select Result, Goals and Total Cards.
6. Read the exact Perfect Bonus recipe and current build.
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

- `PIPS = CHANCE`.
- `PUBLIC = PAYOUT ONLY`.
- `PAYS N CASH` is the exact base value of that pick.
- Strong matchups may reach 5/6, but every market preserves a one-pip upset.
- Public shares total 100% per market and never change Chance or truth.
- No Model, Crowd, token, EV, safe, best or recommended language appears.

## 6. Truth and fairness boundary

1. Generate fixtures without reading player selections.
2. Build public bags from fictional club data.
3. Apply public form, pressure and equipped Stamp changes.
4. Lock immutable truth before the player selects an outcome.
5. Sanitize unrevealed truth from decision UI.
6. Resolve Result, Goals and Cards from the locked record.

Fixture offers, truth, auto-results, Public, Shop and flavor use isolated seeded streams. Bank and rerolls do not consume or alter outcome RNG. Stamps never rewrite a score or winner after lock.

## 7. The physical ticket

The right-side ticket remains visible through selection, reveal, Bank, settlement and Shop. It shows:

- full fictional club names;
- Result, Goals and Total Cards picks;
- `BANK OPENS IF RESULT + GOALS HIT`;
- the closest compatible Perfect Bonus and 0/3–3/3 progress;
- Result, Goals, Cards and Special Stamp positions;
- plain-language `YOUR BUILD` lines.

Perfect Bonuses apply only to a perfect three-pick ticket:

| Recipe | Multiplier |
|---|---:|
| Home + 0–1 Goals + 0–2 Cards | ×1.75 |
| Away + 0–1/2–3 Goals + 0–2/3–4 Cards | ×3 |
| Draw + 4+ Goals + 5+ Cards | ×6 |

A completed Perfect Bonus grants two Tickets. Only the strongest compatible recipe applies.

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

## 9. Stamps and Print Shop

The ticket has one position for Result, Goals, Cards and Special. Buying into an empty position installs automatically. A duplicate upgrades in place. A different Stamp in an occupied position opens an explicit current/new comparison before replacement.

Visible catalog:

| Position | Stamps |
|---|---|
| Result | Home Bias, Draw Bias, Away Bias |
| Goals | Low Score, High Score, Goal Replay |
| Cards | Few Cards, Many Cards, Card Bonus |
| Special | Against the Public, Refund, Safety Net, Double Bonus, Early Close, Popular Pick |

Each offer shows object, name, rarity, Ticket price and one direct sentence. Five deterministic offers appear. Owned build tags influence the pool while at least one outside-path offer preserves discovery. Reroll costs Cash and does not alter outcome RNG.

## 10. Build Lab

Build Lab is scripted, reproducible and excluded from records:

- `HOME / LOW SCORE / FEW CARDS`
- `AWAY / MID SCORE / MID CARDS`
- `DRAW / HIGH SCORE / MANY CARDS`

The ticket visibly progresses through `FIRST STAMP`, `TICKET TAKES SHAPE`, `PERFECT BONUS READY` and `BROKEN TICKET`. Broken payouts use bounded, visible arithmetic; hidden ×10/×100 multipliers are forbidden.

## 11. League consequences and story

Closing a Matchday resolves every unplayed fixture, updates all ten selected table rows and shows:

- the last played score and cards;
- up to three position movements;
- one full-name headline;
- a short next-fixture consequence when relevant.

`YOUR SEASON` selects five seed-specific facts: champion, best low-Public read, most-used pick, largest payout and defining Stamp. It includes the seed, `RUN IT BACK` and `RUN SELECT`.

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

Acceptance requires semantic Playwright routes, deterministic core tests, bounded policy audit, exactly twelve reviewed 1600×900 screenshots, production build, Tauri packaging and real EXE smoke. The current evidence and findings are recorded in `docs/COMBINADA_UNICA_HUMAN_GAMEPLAY_REPORT.md`.
