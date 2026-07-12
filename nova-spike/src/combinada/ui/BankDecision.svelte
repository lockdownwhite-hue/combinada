<script lang="ts">
  import { onMount } from 'svelte';
  import type { CombinadaView } from '../app/view';
  let { bank, currentCards, onBank, onHold }: { bank: NonNullable<CombinadaView['bank']>; currentCards: number | null; onBank: () => void; onHold: () => void } = $props();
  let bankButton: HTMLButtonElement;
  const cardsNeed = $derived(currentCards === null ? null : bank.cardsLabel.startsWith('6+') ? `${Math.max(0, 6 - currentCards)} MORE` : bank.cardsLabel.startsWith('4') ? currentCards < 4 ? `${4 - currentCards} MORE` : currentCards <= 5 ? 'HOLD IN RANGE' : 'ABOVE RANGE' : currentCards <= 3 ? 'HOLD IN RANGE' : 'ABOVE RANGE');
  onMount(() => bankButton.focus());
</script>

<div class="bank-decision" role="dialog" aria-modal="true" aria-labelledby="bank-title" data-testid="bank-decision">
  <header><span>TWO PREDICTIONS HIT</span><h2 id="bank-title">One prediction remains.</h2><ul class="bank-hit-summary"><li><b>RESULT</b><span>{bank.resultLabel}</span><strong>HIT</strong></li><li><b>GOALS</b><span>{bank.goalsLabel}</span><strong>HIT</strong></li></ul></header>
  <section class="unresolved-leg" aria-label="Unresolved prediction">
    <span>UNRESOLVED</span><h3>CARDS: {bank.cardsLabel}</h3>
    {#if currentCards !== null}<p>CURRENT CARDS <b>{currentCards}</b> · NEEDS <b>{cardsNeed}</b></p>{/if}
    <p>VISIBLE CHANCE <b>{bank.cardsTokens}/6</b></p>
    {#if bank.cardsTicketBonus}<strong>ONE-TOKEN HIT · +1 TICKET</strong>{/if}
    {#if bank.parlayLine}<em>PARLAY LINE · {bank.parlayLine} ×{bank.parlayMultiplier}</em>{/if}
    {#if bank.protection}<em>PROTECTION · {bank.protection}</em>{/if}
  </section>
  <div class="bank-options">
    <section>
      <h3>BANK NOW</h3>
      <strong>{bank.amount}</strong>
      <p>SECURE {bank.amount} CASH</p><p>CASH AFTER · {bank.cashAfter}</p>
      <b class="decision-consequence">{bank.targetGapAfter === 0 ? 'TARGET COVERED' : `${bank.targetGapAfter} CASH STILL NEEDED`} · TICKET CLOSES</b>
      <button bind:this={bankButton} type="button" aria-label={`Bank now for ${bank.amount} Cash`} onclick={onBank}>BANK {bank.amount}</button>
    </section>
    <div class="risk-bridge"><span>OR</span><i></i></div>
    <section>
      <h3>LET IT PLAY</h3>
      <strong>{bank.perfectPayout}</strong>
      <p>RISK {bank.amount} TO WIN {bank.perfectPayout}</p><p>ADDITIONAL UPSIDE · +{bank.upside}</p>
      <b class="decision-consequence">MISS: {bank.missPayout} · HIT: {bank.perfectPayout}</b>
      <button type="button" class="hold-button" aria-label={`Let it play for ${bank.perfectPayout} Cash`} onclick={onHold}>LET IT PLAY</button>
    </section>
  </div>
</div>
