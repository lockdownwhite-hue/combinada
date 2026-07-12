<script lang="ts">
  import { CHARM_BY_ID, type CharmId } from '../core/charms';
  import type { CombinadaView } from '../app/view';
  import type { FusionRecipeId } from '../core/fusion';
  let { view, focusId = null, onBuy, onService, onFuse, onReroll, onLeave }: { view: CombinadaView; focusId?: CharmId | null; onBuy: (id: CharmId) => void; onService: () => void; onFuse: (id: FusionRecipeId) => void; onReroll: () => void; onLeave: () => void; onInspect: (id: CharmId) => void } = $props();
  let focusedId = $state<CharmId | null>(null);
  let detailsOpen = $state(false);
  const focused = $derived(view.shop?.offers.find((offer) => offer.charmId === focusedId) ?? null);
  $effect(() => { if (focusId && view.shop?.offers.some((offer) => offer.charmId === focusId)) focusedId = focusId; });
  function select(id: CharmId): void { focusedId = id; detailsOpen = false; }
  function closeDetails(event: KeyboardEvent): void { if (event.key === 'Escape' && detailsOpen) { event.preventDefault(); detailsOpen = false; } }
  function currentEffect(value: string, fallback: string): string {
    return value
      .replace(/CONNECTS WITH/gi, 'WORKS WITH')
      .replace(/ADDS THE SETTER PIECE/gi, 'MAKES THE OUTCOME MORE LIKELY')
      .replace(/ADDS THE SCALER PIECE/gi, 'GROWS ITS CASH VALUE')
      .replace(/ADDS THE PAYOFF PIECE/gi, 'ADDS A REPEAT OR PROTECTION')
      .replace(/STARTS A NEW ([A-Z_-]+) BUILD/gi, 'CHANGES $1 OUTCOMES')
      .replace(/NO CURRENT CONNECTION · STANDALONE/gi, 'WORKS ON ITS OWN ·')
      .replaceAll('_', ' ')
      .trim() || fallback;
  }
</script>

<svelte:window onkeydown={closeDetails} />

{#if view.shop}
  <section class="shop-drawer" aria-labelledby="shop-title" data-testid="shop">
    <header>
      <div><h2 id="shop-title">Charm Shop</h2><p>Pick up an object to inspect it.</p></div>
      <div class="shop-budget"><b>{view.hud.tickets} Tickets</b><span>FREE CASH</span><small>Cash {view.budget.cash} − Target {view.budget.targetCoverage} − Pulls {view.budget.mandatoryPullCash} = <strong>{view.budget.freeCash} FREE</strong></small></div>
    </header>
    <div class="shop-shelf" aria-label="Charm offers">
      {#each view.shop.offers as offer}
        <button type="button" data-rarity={offer.rarity} data-build-direction={offer.buildDirection} class:focused={focused?.charmId === offer.charmId} class={`shop-charm charm-object--${offer.silhouette}`} onclick={() => select(offer.charmId)} aria-label={`Select ${offer.name}`}>
          <i aria-hidden="true"></i><strong>{offer.name}</strong><span>{offer.rarity}</span><em>{offer.price} T</em>
        </button>
      {/each}
    </div>
    {#if focused}
      <section class="shop-inspect" data-rarity={focused.rarity} aria-label={`${focused.name} offer`}>
        <div class={`shop-inspect__object charm-object--${focused.silhouette}`} aria-hidden="true"><i></i></div>
        <div class="shop-inspect__copy"><span>{focused.rarity}</span><h3>{focused.name}</h3><dl><div><dt>WHAT IT DOES</dt><dd>{focused.rule}</dd></div>{#if focused.changesNow && !focused.changesNow.toLowerCase().includes('already')}<div><dt>CHANGES NOW</dt><dd>{focused.changesNow}</dd></div>{/if}<div><dt>WORKS WITH</dt><dd>{focused.worksWith.slice(0, 2).join(' · ')}</dd></div></dl></div>
        <footer>{#if focused.affordabilityReason}<em>{focused.affordabilityReason}</em>{/if}<button type="button" class="shop-details-toggle" aria-expanded={detailsOpen} onclick={() => detailsOpen = !detailsOpen}>Details</button><button type="button" class="shop-inspect__buy" disabled={!focused.affordable} onclick={() => onBuy(focused.charmId)}>{focused.kind === 'UPGRADE' ? 'Upgrade' : 'Buy'} · {focused.price} Tickets</button></footer>
        {#if detailsOpen}<aside class="shop-details" aria-label={`${focused.name} details`}><button type="button" aria-label="Close Shop details" onclick={() => detailsOpen = false}>CLOSE</button><dl><div><dt>NEXT TRIGGER</dt><dd>{focused.nextTrigger}</dd></div><div><dt>UPGRADE</dt><dd>{focused.upgrade}</dd></div><div><dt>CURRENT EFFECT</dt><dd>{currentEffect(focused.currentConnection, focused.changesNow)}</dd></div></dl></aside>{/if}
      </section>
    {/if}
    <div class="shop-actions">
      {#if view.shop.rackExpansion}<button type="button" class="rack-offer" disabled={!view.shop.rackExpansionAffordable} onclick={onService}>Extend rack · {view.shop.rackExpansion.price} Tickets</button>{/if}
      {#if view.shop.fusion}<div class="fusion-preview"><span>CONSUMES · {view.shop.fusion.inputs.map((id) => `${CHARM_BY_ID.get(id)?.name}: ${CHARM_BY_ID.get(id)?.effect}`).join(' + ')}</span><b>CREATES · {view.shop.fusion.name}: {view.shop.fusion.rule}</b><em>RACK · 2 SLOTS → 1 SLOT</em><button type="button" class="fusion-press" disabled={!view.shop.fusionAffordable} onclick={() => onFuse(view.shop!.fusion!.id)}>FUSION PRESS · {view.shop.fusion.ticketPrice} Tickets</button></div>{/if}
      <button type="button" aria-label={`Reroll Charms · ${view.shop.rerollCost} Cash`} disabled={!view.shop.canReroll} title={view.shop.rerollReason ?? `Replace all five offers for ${view.shop.rerollCost} Cash`} onclick={onReroll}>Reroll all 5 · {view.shop.rerollCost} Cash</button>
      <button type="button" class="leave-shop" onclick={onLeave}>Close Shop</button>
    </div>
    {#if view.shop.rerollReason}<p class="shop-affordability">{view.shop.rerollReason}</p>{/if}
    {#if view.triggers.length}<strong class="shop-trigger" aria-live="polite">{view.triggers.at(-1)?.name} · {view.triggers.at(-1)?.message}</strong>{/if}
  </section>
{/if}
