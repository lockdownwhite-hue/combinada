# Desktop Smoke QA

Date: 2026-07-08

## Artifacts

- Release exe:
  `C:\Users\usuario\Documents\Combinada\src-tauri\target\release\combinada.exe`
- Final exe size: 9,886,720 bytes
- NSIS installer:
  `C:\Users\usuario\Documents\Combinada\src-tauri\target\release\bundle\nsis\Combinada_0.1.0_x64-setup.exe`
- Final installer size: 2,559,891 bytes

## Launch Result

- Result: PASS
- Window opens: PASS
- Window title: `Combinada`
- Start screen appears: PASS
- Audio toggle visible: PASS
- Missing assets on start screen: none observed
- Game starts from release exe: PASS
- Basic flow to first resolution: PASS
- App closes cleanly via window close: PASS

Screenshots captured:

- `reports/desktop-smoke/04-release-pruned-start.png`
- `reports/desktop-smoke/05-release-pruned-resolution.png`

## Runtime Issues Found

### Fixed: raw/reference asset bloat in release build

Initial desktop build packaged raw/source/reference assets from `public/`, which
made the release exe and installer roughly 350 MB. The distribution now prunes
reference-only material after Vite build and before Tauri packaging.

Pruned from `dist/assets/combinada/`:

- `raw-lotes-1-7`
- `source-sheets`
- `reference-only`
- `rejected`
- `processed/_candidate_crops`

Final `dist` audit found no runtime references to:

- `C:/`
- `C:\Users`
- `localhost`
- `source-sheets`
- `raw-lotes`
- `reference-only`
- `_candidate_crops`
- `reports`

## Known Limitations

- Vite still reports the expected large chunk warning because Phaser is bundled
  into the main JS file. Safe for the current prototype.
- The NSIS installer was built and verified to exist. It was not installed
  system-wide during this smoke.
- Desktop interaction was smoke-tested with coordinate clicks and window
  screenshots, not a full native UI automation framework.

## Verification

- `npm run typecheck`: PASS
- `npm run test`: PASS, 86 tests
- `npm run lint`: PASS
- `npm run format:check`: PASS
- `npm run build`: PASS
- `npm run test:e2e`: PASS, 18 tests
- `npm run desktop:build`: PASS
