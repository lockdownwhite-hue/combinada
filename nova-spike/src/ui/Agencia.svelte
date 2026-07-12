<script lang="ts">
  import type { AgenciaViewModel } from '../app/runSession';
  import { cabalaSynergy, type CabalaId } from '../core/cabalas';
  import CabalaSlots from './CabalaSlots.svelte';
  import { runJuice } from './juice';

  let { view, reducedMotion, onChoose }: {
    view: AgenciaViewModel;
    reducedMotion: boolean;
    onChoose: (id: CabalaId) => void;
  } = $props();

  function previewName(id: CabalaId): string {
    const offer = view.offers.find((item) => item.id === id)!;
    return cabalaSynergy([...view.equipped, offer])?.name ?? `${offer.build.toUpperCase()} EN MARCHA`;
  }

  function choose(event: MouseEvent, id: CabalaId): void {
    runJuice((event.currentTarget as HTMLElement).closest('article') as HTMLElement, 'cabala-fire', reducedMotion);
    onChoose(id);
  }
</script>

<section class="agencia" aria-labelledby="agencia-title" data-testid="agencia">
  <header class="agencia-header">
    <div>
      <h2 id="agencia-title">AGENCIA {view.visit}/2</h2>
      <p>{view.visit === 1 ? 'Elegí cómo querés sobrevivir la corrida.' : 'Cerrá la build antes de la Fecha final.'}</p>
    </div>
    <CabalaSlots cabalas={view.equipped} synergyName={view.synergy?.name ?? null} label="TU BUILD" compact />
  </header>

  <div class="agencia-offers">
    {#each view.offers as offer, index}
      <article data-testid="agencia-offer" data-family={offer.family} data-rarity={offer.rarity} style={`--offer-index:${index}`}>
        <div class="offer-plaque">
          <span>{offer.rarity}</span>
          <b>{offer.family}</b>
        </div>
        <div class="charm-object" aria-hidden="true"><i><span></span></i><b></b></div>
        <div class="charm-copy">
          <p class="build-promise">{view.visit === 2 ? 'PUEDE FORMAR' : 'ABRE BUILD'} · {previewName(offer.id)}</p>
          <h3>{offer.name}</h3>
          <p class="charm-rule">{offer.description}</p>
          {#if offer.rarity === 'Maldita'}<p class="curse-warning">PODER ALTO · COSTO VISIBLE</p>{/if}
          <button type="button" onclick={(event) => choose(event, offer.id)}>EQUIPAR {offer.name}</button>
        </div>
      </article>
    {/each}
  </div>
</section>
