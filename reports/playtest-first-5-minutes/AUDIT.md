# Combinada First 5 Minutes Playtest Audit

Date: 2026-07-07

Flow tested:
start screen -> Fecha 1 -> one leg -> two legs -> close ticket -> resolution theater -> result summary -> shop/cábala buy -> La Casa ofrece -> Fecha 2.

## Scores

| Area                                | Score | Read                                                                                                   |
| ----------------------------------- | ----: | ------------------------------------------------------------------------------------------------------ |
| first screen hook                   |     4 | The cabina fantasy is immediate and the default seed now starts under pressure.                        |
| clarity of what to click            |     4 | The CTA strip keeps the next verb visible, and the first market cards appear sooner in the terminal.   |
| clarity of why a market is good/bad |     4 | Recommended odds avoid fake x1.05 picks, and each card gives a short reason.                           |
| ticket excitement                   |     4 | The boleto now shows saldo actual, apuesta, cobro, saldo si pega/falla, and objective impact.          |
| resolution suspense                 |     5 | Closing a boleto shifts the center into theater mode with one large event and live leg state changes.  |
| shop/cábala clarity                 |     4 | First shop shows three options, buys auto-equip, and immediately calls out a build direction.          |
| roguelike feeling                   |     4 | Fecha modifier, first build tag, cábala effect, and Casa offer all appear in the first two dates.      |
| visual identity                     |     4 | Cabina, CRT, ticket paper, drawer, phone, board, and terminal read as one intentional UI.              |
| audio feedback                      |     3 | Procedural audio exists, but the headless playtest still cannot judge mix, loudness, or reward timing. |
| one more run factor                 |     4 | Loss/win recaps now explain the shortfall or key failed leg, with a stronger retry path.               |

## Before / After Notes

- First-run tension: before, Fecha 1 started safe at 220 saldo versus 190 target. Now it starts at 150 saldo versus objetivo de cierre 190, so the first boleto matters.
- Economy clarity: before, the UI said or implied paying the cierre. Now the main language is objetivo de cierre and the boleto previews saldo si pega and saldo si falla.
- Recommended markets: before, x1.05 could be the first recommended pick. Now recommendations hide odds below x1.35 unless the player opens advanced markets.
- Resolution drama: before, the feed carried the drama as a small list. Now the central panel becomes a resolution theater while the CRT acts as history.
- One-more-run pull: before, failure could feel abstract. Now recaps call out the saldo left, objective, missing amount, or failed leg.
- First cábala identity: before, the first shop was broader and slower. Now the first buy auto-equips and shows the build tag immediately.

## Fixes For Scores Below 4

### Audio feedback

- Add a visible sound meter or pulse tied to click, print, success, and fail sounds so muted/headless reviews still show timing.
- Add a simple volume setting: mute, low, full.
- Tune the phone ring and late-goal sting by ear in a non-headless playtest.

## Remaining Rough Edges

- The first match card still carries a lot of useful context; it is readable, but future passes could make the first recommended market even more prominent.
- Buying a cábala before confirming the objective is now viable in the default path, but the broader economy still needs clearer guardrails later.
- Audio needs human listening, not just automated verification.

## Screenshot Set

- `01-start-screen.png`
- `02-first-matchday-before-pick.png`
- `03-one-selected-leg.png`
- `04-two-selected-legs.png`
- `05-ticket-closed-printed.png`
- `06-resolution-in-progress.png`
- `07-result-summary.png`
- `08-shop-cabala-choice.png`
- `09-la-casa-ofrece.png`
- `10-second-matchday.png`
