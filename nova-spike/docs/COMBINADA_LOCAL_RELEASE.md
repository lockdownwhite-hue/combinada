# COMBINADA Local Release

Version: **0.1.0**  
Platform: **Windows 10/11 x64**  
Status: **local human-testing build**

## Launch the game

Recommended:

1. Double-click `src-tauri/target/release/bundle/nsis/Combinada_0.1.0_x64-setup.exe`.
2. Complete the installer.
3. Launch **Combinada** from the Windows Start menu.

Portable local launch:

- Double-click `src-tauri/target/release/combinada.exe`.
- The portable executable requires the Microsoft Edge WebView2 Runtime. The NSIS/MSI installers include the official WebView2 bootstrapper when the runtime is missing.

No Node.js process, localhost server or network gameplay service is required after building/installing.

## Build artifacts

| Artifact | Size | SHA-256 |
|---|---:|---|
| `src-tauri/target/release/combinada.exe` | 17.00 MB | `EA977FE6CC959552F4EC191EB22F0BFA6442D17C1B34AC008BD5DC65C06523FA` |
| `src-tauri/target/release/bundle/nsis/Combinada_0.1.0_x64-setup.exe` | 12.17 MB | `9BB714AA2B0E16AAC626E8FE5CDE7DD4D48ED2E6BBA195EF81EFECF02CF3A0FF` |
| `src-tauri/target/release/bundle/msi/Combinada_0.1.0_x64_en-US.msi` | 13.16 MB | `AE7BED1FA019C8B53A80B708AFE349BEA7773CE0472BE0B436188E800094536B` |

Hashes describe the 2026-07-12 visual-convergence release and change after rebuilding.

## Development and build commands

From `nova-spike/`:

```powershell
npm install
npm run dev
```

Browser production build:

```powershell
npm run build
```

Tauri development window:

```powershell
npm run desktop
```

Windows release executable and installers:

```powershell
npm run desktop:build
```

Maintainer WebView2 smoke: launch the built EXE with
`WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS=--remote-debugging-port=9223`, then run
`npm run desktop:smoke`. Ordinary players do not need this debugging option.

Regenerate the reviewed cabinet/reels/lever icon set:

```powershell
npm run assets:desktop-icon
```

## Window and runtime

- Product/window title: **Combinada**.
- Initial window: 1600×900, centered and resizable.
- Minimum window: 960×540.
- Release DevTools and console window are disabled.
- The frontend is embedded from `dist/`; production does not connect to Vite.
- WebView2 uses the local HTTPS custom scheme so clipboard and local settings remain available.
- The NSIS and MSI installers bootstrap WebView2 only when Windows does not already provide it.

## Runs, seeds and settings

- Blank seed fields create a printable seed.
- Use **COPY** beside the seed. If WebView2 denies the Clipboard API, COMBINADA falls back to a temporary semantic text field and the Windows copy command.
- Entering the same seed plus the same command sequence reproduces fixtures, truth, Shops and results.
- **Run It Back** creates a fresh seed while preserving the selected run mode/blueprint.
- Audio level and reduced-motion preference persist locally in WebView2 storage.
- Runs themselves are not saved between launches.

Keyboard navigation works through semantic controls. Additional desktop shortcuts are:

- `Alt+R` Random Run; `Alt+S` Safe Run.
- `Alt+H/D/A` Result; `Alt+1/2/4` Goals; `Alt+3/5/6` Cards.
- `Alt+K` KICK OFF; `Alt+B` Bank Now; `Alt+P` Let It Play.
- `Alt+N` next fixture, payment, close Shop or Run It Back.
- `Esc` closes Charm/replacement dialogs.

## Verified local flow

The 2026-07-12 human-UX convergence EXE smoke used native mouse input against the rebuilt portable binary. It covered Run Select, Random Run, Market Values and Parlay Lines focus, Result/Goals/Cards selection, KICK OFF, an explained unavailable Bank route, Safe Hold Fortress, Bank/Let It Play, Perfect Parlay, early Matchday close, five-offer Shop, hover-stable purchase, equipped Charm inspection, Bookie Call, next-Matchday continuation and clean close. Captures are in `reports/combinada-human-ux/exe/`.

The 2026-07-12 release EXE smoke completed against the rebuilt portable binary: Random side-board navigation, Reserve, KICK OFF/settlement, five-offer Shop inspection, loss and Run It Back; Safe Draw Engine Charm purchase/inspection, Fusion, BROKEN, 67,505,184 Cash, zero remaining audio sources/oscillators/loops, Run It Back and clean close.

The 2026-07-11 final-convergence WebView2 smoke completed against the rebuilt portable EXE:

- Random Run through an explained loss;
- left Market Values, center station and right Parlay Lines;
- KICK OFF, highlight feed, Bank and Let It Play;
- Reserve, early close, Charm Shop, Bookie Call and Charm inspection;
- Fusion Press producing Mirror Magnet;
- Safe Draw Engine through `BROKEN`, 52,405,243 Cash and a clear;
- Run It Back from Random and Safe;
- audio cleanup at zero sources, oscillators and loops;
- clean close.

The browser release gate separately covers 12 distinct complete Random runs, two exact replays, all four complete Safe blueprints, Active Charms, Fusion, Momentum, Reserve, replacement, upgrade, escalating rerolls, pointer/keyboard KICK OFF, settings and supported viewports.

## Premier crest assets

The 20 club names and processed crests are frozen local prototype content (`PL_2026_07_11`). They are bundled as individual runtime PNGs under `public/assets/clubs/`; `premier.zip` is not read at runtime. This build is private/local and makes no live football-data request.

## Clean rebuild

Close every running Combinada window first; Windows locks the release executable while it is open.

```powershell
Remove-Item -Recurse -Force -LiteralPath .\dist -ErrorAction SilentlyContinue
cargo clean --manifest-path .\src-tauri\Cargo.toml
npm install
npm run assets:desktop-icon
npm run desktop:build
```

For a web-only refresh, remove `dist/` and run `npm run build`. Do not delete `public/assets/clubs/` unless the Premier import script will be rerun.
