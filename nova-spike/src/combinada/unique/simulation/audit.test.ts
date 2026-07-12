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
    const audit = runUniqueAudit(12);
    expect(Object.keys(audit.byPolicy)).toHaveLength(6);
    expect(audit.softlocks).toBe(0);
    expect(audit.ledgerFailures).toBe(0);
  });
});
