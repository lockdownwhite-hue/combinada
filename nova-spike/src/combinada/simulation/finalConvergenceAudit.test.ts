import { describe, expect, it } from 'vitest';
import { auditFinalConvergence } from './finalConvergenceAudit';

describe('final convergence audit', () => {
  it('runs every policy deterministically and reconciles every ledger', () => {
    const first = auditFinalConvergence(80);
    const second = auditFinalConvergence(80);
    expect(second).toEqual(first);
    expect(first.runs).toBe(80);
    expect(Object.keys(first.byPolicy)).toHaveLength(8);
    expect(first.reconciled).toBe(80);
    expect(first.softlocks).toBe(0);
    expect(first.bankOffers).toBe(first.banks + first.holds);
    expect(first.longshotTickets).toBeGreaterThan(0);
    expect(first.byPolicy.ECONOMY_RESERVE.unusedPlayTickets).toBeGreaterThan(0);
    expect(first.byPolicy.LOW_TOKEN.rerollSpend).toBeGreaterThan(0);
  });
});
