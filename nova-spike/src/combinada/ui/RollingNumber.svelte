<script lang="ts">
  import { onDestroy } from 'svelte';
  let { value, compact = false, reducedMotion = false }: { value: number; compact?: boolean; reducedMotion?: boolean } = $props();
  let rendered = $state(0);
  let current = 0;
  let frame = 0;
  const format = (input: number): string => compact && Math.abs(input) >= 1_000_000
    ? new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(input)
    : Math.round(input).toLocaleString('en-US');

  $effect(() => {
    cancelAnimationFrame(frame);
    const target = value;
    if (reducedMotion || new URLSearchParams(window.location.search).get('clock') === 'instant') { current = target; rendered = target; return; }
    const from = current; const started = performance.now(); const duration = 430;
    const step = (now: number): void => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      current = from + (target - from) * eased; rendered = current;
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  });
  onDestroy(() => cancelAnimationFrame(frame));
</script>

<span class="rolling-number" aria-label={value.toLocaleString('en-US')}>{format(rendered)}</span>
