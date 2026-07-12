import { describe, expect, it } from 'vitest';
import { FICTIONAL_CLUBS } from '../content/fictionalClubs';
import { createUniqueRun, planUniqueTruth } from './unique';
import { generateUniqueBags } from './marketBands';
import type { ReelBag } from '../../core/types';

describe('Unique fictional market calibration', () => {
  it('lets a major mismatch reach 5/6 while preserving a one-pip upset', () => {
    const markets = FICTIONAL_CLUBS.flatMap((home) => FICTIONAL_CLUBS
      .filter((away) => away.id !== home.id)
      .map((away) => generateUniqueBags(home, away)));
    const strong = markets.find(({ bags }) => Math.max(...bags[0].outcomes.map((outcome) => outcome.tokens)) === 5);
    expect(strong).toBeDefined();
    expect(strong!.bags[0].outcomes.some((outcome) => outcome.tokens === 1)).toBe(true);
    expect(strong!.changes.some((change) => change.includes('POWER GAP'))).toBe(true);
  });

  it('keeps 3–4 Cards central for most fictional pairings', () => {
    let central = 0; let total = 0;
    for (const home of FICTIONAL_CLUBS) for (const away of FICTIONAL_CLUBS) {
      if (home.id === away.id) continue;
      const cards = generateUniqueBags(home, away).bags[2].outcomes;
      const middle = cards.find((outcome) => outcome.id === 'CARDS_4_5')!.tokens;
      if (middle >= Math.max(...cards.map((outcome) => outcome.tokens))) central += 1;
      total += 1;
    }
    expect(central / total).toBeGreaterThan(.65);
  });

  it('samples 5, 4 and 1-pip outcomes near their displayed seeded frequency', () => {
    const run = createUniqueRun({ seed: 'pip-frequency-fixture', mode: 'SEASON' });
    const fixture = run.rounds[0]!.fixtures[0]!;
    const rate = (homeTokens: number): number => {
      const resultTokens: [number, number, number] = homeTokens === 5 ? [5, 0, 1] : homeTokens === 4 ? [4, 1, 1] : [1, 2, 3];
      const result: ReelBag = {
        ...fixture.bags[0],
        outcomes: [
          { ...fixture.bags[0].outcomes[0], tokens: resultTokens[0] },
          { ...fixture.bags[0].outcomes[1], tokens: resultTokens[1] },
          { ...fixture.bags[0].outcomes[2], tokens: resultTokens[2] },
        ],
      };
      let hits = 0;
      for (let index = 0; index < 360; index += 1) {
        const truth = planUniqueTruth(fixture, [result, fixture.bags[1], fixture.bags[2]], `pip-frequency-${index}`, index);
        if (truth.result === 'HOME') hits += 1;
      }
      return hits / 360;
    };
    const five = rate(5); const four = rate(4); const one = rate(1);
    expect(five).toBeGreaterThan(.74);
    expect(five).toBeLessThan(.91);
    expect(four).toBeGreaterThan(.55);
    expect(four).toBeLessThan(.78);
    expect(one).toBeGreaterThan(.08);
    expect(one).toBeLessThan(.26);
    expect(five).toBeGreaterThan(four);
    expect(four).toBeGreaterThan(one);
  });
});
