<script lang="ts">
  import { onMount } from 'svelte';
  import type { PayoutCascadeInput } from '../app/payoutCascade';
  import type { TeleSpeed } from '../app/presentationClock';
  import type { TeleViewModel } from '../app/teleSession';
  import type { FechaNumber } from '../core/types';
  import { TeleCanvasRenderer } from '../tele/canvasRenderer';
  import PayoutCascade, { type PayoutCue } from './PayoutCascade.svelte';
  import { runJuice } from './juice';

  let { view, speed, fecha, quota, reducedMotion, onSpeed, onAccept, onReject, onPayoutCue, onPayoutComplete }: {
    view: TeleViewModel;
    speed: TeleSpeed;
    fecha: FechaNumber;
    quota: number;
    reducedMotion: boolean;
    onSpeed: (speed: TeleSpeed) => void;
    onAccept: () => void;
    onReject: () => void;
    onPayoutCue: (cue: PayoutCue) => void;
    onPayoutComplete: () => void;
  } = $props();

  let canvas: HTMLCanvasElement;
  let renderer: TeleCanvasRenderer | null = null;
  let cashOutPanel = $state<HTMLElement>();
  let stage: HTMLElement;
  let previousCheckpoint = -1;
  let previousTriggerCount = 0;

  onMount(() => {
    renderer = new TeleCanvasRenderer(canvas);
    renderer.setReducedMotion(reducedMotion);
    renderer.render(view);
    return () => renderer?.dispose();
  });

  $effect(() => renderer?.render(view));
  $effect(() => renderer?.setReducedMotion(reducedMotion));
  $effect(() => {
    if (view.phase === 'OFFER' && cashOutPanel !== undefined) cashOutPanel.focus();
  });
  $effect(() => {
    const checkpoint = view.event.checkpointIndex;
    const triggerCount = view.cabalaTriggers.length;
    if (previousCheckpoint >= 0 && checkpoint !== previousCheckpoint) {
      if (view.eventType === 'GOL') runJuice(stage, 'score-punch', reducedMotion);
      else if (view.eventType === 'VAR' || view.eventType === 'FINAL') runJuice(stage, 'crt-flicker', reducedMotion);
      else runJuice(stage, 'screen-bump', reducedMotion);
    }
    if (triggerCount > previousTriggerCount) runJuice(stage, 'slot-pulse', reducedMotion);
    previousCheckpoint = checkpoint;
    previousTriggerCount = triggerCount;
  });

  function payoutInput(): PayoutCascadeInput {
    return {
      stake: view.ticket.stake!,
      combinedCuota: view.ticket.combinedCuota!,
      result: view.settlement!.result,
      creditedAmount: view.settlement!.creditedAmount,
      saldoBefore: view.settlement!.saldoBefore,
      saldoAfter: view.settlement!.saldoAfter,
      triggers: view.cabalaTriggers,
      fecha,
      quota,
    };
  }
</script>

