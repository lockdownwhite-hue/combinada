# COMBINADA — Build Discovery Pass

## Outcome

The existing one-fixture, Result/Goals/Cards game remains intact. This pass turns the Charm catalog into readable build pieces: every base Charm now declares a build direction, a Setter/Scaler/Payoff role, its affected system, conflicts, current/next trigger information, and an authored prop contract. The Shop and rack describe connections in direct player language instead of internal engine tags.

## Catalog audit

The original 21 base Charms were retained and mapped onto ten practical directions: Home, Draw, Away, Low Goals, High Goals, Low Cards, High Cards, Parlay Lines, Protection, and Economy. Existing rules were simplified through metadata and presentation rather than duplicated. Six genuine gaps were filled, bringing the base catalog to the allowed maximum of 27:

- **Home Form** — HOME Scaler; every HOME hit permanently adds 2 Cash to HOME.
- **Home Roar** — HOME Payoff; the first HOME hit each Matchday repeats Result value.
- **Draw Ledger** — DRAW Scaler; every DRAW hit permanently adds 2 Cash to DRAW.
- **Clean Sheet** — LOW GOALS Scaler; every 0–1 hit permanently adds 2 Cash to 0–1.
- **Fair Play** — LOW CARDS Scaler; every 0–3 hit permanently adds 2 Cash to 0–3.
- **Quiet Stand** — LOW CARDS Payoff; the first 0–3 hit each Matchday repeats Cards value.

All ten directions now have at least one Setter, Scaler, and Payoff route. Persistent value growth is applied to the visible Market Values before selection, remains deterministic/serializable, and emits exact before-to-after triggers. Home Roar and Quiet Stand use explicit once-per-Matchday counters.

Every base and fused Charm now also declares an intended silhouette, material, accent, fallback icon, and trigger animation. These are production contracts; this pass did not replace room art.

## Shop discovery and build readability

The five-offer Shop keeps early Starter weighting and normal later rarity rules. A public broad-offer pity now prevents three consecutive Shops without a Setter, Protection, or Economy piece. It uses Shop history only and never reads future match truth.

Focused offers now state one of three concrete relationships:

- `CONNECTS WITH DRAW MAGNET · ADDS THE SCALER PIECE`
- `STARTS A NEW HIGH-CARDS BUILD`
- `NO CURRENT CONNECTION · STANDALONE PROTECTION`

No score, tier, or recommended pick is shown. The rack derives plain summaries such as `MORE DRAWS`, `LOW-CARD VALUE`, and `PLAY COST REFUNDS`. When two owned pieces share a direction and contribute different roles, it shows `SYNERGY ONLINE` and names the connected pieces.

Active Charms preview their exact pre-lock consequence before confirmation: token before/after, regenerated bag consequence, or streak preservation. Fusion now previews both consumed rules, the resulting one-sentence rule, and `2 SLOTS → 1 SLOT` before confirmation.

## Safe Run teaching

Safe blueprints now advance through:

`STARTING → SETTER ONLINE → SCALER ONLINE → PAYOFF ONLINE → BROKEN`

The persistent build card names its current Setter, Scaler, Payoff, next purchase, next call, breakpoint, and current machine changes. Draw Engine now deliberately assembles Draw Magnet → Draw Ledger → Double Vision before its later broken chain. Giant payouts still use the existing ordered settlement layers; no new hidden multiplier was added.

## Bounded deterministic audit

600 complete Random Runs were audited:

- clears: **182/600 (30.3%)**;
- exact ledger reconciliation: **600/600**;
- Starter / Advanced offers: **7,014 / 4,656**;
- purchases: **2,582**; rerolls: **113**; rack expansions: **54**; maximum rack: **5**;
- two-piece runs: **81**; three-piece runs: **134**; first synergy average: **Matchday 3.38**;
- Active uses: **149**; Fusions: **2**;
- Parlay Lines completed: **3,336**;
- Bank offers: **896**; Bank: **308**; Let It Play: **588**;
- all ten build directions appeared in offers and purchases;
- dead Charms: **none**;
- highest broad usage: **Loose Ref, Refund Stamp, Home Crowd**.

Purchases by direction ranged from Away at 180 to High Cards at 349. This is varied enough for the pass, but Parlay-oriented metadata receives more offers than other directions and should be audited again after more human runs. The build target is partly met: connected builds often emerge by Matchdays 2–3, but the mean of 3.38 is slightly late. Fusion is an exceptional event rather than a dependable discovery beat.

## Verification

- Svelte/TypeScript: 0 errors, 0 warnings.
- Vitest: 34 files, 198 tests passed.
- Full focused Combinada Playwright: **44/44 passed** in 10.0 minutes, including 12 Random UI runs, all four Safe blueprints, exact replay, Active/Fusion routes, and supported viewports.
- Production build: passed; existing 775 kB Combinada chunk warning remains.
- 600-run audit: passed with 600/600 reconciled ledgers.

## Remaining content risks

1. Fusion occurred only twice in 600 Random Runs; its discovery and Ticket timing are still too rare for most players to learn naturally.
2. First synergy averages Matchday 3.38, slightly later than the desired Matchday 2–3 recognition point.
3. Loose Ref, Refund Stamp, and Home Crowd remain the broadest automatic-value purchases and may crowd out narrower Scalers without being numerically dominant in every policy.
