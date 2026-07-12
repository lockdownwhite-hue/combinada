import { describe, expect, it } from 'vitest';
import { CHARM_CATALOG } from './charms';
import { createRun, transition, type RunCommand, type RunState } from './run';
import { toView } from '../app/view';

function dispatch(state: RunState, command: RunCommand): RunState {
  return transition(state, command).state;
}

function reachShop(state: RunState): RunState {
  let next = state;
  let guard = 0;
  while (next.phase !== 'SHOP' && guard++ < 80) {
    if (next.phase === 'SELECT') {
      for (const bag of next.fixture!.bags) next = dispatch(next, { type: 'SELECT', reel: bag.id, outcome: bag.outcomes[0].id });
      next = dispatch(next, { type: 'LOCK_PULL' });
    } else if (next.phase === 'REVEAL') next = dispatch(next, { type: 'REVEAL_NEXT' });
    else if (next.phase === 'BANK_DECISION') next = dispatch(next, { type: 'BANK' });
    else if (next.phase === 'SETTLED') next = dispatch(next, { type: 'CONTINUE' });
    else if (next.phase === 'MATCHDAY_DECISION') next = dispatch(next, { type: 'KEEP_PLAYING' });
    else if (next.phase === 'TARGET') next = dispatch(next, { type: 'PAY_TARGET' });
  }
  return next;
}

describe('human playtest clarity rules', () => {
  it('splits broad starter discovery from nine advanced pieces', () => {
    expect(CHARM_CATALOG).toHaveLength(27);
    expect(CHARM_CATALOG.filter((charm) => charm.pool === 'STARTER').length).toBeGreaterThanOrEqual(12);
    expect(CHARM_CATALOG.filter((charm) => charm.pool === 'ADVANCED')).toHaveLength(9);
    expect(CHARM_CATALOG.filter((charm) => charm.pool === 'STARTER').map((charm) => charm.name)).toEqual(expect.arrayContaining([
      'Home Crowd', 'Draw Magnet', 'Away Momentum', 'Tight Match', 'Open Game', 'Loose Ref', 'Calm Ref', 'Safety Pin', 'Streak Book', 'Golden Whistle', 'Refund Stamp', 'Extra Time',
    ]));
  });

  it('awards at most one Ticket immediately for a one-token hit', () => {
    let state = createRun({ mode: 'RANDOM', seed: 'longshot-visible' });
    for (const bag of state.fixture!.bags) {
      const choice = bag.outcomes.find((outcome) => outcome.tokens === 1) ?? bag.outcomes[0];
      state = dispatch(state, { type: 'SELECT', reel: bag.id, outcome: choice!.id });
    }
    state = dispatch(state, { type: 'LOCK_PULL' });
    const selected = state.selections;
    state.lockedTruth = {
      result: selected.RESULT as 'HOME' | 'DRAW' | 'AWAY',
      goals: selected.GOALS as 'GOALS_0_1' | 'GOALS_2_3' | 'GOALS_4_PLUS',
      cards: selected.CARDS as 'CARDS_0_3' | 'CARDS_4_5' | 'CARDS_6_PLUS',
      homeGoals: 1, awayGoals: 0, homeCards: 1, awayCards: 1,
    };
    const before = state.tickets;
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    state = dispatch(state, { type: 'REVEAL_NEXT' });
    expect(state.tickets - before).toBeLessThanOrEqual(1);
    expect(state.ledger.filter((entry) => entry.reason === 'LONGSHOT_HIT')).toHaveLength(1);
    expect(state.recentTriggers.some((trigger) => trigger.name === 'Longshot Hit')).toBe(true);
  });

  it('separates a permanent mutation into a post-Shop Bookie Call', () => {
    let state = reachShop(createRun({ mode: 'SAFE', seed: 'bookie-separation', blueprint: 'DRAW_ENGINE' }));
    state = dispatch(state, { type: 'LEAVE_SHOP' });
    expect(state.phase).toBe('BOOKIE_CALL');
    expect(state.bookieCall?.definition.benefit).toBeTruthy();
    state = dispatch(state, { type: 'ACCEPT_BOOKIE' });
    expect(state.bookieHistory).toHaveLength(1);
    expect(state.phase).toBe('SELECT');
  });

  it('exposes actionable Charm inspection and Safe build progression', () => {
    const state = createRun({ mode: 'SAFE', seed: 'inspect-state', blueprint: 'DRAW_ENGINE' });
    state.charms = [{ id: 'AWAY_STREAK', level: 1 }, { id: 'DRAW_MAGNET', level: 1 }, { id: 'DOUBLE_VISION', level: 1 }];
    state.charmRuntime.awayMisses = 2;
    const view = toView(state);
    const away = view.charms.find((charm) => charm.id === 'AWAY_STREAK')!;
    expect(away.currentState).toContain('+6');
    expect(away.nextTrigger.length).toBeGreaterThan(8);
    expect(away.baseRule).not.toBe(away.upgradedRule);
    expect(view.safeBuild?.status).toBe('PAYOFF ONLINE');
    expect(view.safeBuild?.nextPurchase).toBeTruthy();
  });

  it('projects one current plan and concrete Shop usefulness instead of generic details', () => {
    let state = createRun({ mode: 'RANDOM', seed: 'comprehension-plan' });
    state = dispatch(state, { type: 'SELECT', reel: 'RESULT', outcome: 'DRAW' });
    state = dispatch(state, { type: 'SELECT', reel: 'GOALS', outcome: 'GOALS_2_3' });
    const plan = toView(state).currentPlan;
    expect(plan).toMatchObject({ name: 'TENSE DRAW', progress: 2, nextReel: 'CARDS' });
    expect(plan?.need).toContain('4–5');

    state = reachShop(createRun({ mode: 'SAFE', seed: 'shop-explanation', blueprint: 'DRAW_ENGINE' }));
    const shop = toView(state).shop!;
    expect(shop.offers).toHaveLength(5);
    for (const offer of shop.offers) {
      expect(offer.changesNow.length).toBeGreaterThan(4);
      expect(offer.nextTrigger.length).toBeGreaterThan(4);
      expect(offer.upgrade.length).toBeGreaterThan(4);
      expect(offer.worksWith.length).toBeGreaterThan(0);
    }
  });

  it('describes a connected build and the missing Shop role in player language', () => {
    let state = reachShop(createRun({ mode: 'SAFE', seed: 'build-connection', blueprint: 'DRAW_ENGINE' }));
    state.charms = [{ id: 'DRAW_MAGNET', level: 1 }];
    const view = toView(state);
    expect(view.buildSummary).toContain('MORE DRAWS');
    expect(view.shop?.offers.find((offer) => offer.charmId === 'DRAW_LEDGER')?.currentConnection).toContain('CONNECTS WITH DRAW MAGNET');
    expect(view.shop?.offers.find((offer) => offer.charmId === 'DRAW_LEDGER')?.currentConnection).toContain('SCALER');
    state.charms.push({ id: 'DRAW_LEDGER', level: 1 });
    expect(toView(state).buildSynergies[0]).toMatchObject({ direction: 'DRAW', pieces: ['Draw Magnet', 'Draw Ledger'] });
  });
});
