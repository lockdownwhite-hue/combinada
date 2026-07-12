import { describe, expect, it } from 'vitest';
import { SAFE_BLUEPRINT_IDS, stressSafeRuns } from './safeStress';

describe('Safe Run stress audit', () => {
  it('assembles every scripted build, breaks at Matchday 4, and reconciles', () => {
    const first = stressSafeRuns();
    expect(stressSafeRuns()).toEqual(first);
    expect(first).toHaveLength(SAFE_BLUEPRINT_IDS.length);
    for (const row of first) {
      expect(row.cleared).toBe(true);
      expect(row.breakpointMatchday).toBe(4);
      expect(row.rackCapacity).toBe(8);
      expect(row.equippedCharms).toBe(8);
      expect(row.maxPayout).toBeGreaterThanOrEqual(1_000_000);
      expect(row.latePerfects).toBeGreaterThanOrEqual(4);
      expect(row.ledgerReconciles).toBe(true);
      expect(row.recordsEligible).toBe(false);
    }
  });
});
