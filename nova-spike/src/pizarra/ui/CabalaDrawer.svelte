<script lang="ts">
  import { onMount } from 'svelte';
  import type { CabalaDefinition, CabalaId } from '../core';
  import CabalaCharm from './CabalaCharm.svelte';

  let {
    offers,
    onChoose,
    reducedMotion,
  }: {
    offers: readonly CabalaDefinition[];
    onChoose: (id: CabalaId) => void;
    reducedMotion: boolean;
  } = $props();

  const effectLabels: Readonly<Record<CabalaDefinition['effect']['kind'], string>> = {
    MUTATE_WEAKEST_DRAW: 'CAMBIA LA CARTELERA',
    BOOST_VISITOR_VALUE: 'SUBE EL VALOR',
    BOOST_PATTERN: 'REFUERZA UN PATRÓN',
    PRESERVE_BROKEN_PATTERN: 'RESCATA EL PATRÓN',
    BOOST_RISK_VALUE: 'CAMBIA UNA FAMILIA',
  };

  let offerButtons = $state<HTMLButtonElement[]>([]);

  onMount(() => {
    offerButtons[0]?.focus();
  });
</script>

<dialog
  open
  class:cabala-drawer--reduced-motion={reducedMotion}
  class="cabala-drawer"
  aria-modal="true"
  aria-labelledby="cabala-drawer-title"
  aria-describedby="cabala-drawer-instructions"
  data-testid="cabala-drawer"
>
  <header class="cabala-drawer__header">
    <div>
      <p class="cabala-drawer__machine-label">CAJÓN DE AMULETOS</p>
      <h2 id="cabala-drawer-title">Elegí una cábala</h2>
    </div>
    <p id="cabala-drawer-instructions">Queda conectada durante las dos jugadas restantes.</p>
  </header>

  <div class="cabala-drawer__offers" aria-label={`${offers.length} cábalas disponibles`}>
    {#each offers as offer, index (offer.id)}
      <button
        bind:this={offerButtons[index]}
        class="cabala-offer"
        type="button"
        data-testid="cabala-offer"
        data-cabala-id={offer.id}
        aria-label={`Equipar ${offer.name}. ${offer.description}`}
        onclick={() => onChoose(offer.id)}
      >
        <span class="cabala-offer__object" aria-hidden="true">
          <CabalaCharm cabala={offer} size={256} />
          <span class="cabala-offer__hook"></span>
        </span>

        <span class="cabala-offer__copy">
          <strong class="cabala-offer__name">{offer.name}</strong>
          <span class="cabala-offer__family">{offer.family} · {offer.playstyle}</span>
          <span class="cabala-offer__description">{offer.description}</span>
          <span class="cabala-offer__kind">{effectLabels[offer.effect.kind]}</span>
        </span>

        <span class="cabala-offer__equip" aria-hidden="true">EQUIPAR</span>
      </button>
    {/each}
  </div>
</dialog>

<style>
  .cabala-drawer,
  .cabala-drawer__header,
  .cabala-drawer__offers,
  .cabala-offer,
  .cabala-offer__copy,
  .cabala-offer__object {
    min-width: 0;
  }

  .cabala-drawer__offers {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .cabala-offer,
  .cabala-offer__copy,
  .cabala-offer__object {
    display: flex;
  }

  .cabala-offer,
  .cabala-offer__copy {
    flex-direction: column;
  }

  .cabala-offer__object {
    align-items: center;
    justify-content: center;
  }

  @media (max-width: 900px) {
    .cabala-drawer__offers {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
</style>
