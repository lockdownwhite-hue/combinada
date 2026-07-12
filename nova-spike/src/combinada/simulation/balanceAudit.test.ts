import { describe, expect, it } from 'vitest';
import { auditBalance, BALANCE_POLICY_IDS } from './balanceAudit';

describe('Combinada balance audit', () => {
  it('runs every declared policy deterministically through the real transition core', () => {
    const first = auditBalance(2);
    const second = auditBalance(2);
    expect(second).toEqual(first);
    expect(first.runs).toBe(BALANCE_POLICY_IDS.length * 2);
    expect(first.policies.map((policy) => policy.id)).toEqual(BALANCE_POLICY_IDS);
    expect(first.reconciled).toBe(first.runs);
    expect(first.softlocks).toBe(0);
    expect(first.policies.every((policy) => policy.runs === 2)).toBe(true);
  });
});
