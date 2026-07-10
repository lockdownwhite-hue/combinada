# Animation Orchestration Visual QA

Date: 2026-07-08

Scope:

- `reports/animation-orchestration/01-market-select.png`
- `reports/animation-orchestration/02-invalid-market.png`
- `reports/animation-orchestration/03-close-boleto.png`
- `reports/animation-orchestration/04-jugada-reveal.png`
- `reports/animation-orchestration/05-stamp-pego.png`
- `reports/animation-orchestration/06-stamp-cayo.png`
- `reports/animation-orchestration/07-payout-cascade.png`
- `reports/animation-orchestration/08-cabala-activation.png`
- `reports/animation-orchestration/09-boss-intro.png`
- `reports/animation-orchestration/10-gameover.png`
- `reports/animation-orchestration/11-runwon.png`

## Screenshot Checks

| Screenshot           | Effect visible? | Too much? | Too slow? | Readable? | Fits style? | Notes                                                                                            |
| -------------------- | --------------- | --------- | --------- | --------- | ----------- | ------------------------------------------------------------------------------------------------ |
| 01 market select     | Yes             | No        | No        | Yes       | Yes         | Chip selection, boleto projection, and next action remain clear.                                 |
| 02 invalid market    | Yes             | No        | No        | Yes       | Yes         | Red warning and `BLOQ` stamp communicate locked close without hiding the boleto.                 |
| 03 close boleto      | Yes             | No        | No        | Yes       | Yes         | Printer/lever ritual is visible and still leaves the selected legs readable.                     |
| 04 jugada reveal     | Yes             | No        | No        | Yes       | Yes         | Central live panel and leg progress are clear; history stays secondary.                          |
| 05 stamp pego        | Yes             | No        | No        | Yes       | Yes         | FX Lab stamp reads cleanly and is useful for quick effect checks.                                |
| 06 stamp cayo        | Yes             | No        | No        | Yes       | Yes         | Failure stamp remains high contrast without over-flashing.                                       |
| 07 payout cascade    | Yes             | No        | No        | Yes       | Yes         | Cascade, coins, saldo delta, and boleto stamps are readable together.                            |
| 08 cabala activation | Yes             | Slightly  | No        | Mostly    | Yes         | The cábala callout overlaps the target in the lab; acceptable but should be spaced better later. |
| 09 boss intro        | Yes             | No        | No        | Yes       | Yes         | Boss banner slams over the board and the one-line rule stays legible.                            |
| 10 game over         | Yes             | No        | No        | Yes       | Yes         | Power-down mood works; recap and feedback buttons remain usable.                                 |
| 11 run won           | Yes             | No        | No        | Yes       | Yes         | Coin burst and green/gold tone read as a win; cábala slots are a little visually heavy.          |

## Reduced Motion

Smoke checked through `?fxlab=1` by toggling reduced motion and confirming the setting is persisted. Heavy shake/flicker is avoided by the shared FX helpers while color/stamp state remains visible.

## Findings

- The reusable FX layer gives the game a more consistent arcade-machine feel without changing gameplay rules.
- The strongest moments are close boleto, boss intro, payout cascade, and run end.
- The only visible issue is minor overlap in the FX Lab cábala activation sample, not a runtime blocker.
- No screenshot showed critical clipping, stretched assets, or dashboard regression.

## Follow-Up TODOs

- Give cábala activation callouts a dedicated lane near the cábala sockets instead of stamping directly over the target.
- Reduce the visual weight of the cábala slot panel on Run Won once final art/layout work resumes.
- Add more exact frame capture points if future QA needs to inspect in-between tween states.
