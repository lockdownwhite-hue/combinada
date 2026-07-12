# AGENTS.md — Combinada Nova 0.1

## Current phase

The active project is a clean rebuild named **Combinada Nova 0.1**.

Current milestone: design and migration lock. Do not implement gameplay or move
legacy files until the user confirms `docs/NOVA_ARCHIVE_PLAN.md`.

The Legacy 5.5 baseline is protected on branch
`legacy-5-5-before-nova` at commit `c3acea5`. Do not rewrite, delete, or force
move that reference.

## Active design authority

For Nova work, use these documents in this order:

1. The latest direct user instruction.
2. This `AGENTS.md`.
3. `docs/NOVA_GDD.md`.
4. `docs/NOVA_LOOP.md`.
5. `docs/NOVA_ECONOMY.md`.
6. `docs/NOVA_CABALAS.md`.
7. `docs/NOVA_TECH_DECISION.md`.
8. `docs/NOVA_PLAN.md` and `docs/NOVA_ARCHIVE_PLAN.md`.

Legacy docs, reports, screenshots, and code are historical evidence only. They
do not override Nova rules.

## Project identity

Combinada is an original football combinada roguelite with a trapped-terminal,
grimy premium sports atmosphere.

The player reads a fictional Cartelera, builds up to two classic boletos, watches
them in La Tele, decides whether to Cash Out, buys/upgrades cábalas, and survives
three fechas to pay the Cuota del Nivel.

Tone is Spanish-first, natural, direct, and lightly street-level.

Use words such as:

- saldo;
- dinero;
- boleto;
- combinada;
- cuota;
- cábala;
- mufa;
- la Casa;
- fecha;
- nivel;
- racha.

Avoid heavy Rioplatense slang, stiff neutral copy, and long gameplay paragraphs.

Never use real betting brands, teams, leagues, clubs, players, logos, or live
sports data. Do not copy the UI, assets, story, room, item names, or exact systems
of another game.

## Nova 0.1 hard scope

Nova 0.1 includes:

- one level;
- exactly three fechas;
- four fictional fixtures per Fecha;
- at least eight fictional teams;
- exactly Local, Empate, and Visitante outcomes;
- one required and one optional second player-built boleto per Fecha;
- two to four legs per boleto;
- seeded deterministic match simulation;
- La Tele and Cash Out;
- Agencia after Fechas 1 and 2;
- Saldo, Cupones, rerolls, and Cuota del Nivel;
- zero starting Cupones and zero starting cábalas;
- three active cábala slots;
- cábala rarity, tags, upgrades, unlocks, triggers, and shop influence;
- transparent Teléfono comeback;
- win/loss after the Level 1 quota check.

Nova 0.1 explicitly excludes:

- advanced markets;
- bosses or boss dates;
- multiplayer;
- backend services;
- real sports APIs;
- 3D;
- match fixing or rigging;
- player-forced goals or outcomes;
- the legacy three-prefab boleto system;
- legacy `seguro/directo/sistema` ticket modes;
- legacy Casa-offer flow;
- hidden partial payouts or hidden rescues.

The classic boleto's base settlement is visibly all-or-nothing. Cash Out and
named cábala rules provide explicit protection.

## Required stack

Use:

- Vite;
- strict TypeScript;
- semantic HTML/CSS for primary UI;
- Canvas 2D for La Tele and non-critical effects;
- Vitest;
- Playwright;
- Tauri later, after the browser loop is stable and the scaffold is reviewed.

Do not use in Nova 0.1:

- Phaser;
- React or React DOM;
- Zustand;
- Three.js;
- PixiJS without a new written technical decision;
- a backend or network runtime dependency.

If the stack must change, write the technical argument and obtain explicit
approval before implementing the change.

## Clean architecture rules

The intended Nova structure is:

```text
src/
  main.ts
  app/
  core/
  content/
  ui/
  tele/
  platform/
  styles/
```

- `main.ts` is the only composition root; it wires concrete modules and contains
  no gameplay rules.
- `core/` is pure TypeScript.
- `core/` imports no DOM, Canvas, browser, Tauri, renderer, or legacy code.
- `content/` is typed data, not callbacks or renderer objects.
- `app/` owns orchestration plus command/view-model/port contracts; it does not
  import concrete DOM, Canvas, or platform implementations.
- `ui/` depends on app contracts, renders view models, and emits typed commands;
  it owns no game rules.
- `tele/` depends on app snapshots as a read-only Canvas renderer; it cannot
  dispatch gameplay commands, decide results, or advance the timeline.
- `platform/` implements app-owned storage, clock, and later Tauri ports.
- Nothing in Nova may import from `legacy/`.
- `legacy/**` must be excluded from TypeScript, ESLint, Vitest, Vite, and
  Playwright.

Gameplay transitions should remain equivalent to a pure
`transition(state, command) -> { state, events }` contract.

Run state and domain events must serialize to versioned JSON. Save content IDs
and data only, never DOM/Canvas/renderer objects or functions.

## Determinism and fairness

- Never use `Math.random()` for gameplay/content generation.
- Derive isolated RNG streams for fixtures, outcomes, presentation, Agencia,
  Teléfono, and flavor.
- Plan immutable match results/timelines before La Tele begins.
- Keep unrevealed timeline/final-result data private to the simulator; Cash Out
  and UI receive only a sanitized public projection.
- The app/controller advances deterministic timeline steps; Canvas only renders
  the resulting snapshots.
- Fixture and match generation must not read player selections.
- Cash Out must not consume or alter outcome RNG.
- Shop rerolls must not consume or alter outcome RNG.
- Cábalas must not add/remove goals, change scores, or change winners.
- Animation speed, frame rate, reload, and reduced motion must not affect results.
- The same seed, content version, and command sequence must reproduce state and
  events.

