import { describe, expect, it } from 'vitest';
import { runUniqueAudit, summarizeAuditSamples } from './audit';

describe('Unique bounded self-play contract', () => {
  it('rejects an audit above the 120-season human-convergence cap before running', () => {
    expect(() => runUniqueAudit(121)).toThrow(/120/);
  });

  it('summarizes repetition, recipe diversity and payout percentiles from synthetic samples', () => {
    expect(summarizeAuditSamples({
      ticketsByRun: [['H:L:F', 'H:L:F', 'A:H:M'], ['D:M:F', 'A:H:M']],
      fixtureBonusIds: ['one', 'two', 'one'], payouts: [2, 5, 9, 20, 100],
    })).toEqual({
      uniqueTicketCombinationsPerRun: 2,
      exactTicketRepetitionShare: .2,
      fixtureBonusRecipeDiversity: 2,
      payoutP50: 9,
      payoutP95: 100,
      payoutP99: 100,
    });
  });
});
