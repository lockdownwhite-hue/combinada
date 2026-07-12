<script lang="ts">
  import type { CabalaDefinition, CabalaId } from '../core';

  let { cabala, size = 170 }: { cabala: CabalaDefinition; size?: number } = $props();

  const assets: Readonly<Partial<Record<CabalaId, string>>> = {
    LA_X_MARCADA: '/assets/pizarra/charms/la-x-marcada.png',
    GUALICHO_VISITANTE: '/assets/pizarra/charms/gualicho-visitante.png',
    PIZARRA_VIEJA: '/assets/pizarra/charms/pizarra-vieja.png',
    BOLETO_GRAPADO: '/assets/pizarra/charms/boleto-grapado.png',
  };
</script>

{#if assets[cabala.id]}
  <img src={assets[cabala.id]} alt="" width={size} height={size} draggable="false" />
{:else}
  <span class:cabala-charm--mufa={cabala.id === 'DADO_MUFA'} class="cabala-charm" aria-hidden="true">
    <i>{cabala.symbol}</i>
  </span>
{/if}

<style>
  .cabala-charm {
    display: grid;
    width: 70%;
    aspect-ratio: 1;
    place-items: center;
    color: #28180c;
    background: repeating-linear-gradient(45deg, #d9bd78 0 5px, #98713d 6px 8px);
    border: 8px ridge #d0a85a;
    clip-path: polygon(50% 0, 88% 18%, 100% 57%, 76% 94%, 30% 100%, 0 65%, 10% 24%);
    filter: drop-shadow(0 8px 4px #000);
  }

  .cabala-charm i { font: 700 clamp(34px, 4vw, 72px) "Cascadia Mono", monospace; font-style: normal; }
  .cabala-charm--mufa { color: #f1d6f7; background: repeating-linear-gradient(135deg, #8d4e9d 0 5px, #442047 6px 9px); border-color: #b77bc6; }
</style>
