# COMBINADA Balance and QA Report

Date: 2026-07-11  
Authority: `COMBINADA_DIRECTION_V2.md`  
Verdict: **PROMISING — ready for a focused human balance playtest**

## What was audited

The final headless audit executed 10,005 complete Random Runs (667 shared seeds across 15 policies). It used the production transition, Shop, Charm, target, ledger and truth code. All 10,005 ledgers reconciled and no run softlocked. A separate browser gate drives the semantic UI and Three.js cabinet through 20 Random Runs, three exact replays and all four Safe Runs.

## Tuning before and after

| Rule | Before | After | Reason |
|---|---:|---:|---|
| Pull cost | 4 | 5 | Cash must remain under pressure. |
| Matchday targets | 6/8/10/12/15/20 | 7/9/11/13/17/23 | Removes the former 70–90% clear band without early kills. |
| Hit values, 1→5 tokens | 20/8/4/2/1 | 14/7/3/2/1 | One-token picks retain the ceiling but lose automatic expected-value dominance. |
| Bank factor | secured hits only | max(secured hits, public Cards fair value × 100%) | Makes the six visible Cards tokens matter to Bank/Hold. |
| Cash reroll | 4 | 3 | Still dangerous, less often an economy trap. |
| Rack expansion Tickets | 6/8/11/15/20 | 4/5/6/9/13 | Six sockets can occur naturally; seven/eight still need exceptional luck or Brass Rail. |
| Charm buy (C/U/R/Cursed) | 2/4/7/1 | 2/3/5/2 | Rare offers can be actionable before the run is over. |
| Upgrade (C/U/R/Cursed) | 3/5/8/4 | 2/4/6/3 | Builds mature by Matchday 3–4. |

Cash services became 4/3/3/2 for Extra Pull, Reel Service, Debt Delay and Ticket Spotlight. Streak Book now adds +1 per consecutive hit with a +2/+3 cap instead of scaling without a ceiling. Keeper's Glove now preserves any Goals hit on failed Hold. Spare Key now changes a deterministic token distribution instead of merely reordering labels.

## Random Run policy metrics

| Policy | Clear | Early insolvency | Median / p99 Cash | Zero-payout plays | Bank accepted | Max rack |
|---|---:|---:|---:|---:|---:|---:|
| High-token | 46.2% | 0.3% | 10 / 145 | 19.1% | 0% | 5 |
| Low-token | 40.3% | 4.2% | 9 / 201 | 56.9% | 0% | 4 |
| Mixed value | 48.1% | 1.9% | 11 / 107 | 53.0% | 100% | 4 |
| Draw | 32.5% | 0.1% | 8 / 127 | 22.6% | 0% | 5 |
| Goals | 39.6% | 0% | 9 / 150 | 21.8% | 0% | 5 |
| Cards | 36.3% | 0% | 9 / 109 | 19.1% | 38.2% | 5 |
| Away | 42.4% | 0% | 10 / 231 | 22.6% | 0% | 5 |
| Protection | 35.1% | 0.4% | 8 / 169 | 22.2% | 0% | 5 |
| Streak | 44.4% | 0.4% | 10 / 151 | 22.2% | 0% | 6 |
| Shop/rack | 37.2% | 0.4% | 8 / 138 | 20.3% | 0% | 5 |
| Always Bank | 35.8% | 0% | 9 / 62 | 12.2% | 100% | 4 |
| Always Hold | 39.6% | 0.4% | 10 / 139 | 21.3% | 0% | 5 |
| Quota-aware Bank | 39.6% | 0.1% | 7 / 130 | 20.2% | 14.2% | 5 |
| Random beginner | 35.2% | 0.3% | 7 / 125 | 32.4% | 51.1% | 4 |
| Charm-aware optimizer | 42.9% | 2.1% | 9 / 155 | 46.0% | 78.5% | 4 |

The common line has the lowest relevant volatility; the one-token line has a three-times larger zero rate and the larger p99 Cash. No policy owns survival, median and p99 simultaneously. The best deliberate policy is 12.9 points above the beginner, while no deliberate general strategy exceeds 48.1%.

## Bank / Hold

