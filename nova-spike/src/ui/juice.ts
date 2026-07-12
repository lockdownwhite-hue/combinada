export type JuiceEffect =
  | 'press'
  | 'stamp'
  | 'paper-slide'
  | 'score-punch'
  | 'crt-flicker'
  | 'slot-pulse'
  | 'count-up'
  | 'coin-burst'
  | 'screen-bump'
  | 'broadcast-focus'
  | 'decision-enter'
  | 'ticket-rise'
  | 'ticket-fall'
  | 'cabala-fire'
  | 'payout-burst';

const LARGE_MOTION = new Set<JuiceEffect>([
  'paper-slide',
  'score-punch',
  'crt-flicker',
  'coin-burst',
  'screen-bump',
  'broadcast-focus',
  'decision-enter',
  'ticket-fall',
  'payout-burst',
]);

const EFFECT_CLEANUP_MS = 1_200;

export function runJuice(node: HTMLElement | null | undefined, effect: JuiceEffect, reducedMotion: boolean): void {
  if (node === null || node === undefined) return;
  if (reducedMotion && LARGE_MOTION.has(effect)) {
    node.dataset.juiceState = effect;
    queueMicrotask(() => {
      if (node.dataset.juiceState === effect) delete node.dataset.juiceState;
    });
    return;
  }
  const className = `juice-${effect}`;
  node.classList.remove(className);
  void node.offsetWidth;
  node.classList.add(className);
  let timeout: ReturnType<typeof globalThis.setTimeout> | null = null;
  const cleanUp = (): void => {
    node.classList.remove(className);
    node.removeEventListener('animationend', cleanUp);
    if (timeout !== null) globalThis.clearTimeout(timeout);
  };
  node.addEventListener('animationend', cleanUp, { once: true });
  timeout = globalThis.setTimeout(cleanUp, EFFECT_CLEANUP_MS);
}

export function countUp(
  target: number,
  onValue: (value: number) => void,
  reducedMotion: boolean,
  durationMs = 220,
): () => void {
  if (reducedMotion || target <= 0 || typeof requestAnimationFrame === 'undefined') {
    onValue(target);
    return () => {};
  }
  const start = performance.now();
  let frame = 0;
  const tick = (now: number): void => {
    const progress = Math.min(1, (now - start) / durationMs);
    onValue(Math.round(target * (1 - (1 - progress) ** 3)));
    if (progress < 1) frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
