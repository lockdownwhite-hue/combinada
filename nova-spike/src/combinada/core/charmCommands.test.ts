import { describe, expect, it } from 'vitest';
import { BOOKIE_CALLS } from './bookieCalls';
import { createRun, transition, type RunState } from './run';

const send = (state: RunState, command: Parameters<typeof transition>[1]): RunState => transition(state, command).state;

describe('active and fused Charm commands', () => {
  it('arms Freeze Tag pre-lock, consumes a charge, and rejects post-lock activation', () => {
    let state = createRun({ mode: 'RANDOM', seed: 'freeze-active' });
    state.charms = [{ id: 'FREEZE_TAG', level: 1 }];
    state = send(state, { type: 'ARM_FREEZE_TAG' });
    expect(state.freezeArmed).toBe(true);
    expect(state.charmRuntime.freezeUses).toBe(1);
    for (const bag of state.fixture!.bags) state = send(state, { type: 'SELECT', reel: bag.id, outcome: bag.outcomes[0].id });
    state = send(state, { type: 'LOCK_PULL' });
    expect(send(state, { type: 'ARM_FREEZE_TAG' })).toEqual(state);
  });

  it('fuses an eligible pair after Matchday 3 for exact Tickets', () => {
    let state = createRun({ mode: 'SAFE', seed: 'fusion-command', blueprint: 'DRAW_ENGINE' });
    state.matchday = 3;
    state.phase = 'SHOP';
    state.charms = [{ id: 'DRAW_MAGNET', level: 1 }, { id: 'DOUBLE_VISION', level: 1 }, { id: 'SAFETY_PIN', level: 1 }];
    state.tickets = 10;
    state = send(state, { type: 'FUSE_CHARMS', recipeId: 'MIRROR_MAGNET_RECIPE' });
    expect(state.charms).toEqual([{ id: 'SAFETY_PIN', level: 1 }, { id: 'MIRROR_MAGNET', level: 1 }]);
    expect(state.tickets).toBe(5);
    expect(state.ledger.at(-1)?.reason).toBe('FUSION_PRESS');
  });

  it('Recharge restores one charge to every active Charm and raises the next target', () => {
    let state = createRun({ mode: 'SAFE', seed: 'recharge-command', blueprint: 'DRAW_ENGINE' });
    state.charms = [{ id: 'WILD_CARD', level: 1 }, { id: 'SPARE_KEY', level: 1 }, { id: 'FREEZE_TAG', level: 1 }];
    state.charmRuntime.wildUses = 1; state.charmRuntime.spareKeyUses = 1; state.charmRuntime.freezeUses = 1;
    state.phase = 'BOOKIE_CALL';
    state.bookieCall = { definition: BOOKIE_CALLS.find((call) => call.id === 'RECHARGE')!, market: null };
    state = send(state, { type: 'ACCEPT_BOOKIE' });
    expect([state.charmRuntime.wildUses, state.charmRuntime.spareKeyUses, state.charmRuntime.freezeUses]).toEqual([0, 0, 0]);
    expect(state.target).toBeGreaterThan(6);
    expect(state.bookieHistory.at(-1)?.name).toBe('Recharge');
  });
});
