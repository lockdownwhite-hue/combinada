# COMBINADA Known Issues

Version: **0.1.0 local Unique release**

1. **Art remains a blockout.** The fixed-camera booth is coherent and football-readable, but geometry, Stamp props and materials are not final production assets.
2. **Ticket-Bonus-only play is weak.** In the bounded 100-run audit it cleared 1/17, versus Stamp-aware 10/17 and Always Hold 11/16. It is a visible high-ceiling route, but not currently a strong survival policy.
3. **No mid-run persistence.** Settings persist, but closing the app abandons the season. The in-memory serialized state also contains private locked truth; a future save adapter must separate or protect unrevealed truth.
4. **Unsigned local build.** EXE, NSIS and MSI are unsigned and may trigger SmartScreen. Premier names and crests are private local-prototype content, not cleared for public distribution.
5. **Large crest chunk.** The shared `ClubCrest` bundle is 585.15 kB minified and triggers Vite's 500 kB advisory. Startup remains acceptable locally, but crest manifest/code splitting is future work.
6. **Windows capture limitation.** Windows.Graphics.Capture returns `0x80004002` for this Tauri/WebView2 window on the current machine. The actual EXE was therefore inspected through its local CDP endpoint. Normal gameplay is unaffected.
7. **No updater or cloud services.** There is no updater, telemetry, account, cloud save, multiplayer or live-data runtime.

Operational note: close `combinada.exe` before rebuilding because Windows locks the release binary.
