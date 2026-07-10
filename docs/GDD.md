# Combinada GDD

## One-Line Pitch

Combinada is a short-run football parlay roguelite where the player is trapped in la Casa, building cursed boletos under escalating cierres while cábalas bend the rules and the room gets worse.

## Design Pillars

- **One machine, too much pressure:** the player stays in an arcade cabina with a terminal, printer, phone, shop drawer, and suspicious locked corners.
- **Football without real football:** all teams, classics, fechas, markets, and folklore are fictional.
- **Readable gambling fantasy, no real betting product:** odds, payouts, and combinadas are game systems, not a real-money flow.
- **Cábalas as roguelite items:** each cábala changes a rule in a clear, spicy way.
- **Short runs:** a full attempt should feel tense and finish quickly.
- **Deterministic chaos:** seeded RNG makes runs reproducible for tests, balance, and debug.
- **Street-level Spanish:** mostly Rioplatense, sharp, funny, and a little haunted.

## Player Fantasy

The player is not a pro bettor. They are someone who got dragged into a bad arrangement with la Casa. The terminal offers fechas and markets, the phone needles them, and every boleto feels like a dare.

Primary verbs:

- Read the fecha.
- Pick matches and markets.
- Build a combinada.
- Close limited boletos before running out of shots.
- Watch the match feed resolve.
- Buy or trigger cábalas.
- Survive the next objective de cierre.
- Find secrets in the room.

## Core Loop

1. A new run starts with a seed, starting saldo, an objective de cierre, and limited boletos.
2. The terminal generates a fictional matchday.
3. The player chooses markets and builds a boleto.
4. Closing a boleto spends one available attempt.
5. Matches resolve deterministically.
6. The player gets paid, survives, or eats the loss.
7. The shop offers cábalas or room events.
8. The next fecha raises pressure: bigger target, fewer shots, boss rules, nastier mufa.
9. The run ends in a win state or a fail state with a specific explanation.

## Room

The room is a pressure device, not a walking simulator.

Required MVP interactables:

- Terminal: matchday, ticket builder, results, debug panel.
- Ticket printer: visual/audio feedback for closed boletos.
- Phone: calls, warnings, flavor, secrets.
- Shop surface: cábalas between fechas.
- Door or wall marker: communicates closure/fail pressure.

The player camera is fixed first-person or very lightly pivoted. Movement is not a priority for MVP.

## Matchday

Each fecha should include fictional teams, readable matchup flavor, and a small set of markets. The first playable needs at least:

- 8 fictional teams.
- 5 market types.
- A deterministic resolver.
- Labels that explain risk without dumping raw math first.

Example market families:

- Winner.
- Draw/no draw.
- Total goals.
- Both teams score.
- Late goal drama.
- Mufa specials, if unlocked by cábalas.

## Ticket Builder

The boleto is the emotional center of the run.

It should show:

- Selected legs.
- Flavor risk label.
- Estimated payout.
- Objetivo de cierre.
- Boletos/intentos restantes.
- Warnings for impossible or conflicting picks.
- A clear "cerrar boleto" action.

The first ticket of a new run should be understandable and closable quickly.

## Cábalas

Cábalas are rule-bending items. They should be data-driven and easy to add.

Each cábala needs:

- Name.
- Short flavor line.
- Clear rule text.
- Cost or unlock condition.
- Timing window.
- Stack behavior.
- Debug identifier.

Good cábala examples:

- Bend one odds calculation.
- Protect one failed leg once.
- Turn a late goal into a payout modifier.
- Make a clásico more volatile.
- Add an extra shot, discount a risk, or add mufa later.

## Progression

Run pressure should escalate through:

- Higher required guita.
- Limited boleto attempts.
- Boss dates and final boss pressure.
- Riskier matchdays.
- Phone calls that reveal or threaten.
- Shop choices that trade safety for future danger.
- Room changes after major wins/losses.

The run should avoid long dead time. If the player is thinking, the room should still feel alive.

## Fail And Win States

Every loss explains what failed:

- Boleto missed by leg.
- No boletos left below objective.
- Required guita not reached.
- Cábala backlash.
- Final closure failed.

The first win state does not need final story resolution. It only needs to feel like the player beat one bad night.

## Secrets

Secrets are optional in the first playable but should shape architecture early:

- Phone call variants.
- Hidden terminal commands.
- Weird ticket printer outputs.
- Room state changes based on seeds or repeated failures.

## Non-Goals For MVP

- Real money, real sports data, or live odds.
- Multiplayer.
- Large explorable room.
- Final art.
- Complex physics.
- Real club references.
