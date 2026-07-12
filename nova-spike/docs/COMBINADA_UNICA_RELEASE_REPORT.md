# COMBINADA Unique v0.1 — Release Report

Date: 2026-07-12  
Verdict: passed the local human-proof gate and promoted to default.

## Promotion and concrete fixes

Unique now opens at `/`; `?mode=unique` remains an alias and the complete previous game remains at `?mode=base`.

Release QA found and fixed four concrete issues:

1. Print Shop purchases previously bypassed the physical ticket. The player now clicks an offer, clicks its matching Result/Goals/Cards/Special slot, then confirms Buy, Upgrade or Replace. Hover never changes selection. The purchased rule remains visible in the event rail and equipped slot.
2. Build Lab applied a ×10 multiplier in Matchday 1. It now requires the actual scripted Stamp pieces: two pieces produce ×2, three pieces at Matchday 3 produce ×10, and the complete four-piece build at Matchday 4 produces ×100.
3. Final stories reported only a generic lowest Crowd percentage. They now name the exact best read, including the club for Home/Away results.
4. Stadium background geometry was reparented into a group that was never attached to the scene. The group is now rendered, and a physical miniature pitch/ball makes the first screen football-readable.

Audio debug is exposed only through `?audioDebug=1`; it reports the bounded audio registry without adding player UI.

## Human gate verdict

Ten distinct New Seasons were completed through the real UI across high-token, Crowd-value, Ticket-Bonus, Stamp-aware, always-Bank and always-Let-It-Play policies. The batch contained wins and losses, early Close and Keep Playing. All three Build Labs completed six Matchdays. Two seeds were replayed twice with identical final stories. Two complete Matchdays were observed at x1.

- Fixture choice is readable without club knowledge because crests, positions, form, disagreement and ceiling are visible.
- The table changes after every Matchday; returning clubs carry form, points and pressure.
- Model/Crowd reads from six pips, one percentage and Cash. One-token picks visibly add Tickets.
- The four Stamp slots and exact press feedback make the build describable from the ticket.
- Only the closest/completed Ticket Bonus is visible.
- Bank preserves Result/Goals while Cards remains visibly unresolved with exact hit/miss outcomes.
- The five-object Print Shop is concise and click-stable.
- `YOUR SEASON` produces champion, nemesis/read/pick/payout/Stamp facts rather than a raw report.
- Unique is meaningfully distinct from Base through fixture choice, the living league, Model/Crowd and the physical Stamp ticket.

The first screenshot now reads as a football booth/game, though the environment remains an authored blockout rather than final art.

## Pointer and viewport proof

Playwright validates visible bounds and `document.elementsFromPoint` ownership before moving and clicking. Coverage includes New Season, Build Lab, three fixture cards, all nine predictions, KICK OFF, four Stamp positions, five Shop objects, Buy/Upgrade/press, Bank, Let It Play, Close, Keep Playing and Run It Back.

No document overflow or console error was found at 1280×720, 1600×900 or 1920×1080. Ten release screenshots are in `reports/combinada-unica/release/`.

## Bounded audit

The final 100-run audit produced:

- 43 clears / 57 insolvencies;
- 712 fixture choices;
- 134 low-Crowd hits;
- 268 Stamp purchases;
- 211 Ticket Bonuses;
- 50 Banks / 129 eligible held paths;
- 100 final stories;
- 0 softlocks and 0 ledger failures.

Policy clears: high-token 5/17, Crowd-value 7/17, Ticket-Bonus 1/17, Stamp-aware 10/17, always-Bank 9/16 and always-Let-It-Play 11/16. Ticket-Bonus-only play is the clearest remaining balance weakness.

## Verification and Windows

- Svelte/TypeScript: 0 errors, 0 warnings.
- Vitest: 235/235.
- Focused Unique Playwright: 13/13.
- Base Bank/Hold and Shop regression: 2/2.
- Production Vite build: passed.
- Tauri release build: passed; EXE, NSIS and MSI generated.

The actual release EXE opened Unique by default and completed fixture selection, Model/Crowd, KICK OFF, Bank decision, Stamp press, five-offer Shop, Matchday headline, four-piece broken Build Lab, final story and Run It Back. It reported zero console errors, zero active sources, zero oscillators and zero continuous audio. Windows accepted a clean `WM_CLOSE` and the process exited within five seconds.

Windows.Graphics.Capture could not snapshot this WebView2 window on the test machine (`0x80004002`), so actual-EXE interaction evidence used the release WebView's local CDP endpoint. Browser screenshots and executable gameplay state matched.

## Remaining risks

1. Booth and Stamp art remain blockout quality.
2. Ticket-Bonus-only survival is materially weak.
3. Runs are not saved and private truth needs separation before persistence.
4. The Windows artifacts are unsigned and local-only.
5. The 585.15 kB crest chunk still needs lazy loading before broader distribution.
