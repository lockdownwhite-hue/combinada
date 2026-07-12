# Combinada Nova — Spike Evolution Report

## Executive read

This pass changes the spike from a competent two-Fecha betting loop into a small, legible roguelite run. The ticket remains the game’s primary authored object, match truth remains deterministic and independent from player choices, and the new progression layer changes economic risk without manipulating football results.

The vertical slice now has a beginning, build formation, payoff Fecha, quota climax, and replay. It is substantially closer to a gambling roguelite than to a sportsbook simulator. It is ready for structured human playtesting, but not yet for content production or campaign expansion.

## Before and after

### Before

- Two Fechas and one free cábala choice proved the loop but did not form a build.
- The fixture board was readable but visually flat; odds, team cues, and selected-ticket value competed at similar weight.
- La Tele exposed correct state but felt like several diagnostic panels surrounding an empty pitch.
- Cash Out could fall to 2–3 Saldo against 40–80 of upside, making the choice easy to dismiss.
- The provisional quota equaled the starting Saldo, so the run began without visible economic pressure.
- Cábala effects were useful in code but too isolated to generate an identity worth replaying.

### After

- A run spans three Fechas, with Agencia after Fechas 1 and 2.
- Two physical cábala sockets create a first commitment and a second build-completing choice.
- Eight cábala definitions, three visible rarities, one visible curse, and four named pair synergies support distinct playstyles.
- Fecha 3 is the build payoff: the completed synergy is persistent in the HUD, boleto, Tele, payout cascade, and final recap.
- The quota is 110 against 100 starting Saldo, creating pressure without making one bad Fecha an automatic loss.
- Cartelera, boleto, Tele, Cash Out, Agencia, and final result share one worn terminal language instead of reading as separate dashboards.

## Updated gameplay loop

1. Read three fictional fixtures and their Fuerza, Racha, Localía, market role, and cuota.
2. Author one two- or three-leg 1X2 boleto and choose the stake.
3. Print the immutable thermal ticket.
4. Watch the affected legs in La Tele, with one match in broadcast focus and the rest in a survival strip.
5. At one deterministic public checkpoint, choose between a concrete rescue amount and the full-ticket upside.
6. Read leg-by-leg settlement and an exact payout cascade.
7. After Fecha 1, choose a starter cábala that defines a build direction.
8. After Fecha 2, choose from three offers; the first is a guaranteed complement, while the other two permit a mixed build.
9. Play Fecha 3 with two equipped cábala objects and a visible named synergy when paired.
10. Pay the 110-Saldo quota if possible, see the three-Fecha recap, and replay.

Normal La Tele pacing remains 30 seconds per Fecha at x1, or 15 seconds at x2, excluding the untimed Cash Out decision. The complete run remains comfortably below ten minutes.

## Cábala and build structure

All definitions are serializable data. All hooks are pure, deterministic, ledger-visible, and unable to alter the immutable match plan.

| Build | Starter | Complement | Pair identity | Play pattern |
| --- | --- | --- | --- | --- |
| Firme | Tiza Blanca | Borde Rojo | Pizarra Limpia | Two-leg Favoritos and amplified natural wins |
| Cierre | La X Marcada | Pulso Firme | Doble Pulso | Exactly one draw and stronger Cash Out exits |
| Codicia | Contra la Pizarra | Moneda Rayada | Golpe Largo | Sorpresa hits create value even inside a fallen ticket; the curse weakens Cash Out |
| Rescate | Comprobante Sellado | Sal Negra | Red de Seguridad | Larger stakes can survive a one-leg failure through a visible refund stack |

The second Agencia guarantees the relevant complement but never auto-equips it. This makes synergy discoverable without removing choice. Rara and Maldita items are visually differentiated, and the curse is stated before selection.

## Visual direction

The chosen identity is a broadcast shrine mounted inside a worn betting machine:

- tar-black and dark brown chassis;
- dirty-gold mechanical trim;
- cream thermal paper with perforation, ink variation, and stamped lifecycle states;
- phosphor-green broadcast surfaces, restrained warning red, and mufa purple reserved for synergies;
- large odds as pressable machine keys rather than sportsbook cells;
- a persistent three-Fecha rail, Saldo/quota gap, and two physical cábala sockets;
- procedural emblems for Agencia items instead of generic product cards;
- win payout and loss power-down final rituals rather than a report screen.

Semantic DOM retains every critical score, state, amount, and action. Canvas is capped, decorative, read-only, and deterministic; it supplies pitch perspective, crowd bands, bloom, score punches, VAR distortion, scanlines, and bounded event bursts.

## La Tele and Cash Out

