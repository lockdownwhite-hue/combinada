# COMBINADA Unique 0.2 — Fun Engine Report

Date: 2026-07-12  
Branch: `codex/combinada-unica-v02-fun`  
State: version 3; version-2 migration intentionally unsupported.

## Implemented

Unique remains the default product and Base remains at `?mode=base`. The implementation evolves the existing Svelte/TypeScript game without changing booth geometry, crest art, palette, fonts, global layout, Tauri or installer configuration.

Every fixture now receives a deterministic Fixture Bonus before Stamps apply. Generation enumerates the 27 Result/Goals/Cards combinations, rejects zero-pip choices, scores fixture traits/context, avoids the trivial three-highest-pip line, prefers variation and selects through an isolated RNG stream. Risk tiers are ×1.5, ×2, ×3 and ×5. Result bags no longer use 5/0/1; every selectable outcome retains at least one of six Chance pips.

The three fixed ordinary Perfect Bonus recipes were removed. Perfect payout is centralized as `(hit values ×3) × Fixture Bonus × Ticket Multiplier + direct Stamp Cash`, with basis-point arithmetic and one final rounding step. Partial tickets retain resolved hit values and direct effects. Bank uses only resolved values plus explicit Bank effects; it never includes the unresolved Fixture Bonus.

All 15 Stamps now have level 1–3 rules, exact upgrade previews, deterministic serialized stores/charges, trigger telemetry and contribution accounting. Implemented engines include Draw Pot and Away Streak stores, Hold protection, free Play/reroll, Shop discount, value repeats, direct Cash, Accumulator streak, Fixture Bonus modifiers and Ticket Multiplier events. Duplicate offers show `UPGRADE AVAILABLE` and `UPGRADE LV1 → LV2`; upgrades use a distinct pulse and audio cue.

Print Shop now composes five distinct roles: current-build connection, eligible duplicate, economy/protection, random discovery and outside-build option. These categories remain internal. Fixture offers choose build fit, Fixture Bonus ceiling and underbacked value, deduplicate them, and favor different Result targets/risk tiers before the player owns a Stamp.

The ordinary market UI now shows outcome, six pips and `PAYS N CASH`. Public percentages are demoted to selected/help details. Only payout changes of at least 2 Cash show `UNDERBACKED +N` or `OVERBACKED −N`. The ticket exposes the fixture recipe, progress and one live Ticket Multiplier. Build lines expose actual rules and live stores/charges.

The default league table is reduced to position, full club name, form and points. Matchday progress reads `1 · 2 · 3 · 4 · 5 · FINAL`; Matchday 6 is announced as Final. Story selection uses actual Stamp Cash/triggers and club-specific Result misses, and records the exact Fixture Bonus ID/recipe, strongest ticket and largest cascade.

## Verification

- `npm run check`: 0 errors and 0 warnings after one corrective rerun.
- `npm run test`: 46 files and 262 tests passed.
- `npm run build`: passed; Unique JS 80.51 kB. The existing 580.30 kB shared-chunk warning remains.
- Focused browser smoke passed at `/?mode=unique&clock=instant&seed=V02-FUN-SMOKE`, followed by the partial first-Shop route `V02-UPGRADE-SMOKE` in the same test. It covered three Fixture Bonuses, four-column table, Public demotion, live recipe completion, upgrade badge/button and installed level 2.
- Tauri, EXE, NSIS, MSI, desktop smoke and screenshot suites were not run, as required.

## Audit status

The audit code now records unique ticket combinations, repetition share, Fixture Bonus diversity, build/fixture choices, per-Stamp triggers, first upgrade, multiplier events, perfect cascades, payout p50/p95/p99, Bank, deaths, ledgers and softlocks. Pure metric aggregation and the hard 180-run guard are tested.

The run budget was not respected: a RED test for the new cap invoked the old 300-run guard and completed 181 seasons before failing. Together with its six-policy sample and one smoke season, 188 complete audit runs occurred. No further complete run or final audit was executed.

The last visible six-policy sample before the schema rewrite showed 4/6 clears, average final Cash 52.17, 13 Bank offers, 33 high-Public hits, 12 low-Public hits, six first Shops reached/affordable, six first Stamp purchases, five upgrades, zero replacements, fixture-choice diversity 1.0, zero ledger failures and zero softlocks. It is diagnostic only and does not satisfy the requested final bounded audit or the new live metric gates.

## Remaining issues

1. The final 0.2 audit is invalid because the 180-run task budget was exceeded; new live diversity/percentile metrics remain unmeasured.
2. Human gameplay approval is still required to judge repetition, build-dependent fixture choice and whether Bank remains tempting.
3. The broad v0.1 Playwright suites retain provisional copy assumptions and were intentionally not run; the new focused route is authoritative for this task only.
4. Build Lab still uses its preserved scripted demonstration structure and needs a later human pass against all 15 new engines.
5. The shared 580.30 kB chunk warning remains; packaging/signing was correctly deferred.
