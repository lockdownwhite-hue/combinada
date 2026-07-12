<script lang="ts">
  import type { CharmView } from '../app/view';
  let { charms, capacity, triggers = [], onInspect }: { charms: readonly CharmView[]; capacity: number; triggers?: readonly { readonly charmId: string }[]; onInspect: (id: CharmView['id']) => void } = $props();
</script>

<section class="charm-rack" aria-label={`Charm rack, ${charms.length} of ${capacity} slots`} data-testid="charm-rack">
  {#each Array(capacity) as _, index}
    {#if charms[index]}
      <button type="button" data-rarity={charms[index]!.rarity} class:triggered={triggers.some((trigger) => trigger.charmId === charms[index]!.id)} class={`charm-object charm-object--${charms[index]!.silhouette}`} aria-label={`Inspect ${charms[index]!.name}`} onclick={() => onInspect(charms[index]!.id)}>
        <i aria-hidden="true"></i><b>{charms[index]!.name}</b><span>L{charms[index]!.level}{charms[index]!.charges !== null ? ` · ${charms[index]!.charges} CHG` : ''}</span><small>{charms[index]!.currentState}</small>
      </button>
    {:else}<span class="empty-socket" aria-label={`Empty Charm slot ${index + 1}`}><i></i><b>EMPTY</b></span>{/if}
  {/each}
</section>
