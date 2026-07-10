# First 60 Seconds Comprehension Gate

Fecha: 2026-07-08

## Verdict

PASS after fixes.

The first run now communicates the core action within 5 seconds: choose one of three boleto offers, understand the objective gap, and close the boleto. The screen no longer opens with a blocking stamp over the three choices.

## Before / After

- Before: `before/02-after-click-start.png` and `before/03-first-decision.png` showed the large `CIERRE ABIERTO` stamp covering the boleto offers during the first decision.
- After: `02-after-click-start.png` and `03-first-decision.png` show `SALDO`, `OBJETIVO`, `FALTAN`, `BOLETOS`, three clear offers, the empty boleto, and the locked primary action without an overlay.
- Minor copy fix: resolution HUD now says `OBJETIVO` instead of `OBJ`.

## 5-Second Test

| Screenshot                      | What should the player click?               | Objective clear?                              | If they win                                   | If they lose                            | Extra text?                    | Clipping/overlap? |
| ------------------------------- | ------------------------------------------- | --------------------------------------------- | --------------------------------------------- | --------------------------------------- | ------------------------------ | ----------------- |
| `01-start.png`                  | `EMPEZAR CORRIDA`                           | Basic premise clear: reach objective          | Start run and buy cábalas later               | Not explained yet, acceptable for start | Low                            | No                |
| `02-after-click-start.png`      | One of three boleto offers                  | Yes: `SALDO 150`, `OBJETIVO 170`, `FALTAN 20` | Offer card shows payout/top result            | Button says choose boleto first         | Low-medium, all short          | No                |
| `03-first-decision.png`         | Choose `SEGURO`, `PICANTE`, or `DEGENERADO` | Yes                                           | Offer tiers show rescue/cash/top payout       | Risk colors and `todo o nada` visible   | Acceptable                     | No                |
| `04-selected-boleto.png`        | `CERRAR BOLETO`                             | Yes                                           | Ticket shows tiers and that one tier reaches  | Ticket shows `FALLA 120`                | Acceptable, dense but readable | No                |
| `05-close-boleto-state.png`     | `CERRAR BOLETO`                             | Yes                                           | Same as selected state                        | Same as selected state                  | Acceptable                     | No                |
| `06-first-resolution-event.png` | Watch, `ACELERAR`, or `SALTAR`              | Yes: top HUD says `OBJETIVO 170`              | Leg meters and payout tiers indicate progress | Leg stamps will show falls              | Low                            | No                |

## Fixes Made

1. Suppressed the large non-boss date stamp on Fecha 1 so it does not cover the first decision.
2. Expanded the resolution HUD label from `OBJ` to `OBJETIVO`.
3. Added a dedicated Playwright first-60s capture spec.

## Remaining Weak Points

- The selected boleto still uses compact labels like `AP`; readable enough for this gate, but worth revisiting in a later copy pass.
- `TOCÁ PARA ELEGIR` is small on offer cards; the big visual card affordance carries the action for now.
