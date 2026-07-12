<script lang="ts">
  import type { CombinadaView } from '../app/view';
  import type { OutcomeId } from '../core/types';

  let { view, focused, onFocus }: { view: CombinadaView; focused: boolean; onFocus: () => void } = $props();

  const charmFor: Readonly<Partial<Record<OutcomeId, string>>> = {
    HOME: 'Home Crowd', DRAW: 'Draw Magnet', AWAY: 'Away Momentum',
    GOALS_0_1: 'Tight Match', GOALS_4_PLUS: 'Open Game',
    CARDS_0_3: 'Calm Ref', CARDS_6_PLUS: 'Loose Ref',
  };

  function persistentState(id: OutcomeId): string | null {
    const name = charmFor[id];
    if (!name) return null;
    const charm = view.charms.find((candidate) => candidate.name === name);
    return charm ? `${name.toUpperCase()} · ${charm.currentState}` : null;
  }

  function latestChange(label: string, id: OutcomeId, changes: readonly string[]): string | null {
    const direct = [...view.triggers].reverse().find((trigger) => trigger.message.includes(label) || trigger.message.includes(id.replaceAll('_', ' ')))?.message;
    const visibleChange = [...changes].reverse().find((change) => !change.toLowerCase().includes('safe run script'));
    return direct ?? visibleChange ?? persistentState(id);
  }
</script>

<aside class:focused class="market-values-board spatial-board" aria-labelledby="market-values-title" data-testid="market-values">
  <button type="button" class="board-focus" aria-label="Look at Market Values" onclick={onFocus}><span>LEFT BOARD</span><b id="market-values-title">MARKET VALUES</b><i>{focused ? 'IN FOCUS' : 'A / ←'}</i></button>
  <p class="board-build-summary"><b>CURRENT BUILD</b><span>{view.buildSummary}</span></p>
  <div class="market-board-body">
    {#each view.reels as reel}
      <section aria-label={`${reel.label} market values`}>
        <h3>{reel.label}<b>Market ×{reel.marketMultiplier}</b></h3>
        <ol>
          {#each reel.choices as choice}
            {@const change = latestChange(choice.label, choice.id, choice.changes)}
            <li class:selected={choice.selected} class:changed={Boolean(change)}>
              <span class={`market-icon market-icon--${choice.id.toLowerCase()}`} aria-hidden="true"></span>
              <strong>{choice.label}</strong>
              <span class="market-token-row" aria-label={`${choice.tokens} of ${reel.totalTokens} tokens`}>{#each Array(reel.totalTokens) as _, index}<i class:filled={index < choice.tokens}></i>{/each}</span>
              <b>{choice.value * reel.marketMultiplier} CASH{#if reel.marketMultiplier !== 1}<small>{choice.value} × {reel.marketMultiplier}</small>{/if}</b>
              <em>{change ?? (reel.marketMultiplier !== 1 ? `${reel.label.toUpperCase()} ×${reel.marketMultiplier}` : '—')}</em>
            </li>
          {/each}
        </ol>
      </section>
    {/each}
  </div>
</aside>
