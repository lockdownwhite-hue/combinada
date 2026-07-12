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

export function deriveSeed(root: string, stream: string): string {
  return `${root}::${stream}`;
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
      if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) throw new RangeError('maxExclusive must be positive.');
      return Math.floor(this.next() * maxExclusive);
    },
  };
}

export function shuffled<T>(source: readonly T[], rng: SeededRng): T[] {
  const values = [...source];
  for (let index = values.length - 1; index > 0; index -= 1) {
    const target = rng.integer(index + 1);
    [values[index], values[target]] = [values[target]!, values[index]!];
  }
  return values;
}
