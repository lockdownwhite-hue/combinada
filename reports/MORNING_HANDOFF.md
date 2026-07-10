# Morning Handoff — Combinada Arcade

Date: 2026-07-08

## Current Verdict

**ONLY AFTER FIXES**

Combinada is technically much healthier than before: the Boleto Draft screen is
understandable, the loop does not softlock in automated smoke, the desktop build
opens and closes cleanly, and the release package no longer ships huge raw asset
folders.

It is not yet strong enough for a broad beta link. The honest read is: stable
enough for internal/dev smoke and maybe 1-2 very forgiving friends after a short
fix pass, but not yet ready for a wider tester group.

The biggest reason: automated self-play still produced **0 wins in 12 runs** and
averaged only **Fecha 1.83**, while the 10k sim says the game can be won but
Fecha 2 is still the main wall.

## What Changed Overnight

- Boleto Draft became the normal first decision: three big boleto choices instead
  of the old market grid.
- First-60s clarity improved: the first decision no longer has a large stamp
  covering the offers, and the HUD says `OBJETIVO` instead of `OBJ`.
- Balance sim was rebased to current ticket modes and bots:
  `beginner-safe`, `beginner-random`, `balanced-system`, `greedy-directo`,
  `cábala-synergy`, `risk-chaser`, and `shop-focused`.
- Objective curve is now `165 / 185 / 285 / 425 / 600`.
- Sistema and Seguro were made more forgiving; Directo pays harder but remains
  dangerous.
- Desktop release build was fixed so raw/reference assets are pruned before
  Tauri packaging.

## What Was Tested

- First-60-second comprehension gate with screenshots.
- 12 automated self-play runs through the visible UI/canvas flow.
- 10,000-run TypeScript balance simulation with seed `abc`.
- Playwright e2e suite, including visual capture, self-play smoke, crash
  fallback, Boleto Draft, cábalas, and full-loop surfaces.
- Desktop/Tauri release executable launch smoke.
- NSIS installer existence check.
- Runtime path audit for `C:/`, `localhost`, raw source sheets, reports, and
  reference-only assets.

## Pass / Fail Summary

| Area               | Result  | Evidence                                      |
| ------------------ | ------- | --------------------------------------------- |
| First 60 seconds   | PASS    | Player sees objective, 3 offers, locked close |
| Core/e2e stability | PASS    | 18/18 Playwright tests passed                 |
| Unit tests         | PASS    | 86/86 Vitest tests passed                     |
| Desktop exe        | PASS    | Opens, plays to resolution, closes cleanly    |
| Desktop installer  | PASS    | NSIS installer exists                         |
| Build size         | PASS    | Installer reduced to ~2.6 MB                  |
| Balance            | WARNING | 10.26% win rate, Fecha 2 is harsh             |
| Self-play fun loop | WARNING | 0/12 wins, avg Fecha 1.83                     |
| Cábalas            | WARNING | Work mechanically, but choices still shallow  |
| Visual clarity     | WARNING | Main screen passes; payout rail still dense   |

## Key Numbers

- Self-play smoke: 12 runs, 0 wins, average Fecha 1.83.
- Self-play failures: `se cayó una pata clave` 9, `boleto pagaba corto` 3.
- 10k balance sim win rate: 10.26%.
- Overall Fecha 1 death rate: 24.46%.
- Beginner-safe Fecha 1 death rate: 9.80%.
- Overall Fecha 2 death rate: 40.22%.
- Sistema partial frequency: 32.08%.
- Directo success/fail: 4.25% / 95.75%.
- Seguro saves: 7058.
- Desktop exe: 9,886,720 bytes.
- Desktop installer: 2,559,891 bytes.

## Top 5 Remaining Blockers

1. **Fecha 2 is still the wall.** Balance sim shows 40.22% overall death on
   Fecha 2, and `cábala-synergy` dies there 66.25% of the time.
2. **Self-play did not reach a win.** The game can win in sim, but the visible
   automated playtest did not prove a complete satisfying run.
3. **Cábala choice is still not emotionally strong enough.** Buying/equipping
   works, but the self-play critic notes that choices mostly look like "buy the
   first visible option".
4. **Payout/result rail is dense at 1280x720.** The main resolution is readable,
   but the right-side payout/cábala area competes with the core event.
5. **Risk paths may be too punishing too early.** Directo is now memorable when
   it hits, but risky bots die early enough that the player may read it as fake
   choice instead of exciting danger.

## Next 3 Recommended Actions

1. **Small Fecha 2 mercy pass.** Do not add systems. Slightly soften Fecha 2 or
   first-shop cost pressure so more players see a second cábala/Casa offer.
2. **Make first shop choice sharper.** Guarantee one obviously build-defining,
   affordable cábala and make its next-ticket impact explicit in one short line.
3. **Run one forced-complete QA path.** Add or update a smoke path that reaches
   Run Won through the visible flow so win recap, copy summary, and final desktop
   surfaces are proven.

## Send To Testers Today?

**ONLY AFTER FIXES**

Send today only after the three small actions above, and only to a tiny trusted
group first. Do not position it as broadly beta-ready yet. The current build is
stable, but the fun proof is not strong enough.

## Key Report Paths

- `reports/overnight-self-play/SELF_PLAY_REPORT.md`
- `reports/overnight-self-play/CRITIC_NOTES.md`
- `reports/first-60-seconds/FIRST_60_AUDIT.md`
- `docs/BALANCE_REPORT.md`
- `docs/BALANCE_TUNING_NOTES.md`
- `reports/desktop-smoke/DESKTOP_SMOKE.md`