Bank eligibility is 24.9–25.0% for comparable high-token policies. The mean Bank/full-parlay ratio is about 53%; Always Bank clears 35.8% and Always Hold 39.6%. Quota-aware play accepts 14.2%, preserves the Hold upside and clears 39.6%. Bank is therefore neither free value nor ignorable. The remaining weakness is presentation: the player sees exact Cash and tokens, but not a compact “this covers the next pull/target” badge in every edge case.

## Charm audit

Activity means a payout trigger, rule trigger or visible future-bag mutation.

| Charm | Family | Seen / bought | Activity | Measured contribution |
|---|---|---:|---:|---:|
| Draw Magnet | Draw | 12,398 / 3,747 | 29,284 | token mutation |
| Double Vision | Draw | 2,817 / 111 | 104 | 323 Cash |
| Split Ticket | Draw | 3,716 / 333 | 698 | 1,274 Cash |
| Goal Rush | Goals | 12,051 / 3,532 | 221 | token mutation |
| Keeper's Glove | Goals | 3,654 / 316 | 179 | 1,010 Cash |
| Extra Time | Goals | 2,551 / 125 | 108 | extra pulls |
| Loose Ref | Cards | 11,693 / 3,154 | 11,545 | token mutation |
| Golden Whistle | Cards | 4,178 / 426 | 613 | 1,077 Cash |
| Clean Record | Cards | 4,324 / 382 | 15 | streak protection |
| Away Streak | Away | 12,139 / 3,720 | 19,106 | visible value growth |
| Road Trip | Away | 3,419 / 343 | 512 | token mutation |
| Giant Killer | Away | 2,621 / 65 | 12 | 12 Tickets |
| Safety Pin | Protection | 11,914 / 4,011 | 2,184 | 21,421 Cash |
| Wild Card | Protection | 1,656 / 542 | 106 | 93 Cash + visible downside |
| Spare Key | Protection | 2,448 / 90 | 16 | deterministic rerolls |
| Streak Book | Streak | 11,506 / 3,836 | 17,766 | 27,233 Cash |
| Echo | Streak | 3,561 / 456 | 930 | 4,086 Cash |
| Freeze Tag | Streak | 2,334 / 176 | 395 | streak preservation |
| Lucky Drawer | Shop | 3,613 / 363 | 56 | rarity steps |
| Twin Hook | Shop | 2,751 / 110 | 122 | temporary duplicates |
| Brass Rail | Shop | 11,877 / 3,535 | 904 | 1,003 Tickets saved |

No Charm is dead in 10,005 runs. Clean Record, Giant Killer and Spare Key remain intentionally narrow and should be watched in human sessions. Streak Book has the largest aggregate Cash contribution but its policy clear rate is 44.4%, below high-token and mixed-value, so it is no longer an automatic best choice.

## Shop and rack

Observed offers were 65.7% Common, 20.8% Uncommon, 12.2% Rare and 1.3% Cursed after first-Shop rules and rarity pity. Dead-Shop rate stays between 0.5% and 1.1%. Purchases include 2,699 rack expansions, 305 Extra Pulls, 302 Reel Services and 307 Ticket Spotlights; Reel Service was consumed 970 times. Six sockets appeared only in the Streak sample. Random never assumes seven/eight; all four Safe Runs prove eight-slot rendering and logic.

## Safe Run stress

| Blueprint | Breakpoint | Max pull | Final Cash | Rack | Upgraded | Max trigger stack | Late Perfects |
|---|---:|---:|---:|---:|---:|---:|---:|
| Draw Engine | MD4 | 8.1M | 65.7M | 8/8 | 8 | 9 | 6 |
| Card Storm | MD4 | 4.2M | 36.0M | 8/8 | 7 | 5 | 10 |
| Away Snowball | MD4 | 5.7M | 53.1M | 8/8 | 8 | 7 | 8 |
| Hold Fortress | MD4 | 3.0M | 14.4M | 8/8 | 7 | 3 | 4 |

Every blueprint reconciles, is reproducible, disables records, expands five times and assembles before exploding. Late Shop pools were changed so Card Storm and Hold Fortress cannot accidentally buy Draw Magnet and sabotage their curated HOME line.

## Actual UI self-play

