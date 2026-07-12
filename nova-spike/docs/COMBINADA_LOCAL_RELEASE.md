# COMBINADA Local Windows Release

Version: **0.1.0**  
Platform: Windows 10/11 x64  
Status: local human-testing build

## Launch

Recommended installer:

`src-tauri/target/release/bundle/nsis/Combinada_0.1.0_x64-setup.exe`

Portable executable:

`src-tauri/target/release/combinada.exe`

The default launch opens Unique. Base remains available only through the development query `?mode=base`.

## Current artifacts

| Artifact | Size | SHA-256 |
|---|---:|---|
| `src-tauri/target/release/combinada.exe` | 17.02 MB | `87C29585CD3E634CB7C948B7F1D5403F13310BF848E2DD19F6588D66D4601DBC` |
| `src-tauri/target/release/bundle/nsis/Combinada_0.1.0_x64-setup.exe` | 12.19 MB | `15930B321A5CD9851FCEEA1FDB1E708570970C25BDB77BB1877A5008101EFAEC` |
| `src-tauri/target/release/bundle/msi/Combinada_0.1.0_x64_en-US.msi` | 13.18 MB | `2531212A7D3FECE72BC5A4A90BC70DD7877E64215226D3AD3460DE299186F7E1` |

## Development and build

From `nova-spike/`:

```powershell
npm run dev
npm run check
npm run test
npm run build
npm run desktop:build
```

The Tauri window starts at 1600×900, is resizable to a 960×540 minimum and embeds the production Vite files. Players do not need Node, Vite or localhost.

## Maintainer desktop smoke

Launch the release EXE with WebView2 debugging enabled for the process:

```powershell
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS='--remote-debugging-port=9223'
Start-Process .\src-tauri\target\release\combinada.exe
npm run desktop:smoke
```

The current smoke drives the actual release WebView through Unique, a six-Matchday Home Control Build Lab, Stamp placement, Print Shop, Bank/Let It Play, headline, broken payout, final story and Run It Back. It asserts zero console errors and zero active, oscillator or continuous audio sources after cleanup.

## Seeds and settings

- Same seed plus the same choices reproduces fixtures, Crowd, truth, Shops, table, headlines and story.
- Run It Back restarts the same seed.
- Audio supports mute/low/high.
- Reduced motion preserves all state and numbers.
- Runs are not saved mid-season.

The Premier names, crests and frozen ratings are local prototype content. No live football or runtime network API is used.
