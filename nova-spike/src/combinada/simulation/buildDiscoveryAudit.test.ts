import { describe, expect, it } from 'vitest';
import { auditCharmEngine } from './charmEngineAudit';

describe('build discovery audit', () => {
  it('tracks connections, directions, decisions and exact ledgers deterministically', () => {
    const first = auditCharmEngine(8);
    const second = auditCharmEngine(8);
    expect(second).toEqual(first);
    expect(first.reconciled).toBe(8);
    expect(first.bankOffers).toBe(first.banks + first.holds);
    expect(Object.keys(first.offersByDirection).length).toBeGreaterThanOrEqual(8);
    expect(first.purchases).toBeGreaterThan(0);
    expect(first.twoPieceRuns + first.threePieceRuns).toBeGreaterThan(0);
  });
});
