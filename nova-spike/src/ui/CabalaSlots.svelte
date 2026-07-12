<script lang="ts">
  import type { CabalaDefinition } from '../core/cabalas';

  let {
    cabalas,
    synergyName = null,
    label = 'TU RITUAL',
    compact = false,
  }: {
    cabalas: readonly CabalaDefinition[];
    synergyName?: string | null;
    label?: string;
    compact?: boolean;
  } = $props();
</script>

<section class:compact class="cabala-rack" aria-label="Cábalas equipadas">
  <div class="rack-heading">
    <b>{label}</b>
    {#if synergyName !== null}<span data-testid="active-synergy">{synergyName}</span>{/if}
  </div>
  <div class="cabala-sockets">
    {#each [0, 1] as slot}
      {@const cabala = cabalas[slot]}
      <div
        class:filled={cabala !== undefined}
        class="cabala-socket"
        data-testid="cabala-slot"
        data-family={cabala?.family ?? 'Vacío'}
        data-rarity={cabala?.rarity ?? 'Vacío'}
      >
        <i class="cabala-emblem" aria-hidden="true"><span></span></i>
        <div>
          <strong>{cabala?.name ?? `ESPACIO ${slot + 1}`}</strong>
          <span>{cabala === undefined ? 'VACÍO' : `${cabala.rarity} · ${cabala.family}`}</span>
        </div>
      </div>
    {/each}
  </div>
</section>
