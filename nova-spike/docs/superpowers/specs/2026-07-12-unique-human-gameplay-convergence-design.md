# Unique Human Gameplay Convergence Design

Status: approved by the direct human-playtest brief dated 2026-07-12.

## Outcome

Combinada Unique remains the same six-Matchday deterministic game, but ordinary
play explains itself. The UI uses `CHANCE`, `PUBLIC`, `PAYS`, direct Stamp rules,
full fictional club names, explicit Bank states, and a complete final match
explanation. No tutorial page, new mode, renderer, engine, or Base gameplay
system is introduced.

## Domain boundaries

- `content/fictionalClubs.ts` owns the 12-club industrial/coastal catalog and
  mechanical traits. Ten clubs are selected per seeded season.
- `core/marketBands.ts` owns Unique-only Result/Goals/Cards bag generation and
  the visible 0–2, 3–4, 5+ Cards semantics. Stable shared outcome IDs remain an
  implementation detail so Base stays untouched.
- `core/stamps.ts` owns direct player-facing Stamp definitions, probability
  shifts, exact next-Play descriptions, and build summaries.
- `core/ticketBonuses.ts` owns the three direct Perfect Bonus recipes.
- `core/unique.ts` remains the pure transition authority for truth, ledger,
  schedule, league context, settlement, Shop, Bank state, and story.
- Svelte renders semantic controls and snapshots. Three.js, pointer input,
  timing, speed, reduced motion, and audio never own or mutate truth.

## Player communication

Pips always mean Chance. Public affects payout only. The first Matchday keeps a
compact `PIPS = CHANCE · PUBLIC = PAYOUT ONLY` legend; later screens expose it
through Help. Fixture cards show full names, positions, form, at most two
mechanical context lines, one extra-payout pick, and maximum payout. No normal
sentence exceeds roughly 90 characters.

The settlement screen always shows full-time score, total goals, total cards,
and a cause for each hit or miss. Bank either becomes available after Result and
Goals hit or records the first explicit skip reason. The ticket states that rule
before KICK OFF.

## Assets

A dependency-free deterministic Node script rasterizes 12 original 256×256
transparent PNG crests and writes a manifest. Unique uses those files directly;
Base retains its private catalog and crest component unchanged.

## Economy and verification

Retuning changes costs, targets, rewards, prices, Bank value, and Perfect Bonus
multipliers only through constants and tested settlement rules. A bounded audit
runs six named policies with no more than 300 complete seasons and reports clear
rate, deaths by Matchday, Shop/build progression, Bank/Hold choices, bonuses,
diversity, ledgers, and softlocks. Playwright uses real pointer movement for the
human gates and captures no more than 12 final screenshots at 1600×900.

