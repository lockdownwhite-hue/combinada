# Balance Tuning Notes

## Rebase Summary

- Simulator now models the current Boleto Draft loop: La Casa offers `seguro`, `picante`, and `degenerado`, and bots choose one offer instead of hand-picking markets from the old grid.
- Bot profiles are now: `beginner-safe`, `beginner-random`, `balanced-system`, `greedy-directo`, `cábala-synergy`, `risk-chaser`, and `shop-focused`.
- Objective curve is now 165 / 185 / 285 / 425 / 600.
- Ticket modes were retuned:
  - Sistema partial tiers pay slightly better.
  - Seguro covered/full tiers pay enough to make early rescue meaningful.
  - Directo pays more, but still fails hard if one leg falls.
- Degenerado offer generation now targets risky but not absurd legs.

## Current Read

From `npm run sim -- --runs=10000 --seed=abc`:

- Global win rate: 10.26%.
- Average fecha reached: 2.46.
- Fecha 1 death rate: 24.46% overall.
- Beginner-safe Fecha 1 death rate: 9.80%, so new players should usually see shop once.
- Beginner-random Fecha 1 death rate: 33.38%, which is early-dangerous but not hopeless.
- Balanced-system average fecha: 2.82, with 14.07% full-run win rate.
- Shop-focused is strongest at 18.63% win rate.
- Directo success/fail ratio: 4.25% / 95.75%, dangerous but capable of memorable hits.
- Sistema partial frequency: 32.08%.
- Seguro saves triggered: 7058 over 10,000 simulated runs.

## Suspicious

- Fecha 2 remains the main pressure point at 40.22% overall death rate.
- `cábala-synergy` still dies heavily on Fecha 2 after buying, so shop spending may need clearer player feedback or cheaper first-build options.
- `Santo del 90+6` is underpicked.
- `Ceniza en el Boleto` is marked weak in this bot model.
- Several cábala pairs still spike high:
  - `Botines Prestados + Persiana a Medio Bajar`
  - `Botines Prestados + Estampita en el Botín`
  - `Parrilla Humeante + VAR Bendito`
  - `Botines Prestados + VAR Bendito`

## Tuning Knobs

- Fecha 2 objective: keep at 185 for now; lower only if human testers still bounce before build identity forms.
- First shop prices: reduce before adding more payout if players do not buy cábalas.
- Directo offer selection: if human players never take it, increase visible top payout before improving success chance.
- Cábala pair caps: watch payout/economy combos before nerfing single cábalas.
- Seguro tier: if it feels too safe in hand play, reduce covered tier before full tier.
- Sistema partial: this is the learner path; avoid nerfing it until playtesters say it feels automatic.

## Next Pass

- Human playtest Fecha 2 after the first shop.
- Watch whether players understand that shop spending helps future odds but lowers current saldo.
- Add a balance split by chosen offer kind in future reports if Directo tuning remains noisy.
