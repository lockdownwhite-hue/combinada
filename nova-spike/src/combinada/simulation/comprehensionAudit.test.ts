import { describe, expect, it } from 'vitest';
import { auditComprehension } from './comprehensionAudit';

describe('comprehension audit', () => {
  it('caps the batch, measures five-offer pacing and reconciles every run', () => {
    const audit = auditComprehension(40);
    expect(audit.runs).toBe(40);
    expect(audit.reconciled).toBe(40);
    expect(audit.softlocks).toBe(0);
    expect(audit.shopVisits).toBeGreaterThan(0);
    expect(audit.fiveOfferShops).toBe(audit.shopVisits);
    expect(audit.shopPurchases).toBeGreaterThan(0);
    expect(audit.purchasesByMatchday).toHaveLength(6);
  });
});
