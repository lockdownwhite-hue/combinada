# COMBINADA — Human Response Final Report

Date: 2026-07-11  
Verdict: **READY FOR LOCAL HUMAN TESTING**

## Scope and fix

The existing one-fixture Result / Goals / Cards game, deterministic truth, economy, Shops, Charms, seeds and ledgers remain unchanged. Consolidation found one P1 copy defect: the ticket labeled total Cash after a possible win as if it were the Perfect Parlay payout. The ticket now separates `Perfect Parlay` from `Cash after hit`; a red/green Playwright regression protects that distinction.

## Human-feedback gate

1. **Football first:** the first screen and active cabinet use charcoal/navy, pitch green, stadium white, crests and club colors. Brown/sepia and the prominent slot lever are gone.
2. **One match, three predictions:** Result, Goals and Cards expose six-token bags, values and ticket effects in semantic DOM. KICK OFF is the single commitment action.
3. **Risk:** every one-token option advertises `+1 Ticket on hit`; high-token play remains the stronger Cash-survival line. The ticket separately shows payout and target impact.
4. **Charms:** every equipped Charm is a button. Inspection exposes exact rule, current state, next trigger, upgrade, affected system and latest trigger. Numeric activations show source plus before → after.
5. **Builds:** Safe Run exposes STARTING → ASSEMBLING → SYNERGY ONLINE → BROKEN, next purchase, connection and Matchday 4 breakpoint before giant totals.
6. **Shop clarity:** the Charm Shop contains Charms, upgrades/replacement, rack hardware and Charm reroll. Bookie Call is a separate optional phone interaction.
7. **Live match:** the reveal is one score/card-coherent football sequence with a pitch, score bug, prediction states and 16 presentation templates. It no longer presents three reel stops.
8. **Decision:** Bank Now shows secured Cash and target effect; Let It Play shows Cards tokens, protection and exact upside. A representative desktop offer was 13 secured versus 27 at risk.
9. **Payoff:** Goal, Cards, Charm chain and Perfect Parlay have layered semantic, visual and procedural-audio responses. x4 changes timing only.
10. **Fit and loss clarity:** 1280×720, 1600×900 and 1920×1080 have no primary overflow. Settlements name every hit/miss and final loss screens retain the cause.

## Actual UI self-play

The real UI completed 20 Random runs across 17 seeds plus three exact replays:

- 11 clears / 9 losses;
- 304 pulls;
- 48 Bank offers: 10 Bank / 38 Let It Play;
- 83 Shops, 83 purchases and 8 rack expansions;
- 20/20 successful Run It Back transitions;
- three replay traces and final Cash values reproduced exactly;
- zero console errors or softlocks.

All four Safe blueprints cleared through the UI, filled eight slots, expanded five times and restarted:

| Blueprint | Breakpoint | Max pull | Final Cash |
|---|---:|---:|---:|
| Draw Engine | MD4 | 8.1M | 65,705,245 |
| Card Storm | MD4 | 4.2M | 36,005,007 |
| Away Snowball | MD4 | 5.7M | 53,105,151 |
| Hold Fortress | MD4 | 3.0M | 14,404,978 |

## 5,010-run audit

- ledgers reconciled: 5,010 / 5,010; softlocks: 0;
- high-token clear rate: 43.7%; low-token: 34.7%; random beginner: 28.7%;
- early insolvency: 0.0–4.8% by policy;
- one-token hits: 8,060 / 48,575 resolved selections (16.6%);
- Longshot Hit rewards: 7,201, or 1.44 Tickets/run;
- average Tickets: high-token 12.71/run; low-token 13.81/run;
- Starter / Advanced Shop offers: 44,537 / 18,364 (70.8% / 29.2%);
- visible Charm trigger records: 48,830;
- Bookie Calls: 15,685 offered, 4,635 accepted (29.6%).

Every Starter and Advanced Charm appeared, was purchasable and produced visible activations in plausible runs. Lucky Drawer remains the narrowest measured activation (20), followed by Keeper's Glove (94) and Twin Hook (90); these are situational debt, not broken rules.

## Performance and verification

- live renderer: 87 calls, 4,340 triangles, 87 geometries, 9 textures, 21 materials, DPR 1, one shadow light, no post-processing;
- no viewport overflow or console errors;
- headless Chromium composite sample: 27–29 FPS; functional evidence only, not a real-GPU benchmark;
- Svelte check: 0 errors / 0 warnings;
- Vitest: 158 / 158;
- focused Combinada Playwright: 23 / 23;
- human-response UI batch: 9 / 9, including the 20 Random and four Safe runs;
- production web build: passed;
- Tauri EXE, NSIS and MSI: passed.

## Windows smoke

The rebuilt `combinada.exe` launched in WebView2 and completed Random selection, semantic KICK OFF, x1 football Live, Bank/Let It Play, a 27-Cash Perfect Parlay, Charm Shop, Bookie Call, Safe Run start, Safe Perfect Parlay and clean close. Windows accessibility exposed the full semantic state.

The Windows automation helper could not capture or indexed-click this WebView (`SetIsBorderRequired` / interface incompatibility). Therefore Charm-detail clicking and full Run It Back were proven in Playwright's complete UI runs rather than repeated through this desktop-control smoke. This is a QA-tool limitation; no player input failure was observed.

## Remaining top five issues

1. Procedural audio still needs human listening on target speakers; automation verifies routing, cleanup and fallback, not mix taste.
2. Authored marker choreography will become repetitive over long sessions.
3. The live DOM/WebGL composite reports 27–29 FPS in headless software rendering and still needs a real-GPU profile.
4. Run Select and selection remain more DOM-forward than the best Live presentation.
5. The unsigned build may trigger SmartScreen; there is no mid-run save or updater.
