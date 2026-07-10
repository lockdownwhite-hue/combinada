# Combinada Arcade Pre-Beta QA Report

Date: 2026-07-07

## Tested Flows

| Flow                  | Result | Notes                                                                                 |
| --------------------- | ------ | ------------------------------------------------------------------------------------- |
| Start new run         | Pass   | Start screen boots into Fecha 1.                                                      |
| Select 2 legs         | Pass   | Boleto unlocks after 2 patas.                                                         |
| Deselect 1 leg        | Pass   | Boleto locks again with 1 pata.                                                       |
| Select different leg  | Pass   | Boleto returns to ready state.                                                        |
| Try conflicting leg   | Pass   | `Under + Over` same match is blocked with warning.                                    |
| Close boleto          | Pass   | Lever transitions to resolution.                                                      |
| Accelerate resolution | Pass   | Resolution continues without duplicated outcome.                                      |
| Skip resolution       | Pass   | Summary appears and payout applies once.                                              |
| Win objective         | Pass   | Winning boleto reaches objective and opens shop.                                      |
| Lose objective        | Pass   | Two failed boletos below objective reach Game Over.                                   |
| Buy cábala            | Pass   | First purchase equips into active slots.                                              |
| Reroll shop           | Pass   | Drawer rerolls without softlock.                                                      |
| Choose Casa offer     | Pass   | Offer advances to Fecha 2.                                                            |
| Reach Fecha 2         | Pass   | Selected legs reset.                                                                  |
| Timer expires         | N/A    | Timer was removed; QA validates no time-expiration loss. Pressure is boletos limited. |
| Retry run             | Pass   | Game Over buttons start a new run.                                                    |
| Same seed run         | Pass   | `MISMA` restarts with the failed run seed.                                            |
| Portrait mobile       | Pass   | Shows rotate-device message.                                                          |
| Phaser crash fallback | Pass   | Friendly reload fallback appears and logs error.                                      |

Screenshots generated:

- `reports/pre-beta/01-smoke-matchday.png`
- `reports/pre-beta/02-smoke-result.png`
- `reports/pre-beta/03-smoke-shop.png`
- `reports/pre-beta/04-smoke-gameover.png`

## Fixed Bugs / Hardening

- Added React error boundary plus runtime error fallback for Phaser crashes.
- Added reload button and console logging for crash cases.
- Guarded pointer mapping when canvas bounds are unavailable.
- Added portrait mobile rotate message.
- Persisted last seed for the start screen.
- Added visible mute toggle across arcade scenes.
- Added reduced-flash/motion toggle for major shakes and flashes.
- Added risk symbols on market chips so risk is not color-only.
- Added pre-beta Playwright smoke coverage for core run interactions.

## Known Issues

- Mobile QA is light: portrait is blocked with a rotate prompt, but real device touch testing is still needed.
- Audio feel is not fully testable in headless Playwright; testers should judge click/print/win/fail sounds manually.
- Crash fallback requires reload; it does not recover the live Phaser instance.
- Old timer names still exist in a few internal warning-sound helpers, but gameplay no longer has countdown loss.
- Bundle size warning remains due to Phaser; acceptable for private beta.

## Tester Instructions

- Play 3 to 5 full runs.
- Try one run with `MISMA` after losing.
- Send a screenshot or short video if something looks stuck.
- Report: objective clarity, market colors/icons, boleto feel, cábala clarity, and whether you wanted another run.
- For bugs, include what you clicked, what screen you were on, and whether audio was muted.

## Verification

- `npm run typecheck` passed.
- `npm run test` passed: 52 tests.
- `npm run lint` passed.
- `npm run format:check` passed after report formatting.
- `npm run build` passed with expected Phaser bundle-size warning.
- `npm run test:e2e` passed: 11 tests.
