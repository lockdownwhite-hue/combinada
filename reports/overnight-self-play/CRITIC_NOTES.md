# Critic Notes — Combinada v0.4 Self-Play

## Brutal Answers

- Is the objective understandable? Mostly yes: bots reached actionable states consistently.
- Is the first decision obvious? Yes: the bot always found three boleto offers without returning to a grid.
- Does Boleto Sistema reduce frustration? Yes for safe learner play: safe bots now reach Fecha 2 on average.
- Are cábala choices meaningful? Partly: buying/equipping works, but self-play still mostly buys the first visible option.
- Are losses clear? Generally clear through saved summaries and fail reasons.
- Are payouts satisfying? Mechanically visible: payout steps were present in resolution summaries.
- Does it feel like a game or still like UI? The Boleto Draft flow reads more like three big game choices than the old dashboard grid.

## Top 10 Issues

1. [P2] Ningún bot ganó una run completa; puede estar bien para beta, pero no se vio pantalla Run Won. (aggregate, run-loop)
2. [P2] La columna derecha de payout se siente densa en 1280x720; la lectura principal funciona, pero conviene limpiar ese rail. (visual-review, payout)
3. [P2] El promedio global queda bajo porque Directo/risky mueren temprano; revisar si esa brutalidad resulta divertida. (aggregate, balance)
