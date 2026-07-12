<script lang="ts">
  import type { CombinadaView } from '../app/view';
  let { view }: { view: CombinadaView } = $props();
</script>

<aside class="current-plan" aria-label="Current plan" data-testid="current-plan">
  <span>CURRENT PLAN</span>
  {#if view.currentPlan}
    <strong>{view.currentPlan.name}</strong>
    <b>{view.currentPlan.progress} OF 3{view.currentPlan.complete ? ' · ACTIVE' : view.currentPlan.need ? ` · NEEDS ${view.currentPlan.need}` : ''}</b>
    <em>PERFECT BONUS ×{view.currentPlan.multiplier}</em>
  {:else}
    <strong>NO LINE YET</strong>
    <b>SELECT AN OUTCOME TO SEE A ROUTE</b>
  {/if}
</aside>