<section class="tele" aria-labelledby="tele-title" data-testid="tele" data-event={view.eventType} data-tele-phase={view.phase}>
  <header class="tele-header">
    <div class="tele-brand"><h2 id="tele-title">LA TELE</h2><span>SEÑAL 01</span></div>
    <p class="ticket-pulse" data-threatened={view.ticketPulse.threatened > 0}>{view.ticketPulse.label}</p>
    <p class="header-event">EN FOCO · {view.event.match}</p>
    <div class="speed-controls" role="group" aria-label="Velocidad de La Tele">
      <button type="button" aria-label="Velocidad x1" aria-pressed={speed === 1} disabled={view.cashOut !== null} onclick={() => onSpeed(1)}>x1</button>
      <button type="button" aria-label="Velocidad x2" aria-pressed={speed === 2} disabled={view.cashOut !== null} onclick={() => onSpeed(2)}>x2</button>
    </div>
  </header>

  <div class="period-band">
    <div class="period-labels" aria-label={`Tramo actual: ${view.matchPhase}`}>
      {#each ['PRIMER TIEMPO', 'SEGUNDO TIEMPO', 'CIERRE'] as label}
        <span class:active-period={view.matchPhase === label}>{label}</span>
      {/each}
    </div>
    <div class="match-progress" role="progressbar" aria-label="Progreso del partido" aria-valuemin="0" aria-valuemax="90" aria-valuenow={view.minute}>
      <i style={`width: ${view.progress}%`}></i>
    </div>
  </div>

  <div class="live-match-strip" aria-label="Partidos del boleto">
    {#each view.matches as match}
      <article class:featured={match.fixtureId === view.featuredFixtureId} class:threatened={match.status === 'EN RIESGO'} class:resolved={match.status === 'PEGÓ' || match.status === 'CAYÓ'} class="live-match" data-testid="live-match">
        <span class="focus-flag">{match.fixtureId === view.featuredFixtureId ? 'EN FOCO' : 'EN VIVO'}</span>
        <div class="live-score">
          <span>{match.localShortName}</span>
          <strong>{match.localScore} — {match.visitanteScore}</strong>
          <span>{match.visitanteShortName}</span>
        </div>
        <p class="leg-reading">
          <b>{match.selectedOutcome}</b><span>·</span><strong>{match.status}</strong><span>·</span><em>{match.condition}</em>
        </p>
      </article>
    {/each}
  </div>

  <div bind:this={stage} class="crt-stage">
    <canvas bind:this={canvas} aria-hidden="true"></canvas>
    {#if view.cabalaTriggers.length > 0}
      <p class:synergy-fire={view.cabalaTriggers.at(-1)!.isSynergy} class="cabala-trigger" aria-live="polite" data-testid="cabala-trigger">{view.cabalaTriggers.at(-1)!.message}</p>
    {/if}

    {#if view.cashOut !== null}
      <div bind:this={cashOutPanel} class="cash-out" role="dialog" aria-modal="true" aria-labelledby="cashout-title" tabindex="-1" data-testid="cash-out">
        <header class="cash-header">
          <div><h3 id="cashout-title">CASH OUT</h3><p>LA MÁQUINA OFRECE · {view.cashOut.reason}</p></div>
          <strong>{view.cashOut.offerMultiple}</strong>
        </header>
        <div class="cash-comparison">
          <section class="cash-choice lock-choice" aria-labelledby="cash-now-title">
            <span class="choice-number">01</span>
            <h4 id="cash-now-title">COBRAR AHORA</h4>
            <strong class="decision-amount">{view.cashOut.amount}{' '}<em>Saldo</em></strong>
            <p>Tu Saldo queda en <b data-testid="cashout-saldo-after">{view.cashOut.saldoAfterAccepting}</b></p>
            <p class="quota-consequence">{view.cashOut.acceptQuotaMessage}</p>
            <p class="decision-cost">Cerrás el boleto. Renunciás a {view.cashOut.upsideSacrificed}.</p>
            <button class="cash-accept" type="button" onclick={onAccept}>COBRAR {view.cashOut.amount} Saldo</button>
          </section>
          <section class="cash-choice hold-choice" aria-labelledby="hold-title">
            <span class="choice-number">02</span>
            <h4 id="hold-title">AGUANTAR</h4>
            <strong class="decision-amount">{view.cashOut.potentialReturn + view.cashOut.holdCabalaBonus}{' '}<em>Saldo</em></strong>
            <p>Si pega, tu Saldo llega a <b>{view.cashOut.saldoIfWinning}</b></p>
            <p class="quota-consequence">{view.cashOut.holdQuotaMessage}</p>
            <p class="decision-cost">{view.cashOut.unresolvedLegs} {view.cashOut.unresolvedLegs === 1 ? 'pata sigue viva' : 'patas siguen vivas'}. Todo puede caer.</p>
            <button type="button" aria-label="SEGUIR" onclick={onReject}>SEGUIR POR {view.cashOut.potentialReturn + view.cashOut.holdCabalaBonus}</button>
          </section>
        </div>
        {#if view.cashOut.cabalaImpact !== null}
          <p class="cash-cabala" data-testid="cashout-cabala-impact">{view.cashOut.cabalaImpact}</p>
        {:else if view.cashOut.holdCabalaBonus > 0}
          <p class="cash-cabala">CÁBALA AL GANAR · +{view.cashOut.holdCabalaBonus} Saldo</p>
        {/if}
      </div>
    {:else if view.settlement !== null}
      <section class="settlement" aria-labelledby="settlement-title" data-testid="settlement">
        <header>
          <h3 id="settlement-title">RESULTADO DEL BOLETO</h3>
          <strong data-testid="overall-result">{view.settlement.result}</strong>
        </header>
        <div class="settlement-grid">
          <ol class="settlement-legs">
            {#each view.settlement.legs as leg}
              <li data-testid="settlement-leg">
                <div><b>{leg.fixture}</b><strong>{leg.finalScore}</strong></div>
                <p>{leg.selectedOutcome} · <strong>{leg.result}</strong> · {leg.cause}</p>
              </li>
            {/each}
          </ol>
          {#key view.settlement}
            <PayoutCascade input={payoutInput()} {reducedMotion} onCue={onPayoutCue} onComplete={onPayoutComplete} />
          {/key}
        </div>
        <dl class="settlement-totals">
          <div><dt>APUESTA</dt><dd>{view.ticket.stake} Saldo</dd></div>
          <div><dt>COBRO POSIBLE</dt><dd>{view.settlement.potentialReturn} Saldo</dd></div>
          <div><dt>ACREDITADO</dt><dd data-testid="credited-amount">{view.settlement.creditedAmount} Saldo</dd></div>
          <div class="saldo-change"><dt>SALDO</dt><dd><span data-testid="saldo-before">{view.settlement.saldoBefore}</span> → <span data-testid="saldo-after">{view.settlement.saldoAfter}</span></dd></div>
        </dl>
      </section>
    {:else}
      <section
        class:event-score-change={view.event.scoreChanged}
        class="current-event"
        aria-live="polite"
        data-testid="current-event"
        data-checkpoint={view.event.checkpointIndex}
        data-fixture={view.event.fixtureId}
      >
        <p class="broadcast-kicker">TRANSMISIÓN DEL BOLETO</p>
        <div class="event-lead"><strong>{view.event.minute}'</strong><span>{view.event.type}</span></div>
        <h3>{view.event.match}</h3>
        <p class="score-transition">
          {#if view.event.scoreChanged}<span>{view.event.previousScore}</span><i>→</i>{/if}
          <strong>{view.event.currentScore}</strong>
        </p>
        <p class="football-line">{view.event.flavor}</p>
        <p class="leg-impact"><span>IMPACTO</span>{view.event.legImpact}</p>
      </section>
    {/if}
  </div>
</section>
