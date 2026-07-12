# COMBINADA UNIQUE v0.1 — Implementation Report

Date: 2026-07-12  
Route: `?mode=unique`  
Base comparison: `?mode=base`

## Architecture

Unique Mode is isolated under `src/combinada/unique/`. Its pure transition core owns the versioned state, league, truth, Crowd, Stamps, Shop, payouts, ledger, headlines and final story. `UniqueSession` is the command boundary. Svelte owns semantic controls and critical text. The fixed-camera Three.js booth is a read-only background and receives no truth or rules. The implementation deliberately adapts only the existing frozen club catalog, crest files, seeded RNG, base six-token bag generator, ClubCrest component and bounded procedural-audio layer.

Base gameplay remains untouched and explicitly routed through `?mode=base`. Unique is not the default.

## Playable loop

The shipped browser loop is:

`New Season → choose one of three fixtures → select Result / Goals / Cards → KICK OFF → rapid deterministic reveal → Bank or Let It Play when eligible → settlement → Close Matchday or Keep Playing → headline → Print Shop → next Matchday → Your Season`.

Six Matchdays, three normal Plays, Cash, Tickets, escalating targets, unused-Play rewards, speed ×1/×2/×4, audio levels, reduced motion, exact retry and Build Lab are playable. A transition-time insolvency gate prevents an unaffordable KICK OFF from becoming a UI softlock.

## Living League Lite

Each seed selects ten of the frozen Premier catalog clubs. The circle scheduler produces six rounds of five fixtures, with every club appearing exactly once per round and no repeated pairing. Player fixtures and auto-resolved fixtures update points, goals, goal difference, last-three form, position and pressure. Early closing resolves every remaining fixture exactly once. Form can move one public Result token; combined pressure can move one Cards token. Both changes are announced before selection.

The left physical board keeps the complete compact table visible and installs one deterministic headline after every Matchday. The final table supplies the season champion.

## Fixture choice, Model and Crowd

Every Play offers three unplayed fixtures. Each cartridge shows crests, names, table positions, form, Model/Crowd disagreement and payout ceiling. Choosing a cartridge loads nine selections.

Model remains six physical tokens per market. Crowd is generated once per fixture from Model, club popularity, home bias and isolated bounded noise, then normalized to exactly 100%. Crowd never feeds truth. Payout uses the configured bounded Model/Crowd value factor from the authority document. The normal row shows only outcome, six pips, Crowd percentage, Cash and the visible one-token Ticket reward.

Truth locks from the final public bags after league context and equipped Stamp effects but before selections. Tests prove selection and Crowd independence. Player truth, automatic results, offers, Shops, headlines and Build Lab use separate derived streams.

## Ticket Stamps and Print Shop

All 15 approved Stamps are data-defined across Result, Goals, Cards and Special positions:

- Home Ink, Draw Ink, Away Ink;
- Tight Game, Open Game, Goal Echo;
- Calm Ref, Loose Ref, Golden Whistle;
- Crowd Fade, Refund Stamp, Safety Stamp, Double Print, Early Close and Fan Favorite.

Probability Stamps visibly move tokens while preserving six. Rule Stamps add named settlement lines. Upgrades reach level three and improve their number. The physical ticket exposes four slots, equipped object names, levels and the current/closest Ticket Bonus.

The Print Shop presents five deterministic unique objects. Selection is click-persistent. Buying an owned Stamp upgrades it; occupying the same position shows an explicit replacement action. Rerolls cost Cash and replace the full offer set. The Shop contains no Base Charm taxonomy or systems.

## Ticket Bonuses and decisions

Unique implements only Controlled Win ×1.5, Away Heist ×2.5 and Chaos ×5. The ticket shows the strongest completed or closest compatible route. Multipliers apply only to a held Perfect Ticket.

Bank/Let It Play preserves the unresolved Cards line on screen with Model tokens, exact protected Cash, target impact, Perfect Ticket upside, active Ticket Bonus and Safety Stamp miss result. A held miss no longer falls through to an ordinary partial settlement; this browser-found regression now has a focused test.

## Build Lab

Home Control, Away Heist and Chaos Press are deterministic, records-disabled cartridges. Each starts with its defining Ink Stamp, offers the planned pieces through scripted Shops, fixes coherent public match truth, and shows four build stages: Model Shift, Crowd Disagreement, Ticket Bonus and Broken Payout. Home Control was played through all six Matchdays in the real UI. Late Build Lab Perfect Tickets receive an explicit large multiplier line after the normal value, ×3, Ticket Bonus and Double Print lines.

## Your Season

Every run finishes with at most five seed-reproducible story facts selected from champion, nemesis, lowest-Crowd hit, most-used prediction, largest payout, defining Stamp and survival margin/failure. It includes the seed, Run It Back and Run Select. The normal recap is narrative rather than a raw statistics wall.

## Bounded audit

The required 250-run audit completed with zero softlocks and zero ledger failures:

- 117 clears / 133 insolvencies;
- 1,784 player fixture choices;
- 327 low-Crowd hits;
- 681 Stamp purchases;
- 538 completed Ticket Bonuses;
- 139 observed Bank outcomes and 358 eligible held/two-hit paths;
- 250 final stories.

Clear counts by 41–42 policy runs were: high-token 17, Crowd-value 20, Ticket-Bonus 7, Stamp-aware 22, always-Bank 23 and always-Let-It-Play 28. No policy dominated every tracked axis. Ticket-Bonus-only play is the weakest current policy and remains a tuning risk.

## Browser and visual evidence

Real pointer tests cover New Season, three fixture cartridges, all nine outcomes, Model/Crowd, KICK OFF, Bank, Let It Play, early close, auto-resolution, five-offer Shop selection/purchase, all Build Lab cartridges, six-Matchday completion, deterministic loss, Run It Back and Base routing. Viewport checks cover 1280×720, 1600×900 and 1920×1080 with zero document overflow.

The compact set is under `reports/combinada-unica/`: Run Select, fixture choice, league table, selected fixture, Model/Crowd, stamped ticket, Print Shop, Bank decision, Matchday headline, broken Build Lab, win story and loss story.

## Remaining weaknesses

1. The Three.js booth is a coherent authored blockout, but not a final asset-production scene.
2. Build Lab communicates assembly through its ticket and Shop path; it still needs stronger physical Stamp-press animation.
3. Ticket-Bonus-only Random policy underperforms and may need modest payout tuning after human play.
4. Random runs are intentionally sharp: the audit lost 53.2% of runs, including many early low-Cash failures.
5. Unique currently serializes complete private state for deterministic tests; a future persistence adapter should encrypt or separately store unrevealed truth if saves become user-inspectable.
