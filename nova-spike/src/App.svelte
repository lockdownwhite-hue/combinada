<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { PresentationClock, type TeleSpeed } from './app/presentationClock';
  import { createRunSession, type RunViewModel } from './app/runSession';
  import type { CabalaId } from './core/cabalas';
  import { AudioManager, type AudioLevel } from './platform/audioManager';
  import Agencia from './ui/Agencia.svelte';
  import Boleto from './ui/Boleto.svelte';
  import CabalaSlots from './ui/CabalaSlots.svelte';
  import FixtureRow from './ui/FixtureRow.svelte';
  import type { PayoutCue } from './ui/PayoutCascade.svelte';
  import RunFinal from './ui/RunFinal.svelte';
  import SystemControls from './ui/SystemControls.svelte';
  import Tele from './ui/Tele.svelte';
  import './styles/game.css';

  const query = new URLSearchParams(window.location.search);
  const run = createRunSession(query.get('seed')?.slice(0, 80) || 'spike-cartelera-01');
  const audio = new AudioManager();
  const clockMode = query.get('clock') === 'instant' ? 'instant' : 'normal';
  let view = $state(run.view());
  let clock: PresentationClock | null = null;
  let speed = $state<TeleSpeed>(1);
  let audioLevel = $state<AudioLevel>(audio.getLevel());
  let reducedMotion = $state(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let cascadeComplete = $state(true);
  let primaryAction = $state<HTMLButtonElement>();

  function syncAudio(previous: RunViewModel, next: RunViewModel): void {
    if (previous.phase !== next.phase) {
      audio.phaseChanged();
      if (next.phase === 'AGENCIA') audio.play('CABALA_OFFERED');
      if (next.phase === 'FINAL') audio.play(next.final!.won ? 'QUOTA_WIN' : 'RUN_LOSS');
    }
    if (previous.tele === null || next.tele === null) return;
    const eventChanged = previous.tele.event.checkpointIndex !== next.tele.event.checkpointIndex;
    const offerOpened = previous.tele.cashOut === null && next.tele.cashOut !== null;
    if (offerOpened) audio.play('CASH_OUT_OFFER');
    else if (eventChanged) {
      audio.play(next.tele.eventType === 'GOL' ? 'GOAL' : next.tele.eventType === 'VAR' ? 'VAR' : 'EVENT');
      const previousMatches = new Map(previous.tele.matches.map((match) => [match.fixtureId, match.status]));
      for (const match of next.tele.matches) {
        const before = previousMatches.get(match.fixtureId);
        if (match.status === before) continue;
        if (match.status === 'PEGÓ') audio.play('LEG_WON');
        if (match.status === 'CAYÓ' || match.status === 'EN RIESGO') audio.play('LEG_LOST');
      }
    }
    if (next.tele.cabalaTriggers.length > previous.tele.cabalaTriggers.length) audio.play('CABALA_TRIGGERED');
    if (previous.tele.settlement === null && next.tele.settlement !== null) {
      cascadeComplete = false;
      audio.play(next.tele.settlement.legs.some((leg) => leg.result === 'CAYÓ') ? 'LEG_LOST' : 'LEG_WON');
    }
  }

  function refresh(): void {
    const next = run.view();
    syncAudio(view, next);
    view = next;
  }

  function advanceTele(): boolean {
    const keepPlaying = run.advanceTele();
    refresh();
    return keepPlaying;
  }

  function choose(fixtureId: string, outcome: 'LOCAL' | 'EMPATE' | 'VISITANTE'): void {
    const before = view.builder?.ticket.legs.length ?? 0;
    run.toggleSelection(fixtureId, outcome);
    refresh();
    audio.play('SELECT');
    if ((view.builder?.ticket.legs.length ?? 0) > before) audio.play('STAMP');
  }

  function changeStake(delta: number): void {
    run.adjustStake(delta);
    refresh();
  }

  function printBoleto(): void {
    run.confirmBoleto();
    refresh();
    audio.play('PRINT');
  }

  function startTele(): void {
    if (!run.startTele()) return;
    refresh();
    audio.play('TELE_START');
    clock = new PresentationClock(advanceTele, clockMode);
    clock.setSpeed(speed);
    clock.start();
  }

  function setSpeed(next: TeleSpeed): void {
    speed = next;
    clock?.setSpeed(next);
  }

  async function decideCashOut(decision: 'ACCEPT' | 'REJECT'): Promise<void> {
    if (decision === 'ACCEPT') {
      audio.play('CASH_OUT_ACCEPTED');
      run.acceptCashOut();
    }
    else run.rejectCashOut();
    refresh();
    clock?.start();
    await tick();
    primaryAction?.focus();
  }

  function skipToFinal(): void {
    clock?.pause();
    run.skipToFinal();
    refresh();
  }

  function continueRun(): void {
    clock?.pause();
    clock = null;
    speed = 1;
    run.continueAfterSettlement();
    refresh();
  }

  function chooseCabala(id: CabalaId): void {
    run.chooseCabala(id);
    refresh();
    audio.play('CABALA_SELECTED');
  }

  function replay(): void {
    clock?.pause();
    clock = null;
    speed = 1;
    run.replay();
    refresh();
  }

  function unlockAudio(): void { void audio.unlock(); }
  function setAudioLevel(level: AudioLevel): void { audio.setLevel(level); audioLevel = level; }
  function toggleMotion(): void { reducedMotion = !reducedMotion; }
  function hoverOutcome(): void { audio.play('HOVER'); }
  function payoutCue(cue: PayoutCue): void {
    audio.play(cue === 'STEP' ? 'PAYOUT_STEP' : cue === 'CABALA' ? 'CABALA_TRIGGERED' : 'FULL_WIN');
  }
  function payoutComplete(): void { cascadeComplete = true; }

  onDestroy(() => {
    clock?.pause();
    audio.dispose();
  });
</script>

<svelte:head><title>Combinada — Spike 0.1</title></svelte:head>
<svelte:window onpointerdown={unlockAudio} onkeydown={unlockAudio} />

<main class:reduced-motion={reducedMotion} class="terminal" data-phase={view.phase.toLowerCase()} aria-label="Combinada, corrida de tres Fechas">
  <header class="marquee">
    <div class="brand-lockup"><h1>COMBINADA</h1><span>NIVEL 1</span></div>
    <div class="fecha-track" aria-label={view.hud.fechaLabel}>
      {#each [1, 2, 3] as fecha}
        <span class:current={fecha === view.fecha} class:cleared={fecha < view.fecha}><i>{fecha}</i><b>FECHA</b></span>
      {/each}
    </div>
    <dl class="money-hud">
      <div class="saldo"><dt>SALDO</dt><dd>{view.hud.saldo}</dd></div>
      <div><dt>CUOTA</dt><dd>{view.hud.quota}</dd></div>
      <div class:surplus={view.hud.gapLabel === 'SOBRA'} class="gap"><dt>{view.hud.gapLabel}</dt><dd>{view.hud.gap}</dd></div>
    </dl>
    <CabalaSlots cabalas={view.hud.activeCabalas} synergyName={view.hud.synergy?.name ?? null} label={view.hud.buildLabel} compact />
    <span class="seed">#{view.hud.seed}</span>
    <SystemControls {audioLevel} {reducedMotion} onAudioLevel={setAudioLevel} onMotion={toggleMotion} />
  </header>

  <section class:single-screen={view.phase === 'AGENCIA' || view.phase === 'FINAL'} class:tele-active={view.tele !== null} class="terminal-main" aria-label="Corrida actual">
    {#if view.phase === 'AGENCIA' && view.agencia !== null}
      <Agencia view={view.agencia} {reducedMotion} onChoose={chooseCabala} />
    {:else if view.phase === 'FINAL' && view.final !== null}
      <RunFinal final={view.final} {reducedMotion} />
    {:else}
      {#if view.tele !== null}
        <Tele view={view.tele} {speed} fecha={view.fecha} quota={view.hud.quota} {reducedMotion} onSpeed={setSpeed} onAccept={() => decideCashOut('ACCEPT')} onReject={() => decideCashOut('REJECT')} onPayoutCue={payoutCue} onPayoutComplete={payoutComplete} />
      {:else if view.builder !== null}
        <section class="cartelera" aria-labelledby="cartelera-title">
          <div class="cartelera-heading">
            <div><h2 id="cartelera-title">CARTELERA</h2><p>Leé la forma. Elegí el riesgo.</p></div>
            <strong>{view.builder.ticket.strategyLabel}</strong>
          </div>
          <div class="fixture-list">
            {#each view.builder.fixtures as fixture, index}<FixtureRow {fixture} fixtureNumber={index + 1} {reducedMotion} onOutcome={choose} onHover={hoverOutcome} />{/each}
          </div>
        </section>
      {/if}
      <Boleto ticket={view.tele?.ticket ?? view.builder!.ticket} fecha={view.fecha} activeCabalas={view.hud.activeCabalas} synergyName={view.hud.synergy?.name ?? null} {reducedMotion} />
    {/if}
  </section>

  <footer class="action-rail">
    <p aria-live="polite">
      {#if view.phase === 'AGENCIA'}ELEGÍ UNA CÁBALA
      {:else if view.phase === 'FINAL'}{view.final!.title}
      {:else}{view.tele?.actionMessage ?? view.builder!.actionMessage}{/if}
    </p>
    <div>
      {#if view.phase === 'TELE' && view.tele !== null}
        {#if view.tele.phase === 'SETTLED'}
          <button bind:this={primaryAction} class="print-action" type="button" disabled={!cascadeComplete} onclick={continueRun}>{cascadeComplete ? view.fecha < 3 ? 'IR A LA AGENCIA' : 'VER CUOTA FINAL' : 'LIQUIDANDO...'}</button>
        {:else if view.tele.canSkip}
          <button bind:this={primaryAction} class="secondary-action" type="button" onclick={skipToFinal}>SALTAR AL FINAL</button>
        {/if}
      {:else if view.phase === 'BUILDER' && view.builder !== null}
        {#if view.builder.isPrinted}
          <button class="print-action" type="button" onclick={startTele}>ENCENDER LA TELE</button>
        {:else}
          <div class="stake-control" aria-label="Apuesta">
            <button type="button" aria-label="Bajar apuesta" disabled={!view.builder.canDecreaseStake} onclick={() => changeStake(-5)}>−</button>
            <span data-testid="stake-value"><b>APUESTA</b> {view.builder.stake} Saldo</span>
            <button type="button" aria-label="Subir apuesta" disabled={!view.builder.canIncreaseStake} onclick={() => changeStake(5)}>+</button>
          </div>
          <button class="print-action" type="button" disabled={!view.builder.canPrint} onclick={printBoleto}>IMPRIMIR BOLETO</button>
        {/if}
      {:else if view.phase === 'FINAL'}
        <button class="print-action" type="button" onclick={replay}>OTRA CORRIDA</button>
      {/if}
    </div>
  </footer>
</main>