`VAR/Rescate` may void/refund a boleto leg explicitly; it never changes the
underlying match record.

Saldo uses integer minor units. Cupones are integers. Cuota calculations use one
central fixed-precision and rounding policy. Every balance change must reconcile
through a typed ledger entry.

## Boleto and La Tele UX

- The player chooses every leg and stake.
- Show readable team/form cues and decimal cuotas before selection.
- Only Fuerza, Racha, and Localía are strategic pre-match cues in 0.1; every
  displayed strategic cue must causally feed the 1X2 model.
- Do not make meaning depend on color.
- Show combined cuota, potential return, total exposure, remaining Saldo, and
  quota gap before confirmation.
- State the all-or-nothing base rule before printing the first boleto.
- Confirmed boletos are immutable.
- Critical scores, ticket state, offers, and buttons stay in semantic DOM.
- Canvas may decorate or duplicate, never hide critical information.
- Cash Out decisions pause; there is no real-time decision countdown.
- Ticket lifecycle is separate from rescue/void/refund history so an immediate
  cábala rescue can keep a boleto live without changing match truth.
- Every loss and nonstandard settlement explains what happened.

## Cábalas

Cábalas are the roguelite heart, not decorative passives.

Required rarities:

- Común;
- Inusual;
- Rara;
- Maldita;
- Única.

Required families/tags:

- Favoritos;
- Empates;
- Sorpresas;
- Cash Out;
- VAR/Rescate;
- Sistema/Boleto.

Rules:

- three active slots;
- visible unlock conditions;
- deterministic Agencia pool;
- owned tags influence, but do not fully lock, shop offers;
- upgrades improve one clear number/limit;
- Maldita downsides appear before purchase;
- every trigger names the cábala and exact effect;
- effects are typed, data-driven, serializable, and tested;
- limited effects declare trigger scope, target policy, and deduplication; pause
  for player choice when simultaneous beneficial targets compete;
- Teléfono is transparent, voluntary, and at most once per level.
- Teléfono is checked before Agencia; a warned reroll that makes the next boleto
  illegal causes loss on exit without a second call.
- Cupones are run-scoped and are not awarded after Fecha 3.

## Visual and interaction rules

- PS1-inspired 2D/pre-rendered/CRT atmosphere, not low-poly 3D.
- Game-first, not a dashboard or card wall.
- Target `1280×720` and support down to `960×540`, both 16:9, with no primary
  scrolling at either checkpoint.
- Use semantic layout and allow text to wrap safely; do not absolute-position all
  copy.
- Primary labels target eight words or fewer.
- One short contextual hint line maximum during a decision.
- Use CSS textures first: scanlines, paper, dark metal, gold, warning red, green
  CRT glow.
- Keep important interactions keyboard reachable with visible focus.
- Support reduced motion.
- Use screenshots only for targeted self-QA, not report spam.

## Asset rules

- Preserve all legacy/user assets in the archive.
- AI source sheets are art direction only, not runtime spritesheets.
- Never crop source sheets blindly.
- Review every Nova runtime asset individually for cleanliness, provenance, and
  license.
- Keep legacy/reference packs outside Nova's root `public/`.
- Prefer clean CSS/Canvas procedural visuals before final art.
- Do not ship ugly generated SVG placeholders as final visuals.
- Runtime assets should be individual transparent PNG/SVG files when art is
  needed.

## Legacy migration and reuse

- Follow `docs/NOVA_ARCHIVE_PLAN.md` exactly.
- No destructive move before the current confirmation gate.
- No cleanup deletion before manifests, hashes, Git/LFS references, and archive
  paths verify.
- Do not run `git gc` during migration.
- Do not copy a legacy directory wholesale into Nova.
- A legacy concept enters Nova only after exact review, deliberate copy/rewrite,
  a port-ledger entry, and Nova-native tests.
- Existing RNG/probability ideas, fictional identity, licensed audio, and minimal
  Tauri scaffolding are review candidates only.
- Phaser/React/Zustand/Three UI, prefab offers, advanced markets, bosses,
  outcome-altering cábala code, legacy tuning, and old E2E flows are not port
  candidates.

## Milestone order

1. Design and migration lock.
2. Verified Legacy 5.5 physical archive.
3. Clean Nova scaffold.
4. Pure deterministic core.
5. Cartelera and boleto DOM slice.
6. La Tele and Cash Out.
7. Agencia, cábalas, and Teléfono.
8. Complete three-Fecha Level 1.
9. Balance/comprehension/visual pass.
10. Tauri packaging.

Do not skip milestone acceptance criteria in `docs/NOVA_PLAN.md`.

## Required tests

At minimum, add coverage for:

- RNG determinism and stream isolation;
- three-way probability generation;
- boleto validation, payout, and rounding;
- immutable match/timeline generation;
- Cash Out quote and outcome independence;
- every cábala trigger/stacking group;
- Agencia weighting and reroll isolation;
- Teléfono contracts;
- Saldo/Cupón ledger reconciliation;
- run progression and quota outcomes;
- JSON serialization.

Playwright must open and actually play the current flow using semantic roles. It
must cover Cash Out and hold routes, shop actions, Teléfono, win/loss, keyboard
interaction, viewport overflow, and console errors as those systems land.

## Verification

After every meaningful code change, run and report:

```text
npm run typecheck
npm run test
npm run lint
npm run build
npm run test:e2e
```

After economy changes, also run the balance simulator. If a script does not
exist yet during the clean scaffold, report that clearly instead of inventing a
result.
