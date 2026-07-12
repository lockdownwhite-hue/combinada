<script lang="ts">
  import type { TicketViewModel } from '../app/builderSession';
  import type { CabalaDefinition } from '../core/cabalas';
  import type { FechaNumber } from '../core/types';
  import CabalaSlots from './CabalaSlots.svelte';
  import { runJuice } from './juice';

  let {
    ticket,
    fecha,
    activeCabalas = [],
    synergyName = null,
    reducedMotion,
  }: {
    ticket: TicketViewModel;
    fecha: FechaNumber;
    activeCabalas?: readonly CabalaDefinition[];
    synergyName?: string | null;
    reducedMotion: boolean;
  } = $props();

  let paper: HTMLElement;
  let feedComplete = $state(false);
  let initialized = false;
  let previousState: TicketViewModel['state'] = 'EMPTY';
  let previousLegCount = 0;
  let previousLoadout = '';

  function legStamp(liveStatus: string | null): string | null {
    if (ticket.state === 'CASHED') return 'COBRADO';
    if (liveStatus === 'PEGÓ' || liveStatus === 'CAYÓ') return liveStatus;
    if (ticket.state === 'PRINTED' || liveStatus !== null) return 'VIVO';
    return null;
  }

  $effect(() => {
    const state = ticket.state;
    const legCount = ticket.legs.length;
    const loadout = activeCabalas.map((cabala) => cabala.id).join(':');
    if (initialized) {
      if (state === 'PRINTED' && previousState !== 'PRINTED') {
        feedComplete = reducedMotion;
        runJuice(paper, 'paper-slide', reducedMotion);
      } else if (legCount > previousLegCount) runJuice(paper, 'stamp', reducedMotion);
      if (loadout !== previousLoadout) runJuice(paper, 'cabala-fire', reducedMotion);
    }
    initialized = true;
    previousState = state;
    previousLegCount = legCount;
    previousLoadout = loadout;
  });
</script>

<aside
  bind:this={paper}
  class:printed={ticket.state === 'PRINTED'}
  class:resolved-ticket={ticket.state === 'CASHED' || ticket.state === 'SETTLED'}
  class="boleto"
  aria-label="Boleto actual"
  data-testid="boleto"
  data-feed-complete={feedComplete}
  onanimationend={(event) => { if (event.target === paper && ticket.state === 'PRINTED') feedComplete = true; }}
>
  <header class="ticket-header">
    <div>
      <p>{ticket.state === 'CASHED' ? 'BOLETO COBRADO' : ticket.state === 'SETTLED' ? 'BOLETO RESUELTO' : ticket.state === 'PRINTED' ? 'BOLETO IMPRESO' : 'TU BOLETO'}</p>
      <span>FECHA {fecha}</span>
    </div>
    <strong>{ticket.legCountLabel}</strong>
  </header>

  <div class="ticket-identity" data-risk={ticket.riskLabel}>
    <span>{ticket.strategyLabel}</span>
    <b>{ticket.riskLabel}</b>
  </div>

  {#if activeCabalas.length > 0}
    <CabalaSlots cabalas={activeCabalas} {synergyName} label="RITUAL ACTIVO" compact />
  {/if}

  {#if ticket.state === 'EMPTY'}
    <div class="empty-ticket">
      <i aria-hidden="true"></i>
      <strong>BOLETO VACÍO</strong>
      <b>EL PAPEL ESPERA</b>
      <span>Elegí 2 o 3 resultados</span>
      <p>Una pata que cae, cae todo.</p>
    </div>
  {:else}
    <ol class="ticket-legs">
      {#each ticket.legs as leg, index}
        <li style={`--line-index: ${index}`} class:affected-leg={leg.isAffected} class:resolved-leg={leg.liveStatus === 'PEGÓ' || leg.liveStatus === 'CAYÓ'}>
          <span class="leg-index">{index + 1}</span>
          <div class="leg-main"><span>{leg.match}</span><b>{leg.outcome}</b></div>
          <em>x{leg.cuota}</em>
          {#if legStamp(leg.liveStatus) !== null}<mark class={`ticket-status status-${legStamp(leg.liveStatus)!.toLowerCase()}`}>{legStamp(leg.liveStatus)}</mark>{/if}
          {#if leg.liveStatus !== null}
            <div class="leg-survival">
              <strong>{leg.currentScore}</strong>
              <span class="leg-status">{leg.liveStatus}</span>
              <p class="leg-requirement">{leg.requirement}</p>
            </div>
          {/if}
        </li>
      {/each}
    </ol>

    {#if ticket.combinedCuota !== null}
      <section class="ticket-payoff" aria-label="Premio del boleto">
        <div><span>SI PEGA</span><strong>{ticket.potentialReturn}</strong><em>Saldo</em></div>
        <div><span>CUOTA</span><strong>x{ticket.combinedCuota}</strong></div>
      </section>
      <dl class="ticket-totals">
        <div><dt>CUOTA COMBINADA</dt><dd>{ticket.combinedCuota}</dd></div>
        <div><dt>APUESTA</dt><dd>{ticket.stake} Saldo</dd></div>
        <div><dt>POSIBLE COBRO</dt><dd>{ticket.potentialReturn} Saldo</dd></div>
        <div><dt>SALDO RESTANTE</dt><dd>{ticket.remainingSaldo} Saldo</dd></div>
      </dl>
      <p class="all-or-nothing">TODO O NADA · UNA PATA FALLA, NO HAY COBRO NATURAL</p>
    {:else}
      <p class="ticket-prompt">Falta una pata para calcular la combinada.</p>
    {/if}
  {/if}
</aside>
