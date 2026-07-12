<script lang="ts">
  import type { CombinadaView } from '../app/view';
  import type { ReelId } from '../core/types';
  let { view, onUse }: { view: CombinadaView; onUse: (reel: ReelId) => void } = $props();
</script>

<section class:ready={view.momentum.ready} class="momentum-meter" aria-label={`Momentum ${view.momentum.value} of 3`} data-testid="momentum">
  <header><strong>{view.momentum.ready ? 'SECOND WIND READY' : `MOMENTUM ${view.momentum.value}/3`}</strong><span>{#each [1, 2, 3] as step}<i class:filled={view.momentum.value >= step}></i>{/each}</span></header>
  {#if view.momentum.ready && !view.momentum.used}<div>{#each view.ticket.filter((line) => line.selection) as line}<button type="button" onclick={() => onUse(line.reel)}>Use on {line.reel}</button>{/each}</div>{/if}
</section>
