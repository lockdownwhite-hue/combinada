<script lang="ts">
  import type { CombinadaView } from '../app/view';
  import type { ActiveCharmId } from '../core/charmEngine';
  import type { ReelId } from '../core/types';

  let { view, onLucky, onSpare, onFreeze }: { view: CombinadaView; onLucky: (reel: ReelId) => void; onSpare: (reel: ReelId) => void; onFreeze: () => void } = $props();
  let pending = $state<{ id: ActiveCharmId; reel: ReelId | null } | null>(null);
  const selectedReels = $derived(view.ticket.filter((line) => line.selection).map((line) => line.reel));

  function choose(id: ActiveCharmId, reel: ReelId | null): void { pending = { id, reel }; }
  const preview = $derived.by(() => {
    if (!pending) return '';
    if (pending.id === 'WILD_CARD' && pending.reel) { const line = view.ticket.find((candidate) => candidate.reel === pending!.reel); return `${line?.label ?? pending.reel}: ${line?.tokens ?? 0}/6 → ${(line?.tokens ?? 0) + 1}/7 WILD`; }
    if (pending.id === 'SPARE_KEY' && pending.reel) return `${pending.reel}: PUBLIC BAG REGENERATES · SELECTION CLEARS`;
    return 'NEXT MISS: STREAK RESET → STREAK PRESERVED';
  });
  function confirm(): void {
    if (!pending) return;
    if (pending.id === 'WILD_CARD' && pending.reel) onLucky(pending.reel);
    if (pending.id === 'SPARE_KEY' && pending.reel) onSpare(pending.reel);
    if (pending.id === 'FREEZE_TAG') onFreeze();
    pending = null;
  }
</script>

{#if view.activeCharms.length && view.phase === 'SELECT'}
  <section class="active-charm-tray" aria-label="Active Charms" data-testid="active-charms">
    <header><strong>ACTIVE CHARMS</strong><span>{view.buildIdentity}</span></header>
    <div>
      {#each view.activeCharms as charm}
        <section data-active={charm.id}>
          <b>{charm.name}</b><span>{charm.charges} charge{charm.charges === 1 ? '' : 's'}</span>
          {#if charm.id === 'FREEZE_TAG'}
            <button type="button" disabled={charm.charges === 0 || charm.armed} onclick={() => choose(charm.id, null)}>{charm.armed ? 'ARMED' : 'ARM'}</button>
          {:else}
            {#each selectedReels as reel}<button type="button" disabled={charm.charges === 0} onclick={() => choose(charm.id, reel)}>{reel}</button>{/each}
          {/if}
        </section>
      {/each}
    </div>
    {#if pending}<div class="active-confirm" role="dialog" aria-modal="true" aria-label={`Confirm ${view.activeCharms.find((charm) => charm.id === pending?.id)?.name}`}><p>Use {view.activeCharms.find((charm) => charm.id === pending?.id)?.name}{pending.reel ? ` on ${pending.reel}` : ''}?</p><strong>{preview}</strong><button type="button" onclick={confirm}>CONFIRM</button><button type="button" onclick={() => pending = null}>CANCEL</button></div>{/if}
  </section>
{/if}
