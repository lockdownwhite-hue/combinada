# COMBINADA UNIQUE — Product Authority

Status: approved direction for Unique Mode.  
Displayed product name: **COMBINADA**.  
Internal route during development: `?mode=unique`.  
Preserved current game: `?mode=base`.

## 1. Executive direction

COMBINADA is a short football gambling roguelite where the player follows a miniature league that remembers every result, chooses which fixture to play, compares the machine's Model with the Crowd, prints three predictions, physically builds a run by stamping the ticket, decides whether to Bank or Let It Play, and finishes with a specific story about that season.

**BUILD THE TICKET. READ THE LEAGUE. BEAT THE CROWD.**

Unique Mode is not a manager simulation and not a reskin of Base Mode. Its strategic identity comes from choosing fixtures, reading a living public league, manufacturing Model/Crowd disagreement with physical Stamps, and pursuing one of three readable Ticket Bonuses. The player-facing name remains COMBINADA; Unique is an internal development label only.

Base Mode remains intact at `?mode=base`. Unique stays at `?mode=unique` until its human acceptance gates pass.

## 2. Run and repeated action

- English-first UI.
- Six Matchdays.
- Three normal Plays per Matchday.
- Cash, Tickets and increasing targets.
- Bank Now / Let It Play.
- Close Matchday / Keep Playing.
- Approximately 10–15 minutes at x1.
- x2 and x4 change presentation timing only.
- Same seed plus the same commands reproduces the complete public run.

Repeated action:

1. Read the league and the Matchday headline.
2. Choose one of three currently unplayed fixtures.
3. Compare visible Model tokens, Crowd percentages, payouts and Ticket Bonus route.
4. Select one Result, one Goals and one Cards outcome.
5. Apply any equipped Stamp effects visibly before truth lock.
6. Print the ticket and press KICK OFF.
7. Resolve Result, then Goals, then Cards through rapid football highlights.
8. If Result and Goals hit, Bank or Let It Play.
9. Settle Cash/Tickets and update the league.
10. Close the Matchday early or play another fixture.

## 3. Living League Lite

Each run deterministically selects 10 clubs from the existing private Premier League catalog. It generates six rounds of a valid round-robin schedule:

- five fixtures per Matchday;
- every selected club plays exactly once per Matchday;
- no pairing repeats within the six rounds.

All five fixtures resolve and update the table. The player actively plays up to three fixtures; unplayed fixtures auto-resolve when the Matchday closes.

Public club state contains only:

- table position;
- points;
- goal difference;
- last-three form;
- pressure level 0–2.

No players, injuries, transfers, contracts, formations, training or detailed manager simulation are included.

Form may move one Result token. Pressure may move one Cards token. Each change is public, bounded to one token, preserves a six-token market total, and names its cause before lock.

After every Matchday, show one short deterministic headline, such as `NEWCASTLE CLIMBS TO SECOND`, `PALACE LOSES THREE STRAIGHT`, `THE TITLE RACE TIGHTENS` or `HULL ESCAPES THE BOTTOM TWO`.

## 4. Fixture choice

Before every Play, present three currently unplayed fixtures from that Matchday. Each choice shows only:

- large club crests and names;
- table positions;
- last-three form;
- one short context badge;
- compact Model/Crowd disagreement;
- visible payout ceiling.

Clicking a fixture loads Result, Goals and Cards. Never label a fixture Best, Safe or Recommended.

Selection policy must remain deterministic and must not inspect future truth. The same seed and commands reproduce the offered fixture trio and chosen-fixture consequences.

## 5. Model vs Crowd

For each Result, Goals and Cards outcome:

- six physical tokens are the machine's **Model**;
- **Crowd** is a deterministic public percentage;
- payout is visible.

Crowd derives from the base model, club popularity, home bias, table position, form and bounded seeded noise. Each market's three Crowd values total exactly 100%. Crowd is fixed when the Matchday begins, never changes truth, and remains fixed even if Stamps later change the player's Model.

This lets the player deliberately create disagreement between Model and Crowd.

Initial configurable payout formula:

```text
modelProbability = tokens / 6
crowdProbability = crowdPercent / 100
valueFactor = clamp(modelProbability / max(crowdProbability, 0.05), 0.75, 2.0)
payout = max(1, round(existingBaseValue * valueFactor))
```

