import { describe, expect, it } from 'vitest';
import { playAuditRun, runUniqueAudit } from './audit';
import { reconcileUniqueLedger } from '../core/unique';

describe('Unique bounded self-play', () => {
  it('finishes without softlock and reconciles its ledger', () => {
    const run = playAuditRun('audit-smoke', 'HIGH_TOKEN');
    expect(run.phase).toBe('FINAL');
    expect(run.story).not.toBeNull();
    expect(reconcileUniqueLedger(run)).toBe(true);
  });
  it('runs all six policies in a bounded audit', () => {
    const audit = runUniqueAudit(6);
    expect(Object.keys(audit.byPolicy)).toHaveLength(6);
    expect(audit.softlocks).toBe(0);
    expect(audit.ledgerFailures).toBe(0);
    expect(audit).toMatchObject({
      deathsByMatchday: expect.any(Object),
      firstShopAffordable: expect.any(Number),
      firstStampPurchases: expect.any(Number),
      occupiedPositionsByMatchday: expect.any(Object),
      upgrades: expect.any(Number),
      replacements: expect.any(Number),
      perfectBonuses: expect.any(Number),
      bankOffers: expect.any(Number),
      highPublicHits: expect.any(Number),
      lowPublicHits: expect.any(Number),
      fixtureChoiceDiversity: expect.any(Number),
      averageFinalCash: expect.any(Number),
    });
    expect(Object.keys(audit.deathsByMatchday)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(audit.fixtureChoiceDiversity).toBeGreaterThan(0);
  });
});