La Tele now uses an explicit attention model. The match affected by the current event becomes the featured tile; other selected legs remain visible beside it. The survival pulse summarizes how many legs are alive, favorable, threatened, or open. Every leg includes a plain-language requirement such as “necesita 1 gol,” and the printed boleto mirrors the same live state.

The center stage is event-led rather than pitch-led: virtual minute, event type, affected fixture, score transition, and football-flavor line are semantic DOM; the Canvas reacts behind them. Final settlement keeps the broadcast context but replaces the event stage with a compact leg-by-leg explanation.

Cash Out still reads public snapshots only. The quote uses locked probabilities, revealed scores, minute, stake, and possible return; cábala changes are applied and listed separately. Normal opportunities begin after minute 50. If no useful public opportunity exists, minute 65 uses a disclosed late buyback floor of 70% of stake, still capped below the full return. This changed the worst common offer from 2–3 to 7 for a 10 stake without inspecting or adapting to hidden futures. The decision screen presents Saldo after cashing, remaining quota gap, surrendered upside, Saldo after a full win, and unresolved legs without recommending either action.

## Simulation and self-play findings

The headless balance run covered 2,400 deterministic three-Fecha runs (300 per policy), always reached both Agencias, completed both slots in every solvent run, and found no insolvency or match-truth mutation.

| Policy | Quota success | Average Saldo after F3 | Cash Out use |
| --- | ---: | ---: | ---: |
| Firme build | 37.0% | 97.5 | 13.9% |
| Cierre build | 41.3% | 111.5 | 63.1% |
| Codicia build | 13.7% | 105.6 | 2.3% |
| Rescate build | 23.7% | 86.2 | 34.3% |
| Balanced | 43.7% | 115.2 | 27.9% |
| Random | 22.7% | 99.4 | 51.8% |
| Always Cash Out | 45.7% | 113.5 | 100% |
| Never Cash Out | 45.7% | 99.4 | 0% |

Pair activation when equipped was 10.6% Pizarra Limpia, 62.3% Doble Pulso, 33.3% Golpe Largo, and 34.0% Red de Seguridad. The Cash Out audit covered 1,200 offers: offer/stake percentiles were 0.7 / 0.7 / 0.7 / 1.2 / 2.3 at p10/p25/p50/p75/p90; offer/full-return percentiles were 0.03 / 0.06 / 0.10 / 0.20 / 0.34. Always-cash and never-cash strategies now have the same simulated quota success in the full three-Fecha model, while producing very different Saldo distributions.

An actual browser walkthrough completed builder → Tele → hold → settlement → Agencia → Tele → cash → second Agencia → paired Rescate synergy → Fecha 3 settlement → quota loss → replay path without console errors or softlocks. In that run, Red de Seguridad visibly changed a one-leg loss from a 3-Saldo Sal Negra refund to 4 and appeared in the payout cascade and final build recap.

Automated self-play then completed 15/15 actual-UI runs across Favoritos, balanced, Sorpresa/Codicia, always-Cash-Out, and always-hold policies. That covered 45 boleto/Tele/Cash Out interactions, reached both Agencias and equipped a named pair in every run, visibly triggered the pair synergy in 40%, showed at least one cábala trigger in 53.3%, restarted successfully in 100%, and produced zero console errors or softlocks. Quota success was 53.3% overall; Cash Out acceptance was 33.3%; the average offer was 17.47 Saldo and 21.71% of full return. The intentionally extreme Favoritos and Sorpresa policies went 0/3 in this small UI sample, balanced and always-Cash-Out went 3/3, and always-hold went 2/3. Those tiny strategy samples are comprehension fixtures, not balance evidence; the 2,400-run headless simulation remains the tuning authority.

## Remaining risks

1. Codicia has the intended high ceiling and now fires often enough to be seen, but its quota success remains low. Human testing must determine whether its large-hit fantasy compensates for that volatility.
2. Rescate has clear feedback but the short vertical slice rarely threatens true insolvency. Its strategic value may be more apparent with later, higher-exposure dates; it should not be inflated blindly now.
3. The public timeline currently offers only a small event vocabulary and two common Cash Out checkpoint minutes. More content—not more systems—will eventually be needed to keep repeated Tele watches fresh.
4. Eight cábalas establish builds but do not yet provide long-term discovery, unlocks, or mixed-pair synergies. Those are campaign questions, deliberately outside this pass.
5. Procedural CSS/Canvas establishes a strong direction, but final typography, authored emblems, broadcast flavor, and licensed audio will still require a dedicated asset pass.

## Gate recommendation

Proceed to human playtesting before adding campaign scope. The slice now has a genuine run arc and visible build authorship. The next question is no longer “does the loop exist?” but “which of the four identities creates the strongest urge to run it again?”
