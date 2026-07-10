# Combinada

Combinada is an original browser-playable football parlay roguelite prototype with a trapped-room horror atmosphere.

You are locked in a room with a terminal, a ticket printer, a phone that should not keep ringing, and la Casa breathing down your neck. Each short run is a sequence of fechas, cierres, boletos, cábalas, mufa, and increasingly desperate combinadas.

## Current Status

Design and planning only.

No gameplay systems, React screens, Three.js room, or simulator behavior should be considered implemented yet. The repo currently exists to lock scope, tone, architecture, and acceptance criteria before code starts.

## Intended Stack

- Vite
- TypeScript
- React
- Zustand
- Three.js
- Vitest
- Playwright

## Local Setup

Node.js and npm are required. This repo was initialized and verified with:

- Node.js `v24.16.0`
- npm `11.13.0`

Install dependencies:

```bash
npm install
```

Run the app locally:

```bash
npm run dev
```

Build production assets:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

## Scripts

- `npm run dev`: start the Vite dev server.
- `npm run build`: run TypeScript typecheck, then build with Vite.
- `npm run preview`: preview the built app.
- `npm run typecheck`: run `tsc --noEmit`.
- `npm run test`: run Vitest unit tests once.
- `npm run test:watch`: run Vitest in watch mode.
- `npm run test:e2e`: run Playwright browser smoke tests.
- `npm run lint`: run ESLint.
- `npm run format`: format files with Prettier.
- `npm run format:check`: check Prettier formatting.

## Installed Tooling

- React `19`
- Vite `8`
- TypeScript `6`
- Zustand `5`
- Three.js
- Vitest with jsdom
- Playwright with Chromium smoke test
- ESLint flat config
- Prettier

## Prototype Shape

- One oppressive first-person room.
- A central machine or terminal for building boletos.
- Fictional teams, fictional markets, fictional competitions.
- Deterministic match resolution using seeded RNG.
- Escalating closures and deadlines.
- A shop of cábalas that bends rules without breaking the run.
- Phone calls, secrets, printer noise, CRT flicker, late goals, VAR drama.
- Short runs with clear win or lose states.

## Documentation Map

- [docs/GDD.md](docs/GDD.md): game design document and core fantasy.
- [docs/PLAN.md](docs/PLAN.md): milestone plan with acceptance criteria.
- [docs/CONTENT_STYLE.md](docs/CONTENT_STYLE.md): Spanish-first writing rules and content constraints.
- [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md): room, UI, and PS1 visual direction.
- [docs/BALANCE.md](docs/BALANCE.md): odds, payouts, run pressure, and simulator goals.
- [docs/FRIENDSLOP_FUTURE.md](docs/FRIENDSLOP_FUTURE.md): future social/multiplayer-ready thinking without MVP multiplayer.
- [AGENTS.md](AGENTS.md): project rules for coding agents.

## MVP Rule

First playable means the player can start a run, inspect a generated fecha, build a boleto, close it under pressure, watch deterministic results resolve, buy or use cábalas, and either beat the Casa or lose with a readable explanation.

## Hard Constraints

- No real betting brands.
- No real teams, leagues, clubs, players, or real sports data APIs.
- No copied UI or assets from existing betting products.
- No copied CloverPit assets, room layout, item names, or story.
- No multiplayer implementation in the MVP.
