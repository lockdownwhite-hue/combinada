import type { CharmId } from '../core/charms';
import { createRun, parseRun, serializeRun, transition, type RunCommand, type RunEvent, type RunState } from '../core/run';
import type { OutcomeId, ReelId, RunMode, SafeBlueprint } from '../core/types';
import { toView, type CombinadaView } from './view';
import { buildMatchPresentation, type MatchPresentationPlan } from './matchPresentation';

export class CombinadaSession {
  private state: RunState;
  private lastEvents: readonly RunEvent[] = [];

  constructor(mode: RunMode, seed: string, blueprint?: SafeBlueprint) {
    this.state = createRun({ mode, seed, ...(blueprint === undefined ? {} : { blueprint }) });
  }

  static restore(serialized: string): CombinadaSession {
    const state = parseRun(serialized);
    const session = new CombinadaSession(state.mode, state.seed, state.safe?.blueprint);
    session.state = state;
    return session;
  }

  view(): CombinadaView { return toView(this.state); }
  snapshot(): RunState { return structuredClone(this.state); }
  serialize(): string { return serializeRun(this.state); }
  events(): readonly RunEvent[] { return this.lastEvents; }
  presentationPlan(): MatchPresentationPlan | null {
    if (!this.state.lockedTruth || !this.state.fixture) return null;
    return buildMatchPresentation(this.state.lockedTruth, this.state.seed, this.state.fixture.id);
  }

  dispatch(command: RunCommand): CombinadaView {
    const result = transition(this.state, command);
    this.state = result.state;
    this.lastEvents = result.events;
    return this.view();
  }

  select(reel: ReelId, outcome: OutcomeId): CombinadaView { return this.dispatch({ type: 'SELECT', reel, outcome }); }
  toggleWild(): CombinadaView { return this.dispatch({ type: 'TOGGLE_WILD' }); }
  useLuckyCoin(reel: ReelId): CombinadaView { return this.dispatch({ type: 'USE_LUCKY_COIN', reel }); }
  armFreezeTag(): CombinadaView { return this.dispatch({ type: 'ARM_FREEZE_TAG' }); }
  depositReserve(amount: number): CombinadaView { return this.dispatch({ type: 'DEPOSIT_RESERVE', amount }); }
  useSecondWind(reel: ReelId): CombinadaView { return this.dispatch({ type: 'USE_SECOND_WIND', reel }); }
  useSpareKey(reel: ReelId): CombinadaView { return this.dispatch({ type: 'USE_SPARE_KEY', reel }); }
  lockPull(): CombinadaView { return this.dispatch({ type: 'LOCK_PULL' }); }
  revealNext(): CombinadaView { return this.dispatch({ type: 'REVEAL_NEXT' }); }
  bank(): CombinadaView { return this.dispatch({ type: 'BANK' }); }
  hold(): CombinadaView { return this.dispatch({ type: 'HOLD' }); }
  continue(): CombinadaView { return this.dispatch({ type: 'CONTINUE' }); }
  closeMatchday(): CombinadaView { return this.dispatch({ type: 'CLOSE_MATCHDAY' }); }
  keepPlaying(): CombinadaView { return this.dispatch({ type: 'KEEP_PLAYING' }); }
  payTarget(): CombinadaView { return this.dispatch({ type: 'PAY_TARGET' }); }
  buyCharm(charmId: CharmId, replaceIndex?: number): CombinadaView { return this.dispatch({ type: 'BUY_CHARM', charmId, ...(replaceIndex === undefined ? {} : { replaceIndex }) }); }
  buyService(): CombinadaView { return this.dispatch({ type: 'BUY_SERVICE' }); }
  fuseCharms(recipeId: import('../core/fusion').FusionRecipeId): CombinadaView { return this.dispatch({ type: 'FUSE_CHARMS', recipeId }); }
  acceptBookie(market?: ReelId): CombinadaView { return this.dispatch({ type: 'ACCEPT_BOOKIE', ...(market ? { market } : {}) }); }
  declineBookie(): CombinadaView { return this.dispatch({ type: 'DECLINE_BOOKIE' }); }
  rerollShop(): CombinadaView { return this.dispatch({ type: 'REROLL_SHOP' }); }
  leaveShop(): CombinadaView { return this.dispatch({ type: 'LEAVE_SHOP' }); }
}

export function generateRunSeed(): string {
  const values = new Uint32Array(2);
  globalThis.crypto?.getRandomValues?.(values);
  if (values[0] === 0 && values[1] === 0) {
    values[0] = Date.now() >>> 0;
    values[1] = Math.imul(values[0], 2654435761) >>> 0;
  }
  return `COM-${values[0]!.toString(36).toUpperCase()}-${values[1]!.toString(36).toUpperCase()}`;
}
