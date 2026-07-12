# COMBINADA Known Issues

Version: **0.1.0 local Unique release**

1. **Art remains a production blockout.** The fixed-camera booth and Stamp objects are coherent and readable, but geometry, materials and physical props are not final art.
2. **Policy samples remain bounded.** The final 120-season v2 audit has twenty runs per policy: useful for clear dead/dominant patterns, but not statistically definitive balance certification.
3. **Automated Shop policies prefer upgrades.** The current audit recorded seven upgrades and no replacements. Replacement is implemented and passes a real pointer comparison/confirmation route, but needs external human frequency data.
4. **No mid-run persistence.** Closing the app abandons the season. The in-memory v2 state contains private locked truth; a future save adapter must separate or protect unrevealed data.
5. **Unsigned local build.** EXE, NSIS and MSI are unsigned and may trigger SmartScreen. The fictional identity is original, but a public release still needs normal art/audio provenance review.
6. **Static booth presentation.** Three.js builds the booth on load/resize and applies the raster behind semantic DOM. This intentionally avoids WebView compositor overlap; there is no animated or free camera.
7. **Shared chunk advisory.** Vite reports one 580.30 kB minified shared chunk. Unique's own route chunk is 68.03 kB; a future dependency/code-splitting pass can remove the advisory.
8. **No updater or online services.** There is no updater, telemetry, account, cloud save, multiplayer or live-data runtime.

Operational note: close `combinada.exe` before rebuilding because Windows locks the release binary.