Normal presentation:

```text
HOME
● ● ● ● ○ ○
CROWD 74%
4 CASH
```

No expected value, recommendation or separate analytics panel is shown.

## 6. Truth boundary

For a player-selected fixture:

1. Build base public bags from club ratings and public league context.
2. Apply equipped Stamp effects to those public bags/rules.
3. Lock immutable match truth from the final public bags before the player selects an outcome.
4. Player selections cannot alter locked truth.
5. Crowd cannot alter truth.
6. Animation, speed, Bank and Shop cannot alter truth.

Auto-resolved fixtures use public base bags without player Stamps. Fixture offers, league schedule, Crowd, truth, auto-results, Shop, presentation and flavor use isolated deterministic RNG streams. Public state never leaks unrevealed truth.

## 7. Ticket as the build

Unique Mode does not use the Base Charm rack. The physical ticket has four visible Stamp positions:

- RESULT;
- GOALS;
- CARDS;
- SPECIAL.

Only one Stamp occupies each position. The player buys Stamps with Tickets.

Interaction:

1. Click a Stamp.
2. Click an eligible ticket position.
3. The physical Stamp presses onto the ticket.
4. Probability, value or rule changes visibly with exact before/after feedback.
5. No dragging is required.
6. Replacement requires explicit confirmation.
7. Buying a duplicate upgrades the equipped Stamp in place.

Every Stamp has a short object name, recognizable physical prop, one-sentence rule, visible current effect, one trigger animation and at most three levels.

### Starter Stamps

| Position | Stamp | Rule |
|---|---|---|
| Result | HOME INK | Move one Result token toward HOME before every Play. |
| Result | DRAW INK | Move one Result token toward DRAW before every Play. |
| Result | AWAY INK | Move one Result token toward AWAY before every Play. |
| Goals | TIGHT GAME | Move one Goals token toward 0–1 before every Play. |
| Goals | OPEN GAME | Move one Goals token toward 4+ before every Play. |
| Goals | GOAL ECHO | The first Goals hit each Matchday repeats its Cash value once. |
| Cards | CALM REF | Move one Cards token toward 0–3 before every Play. |
| Cards | LOOSE REF | Move one Cards token toward 6+ before every Play. |
| Cards | GOLDEN WHISTLE | The first 6+ Cards hit each Matchday repeats the Goals hit value. |
| Special | CROWD FADE | If Model exceeds Crowd by at least 15 percentage points, a hit gains 4 Cash. |
| Special | REFUND STAMP | Two hits out of three refund the Play cost. |
| Special | SAFETY STAMP | The first failed Let It Play each Matchday returns half of Bank. |
| Special | DOUBLE PRINT | The first completed Ticket Bonus each Matchday triggers twice. |
| Special | EARLY CLOSE | The first unused normal Play grants one additional Ticket at Matchday close. |
| Special | FAN FAVORITE | Consecutive hits with Crowd support of 65% or more gain 2 Cash; a miss resets. |

Stamp definitions, levels, counters, target policies and trigger deduplication are typed, data-defined, serializable and deterministic. Nothing changes a result after lock.

## 8. Print Shop

After Matchdays 1–5, open a physical Print Shop with five deterministic Stamp offers. Each offer shows its object, name, one sentence, level and Ticket price. Selection is click-persistent; hover never changes the committed offer. One compact Details view may show exact current impact.

- Reroll replaces all five offers and costs Cash.
- A duplicate upgrades the equipped Stamp in place.
- A full ticket requires explicit replacement.

Never show Setter, Scaler, Payoff, Engine, family scores, compatibility percentages or giant text cards.

## 9. Ticket Bonuses

Unique replaces the five Base Parlay Lines with three Ticket Bonuses printed on the physical ticket:

1. **CONTROLLED WIN ×1.5** — HOME + 0–1 GOALS + 0–3 CARDS.
2. **AWAY HEIST ×2.5** — AWAY + 0–1 or 2–3 GOALS + 0–3 or 4–5 CARDS.
3. **CHAOS ×5** — DRAW + 4+ GOALS + 6+ CARDS.

