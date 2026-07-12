<script lang="ts">
  import { onMount } from 'svelte';
  import type { CombinadaView } from '../app/view';
  import type { ReelId } from '../core/types';
  let { bookie, onAccept, onDecline, onAnswer }: { bookie: NonNullable<CombinadaView['bookie']>; onAccept: (market?: ReelId) => void; onDecline: () => void; onAnswer: () => void } = $props();
  let answered = $state(false);
  let market = $state<ReelId>('RESULT');
  let answerButton = $state<HTMLButtonElement>();
  onMount(() => answerButton?.focus());
</script>

<section class="bookie-call" aria-labelledby="bookie-title" data-testid="bookie-call">
  <div class:ring={!answered} class="bookie-phone" aria-hidden="true"><i></i><b></b><em></em></div>
  {#if !answered}
    <header><span>INCOMING CALL</span><h2 id="bookie-title">BOOKIE CALL</h2><p>The intercom is ringing.</p></header>
    <footer><button bind:this={answerButton} type="button" onclick={() => { answered = true; onAnswer(); }}>ANSWER</button><button type="button" aria-label="Ignore Bookie Call" onclick={onDecline}>IGNORE</button></footer>
  {:else}
    <header><span>PERMANENT OFFER</span><h2 id="bookie-title">{bookie.offer.definition.name}</h2></header>
    <div class="bookie-offer">
      <p>{bookie.offer.definition.benefit}</p><strong>{bookie.offer.definition.downside}</strong>
      {#if bookie.offer.definition.requiresMarket}<fieldset><legend>Choose market</legend>{#each ['RESULT', 'GOALS', 'CARDS'] as reel}<label><input type="radio" name="market-boost" value={reel} bind:group={market} />{reel}</label>{/each}</fieldset>{/if}
      <dl><div><dt>COST</dt><dd>{bookie.offer.definition.cashCost} Cash</dd></div><div><dt>CASH AFTER</dt><dd>{bookie.cashAfter}</dd></div><div><dt>TICKETS AFTER</dt><dd>{bookie.ticketAfter}</dd></div></dl>
      {#if bookie.affordabilityReason}<em class="bookie-affordability">{bookie.affordabilityReason}</em>{/if}
    </div>
    <footer><button type="button" aria-label="Accept offer" disabled={!bookie.affordable} onclick={() => onAccept(bookie.offer.definition.requiresMarket ? market : undefined)}>ACCEPT</button><button type="button" aria-label="Decline call" onclick={onDecline}>DECLINE</button></footer>
  {/if}
</section>
