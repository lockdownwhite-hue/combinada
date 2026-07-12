# COMBINADA Known Issues

Version: **0.1.0 local test build**

## Player-facing limitations

1. **Unsigned Windows build.** The EXE, NSIS and MSI are not code-signed. Windows SmartScreen may display an unknown-publisher warning. Do not distribute this prototype publicly.
2. **WebView2 prerequisite.** The portable EXE needs Microsoft Edge WebView2 Runtime. The installers bootstrap it when absent and therefore may require internet access during first installation.
3. **No run persistence.** Audio and reduced-motion preferences persist; an in-progress run does not. Closing the application abandons that run. Exact seed replay starts it from the beginning.
4. **No in-game exclusive-fullscreen toggle.** The standard Windows maximize control is supported. The window remains resizable down to 960×540.
5. **Local-only football catalog.** Premier names/crests and the frozen `PL_2026_07_11` ratings are private prototype content, not licensed public-release assets or live data.

## Technical debt

1. The primary Combinada JavaScript chunk is 790.75 kB minified (214.97 kB gzip), above Vite's advisory 500 kB threshold. Local startup is acceptable, but vendor/Three.js code splitting remains future release work.
2. Procedural WebAudio is intentionally used instead of final recorded mechanical/stadium layers.
3. Charm objects and Shop props are procedural rather than final authored models.
4. Normal Random Runs rarely reach seven or eight rack slots; Safe Run is the verified stress path for full-rack presentation.
5. In the final 800-run audit, Always Hold cleared 44% versus Always Bank at 31%. Bank remains situationally legible, but long-run growth currently rewards holding.
6. The simple Economy/Reserve probe cleared 13%, below Mixed (29%) and Parlay Line (31%); Reserve is functional but not an automatic survival solution.
7. Fusion appeared in 2/800 Random runs. It is verified in Safe Run and desktop smoke, but ordinary discoverability is low.
8. Headless Chromium reported 24–25 FPS for the active reveal composite. This is software/headless rendering, not a real-GPU benchmark; the three-viewport budget still passed at 291 calls and roughly 12.4k triangles.
9. The center prediction surface remains DOM-heavy even though Shop, Reserve, phone, boards and settlement are spatially integrated into the booth.
10. The final human-UX render audit measured 289–291 draw calls and 24–27 FPS in headless Chromium at the three target sizes. This is a software/headless sample; the actual Windows GPU smoke was responsive, but hardware frame-time capture remains future work.
11. The bounded 150-run smoke audit cleared 35 runs and ended 115 in insolvency. It is not a balance-sized sample, but it reinforces that Random economy difficulty should be reviewed with humans before any public release.
12. Eight-slot rack presentation is verified, but names necessarily become compact; the focused Charm inspector remains the authoritative readable surface at full capacity.

## Release operations

- Close `combinada.exe` before rebuilding. Otherwise Cargo cannot replace the locked executable and reports Windows access denied (`os error 5`).
- The generic Windows.Graphics.Capture QA helper cannot capture this WebView2 window on the current machine (`0x80004002`). The rebuilt release was instead smoked through WebView2's local CDP endpoint; normal play is unaffected.
- There is no updater, telemetry, account, cloud save or runtime network API.
- Old Classic/Pizarra QA modes remain available only through explicit development query parameters and are never shown by the default desktop route.
- NSIS is the recommended local installer. MSI is provided for convenience but has not been tested through enterprise deployment policy.
