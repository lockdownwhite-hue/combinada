export interface RngState {
  readonly seed: string;
  readonly state: number;
  readonly draws: number;
}

export type RngResult<T> = readonly [value: T, rng: RngState];

const UINT_32_MAX_PLUS_ONE = 0x1_0000_0000;

export function createRng(seed: string | number): RngState {
  const seedText = String(seed);

  return {
    seed: seedText,
    state: hashSeed(seedText),
    draws: 0
  };
}

export function nextUint32(rng: RngState): RngResult<number> {
  const state = (Math.imul(rng.state, 1_664_525) + 1_013_904_223) >>> 0;

  return [
    state,
    {
      ...rng,
      state,
      draws: rng.draws + 1
    }
  ];
}

export function nextFloat(rng: RngState): RngResult<number> {
  const [value, nextRng] = nextUint32(rng);

  return [value / UINT_32_MAX_PLUS_ONE, nextRng];
}

export function nextInt(
  rng: RngState,
  minInclusive: number,
  maxInclusive: number
): RngResult<number> {
  if (!Number.isInteger(minInclusive) || !Number.isInteger(maxInclusive)) {
    throw new Error("nextInt necesita limites enteros.");
  }

  if (maxInclusive < minInclusive) {
    throw new Error("nextInt recibio un rango invalido.");
  }

  const [value, nextRng] = nextFloat(rng);
  const span = maxInclusive - minInclusive + 1;

  return [Math.floor(value * span) + minInclusive, nextRng];
}

export function pickOne<T>(rng: RngState, items: readonly T[]): RngResult<T> {
  if (items.length === 0) {
    throw new Error("pickOne necesita al menos un item.");
  }

  const [index, nextRng] = nextInt(rng, 0, items.length - 1);

  return [items[index], nextRng];
}

export function shuffle<T>(
  rng: RngState,
  items: readonly T[]
): RngResult<readonly T[]> {
  const shuffled = [...items];
  let nextRng = rng;

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const [swapIndex, swapRng] = nextInt(nextRng, 0, index);
    nextRng = swapRng;

    const current = shuffled[index];
    shuffled[index] = shuffled[swapIndex];
    shuffled[swapIndex] = current;
  }

  return [shuffled, nextRng];
}

export function forkRng(rng: RngState, label: string): RngState {
  return createRng(`${rng.seed}:${label}:${rng.state}:${rng.draws}`);
}

function hashSeed(seed: string): number {
  let hash = 2_166_136_261;

  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16_777_619);
  }

  return hash >>> 0;
}
