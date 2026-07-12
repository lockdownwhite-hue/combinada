export type PizarraRenderPhase = 'build' | 'reveal' | 'cashout' | 'result';
export type PizarraLegVisualResult = 'pending' | 'hit' | 'miss';
export type PizarraHighlightTemplate =
  | 'idle'
  | 'local-goal'
  | 'visitor-goal'
  | 'save'
  | 'shot-off-target'
  | 'late-equalizer'
  | 'var-reversal'
  | 'scoreless-final'
  | 'comeback-goal';

/**
 * App-owned sanitized scene contract. It contains only already-public
 * presentation state; renderer implementations may observe but never mutate it.
 */
export interface PizarraPublicScene {
  readonly phase: PizarraRenderPhase;
  readonly sceneKey: string;
  readonly activeLegIndex: 0 | 1 | 2 | null;
  readonly outcome: PizarraLegVisualResult;
  readonly legResults: readonly PizarraLegVisualResult[];
  readonly highlight: PizarraHighlightTemplate;
  readonly progress: number;
  readonly reducedMotion?: boolean;
}
