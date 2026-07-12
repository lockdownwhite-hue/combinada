<script lang="ts">
  import type { PizarraTicketLegView, PizarraTicketView } from '../app/pizarraSession';
  import type { CabalaDefinition } from '../core';

  let {
    ticket,
    jugada,
    activeCabala,
  }: {
    ticket: PizarraTicketView;
    jugada: number;
    activeCabala: CabalaDefinition | null;
  } = $props();

  const socketNumbers = [1, 2, 3] as const;

  const stateLabel = (leg: PizarraTicketLegView): string => {
    if (leg.state === 'ACTIVE') return 'EN LA TELE';
    if (leg.state === 'HIT') return 'PEGÓ';
    if (leg.state === 'MISS') return 'CAYÓ';
    if (leg.state === 'CASHED') return 'COBRADA';
    return 'PENDIENTE';
  };

  const ticketStateLabel = (state: PizarraTicketView['state']): string => {
    if (state === 'EMPTY') return 'BANDEJA VACÍA';
    if (state === 'DRAFT') return 'EN ARMADO';
    if (state === 'LOCKED') return 'JUGADA BLOQUEADA';
    if (state === 'CASHED') return 'JUGADA COBRADA';
    return 'JUGADA RESUELTA';
  };

  const paceCopy = (view: PizarraTicketView): string => {
    if (view.paceStatus === 'TARGET_COVERED') return 'OBJETIVO YA CUBIERTO';
    if (view.paceStatus === 'OPEN') return `RITMO ${view.paceTarget}`;
    if (view.paceStatus === 'ON_PACE') return `SUPERA EL RITMO +${view.paceDelta ?? 0}`;
    return `QUEDA CORTA ${Math.abs(view.paceDelta ?? 0)}`;
  };
</script>

<aside
  class:ticket-tray--locked={ticket.state === 'LOCKED'}
  class:ticket-tray--resolved={ticket.state === 'RESOLVED'}
  class:ticket-tray--cashed={ticket.state === 'CASHED'}
  class="ticket-tray"
  aria-labelledby="pizarra-ticket-title"
  data-testid="pizarra-ticket"
>
  <div class="ticket-tray__paper">
    <header class="ticket-tray__header">
      <div>
        <p>COMBINADA · LA PIZARRA</p>
        <h2 id="pizarra-ticket-title">JUGADA {jugada}</h2>
      </div>
      <strong class="ticket-tray__state">{ticketStateLabel(ticket.state)}</strong>
    </header>

    <div class:ticket-tray__cabala--loaded={activeCabala !== null} class="ticket-tray__cabala">
      <span class="ticket-tray__cabala-socket" aria-hidden="true">
        {activeCabala?.symbol ?? '—'}
      </span>
      <span>
        <strong>{activeCabala?.name ?? 'SOCKET VACÍO'}</strong>
        <span>{activeCabala?.playstyle ?? 'SE ABRE TRAS JUGADA 1'}</span>
      </span>
    </div>

    <ol class="ticket-tray__legs" aria-label={`Patas elegidas: ${ticket.legCount} de 3`}>
      {#each socketNumbers as order}
        {@const leg = ticket.legs.find((candidate) => candidate.order === order)}
        <li
          class:ticket-tray__leg--empty={leg === undefined}
          class:ticket-tray__leg--active={leg?.state === 'ACTIVE'}
          class:ticket-tray__leg--hit={leg?.state === 'HIT'}
          class:ticket-tray__leg--miss={leg?.state === 'MISS'}
          class="ticket-tray__leg"
          data-leg-order={order}
        >
          <span class="ticket-tray__leg-index" aria-hidden="true">{order}</span>

          {#if leg}
            <span class="ticket-tray__leg-copy">
              <strong>{leg.matchup}</strong>
              <span>
                <b>{leg.outcomeLabel} · {leg.roleLabel}</b>
                <span aria-label={`${leg.riskLabel}, ${leg.tokens} de 6 fichas`}>{leg.riskLabel} {leg.tokens}/6</span>
              </span>
            </span>

            <strong class="ticket-tray__leg-value">+{leg.value}</strong>
            <span class="ticket-tray__leg-stamp">{stateLabel(leg)}</span>
          {:else}
            <span class="ticket-tray__leg-copy ticket-tray__leg-copy--empty">
              <strong>PATA {order}</strong>
              <span>Elegí otro cartucho</span>
            </span>
            <span class="ticket-tray__leg-stamp">LIBRE</span>
          {/if}
        </li>
      {/each}
    </ol>

    {#if ticket.state === 'EMPTY'}
      <p class="ticket-tray__guidance" role="status">
        FICHAS = FRECUENCIA · +VALOR = PREMIO
      </p>
    {/if}

    <section class:ticket-tray__pattern--active={ticket.patternName !== null} class="ticket-tray__pattern" aria-label="Patrón principal">
      <span>PATRÓN PRINCIPAL</span>
      <strong>{ticket.patternName ?? 'SIN COMPLETAR'}</strong>
      <b>x{ticket.patternMultiplier}</b>
    </section>

    <dl class="ticket-tray__totals">
      <div>
        <dt>SI PEGAN, SUMAN</dt>
        <dd>{ticket.baseValueSum}</dd>
      </div>
      <div class:ticket-tray__perfecta--ready={ticket.perfectPotentialScore !== null} class="ticket-tray__perfecta">
        <dt>TECHO PERFECTA</dt>
        <dd>{ticket.perfectPotentialScore ?? '—'}</dd>
      </div>
      <div class:ticket-tray__pace--good={ticket.paceStatus === 'ON_PACE' || ticket.paceStatus === 'TARGET_COVERED'} class:ticket-tray__pace--short={ticket.paceStatus === 'SHORT'} class="ticket-tray__pace">
        <dt>NECESITÁS {ticket.paceTarget} ESTA JUGADA</dt>
        <dd>{paceCopy(ticket)}</dd>
      </div>
    </dl>

    <footer class="ticket-tray__footer">
      <span>{ticket.roleSummary || `${ticket.legCount}/3 PATAS`}</span>
      <span>PERFECTA · x2</span>
    </footer>
  </div>
</aside>

<style>
  .ticket-tray,
  .ticket-tray__paper,
  .ticket-tray__header,
  .ticket-tray__cabala,
  .ticket-tray__legs,
  .ticket-tray__leg,
  .ticket-tray__leg-copy,
  .ticket-tray__pattern,
  .ticket-tray__totals {
    min-width: 0;
  }

  .ticket-tray__header,
  .ticket-tray__cabala,
  .ticket-tray__leg,
  .ticket-tray__pattern,
  .ticket-tray__footer {
    display: flex;
    align-items: center;
  }

  .ticket-tray__header,
  .ticket-tray__pattern,
  .ticket-tray__footer {
    justify-content: space-between;
  }

  .ticket-tray__legs {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .ticket-tray__leg {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
  }

  .ticket-tray__leg-copy,
  .ticket-tray__leg-copy > span {
    display: flex;
  }

  .ticket-tray__leg-copy {
    flex-direction: column;
  }

  .ticket-tray__leg-copy > span {
    align-items: center;
  }

  .ticket-tray__totals {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }

  .ticket-tray__totals div {
    display: grid;
  }

  .ticket-tray__totals dd {
    margin: 0;
  }
</style>