Show only the completed bonus, closest compatible bonus, or no current bonus. Represent it with three large icons and progress, without tactical prose. A Ticket Bonus modifies only a completed Perfect Ticket. Only the strongest completed bonus applies.

## 10. Bank Now / Let It Play

Preserve the current eligibility and deterministic settlement. The decision always keeps visible:

- two resolved hits;
- unresolved Cards selection;
- token chance;
- current Bank;
- full Perfect Ticket payout;
- exact result on miss;
- active Ticket Bonus;
- active Stamp protection;
- target impact.

Use direct copy:

```text
BANK 24
KEEP 24
TARGET COVERED

LET IT PLAY
RISK 24
HIT 36
MISS 0
```

Never recommend a side.

## 11. Build Lab

Player-facing Safe Run terminology is replaced by **BUILD LAB**. It contains three scripted, reproducible, records-disabled builds:

1. **HOME CONTROL** — Home Ink + Tight Game + Calm Ref + Double Print.
2. **AWAY HEIST** — Away Ink + Goal Echo + Calm Ref + Crowd Fade.
3. **CHAOS PRESS** — Draw Ink + Open Game + Loose Ref + Double Print.

Each visibly assembles, demonstrates Model/Crowd divergence, activates its Ticket Bonus, and reaches a clearly broken but ordered payout. Contributions must be shown before the total.

## 12. Run story

The final screen is **YOUR SEASON**. Choose at most five meaningful deterministic facts from:

- final champion;
- club that hurt the player most;
- lowest-Crowd successful read;
- most-used prediction;
- largest payout;
- defining Stamp;
- survival margin.

Examples: `HULL RUINED TWO OF YOUR TICKETS`, `YOUR BEST READ WAS PALACE AWAY AT 9% CROWD`, `CHAOS PAID ×84`, `DRAW INK DEFINED THE RUN`, `YOU SURVIVED WITH 3 CASH`.

Include seed and Run It Back. Full statistics may exist behind Details; never show a raw-stat wall by default.

## 13. Visual composition

Reuse the current fixed-camera PS1 booth. Do not add free movement.

**Center:** three fixture choices, selected fixture, Result/Goals/Cards, physical ticket, KICK OFF, rapid highlights, Bank/Let It Play.

**Left:** compact physical league table showing top, player-relevant and bottom clubs, form and current headline.

**Right:** large physical ticket, four Stamp positions, closest Ticket Bonus and focused Model/Crowd explanation.

**Print Shop:** five physical Stamp objects while the ticket remains visible.

Interaction is mouse-first; A/D navigation is never required. Critical information remains crisp. PS1 styling belongs to geometry, materials and environment, not readable text.

## 14. Scope locks

Keep in Unique Mode: Cash, Tickets, targets, three Plays, early close, Bank/Let It Play, seeds, x1/x2/x4, audio and reduced motion.

Hide in Unique v0.1: Charms, old rack, Fusion, Reserve, Momentum, Bookie Calls, Active Charms and the old five Parlay Lines. These remain untouched in Base Mode.

Defer: fictional league, Scouting Notebook, House Rules/Cursed difficulty, trade-off contracts, streamer integrations, multiplayer, live football data, players/transfers, Stamp adjacency, clauses/folds/seals, bosses and a full 20-team season.

## 15. Human acceptance gates

Unique cannot become default until real human evidence confirms:

1. A first-time player can explain fixture choice, Model, Crowd, three predictions and the ticket without a tutorial wall.
2. The player can identify what each equipped Stamp changes now.
3. Fixture choice produces meaningful hesitation in the first Matchday.
4. Model/Crowd disagreement is readable and tempting without an EV label.
5. Ticket Bonus progress is understood from icons alone.
6. Bank/Let It Play exposes the unresolved risk.
7. The league table/headline makes the run feel remembered without manager bloat.
8. Your Season tells a specific, seed-reproducible story.
9. Every visible pointer target works in the actual Windows EXE.
10. Actual EXE screenshots at 1600×900 show no clipping, overlap, blurred critical text, dead hotspot or Base-only system.
11. Deterministic replay and exact ledgers reconcile.
12. Base Mode still completes at `?mode=base`.

