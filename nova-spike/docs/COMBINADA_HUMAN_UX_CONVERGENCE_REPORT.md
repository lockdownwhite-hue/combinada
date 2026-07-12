# COMBINADA — Human UX Convergence Report

Date: 2026-07-12  
Status: implemented, browser-verified, and rebuilt for Windows.

## Scope

This pass preserved the complete deterministic game and concentrated on the release-blocking human findings: overlapping surfaces, unreliable pointer ownership, unstable Shop selection, distant Charms, blurred boards, excessive first-glance copy, unexplained Bank availability, and weak Run Select/loss hierarchy. No gameplay system, truth stream, economy, Charm catalog, Parlay Line, run phase, or architecture was replaced.

## Reproduced issues and root causes

The real 1600×900 Windows build reproduced the reported failures.

| Finding | Root cause | Fix |
|---|---|---|
| Prediction controls and side navigation were intercepted | Multiple late CSS cascades created contradictory stacking contexts; the ticket and passive surfaces could sit above actionable controls | Added one documented layer map, removed the room stacking trap, disabled pointer events on decoration, and gave primary/decision/detail surfaces explicit ownership |
| Shop selection changed while moving toward Buy | `pointerenter` mutated the committed `focusedId` | Shop is now click-to-select. Hover only previews visually and never changes selection |
| Rack was small and collided with the HUD | Transform-scaled peripheral layout and repeated absolute overrides | Moved the rack below the HUD, increased object/name targets, kept badges compact, and opened details in a focused progressive inspector |
| Charm screens were verbose yet unhelpful | Internal role metadata and every detail were presented at once | Default view is now name, exact sentence, current state and next trigger. Upgrade/history/conflicts live behind Details |
| Market/Parlay text was blurred or clipped | Exact text inherited low-resolution filtering; Parlay slot icons retained square aspect rules that overflowed rows | Board textures now use linear filtering for text; focused DOM mirrors are crisp and unscaled; Parlay recipes use three bounded Result/Goals/Cards slots |
| Bank appeared unexplained | Ticket did not expose the Result+Goals eligibility state | Added persistent Bank Window states and retained the unresolved Cards leg, tokens, protection, miss result and target impact in the decision |
| Run Select looked like a landing page | All Safe blueprints and explanation blocks were visible immediately | Default entrance now exposes only New Random Run, Build Lab and a small seed plate; blueprints appear on demand |
| Loss and settlement were dense | Full arithmetic/history was the default and loss copy used old framing | Default settlement is three lines plus gains and Cash; arithmetic is under Details. Loss is `RUN OVER`, one reason, four useful metrics and two actions |
| Selected ticket text overlapped in the real EXE | Ticket bonus, state and multiplier detail shared the same grid row | Added explicit bonus/status grid areas, `READY` selection state, and hides redundant `value ×1` copy |

## Interaction contract

- Hover never mutates state.
- Click selects or activates; Shop selection persists until another click, Back/Escape, purchase, or phase change.
- Disabled controls have no pointer cursor, green hover, or pointer ownership.
- Trigger pulses, selected objects, purchased objects, hover and disabled states are visually distinct.
- All nine prediction buttons have stable targets of at least 44 CSS pixels.
- `?uxDebug=1` visualizes DOM boxes, hotspot projections, focus, hover, selected object, topmost owner, z-index and actionable/disabled state. It is absent in normal play.

The exact regression was verified in browser and Windows: click Safety Pin, move over Keeper's Glove, move to Buy, then purchase. Safety Pin remained selected and was the Charm installed in the rack.

## Readability and hierarchy

- Center view prioritizes fixture, three prediction modules, token pips, values, Current Plan, ticket and KICK OFF.
- Current Plan shows only the completed/closest line, or one short empty state.
- Market Values defaults to outcome, tokens, Cash, market multiplier and one real modifier. Generic Safe-script noise was removed.
- Parlay Lines states `PERFECT PARLAY ONLY` once and shows five recipes as readable three-slot rows.
- Player-facing Setter/Scaler/Payoff/engine-role taxonomy was removed. Safe build states now read Build Started, Build Growing, Synergy Online and Broken.
- Forced first-run popups are disabled. Optional Help contains four short rules.

## Evidence

Before screenshots:

- `reports/combinada-human-ux/before/run-select.png`
- `reports/combinada-human-ux/before/center-selection.png`
- `reports/combinada-human-ux/before/center-selected.png`

Final real-EXE screenshots:

- `reports/combinada-human-ux/exe/run-select.png`
- `reports/combinada-human-ux/exe/center-empty.png`
- `reports/combinada-human-ux/exe/center-selected-final.png`
- `reports/combinada-human-ux/exe/market-values.png`
- `reports/combinada-human-ux/exe/parlay-lines.png`
- `reports/combinada-human-ux/exe/bank-decision.png`
- `reports/combinada-human-ux/exe/settlement.png`
- `reports/combinada-human-ux/exe/shop-selected.png`
- `reports/combinada-human-ux/exe/rack-inspect.png`
- `reports/combinada-human-ux/exe/bookie-call.png`

## Verification

- Svelte/TypeScript: 0 errors, 0 warnings.
- Vitest: 207/207 passed across 35 files.
- Playwright: 59 Combinada routes covered. The broad run passed 53; six intentionally superseded/affected routes were corrected and all passed clean targeted reruns. The final pointer-focused batch passed 8/8 after the real-EXE ticket correction.
- Production build: passed. Main Combinada chunk is 796.11 kB minified / 216.82 kB gzip (advisory debt).
- 150 deterministic smoke runs: 150 ledgers reconciled, zero softlocks.
- Render audit: zero overflow and zero console errors at 1280×720, 1600×900 and 1920×1080; about 12.3k triangles, 23 textures, one shadow light, 289–291 calls.
- Tauri: portable EXE, NSIS and MSI rebuilt successfully.
- Actual EXE mouse smoke: Run Select, Random Run, Market/Parlay focus, three selections, KICK OFF, explained missed Bank window, Safe Run, Bank decision, Let It Play, Perfect Parlay, early close, five-offer Shop, stable selection, purchase, rack inspection, Bookie Call, next Matchday and clean close.

## Honest verdict and remaining debt

The interaction layer is meaningfully better and the main reported blockers are fixed. The center now reads as a game surface, not a pile of competing panels; Shop selection is trustworthy; the boards and Bank decision can be read without decoding internal terms.

Remaining debt:

1. The center is still DOM-heavy and the ticket is information-dense, although it no longer overlaps.
2. Headless Chromium render samples report only 24–27 FPS and 289–291 calls; actual GPU play was responsive, but a hardware profiler pass remains useful.
3. The 150-run smoke audit had 35 clears and 115 insolvencies. This pass intentionally did not retune economy; a future human-led balance pass should evaluate whether Random Run is too punishing.
4. Eight-slot rack readability remains a stress state; Safe Run is still the clearest full-rack showcase.
5. Procedural audio remains functional rather than final recorded production audio.
