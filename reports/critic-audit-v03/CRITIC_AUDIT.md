# Combinada v0.3 Critic Audit

Date: 2026-07-08

Scope reviewed:

- visual reset screenshots
- Boleto Sistema
- Live Jugada Machine
- payout cascade
- cábala/build layer
- audio/juice direction
- AGENTS.md v0.3 rules
- current Phaser UI and core tuning files

## Brutal Verdict

Combinada v0.3 is no longer a dashboard. It now reads like a small cursed betting-machine game with a real loop: choose legs, print a boleto, watch events, survive the objective, buy a cábala, repeat.

It is **almost beta-ready**, but not cleanly beta-ready yet. The biggest remaining issue is not code architecture. It is player motivation clarity: the player can understand the next click, but not always why a choice is exciting or how to build toward a stronger run.

As a roguelite, it has the right bones. As a "one more run" machine, it still needs sharper temptation.

## 12 Required Questions

### 1. Is the core loop understandable in 30 seconds?

**Score: 4/5**

The player can see SALDO, OBJETIVO, FALTAN, BOLETOS, market chips, boleto, and close lever quickly. The empty boleto state does useful work: "Elegí 2 patas" plus Sistema framing.

Weakness: a new player understands what to click before understanding why a specific market is a smart click.

### 2. Does Fecha 1 teach without feeling like a tutorial?

**Score: 4/5**

Fecha 1 does a good job avoiding walls of text. Three matches, three chips each, and the default Sistema ticket make it playable without a tutorial overlay.

Weakness: the first market glyphs/tags are still a little abstract. The game relies on color and cuota, but the "football read" is thinner than the machine read.

### 3. Does losing feel fair?

**Score: 3/5**

Fairness is improved because Sistema can soften a failed leg. The run state also gives objective and failure information.

Weakness: the player may still think "the machine did this to me" rather than "I understand what risk I took." Loss recaps need to point toward the next experiment: safer Sistema, greedier Directo, or a build/cábala direction.

### 4. Does Boleto Sistema solve harsh all-or-nothing frustration?

**Score: 4.5/5**

Yes. This is the strongest recent design move. Sistema makes early failure less random-feeling and gives Combinada its own identity instead of copying pure parlay pain.

Weakness: tier presentation must stay extremely clear. If players miss the tier payouts, the system's value disappears.

### 5. Is Directo tempting enough?

**Score: 2/5**

Not yet. Directo exists, but the current UI does not sell it as the dangerous jackpot button. Its multiplier advantage also feels too polite for a mode whose fantasy is "one leg falls, everything burns."

Directo needs either stronger payout tuning or louder presentation. Ideally both, but tuning should be handled carefully after sim checks.

### 6. Do cábalas change decisions?

**Score: 3/5**

They are visible, categorized, and buyable. The shop says "Buscá", which is the right idea.

Weakness: the effect is not yet loud enough at the match-picking moment. A bought tarjetas cábala should make the next screen immediately whisper: "look for cards." Right now the player may buy a build and still pick by color only.

### 7. Are builds visible?

**Score: 3.5/5**

The build label system exists: SIN BUILD, RUMBO, BUILD. Slots and tags are present.

Weakness: visible does not always mean actionable. Build identity should push the next choice with one compact hint and occasional activation stamps.

### 8. Is there enough luck/reveal excitement?

**Score: 3.5/5**

The Jugada Machine is the right direction. The central event display, leg status updates, and skip/accelerate controls are much better than a log.

Weakness: the opening beat and some neutral events still feel procedural rather than dramatic. Important events need to feel like reveals, not just updates.

### 9. Does payout give dopamine?

**Score: 4/5**

The cascade is doing real work: base, tiers, combo, cábala, boss/date, total, saldo count-up. This is where the game starts to feel like a roguelite machine.

Weakness: the cascade still needs careful hierarchy. Big number first, details second.

### 10. Does the game still feel like a dashboard anywhere?

**Score: 2/5 dashboard risk**

Mostly no. The matchday and resolution screenshots read as a videogame.

Remaining dashboard risk:

- shop choices still resemble menu cards
- some right-side informational panels are a little boxy
- text density creeps back in whenever the game tries to explain economy

### 11. What would make a roguelite addict say "one more run"?

The addict needs three hooks:

1. "I almost made it."  
   Show missing amount, the leg that killed the ticket, and the tier that almost saved it.

2. "Next time I will build around X."  
   Cábala purchase should immediately create a plan: tarjetas, VAR, localía, 90+, seguro, directo.

3. "I can gamble harder."  
   Directo needs to feel dangerous and seductive. Sistema is the learner path; Directo should be the bad idea you cannot stop thinking about.

## Top 5 Blockers Before Beta

### P0. Directo is not tempting or readable enough

Risk: players stay in Sistema forever and never feel the roguelite risk/reward spike.

Proposed fix:

- UI: sell Directo as "todo o nada, paga más."
- Tuning later: consider larger Directo mode bonus after a sim pass.

### P0. Cábala influence is not actionable enough during market picking

Risk: cábalas feel like decorations or passive stats instead of build-defining roguelite items.

Proposed fix:

- After buying/equipping, show one compact build hint on the next matchday.
- Pulse slots/callouts when they trigger.

### P1. Loss recap explains result but not the next lesson

Risk: losing feels like randomness, even when the numbers are fair.

Proposed fix:

- Add one short lesson line: "Te faltaron X", "Directo quemó todo", "Sistema casi rescata", or "Buscá cábala de seguro."

### P1. Resolution opening beat is too flat

Risk: closing a boleto still feels partly like a state transition.

Proposed fix:

- Make the first resolution beat a ritual: machine swallows boleto, Casa watches, printer/CRT tension.

### P1. Shop still has menu-card DNA

Risk: it is readable, but not as tactile as the main machine.

Proposed fix:

- Stronger drawer/tray copy and more "build direction" language.
- Keep 3 choices and no paragraphs.

## Safe Fixes To Apply Now

Small and safe during this audit:

- Improve ticket mode hint copy so Sistema/Directo/Seguro are more legible.
- Add a build-guidance action prompt when the player has an active cábala.
- Improve the first resolution beat text.
- Sharpen shop subtitle copy.

Deferred:

- Directo payout tuning. This should be done with simulator evidence because it changes balance.
- Larger shop visual rewrite. This is a visual pass, not an audit fix.
- New cábala effects. Current task forbids large feature additions.

## Beta Readiness

**ALMOST.**

The prototype is close enough to send to a very small internal group if the goal is finding confusion and fun. For broader friend beta, the top blockers above should be addressed first, especially Directo temptation and cábala actionability.
