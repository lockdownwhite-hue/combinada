# COMBINADA — Live, Audio and Dopamine Pass

## Result

The existing deterministic Result / Goals / Cards truth now plays as one short football match instead of three reel stops. The run structure, truth generation, selections, payout formula, Bank/Hold commands, economy, Shops, Charms, seeds and ledgers were not changed.

## Match presentation

`app/matchPresentation.ts` builds a private deterministic presentation plan from the already locked score and card record. It never receives player selections. Svelte and Three.js receive only the current public frame: minute, current score, current cards, event, focus, intensity and the prediction checkpoint to reveal.

At x1 the authored plan lasts 10–16 seconds excluding the decision pause. x2 and x4 divide presentation timing only. The normal rhythm is:

1. KICK OFF and early pressure;
2. score-coherent attacks, goals and near misses;
3. half time;
4. public card escalation;
5. late Result and Goals checks;
6. Bank/Let It Play when the existing core allows it;
7. a final Cards climax and settlement.

Public score and card counts are monotonic. The final frame exactly matches immutable truth. Result, Goals and Cards still dispatch through the original three `REVEAL_NEXT` commands in fixed order.

## Highlight library

Sixteen deterministic templates are available:

- Kickoff;
- home buildup and goal;
- away counterattack;
- keeper save;
- shot wide;
- crossbar;
- header goal;
- penalty goal;
- yellow-card sequence;
- red-card sequence;
- VAR reversal;
- late equalizer;
- late winner;
- scoreless close;
- half time;
- full time.

Template selection, goal order, card timing and flavor use a dedicated derived presentation seed. They cannot consume or alter gameplay RNG.

## Football stage and ticket state

The live phase now contains a large fixed-camera pitch with ten club-color player markers, a referee, ball, two goals, crowd/stadium framing, minute, event headline, score bug and card counter. The Three.js cabinet mirrors this with low-poly players, goals, referee motion, focused ball travel and event-colored pitch response.

Every selected prediction remains semantic DOM and reports `LIVE`, `ON TRACK`, `IN DANGER`, `HIT` or `MISS` with a short reason. The thermal ticket mirrors those states. Goals, card thresholds and relevant misses pulse the affected line without relying on color alone.

## Bank / Let It Play

The existing Bank/Hold eligibility and amounts are unchanged. The decision is staged at a late-match pause after Result and Goals hit.

`BANK NOW` shows secured Cash, Cash after banking, target impact and that the ticket closes. `LET IT PLAY` shows the current card count, unresolved Cards band, visible token chance, Perfect Parlay total, protection and the amount still at risk. Let It Play resumes the 87' football sequence; Bank locks the ledger once and ends the match presentation.

## Audio redesign

The runtime remains fully local and procedural; no generated or licensed recordings were added. Web Audio now has six gain-staged buses:

- UI;
- mechanical;
- match;
- Charm;
- payoff;
- ambience.

The match ambience layers a low crowd bed, room/stadium air and console hum, starts only after user interaction, and stops on phase change. Modern layered cues cover selection, printer, whistle/KICK OFF, kick, save, post, goal, yellow/red card, VAR, final whistle, prediction hit/miss, Bank, Let It Play, Charm families, Perfect Parlay, target, run clear and loss. Cooldowns prevent repeated cue spam. Mute/low/high, unavailable-audio fallback and phase-owned cleanup remain intact.

## Dopamine and clarity

- Goal events punch the score, flash the active club color, move the ball toward goal, burst restrained particles and pulse the ticket.
- Cards slam the counter and tint only the event stage.
- Prediction hits confirm independently before the final payout.
- Charm triggers appear as a numbered source-to-effect chain with exact before → after copy.
- Perfect Parlay confirms all three lines in sequence, then performs the multiplier/Cash impact.
- Safe Run exposes `SYNERGY ONLINE`, `BUILD BROKEN`, the equipped rack and ordered contributions before large totals.
- Reduced motion removes camera vibration, rapid travel, flashes and particle volume while preserving every state and value.

## Visual QA

Reviewed captures are under `reports/combinada-live-pass/`:

- `kickoff.png`
- `goal.png`
- `cards.png`
- `bank-now.png`
- `let-it-play.png`
- `charm-trigger.png`
- `perfect-parlay.png`
- `safe-run-broken.png`

The review caught and fixed modal layering that previously clipped Bank and payout headings behind the Charm rack.

## Performance

Production-preview live-match sampling at 1280×720, 1600×900 and 1920×1080 reported:

- 87 draw calls;
- 4,340 triangles;
- 87 geometries;
- 9 textures;
- 21 materials;
- 94 meshes;
- DPR 1;
- one shadow light;
- zero post-processing passes;
- no page overflow or console errors;
- approximately 27 FPS in headless Chromium during the animated composite.

The resource budget remains very small; the headless live composite frame rate is the principal performance debt and is recorded below rather than hidden.

## Verification

- Svelte/TypeScript check: 0 errors and 0 warnings.
- Vitest: 158 tests passed across 24 files.
- Focused Combinada Playwright: 22 tests passed.
- Visual self-play: all eight requested capture states completed without console errors.
- Production build: passed; the existing large Combinada chunk advisory remains (`693.87 kB`, `186.35 kB` gzip).
- Production live renderer audit: passed all resource, overflow and error gates at all three desktop sizes.

## Remaining weaknesses

1. The audio is substantially more layered but remains synthesized Web Audio; carefully recorded football impacts and crowd variants would add realism.
2. The highlight library recombines authored motions rather than using skeletal player animation, so repetition will become visible over many runs.
3. Headless Chromium reports roughly 27 FPS during the full live DOM/WebGL composite despite low geometry and draw-call counts; a focused compositor/profile pass is the next technical priority.
