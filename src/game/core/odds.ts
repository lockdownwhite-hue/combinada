const DEFAULT_HOUSE_MARGIN = 0.08;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;

  return Math.round((value + Number.EPSILON) * factor) / factor;
}

export function roundGuita(value: number): number {
  return roundTo(value, 2);
}

export function probabilityToDecimalOdds(
  probability: number,
  houseMargin = DEFAULT_HOUSE_MARGIN
): number {
  const safeProbability = clamp(probability, 0.03, 0.97);
  const decimalOdds = 1 / (safeProbability * (1 + houseMargin));

  return roundTo(clamp(decimalOdds, 1.05, 25), 2);
}

export function combinedOdds(decimalOdds: readonly number[]): number {
  if (decimalOdds.length === 0) {
    return 1;
  }

  return roundTo(
    decimalOdds.reduce((total, odds) => total * odds, 1),
    4
  );
}

export function calculatePayout(
  stake: number,
  decimalOdds: readonly number[]
): number {
  if (stake <= 0) {
    throw new Error("El stake del boleto tiene que ser mayor a 0.");
  }

  return roundGuita(stake * combinedOdds(decimalOdds));
}
