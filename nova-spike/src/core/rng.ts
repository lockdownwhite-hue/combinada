export interface SeededRng {
  next(): number;
  integer(maxExclusive: number): number;
}

function hashSeed(seed: string): number {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function deriveSeed(rootSeed: string, stream: string): string {
  return `${rootSeed}::${stream}`;
}

export function createRng(seed: string): SeededRng {
  let state = hashSeed(seed);

  return {
    next(): number {
      state = (state + 0x6d2b79f5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    },
    integer(maxExclusive: number): number {
      if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
        throw new RangeError('maxExclusive must be a positive integer.');
      }
      return Math.floor(this.next() * maxExclusive);
    },
  };
}

export function shuffled<T>(values: readonly T[], rng: SeededRng): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = rng.integer(index + 1);
    const current = result[index]!;
    result[index] = result[target]!;
    result[target] = current;
  }
  return result;
}
