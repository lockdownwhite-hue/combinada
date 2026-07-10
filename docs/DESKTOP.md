# Desktop Launcher

Combinada keeps the same Vite + Phaser runtime. Tauri only wraps it in a local desktop window.

## Requirements

- Node.js/npm for development.
- Rust/Cargo.
- Windows WebView2 Runtime.
- Microsoft C++ Build Tools on Windows.

These are the standard Tauri v2 prerequisites.

## Development

```bash
npm install
npm run desktop
```

`npm run desktop` starts the Vite dev server and opens a Tauri window titled **Combinada**. Hot reload still comes from Vite.

## Double Click Dev

Use:

`Combinada DEV.vbs`

It runs `npm.cmd run desktop` from the project folder with the console hidden.

## Production Desktop Build

```bash
npm run desktop:build
```

Expected Windows outputs:

- App executable: `src-tauri/target/release/combinada.exe`
- Installer bundle: `src-tauri/target/release/bundle/nsis/`

The production executable launches without Node.js and without a terminal.

## Config Files

- `src-tauri/tauri.conf.json`: app title, window size, dev URL, production dist, icons, Windows bundle target.
- `src-tauri/Cargo.toml`: minimal Rust/Tauri shell.
- `src-tauri/icons/`: generated desktop icon.

## Notes

- The web build is still `npm run build`.
- No backend is added.
- No game code is duplicated in Rust.
- If `desktop:build` fails on a fresh Windows machine, install the Tauri prerequisites listed above and retry.
