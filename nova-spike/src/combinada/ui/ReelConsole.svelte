<script lang="ts">
  import type { ReelView } from '../app/view';
  import type { OutcomeId, ReelId } from '../core/types';

  let { reel, disabled, onSelect, onSpareKey, canUseSpareKey }: { reel: ReelView; disabled: boolean; onSelect: (reel: ReelId, outcome: OutcomeId) => void; onSpareKey: (reel: ReelId) => void; canUseSpareKey: boolean } = $props();
  const actualLabel = $derived(reel.actual ? reel.choices.find((choice) => choice.id === reel.actual)?.label ?? reel.actual : null);
</script>

<section class:reel-console--revealed={reel.revealed} class:reel-console--hit={reel.hit === true} class:reel-console--miss={reel.hit === false} class="reel-console" data-testid={`reel-${reel.id.toLowerCase()}`}>
  <header><h2>{reel.label}</h2>{#if canUseSpareKey && !disabled}<button type="button" class="reel-service" aria-label={`Reroll ${reel.label} with Spare Key`} onclick={() => onSpareKey(reel.id)}>Reroll</button>{/if}</header>
  <div class="reel-choices">
    {#each reel.choices as choice}
      <button
        type="button"
        class:selected={choice.selected}
        class="outcome-key"
        data-outcome={choice.id}
        aria-pressed={choice.selected}
        aria-label={`${reel.label} ${choice.label}: ${choice.tokens} of ${reel.totalTokens} tokens, pays ${choice.value} Cash${choice.ticketBonus ? ', plus 1 Ticket on hit' : ''}`}
        disabled={disabled}
        onclick={() => onSelect(reel.id, choice.id)}
      >
        <span class="outcome-key__label">{choice.label}</span>
        <span class="token-row" aria-hidden="true">{#each Array(reel.totalTokens) as _, index}<i class:filled={index < choice.tokens}></i>{/each}</span>
        <span class="outcome-key__value">{choice.value} Cash</span>
        {#if choice.ticketBonus}<strong class="longshot-preview">+1 Ticket on hit</strong>{/if}
        {#if choice.changes.length}<small>{choice.changes.at(-1)}</small>{/if}
      </button>
    {/each}
  </div>
  {#if reel.revealed}
    <div class:hit={reel.hit} class="reel-stamp" aria-live="polite"><strong>{reel.hit ? 'HIT' : 'MISS'}</strong><span>Actual: {actualLabel}</span></div>
  {/if}
</section>
