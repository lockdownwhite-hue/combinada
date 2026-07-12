import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FICTIONAL_CLUBS } from './fictionalClubs';

describe('Unique fictional club catalog', () => {
  it('defines twelve distinct clubs with two mechanical public traits', () => {
    expect(FICTIONAL_CLUBS).toHaveLength(12);
    expect(new Set(FICTIONAL_CLUBS.map((club) => club.id)).size).toBe(12);
    expect(FICTIONAL_CLUBS.every((club) => club.traits.length === 2)).toBe(true);
    expect(FICTIONAL_CLUBS.every((club) => club.traits.every((trait) => trait.rule.length <= 90))).toBe(true);
    const leaders = ['power', 'attack', 'defense', 'discipline', 'popularity'] as const;
    const bestByRating = leaders.map((rating) => [...FICTIONAL_CLUBS].sort((a, b) => b[rating] - a[rating])[0]!.id);
    expect(new Set(bestByRating).size).toBeGreaterThan(2);
  });

  it('ships one original transparent 256px PNG for every club', () => {
    for (const club of FICTIONAL_CLUBS) {
      const file = readFileSync(resolve('public', club.crest256.slice(1)));
      expect(file.subarray(1, 4).toString('ascii')).toBe('PNG');
      expect(file.readUInt32BE(16)).toBe(256);
      expect(file.readUInt32BE(20)).toBe(256);
      expect(file[25]).toBe(6);
    }
  });
});
