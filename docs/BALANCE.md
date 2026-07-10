# Balance

## Balance Philosophy

Combinada should feel unfair in the room fiction, but fair in the rules.

The player can get squeezed by la Casa, mufa, and bad timing, but every mechanical failure should be explainable. Runs should be short enough that a loss feels like "otra vez, metele" instead of a chore.

## Core Balance Axes

- **Risk:** how likely a boleto is to hit.
- **Payout:** how much guita a successful combinada returns.
- **Pressure:** how hard the cierre targets are and how few boletos remain.
- **Volatility:** how much late drama, classics, and cábalas swing outcomes.
- **Control:** how many tools the player has to bend a bad situation.

## Early Targets

These are design targets, not final numbers.

- First boleto: 2 attempts, quick to understand, no real-time countdown.
- Typical full run: 10-20 minutes.
- Early fecha: forgiving enough to teach the loop.
- Mid run: player should need either better risk selection or cábala use.
- Final closure: tense, fewer shots, but not mathematically impossible.
- A single strong cábala should feel exciting, not solve the run alone.

## Markets

At least 5 market types are needed for first playable.

Each market needs:

- Probability model.
- Odds output.
- Flavor risk label.
- Resolver condition.
- Debug explanation.

Market balance checks:

- No market should be strictly better than all others.
- Long-shot markets should create drama but not dominate optimal play.
- Low-risk markets should help survival but struggle to meet high guita targets alone.

## Tickets

Ticket payout should be readable:

- More legs means more risk and more payout.
- Conflicting legs should be blocked or clearly warned.
- Payout calculation should be deterministic.
- The UI should show flavor first, with debug/raw math available later.

Questions to answer during implementation:

- Is there a max leg count?
- Are duplicate match markets allowed?
- Can cábalas modify a ticket after closure?
- Can a ticket be cashed out? MVP default: no.

## Cábalas

Cábalas should bend rules with tradeoffs.

Balance categories:

- Safety: protects a failed leg or adds one more shot.
- Volatility: increases payout and mufa.
- Information: reveals hidden risk or match texture.
- Timing: changes when a second chance, shop discount, or boss pressure applies.
- Conversion: changes one kind of outcome into another.

Cábala checks:

- Clear rule text.
- Explicit timing.
- Stack behavior.
- Cost relative to expected value.
- Backlash or opportunity cost where needed.

## Run Economy

The run economy should track:

- Starting guita.
- Current guita.
- Required guita by fecha.
- Shop prices.
- Ticket stake.
- Payout.
- Objective pressure.
- Remaining boleto attempts.

Failure should usually come from:

- Missed boleto legs.
- No boletos left below objective.
- Bad cábala timing.
- Not enough guita before closure.

## Balance Simulator Goals

The simulator milestone should produce repeatable reports across many seeds.

Minimum report fields:

- Number of simulated runs.
- Strategy assumptions.
- Win rate.
- Average run length.
- Average final guita.
- Bust reasons.
- Most purchased/used cábalas.
- Highest expected-value markets.
- Dead or ignored markets.
- Seeds with suspicious outcomes.

Acceptance criteria:

- Fixed simulator config gives identical output.
- Reports make it obvious when one strategy dominates.
- Reports can compare balance changes over time.

Current simulator limitation:

- Bot runs include special matchday modifiers.
- Bot runs do not yet optimize "La Casa ofrece" post-date choices; treat reports as conservative for roguelike choice value until the bot strategies learn those offers.

## Starting Hypotheses

- Single-leg safe tickets teach the game but should not win the run alone.
- Three-leg combinadas should be tempting and dangerous.
- Late-goal markets should be high-drama, high-volatility tools.
- Clásicos should carry special volatility labels.
- Cábala backlash should create story and balance pressure without feeling random.
