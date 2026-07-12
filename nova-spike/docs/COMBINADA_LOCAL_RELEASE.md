# COMBINADA Local Windows Release

Version: **0.1.0**  
Platform: Windows 10/11 x64  
Status: built and smoke-verified local human-testing package

## Launch

Recommended installer:

`src-tauri/target/release/bundle/nsis/Combinada_0.1.0_x64-setup.exe`

Portable executable:

`src-tauri/target/release/combinada.exe`

The default launch opens Unique. Base remains available through `?mode=base` for development regression.

## Verified artifacts

| Artifact | Size | SHA-256 |
|---|---:|---|
| `src-tauri/target/release/combinada.exe` | 17.05 MiB | `FD32B1C59059A5781E01F123A712E16D3F272A91850C5F6B21FFE6EDDF2F5ED5` |
| `src-tauri/target/release/bundle/nsis/Combinada_0.1.0_x64-setup.exe` | 12.22 MiB | `B9871583D4A784EC7E5C89244BE3DFEFE1B78F430FFE01EE36C4F3AD4F563F07` |
| `src-tauri/target/release/bundle/msi/Combinada_0.1.0_x64_en-US.msi` | 13.21 MiB | `06D36D5465C49165FEFE925D23187AC103B46621AEA37F01E3F5F58BBBCC38DE` |

## Build from `nova-spike/`

```powershell
npm run check
npm run test
npm run test:e2e
npm run build
npm run desktop:build
```

The Tauri window targets 1600×900, is resizable to a 960×540 minimum and embeds the production Vite output. Node, Vite and localhost are not required by players.

## Actual EXE smoke

Close any previous `combinada.exe`, launch the release with WebView2 debugging enabled, then drive the packaged app:

```powershell
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS='--remote-debugging-port=9223'
Start-Process .\src-tauri\target\release\combinada.exe -WindowStyle Hidden
npm run desktop:smoke
```

The smoke must cover default Unique, fictional fixture choice, Chance/Public, ticket, reveal, Bank/Hold, settlement, league update, Print Shop, Stamp installation, Build Lab broken payout, final story and Run It Back, with no console errors or stale audio sources.

## Runtime facts

- Same v2 seed plus commands reproduces the public season.
- Every Unique season selects ten of the twelve original fictional clubs and uses individual Unique crests.
- Run It Back restarts the same seed.
- Audio supports mute/low/high; reduced motion preserves state and values.
- No live football, runtime network API, telemetry or cloud service is used.
- Runs are not saved mid-season.

The full packaged smoke passed fixture choice, Chance/Public, Result reveal, Bank, Hold, Bank skipped, settlement, Shop, Stamp installation, headline, Broken Ticket, story and Run It Back immediately before the final ten-of-twelve scope correction. After rebuilding, `desktop-scope-smoke.mjs` verified the final EXE itself: default route, 10 selected rows, three fixtures, Unique crest paths, Chance/Public, 0–2/3–4/5+ Cards, zero errors and audio cleanup at 0 active sources, 0 oscillators and 0 continuous sources.
