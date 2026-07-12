# COMBINADA — Final Clover Adaptation and Release Gate

## Verdict

**READY FOR LOCAL HUMAN PLAYTEST, with known balance and presentation debt.**
The deterministic game, Clover-style economy, Charm engine and PS1 spatial
booth now converge in one Windows build. No gameplay system was added in this
gate; only audit, self-play and desktop-smoke tooling was added.

## Completed game

The release contains Random Run, four Safe/Broken Build blueprints, six
Matchdays, Result/Goals/Cards, Bank Now/Let It Play, Perfect Parlay, Cash,
Tickets, targets, early Close/Keep, Reserve interest, escalating rerolls,
Momentum/Second Wind, Market Values, five Parlay Lines, permanent Bookie Calls,
21 Charms, three Active Charms, upgrades, replacement, rack growth and four
Fusion recipes. Seeds reproduce truth, fixtures, Shops and calls.

## Human gate

1. **Videogame first impression — pass with debt.** The room, crests, physical
   boards and ticket read as a football game; Run Select and predictions still
   use large semantic DOM surfaces.
2. **One fixture / three predictions — pass.** Tokens, values, target impact and
   KICK OFF are readable without a tutorial wall.
3. **Market Values — pass.** The left board exposes token, value, multiplier and
   stored Charm changes.
4. **Parlay Lines — pass.** Pattern-aware play cleared 31% (High-token 26%) and
   reached p99 Cash 812 (High-token 60), providing non-autopilot upside.
5. **One-token reward — pass.** The audit recorded 734 Longshot Tickets; UI
   coverage verifies the immediate +1 Ticket event.
6. **Close/Keep — pass.** UI self-play used 20 early closes and 78 Keeps.
7. **Reserve — understandable, balance caution.** Deposits, interest and target
   coverage are explicit; the simple economy policy cleared 13%.
8. **Reroll greed — pass.** Low/Charm policies spent 1,842 Cash rerolling and
   paid a clear survival cost.
9. **Charm explanation — pass.** Rack inspection exposes rule, state, next and
   recent triggers, upgrade, charges and affected system.
10. **Phone pivot — pass.** 625 structural calls were accepted; permanent Market
    and Global changes stay visible.
11. **Momentum — pass.** All 164 ready states used Second Wind visibly.
12. **Fusion — pass but rare.** Two Random fusions occurred; Safe/Desktop gates
    prove the physical recipe and fused rule.
13. **Bank/Hold — pass with tuning caution.** 778 Banks and 794 Holds occurred.
    The x1 gate presented 12 secured versus 18 at 4/6. Always Hold cleared 44%
    versus Always Bank 31%, so Bank is situational rather than globally strong.
14. **Perfect payoff — pass.** Values, market multipliers, base ×3, line/global
    multipliers, triggers and final Cash resolve in order.
15. **Safe assembly — pass.** All blueprints show Starting, Assembling, Synergy
    Online and Broken before seven/eight-digit values.
16. **Hum removal — pass.** Browser and actual EXE settled at `SRC 0 / OSC 0 /
    LOOP 0`; no phase-owned ambience survives cleanup.
17. **One-more-run hook — promising, not proven.** Lines, random Shops, calls and
    builds create meaningful variance. Fresh human testing must validate return
    motivation.

## Bounded 800-run audit

All 800 runs reconciled Cash/Tickets/Reserve ledgers; zero softlocks occurred.
Aggregate clear rate was 26.5% (212/800).

| Policy | Clear | Cash p50 | Cash p99 | Avg Tickets |
|---|---:|---:|---:|---:|
| High-token | 26% | 4 | 60 | 2.58 |
| Low-token | 19% | 4 | 110 | 2.53 |
| Mixed | 29% | 4 | 166 | 4.13 |
| Parlay Line | 31% | 4 | 812 | 2.74 |
| Economy/Reserve | 13% | 4 | 18 | 4.53 |
| Charm-aware | 19% | 4 | 175 | 2.03 |
| Always Bank | 31% | 7 | 41 | 1.41 |
| Always Hold | 44% | 11 | 192 | 2.74 |

Other totals: 1,572 Bank offers (778 Bank / 794 Hold), 4,805 one-token picks,
734 Longshot Tickets, 3,562 completed lines, 352 Reserve interest events, 1,842
Cash spent rerolling, 164 Second Winds, 625 accepted calls, 39 Active uses, two
Fusions and maximum Random rack capacity six. No policy dominated clear rate,
Ticket generation and p99 simultaneously.

## Actual UI and graphics

Twelve distinct Random runs produced four clears and eight losses; both exact
replays matched. Every run restarted. Four Safe runs cleared from 6.6M to
129.3M Cash. The representative x1 run verified the short highlight, Bank/Hold
pause, Perfect cascade and silent cleanup.

Production preview showed no console errors or overflow. Active render
diagnostics at 1280×720, 1600×900 and 1920×1080: 119 draw calls, 5,716 triangles,
116 geometries, 11 textures, DPR 1, 640×360 buffer, one shadow light and zero
post-process passes. Headless FPS is not treated as real-GPU evidence.

The existing screenshot harness was extended rather than adding brittle pixel
baselines. Deterministic captures cover center, boards, Reserve, Shop, phone,
highlight, Fusion, Perfect, Safe Broken and Matchday Close. WebGL driver variance
is the reason for interaction/overflow assertions instead of exact pixel diffs.

## Verification and Windows release

- Svelte/TypeScript: 0 errors, 0 warnings.
- Vitest: 186/186 across 32 files.
- Focused Playwright: 35/35, including 18 complete UI runs.
- Production build: passed. Main chunk 749.54 kB (203.01 kB gzip).
- Tauri: portable EXE, NSIS and MSI built.
- Actual EXE smoke: Random loss, cameras/boards, Reserve, KICK OFF, highlight,
  Bank, Shop/phone/inspect, dedicated Fusion, Safe Broken clear at 52,405,243
  Cash, Run It Back, zero console errors, zero stale audio and clean close.

## QA reference ledger

Used: QA/release, visual verification, playtest, release, bot-playtest and
performance-profile checklists. Visual harness: **extended**. Bot: **extended**
with semantic UI input. Mobile checklist: **not applicable**; this build targets
resizable Windows desktop from 960×540 upward.

## Top remaining risks

1. Unsigned Windows binaries trigger SmartScreen and are local-only.
2. Always Hold currently outperforms Always Bank across long-run growth.
3. Economy/Reserve automation is weaker than Mixed or Parlay-aware play.
4. Fusion is functional but rare in honest Random Runs.
5. Main bundle size and DOM-heavy prediction/settlement surfaces remain visible
   technical and presentation debt.
