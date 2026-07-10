# Deployment

Combinada Arcade is a static Vite build. There is no backend, auth, database, or required environment variable for the current private beta.

## Local Dev

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually `http://localhost:5173`.

## Production Build

```bash
npm run build
```

The production output is written to `dist/`.

## Local Production Preview

```bash
npm run preview
```

For smoke testing on a fixed port:

```bash
npm run preview -- --host 127.0.0.1 --port 4173
```

## Vercel CLI Deploy

Install or use the CLI through `npx`:

```bash
npx vercel
```

For production:

```bash
npx vercel --prod
```

Vercel should use:

- Build command: `npm run build`
- Output directory: `dist`
- Framework preset: Vite

These are also captured in `vercel.json`.

## GitHub/Vercel Import

1. Push the repo to GitHub.
2. In Vercel, import the GitHub project.
3. Keep the root directory as the repository root.
4. Confirm Vercel detects Vite, or set:
   - Build command: `npm run build`
   - Output directory: `dist`
5. Deploy a preview URL and share that URL with beta testers.

## Environment Variables

None required.

## Static Assets

Phaser loads assets from `/assets/combinada/...`. Those files live under `public/assets/combinada/`, so Vite copies them directly to the deployed site root.

## SPA Fallback

`vercel.json` rewrites all paths to `/index.html` so refreshes and shared URLs keep loading the Vite app.

## Bundle Warning

`npm run build` may warn that the JavaScript chunk is larger than 500 kB. This is expected for the current Phaser prototype and is safe for private beta. Later optimization can split Phaser/game code into a lazy-loaded chunk.

## Production Smoke

After building:

```bash
npm run preview -- --host 127.0.0.1 --port 4173
```

Then, in another terminal:

```bash
$env:PLAYWRIGHT_SKIP_WEB_SERVER="1"
$env:PLAYWRIGHT_BASE_URL="http://127.0.0.1:4173"
npx playwright test --grep "captures beta deployment screenshot set"
```

Clear those PowerShell variables before running normal e2e if needed:

```bash
Remove-Item Env:PLAYWRIGHT_SKIP_WEB_SERVER
Remove-Item Env:PLAYWRIGHT_BASE_URL
```