Playwright completed 20 full Random Runs through the semantic interface and live Three.js cabinet: 13 clears and 7 defeats across 319 pulls. The runs encountered 54 Bank/Hold offers (14 Bank, 40 Hold), reached 88 Shops, made 79 purchases and 30 rack expansions. All 20 reached `Run It Back` and restarted cleanly. Three entered-seed replays reproduced their original result, final Cash and decision trace exactly. Pointer and keyboard lever paths both completed. There were no console errors, softlocks, duplicate credits or phase stalls.

This 20-run UI sample cleared 65% (High/Hold 3/6, Low/Hold 4/5, Mixed/Bank 3/5, Random beginner 3/4), but it is a route-validation sample, not a balance estimate; the shared-seed 10,005-run audit above is the population evidence.

All four Safe blueprints also cleared through the actual UI, opened five Shops, expanded to eight slots and restarted. Their final Cash values were 65,705,245 (Draw Engine), 36,005,007 (Card Storm), 53,105,070 (Away Snowball) and 14,404,978 (Hold Fortress). The persisted QA artifacts are `reports/combinada-balance/ui-random-selfplay.json` and `ui-safe-selfplay.json`.

## Fixes made

- Corrected the audit's false 100% insolvency classification and removed unrevealed Cards from Bank hit rates.
- Fixed Spare Key's no-op reroll.
- Prevented Shop rerolls from restocking an already purchased service/rack expansion.
- Made Shop HUD reserve the next target and mandatory pulls instead of displaying already-paid debt.
- Repriced risk, pulls, targets, Shops and rack expansion from measured policy outcomes.
- Replaced fixed Bank with a deterministic public-state quote based on selected Cards tokens.
- Capped Streak Book; generalized Keeper's Glove; made Wild Card's lost Perfect Parlay explicit.
- Made Lucky Drawer, Twin Hook and Brass Rail triggers visible inside the Shop.
- Removed late Safe Shop offers that could dismantle the advertised blueprint.

## Critic gate

- **One pull without tutorial:** yes; one choice per reel, six tokens and printed values read immediately.
- **More tokens = more likely:** yes, reinforced physically and semantically.
- **Fewer tokens tempting:** yes; survival is lower/equal, p99 is materially larger.
- **Bank/Hold hesitation:** yes mathematically; human emotional timing still needs observation.
- **Plan by Matchday 3:** usually; rarity luck can still produce a mixed rack.
- **Shop discovery:** yes in Random, with no family guarantee and sub-1.1% dead Shops.
- **Rack changes the run visually:** yes; six is rare Random, eight is proven Safe.
- **Safe demonstrates ceiling:** emphatically yes, without records contamination.
- **Random feels honest:** yes; common seeds, isolated streams, 100% ledger reconciliation.
- **Run It Back:** mechanically reliable; long-term desire is still the biggest human-only question.

## Final verification

- `npm run check`: passed with 0 errors and 0 warnings.
- `npm run test`: 21 files and 146 tests passed.
- Full Combinada Playwright: 14/14 production tests passed; the separate balance self-play gate passed 2/2 suites covering 24 complete UI runs.
- `npm run build`: passed. The main Combinada chunk is 663.88 kB minified (177.02 kB gzip), still above Vite's advisory threshold.
- Random audit: 10,005/10,005 complete ledgers reconciled, zero softlocks.
- Safe stress: 4/4 blueprints cleared, reconciled and remained excluded from records.

## Remaining top risks

1. Draw-focused play clears 32.5%, slightly below the intended 35–55% deliberate band.
2. Shop/rack and narrow Rare Charms need human comprehension data; simulation can prove use, not desire.
3. Bank/Hold is balanced in outcomes, but its emotional weight depends on cabinet/audio timing.
4. Random seven/eight-slot racks are theoretical extreme luck; only six was observed naturally.
5. Twenty complete WebGL UI runs are expensive under software-rendered CI, so the heavy self-play gate must remain separate from daily E2E.

The quantitative verdict is **PROMISING**. The economy is no longer trivial, longshots own the ceiling rather than the mean, Bank/Hold has real opportunity cost, every Charm can matter, and Safe Run visibly demonstrates the broken-build ceiling. A human session is now the correct next source of evidence.
