<script lang="ts">
  import type { CombinadaView } from '../app/view';
  let { view, onDeposit }: { view: CombinadaView; onDeposit: (amount: number) => void } = $props();
</script>

<section class="reserve-atm" aria-label="Reserve ATM" data-testid="reserve-atm">
  <header><strong>RESERVE</strong><b>{view.hud.reserve} Cash</b></header>
  <dl><div><dt>Interest at close</dt><dd>+{view.reserve.interest}</dd></div><div><dt>Next Play</dt><dd>{view.pullCost}</dd></div><div><dt>Target</dt><dd>{view.reserve.targetCovered ? 'COVERED' : 'NOT COVERED'}</dd></div></dl>
  {#if view.reserve.canDeposit}
    <div>{#each [5, 10] as amount}<button type="button" disabled={view.reserve.maximumDeposit < amount} onclick={() => onDeposit(amount)}>Deposit {amount}</button>{/each}<button type="button" disabled={view.reserve.maximumDeposit === 0} onclick={() => onDeposit(view.reserve.maximumDeposit)}>Deposit max</button></div>
  {/if}
</section>
