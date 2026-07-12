# COMBINADA — Human-First Gameplay Report

Date: 2026-07-12
Build: Unique v0.1, state version 2
Evidence: `reports/combinada-unica-human-gameplay/`

## Outcome

The convergence pass is complete. The first Play now communicates the game in ordinary football language: choose a fictional fixture, read Chance, understand that Public changes payout only, select Result/Goals/Total Cards, see the Perfect Bonus recipe on the ticket and press KICK OFF. The flow no longer depends on Model/Crowd, token, thermal-ticket or hidden build taxonomy.

Unique now uses a complete original twelve-club catalog. The approved clubs have distinct individual crests, ratings and two mechanical public traits. Every seed selects ten clubs, creates five fixtures per Matchday and repeats no pairing in the six-round season. Official names, ratings and crests are absent from Unique.

## What changed

- Rebuilt all nine market choices around six visible Chance pips.
- Renamed Cards to 0–2, 3–4 and 5+ and aligned generated card totals with those bands.
- Added readable form, pressure and matchup consequences; at most two are shown per fixture card.
- Separated Public support from Chance and states `PUBLIC = PAYOUT ONLY` on first use/help.
- Replaced fantasy Stamp names with direct names such as Home Bias, Low Score, Few Cards and Safety Net.
- Made empty-slot purchase automatic, duplicate purchase an upgrade and occupied-slot purchase an explicit comparison/replacement.
- Printed three direct Perfect Bonus recipes on the ticket at ×1.75, ×3 and ×6.
- Added a readable Result → Goals → Cards reveal with score, crests and ticket always present.
- Rebuilt Bank around exact current score, unresolved Cards Chance, hit/miss Cash, target impact and protection.
- Added final score, total goals, total cards, three exact explanations and explicit Bank path to settlement.
- Added last result, table movement, full-name headline and optional next-fixture consequence after each Matchday.
- Retuned late targets to 18/28/42 and made Build Lab arithmetic visible and bounded.

## Human-like Playwright review

All review routes used semantic roles and actual pointer centers at 1600×900. The suite also verified keyboard activation, center ownership, enabled state and full viewport fit.

Covered routes:

- first Play and all nine markets;
- ×1 Result reveal beat;
- Bank available and Let It Play;
- Bank skipped by a Result miss;
- automatic empty-position install;
- explicit replacement and duplicate upgrade;
- all three complete Build Labs;
- six New Season policies including high-Chance, Public-value, Perfect Bonus, Stamp-aware, Always Bank and Always Hold;
- early Close and Keep Playing;
- exact seed replay twice;
- final win/loss stories;
- audio cleanup, console errors and supported viewport overflow;
- Base default-regression route at `?mode=base`.

## Screenshot evidence

Exactly twelve final PNGs were generated and individually inspected:

1. `start.png`
2. `fictional-fixtures.png`
3. `chance-public.png`
4. `selected-ticket.png`
5. `kickoff-result.png`
6. `bank-available.png`
7. `bank-skipped.png`
8. `league-update.png`
9. `print-shop.png`
10. `installed-stamps.png`
11. `build-lab-broken.png`
12. `season-story.png`

All are 1600×900, show complete HUD/table/ticket composition and contain no clipping or overlap. A Chromium capture issue exposed the booth background painting over DOM in some frames. The runtime now renders the static Three.js booth offscreen and applies it as the root background; the evidence helper also requires two identical frames before saving. This improved stability without changing truth or input.

## Balance evidence

The final 120-season v2 audit produced 52 clears (43.3%), no deaths in Matchdays 1–3, 120/120 affordable first Shops, 466 Stamp purchases, 72 upgrades, 210 Bank offers split into 106 Bank and 104 Hold, 32 Perfect Bonuses, fixture diversity 0.902 and zero ledger failures or softlocks. Each of the six policies ran twenty seasons. This is a bounded tuning gate, not a statistical guarantee; external human sessions should decide the next economy adjustment.

## Acceptance assessment

| Gate | Result |
|---|---|
| Fixture choice is readable | Pass — full names, form, position, two causes, extra/max payout |
| Chance and Public are distinct | Pass — direct labels and causal tests |
| Ticket recipe is understandable | Pass — visible three-line recipe and progress |
| Bank exposes unresolved risk | Pass — exact Cards Chance and hit/miss values |
| Settlement explains outcomes | Pass — score, totals, three lines and Bank reason |
| Stamps form a visible build | Pass — direct names, build summary, auto-install/upgrade/replace |
| League feels remembered | Pass — ten selected rows, movement, headline and consequence |
| Story is seed-specific | Pass — five facts and exact replay |
| Pointer/keyboard/viewport | Pass in browser evidence |
| Determinism and ledgers | Pass in core, replay and bounded audits |
| Base preserved | Pass at `?mode=base` |
| Windows package | Pass — EXE, NSIS, MSI and actual WebView2 smoke |

## Remaining risks

The booth and Stamp props remain blockout art. Policy rates need a larger future sample after this task's simulation budget resets. No mid-run save exists, and private truth must not be exposed by a future persistence adapter. The local Windows package is unsigned. Vite also reports one 580.30 kB shared-chunk advisory.

## Final package verification

The closing check reported 0 errors/0 warnings, Vitest passed 255/255 before the final ten-of-twelve scope correction, and the focused catalog/schedule tests passed afterward. Vite production build passed, and Tauri produced EXE, NSIS and MSI. The full packaged WebView2 smoke marked every gameplay flag true immediately before that scope correction. A final rebuilt-EXE scope smoke then confirmed 10 selected rows, three fixtures, original crest paths, Chance/Public, all Cards bands, zero errors and audio at 0/0/0.
