<script lang="ts">
  import type { CombinadaView } from '../app/view';
  let { view, onRunItBack, onRunSelect }: { view: CombinadaView; onRunItBack: () => void; onRunSelect: () => void } = $props();
  const compact = (value: number): string => value < 1_000_000 ? value.toLocaleString('en-US') : new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(value);
  const finalTriggers = $derived(view.triggerHistory.filter((trigger) => trigger.charmId !== 'LONGSHOT_HIT').slice(-6));
  const bestPayout = $derived(Math.max(0, ...view.history.map((play) => play.settlement.payout)));
  let detailsOpen = $state(false);
</script>

{#if view.final}
  <section class:won={view.final.won} class="run-final" data-testid="run-final">
    <div class="vault-wheel" aria-hidden="true"><i></i></div>
    <div class="run-final__copy">
      <span>{view.mode === 'SAFE' ? 'Test Run · Records disabled' : `Matchday ${view.hud.matchday} of 6`}</span>
      <h2>{view.final.title}</h2>
      <p>{view.final.reason}</p>
      <dl><div><dt>Final Cash</dt><dd aria-label={`${view.final.cash.toLocaleString('en-US')} Cash`} title={view.final.cash.toLocaleString('en-US')}>{compact(view.final.cash)}</dd></div><div><dt>Target / next cost</dt><dd>{view.hud.target || view.pullCost}</dd></div><div><dt>Strongest build</dt><dd>{view.buildSummary}</dd></div><div><dt>Best payout</dt><dd>{compact(bestPayout)}</dd></div></dl>
      <button type="button" class="final-details-toggle" aria-expanded={detailsOpen} onclick={() => detailsOpen = !detailsOpen}>Details</button>
      {#if detailsOpen}<section class="final-details"><p>Seed · {view.seed}</p><p>Perfect Parlays · {view.final.perfectParlays} · Best streak · {view.final.bestStreak}</p>{#if view.bookieHistory.length}<strong>Permanent calls</strong><ul>{#each view.bookieHistory as call}<li><b>{call.name}</b><span>{call.effect}</span></li>{/each}</ul>{/if}{#if finalTriggers.length}<strong>Latest Charm triggers</strong><ul>{#each finalTriggers as trigger}<li><b>{trigger.name}</b><span>{trigger.message}</span></li>{/each}</ul>{/if}</section>{/if}
      <div class="run-final__actions"><button type="button" onclick={onRunItBack}>Run It Back</button><button type="button" class="secondary" onclick={onRunSelect}>Run Select</button></div>
    </div>
  </section>
{/if}
