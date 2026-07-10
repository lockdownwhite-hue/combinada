# Animation Orchestration Audit

Date: 2026-07-08

Scope:

- `src/arcade/scenes/*`
- `src/arcade/ui/*`
- `src/ui/resolution/resolutionSequence.ts`
- existing audio/event bus hooks

## Current Effects Inventory

### MatchdayScene

Exists:

- Objective/boss intro overlay with scale/alpha timing.
- Camera shake for boss dates, invalid close, chip select, close boleto.
- Market select pop: circle + "CLAC".
- Market deselect mark: red "X" flying upward.
- Leg added effect: "PATA" text flies toward boleto.
- Close boleto ritual: lever tween, paper rectangle slide/stretch, flash overlay, "IMPRIMIENDO".
- Warning bulbs pulse with sine alpha when objective is tense.
- Audio pulses are drawn through `drawSpeakerPulse`.

Weakness:

- Effects are implemented as scene-local helpers instead of reusable primitives.
- Market select/deselect/invalid are not normalized as named FX events.
- Close ritual is good, but hardcoded inside MatchdayScene.
- Invalid/conflict feedback depends mostly on text banner plus shake; it needs a reusable invalid buzz.

Duplication risk:

- Local `shake()` wrappers repeat reduced-motion checks.
- Temporary text/circle tweens repeat cleanup patterns.

Scene-transition risk:

- Existing tweens mostly destroy their targets, but close ritual uses delayed scene transition; a centralized cleanup would be safer.

### ResolutionScene

Exists:

- Timed resolution playback.
- Camera shake on render and important beats.
- CRT event panel pulse/flicker through alpha changes.
- VAR/late beat pulse via `beat.pulse`.
- Leg impact strips update live.
- Cabala callout pulses.
- Outcome flash and machine light burst.
- Payout cascade rows tween in with delayed Back.Out.
- Simple coin circles animate during payout.
- Affected ticket flash for cábala beats.

Weakness:

- Shake happens on most `render()` calls, which can feel noisy and risks effect spam.
- Payout cascade has local tween logic instead of reusable cascade helpers.
- Leg result stamps are mostly static inside BoletoView; slam timing is not centralized.
- Skip/accelerate is safe for payout math, but visual tweens are not explicitly killed on skip.

Duplication risk:

- Event pulse, payout row pop, coin burst, and outcome flash should be reusable.

Scene-transition risk:

- `playbackTimer` is destroyed when rescheduling, but tweens/temporary particles are scene-owned only implicitly.

### ShopScene

Exists:

- Buy action shakes camera.
- Pedestal/card visuals have glows and rarity colors.
- Post-buy callout appears.
- Reroll lever and slot controls are clear.

Weakness:

- Cards do not rise from drawer.
- Buy does not visually travel into slot.
- Burn/upgrade have no special animation beyond rerender.

Duplication risk:

- Buy shake should be a reusable `shop:buy` effect.

Scene-transition risk:

- Low; no long timers.

### CasaOfferScene

Exists:

- Phone ring sound.
- Offer cards are static.

Weakness:

- No slide-in.
- Selecting an offer has no stamp/pulse.
- Phone/CRT pulse is missing visually.

Duplication risk:

- Slide-in/stamp selection should share generic helpers.

### GameOverScene

Exists:

- Game over sound.
- Dead machine frame, CRT cut label, warning lights, burn triangles.
- Recap and buttons are immediately visible.

Weakness:

- Burn/fade is mostly static.
- Machine lights do not visibly die over time.
- Buttons are immediately usable, which is good, but the first 1-2 seconds could still have a non-blocking power-down.

Scene-transition risk:

- Low; no long timers.

### RunWonScene

Exists:

- Run won sound.
- Green/gold lights and coin circles are static.
- Strong recap screen.

Weakness:

- Jackpot/payout visual is mostly static.
- No reusable coin/spark burst.

Scene-transition risk:

- Low.

### UI Components

`BoletoView`

- Draws paper texture, status stamps, leg progress bars, mode/tier data.
- Good state clarity.
- Does not own animations; every recreation redraws static state.

`CabalaSlots`

- Supports `pulseCabalaId` and hover hint.
- Visual pulse is data-driven but not event-driven.

`CrtEventView` / `SoundPulse`

- CRT scanlines and sound pulses exist.
- These are good reusable visual helpers, but not an orchestration layer.

## Existing Event Infrastructure

`src/arcade/bridge/eventBus.ts`

- Exists and already powers audio.
- Event names are currently typed as audio/legacy events plus `state`.
- CoreBridge emits many useful sound events:
  - clickMarket
  - deselectMarket
  - invalidAction
  - closeBoleto
  - crtTick
  - legWin/legFail
  - cabalaActivate
  - comboTrigger
  - bossIntro
  - payoutWin/fullPayout/partialPayout

Weakness:

- Audio events and visual FX events are mixed conceptually.
- Visual FX need coordinates and targets, so they should be scene-local or carry lightweight payloads.

## What Should Be Reused

- Reduced-motion-safe camera shake.
- Short pop/pulse.
- Flash overlay.
- Stamp-in.
- Fly-to-boleto.
- Count-up text.
- Coin/spark bursts.
- CRT flicker.
- Warning blink.
- Boss slam.
- Power-down.
- Cabala pulse/callout.
- Invalid buzz.

## What Should Be Removed Or Avoided

- Avoid more one-off scene-local tween snippets.
- Avoid heavy repeated camera shake during every render.
- Avoid long blocking animation chains.
- Avoid event listeners that survive scene shutdown.
- Avoid using animation as source of truth for payout/result state.

## Safe Implementation Plan

1. Add a scene-scoped `AnimationDirector` with cleanup on shutdown/destroy.
2. Add reusable primitive helpers in `ScreenFx`, `ParticleDirector`, and `JuicePresets`.
3. Add a typed `FxEvents` bus for scene visual events.
4. Start by routing existing scene-local effects through the director without changing gameplay.
5. Add a dev-only `FxLabScene` reachable by `?fxlab=1`.
6. Add screenshot QA for representative effects.

## Risks To Watch

- Skip/accelerate must not trigger duplicated payout or long orphan tweens.
- Reduced motion must disable aggressive shake/flicker but preserve state.
- Recreating Phaser display objects every render means target-based animation can disappear quickly; use overlay FX for transient events.
- No gameplay rule should depend on animation completion.
