<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { AudioManager, type AudioLevel } from '../platform/audioManager';
  import SystemControls from '../ui/SystemControls.svelte';
  import { countUp, runJuice } from '../ui/juice';
  import { PIZARRA_LEG_DURATIONS_MS, PizarraPresentationClock } from './app/pizarraClock';
  import { createPizarraSession, type PizarraTicketLegView, type PizarraViewModel } from './app/pizarraSession';
  import type { CabalaId, PizarraOutcome, PresentationSpeed } from './core';
  import type { PizarraPublicScene } from './app/pizarraViewContracts';
  import CabalaDrawer from './ui/CabalaDrawer.svelte';
  import CabalaCharm from './ui/CabalaCharm.svelte';
  import FixtureCartridge from './ui/FixtureCartridge.svelte';
  import PatternBoard from './ui/PatternBoard.svelte';
  import PizarraResult from './ui/PizarraResult.svelte';
  import PizarraStage from './ui/PizarraStage.svelte';
  import TicketTray from './ui/TicketTray.svelte';
  import './styles/pizarra.css';

  const query = new URLSearchParams(window.location.search);
  const seed = query.get('seed')?.slice(0, 80) || 'pizarra-rebase-01';
  const session = createPizarraSession(seed);
  const audio = new AudioManager();
  const clockMode = query.get('clock') === 'instant' ? 'instant' : 'normal';
  let progress = $state(0);
  let view = $state<PizarraViewModel>(session.view(0));
  let stageScene = $state<PizarraPublicScene>(session.view(0).scene);
  let decisionReady = $state(false);
  let impact = $state<{
    legNumber: number;
    matchup: string;
    selection: string;
    state: 'PEGÓ' | 'CAYÓ';
    value: number;
    tokens: number;
    riskLabel: string;
    roleLabel: string;
    actualOutcomeLabel: string | null;
    momentum: string;
  } | null>(null);
  let scoreDisplay = $state(0);
  let speed = $state<PresentationSpeed>(1);
  let audioLevel = $state<AudioLevel>(audio.getLevel());
  let reducedMotion = $state(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let machine = $state<HTMLElement>();
  let cashPrimary = $state<HTMLButtonElement>();
  let cancelScoreCount: () => void = () => undefined;
  let lastRevealBeat: NonNullable<PizarraViewModel['reveal']>['beat'] | null = null;

  const clock = new PizarraPresentationClock(
    (nextProgress) => {
      progress = nextProgress;
      view = session.view(progress);
      if (impact === null) stageScene = view.scene;
      const beat = view.reveal?.beat ?? null;
      if (beat !== null && beat !== lastRevealBeat) {
        if (beat === 'PELIGRO') audio.play(view.scene.highlight === 'var-reversal' ? 'VAR' : 'EVENT');
        if (beat === 'DEFINICIÓN') audio.play('PIZARRA_PRESSURE');
        lastRevealBeat = beat;
      }
    },
    completeReveal,
    clockMode,
  );

  function refresh(animateScore = false): void {
    const previousScore = view.score;
    const next = session.view(progress);
    view = next;
    if (impact === null) stageScene = next.scene;
    if (next.score === previousScore) return;
    cancelScoreCount();
    if (!animateScore) {
      scoreDisplay = next.score;
      return;
    }
    cancelScoreCount = countUp(
      next.score - previousScore,
      (amount) => { scoreDisplay = previousScore + amount; },
      reducedMotion,
      480,
    );
  }

  function selectOutcome(fixtureId: string, outcome: PizarraOutcome): void {
    const previousPattern = view.patterns.find((pattern) => pattern.principal)?.pattern.id ?? null;
    session.toggleSelection(fixtureId, outcome);
    refresh();
    audio.play('PIZARRA_TOKEN');
    runJuice(machine, 'stamp', reducedMotion);
    const nextPattern = view.patterns.find((pattern) => pattern.principal)?.pattern.id ?? null;
    if (nextPattern !== null && nextPattern !== previousPattern) {
      audio.play('PIZARRA_PATTERN');
      audio.play('PIZARRA_MULTIPLIER');
      runJuice(machine, 'screen-bump', reducedMotion);
    }
  }

  function lockJugada(): void {
    decisionReady = false;
    session.lockJugada();
    progress = 0;
    refresh();
    if (view.phase !== 'REVEAL') return;
    audio.play('STAMP');
    startReveal();
  }

  function startReveal(): void {
    if (view.phase !== 'REVEAL') return;
    decisionReady = false;
    impact = null;
    lastRevealBeat = null;
    stageScene = view.scene;
    audio.play('PIZARRA_REVEAL');
    runJuice(machine, 'crt-flicker', reducedMotion);
    const legIndex = Math.max(0, Math.min(2, (view.reveal?.legNumber ?? 1) - 1));
    clock.start(PIZARRA_LEG_DURATIONS_MS[legIndex]);
  }

  function completeReveal(): void {
    const revealedScene = view.scene;
    const revealCopy = view.reveal;
    const resolvedOrder = view.reveal?.legNumber ?? null;
    session.resolveActiveLeg();
    progress = 1;
    refresh(true);
    if (resolvedOrder !== null) {
      const resolved = view.ticket.legs.find((leg) => leg.order === resolvedOrder);
      if (resolved && revealCopy) {
        impact = {
          legNumber: resolvedOrder,
          matchup: revealCopy.matchup,
          selection: revealCopy.selection,
          state: resolved.state === 'HIT' ? 'PEGÓ' : 'CAYÓ',
          value: resolved.state === 'HIT' ? resolved.value : 0,
          tokens: resolved.tokens,
          riskLabel: resolved.riskLabel,
          roleLabel: resolved.roleLabel,
          actualOutcomeLabel: resolved.actualOutcomeLabel,
          momentum: resolved.state === 'HIT'
            ? resolvedOrder === 1
              ? 'UNA BANCADA · FALTAN DOS'
              : resolvedOrder === 2
                ? 'DOS BANCADAS · CASH OUT DISPONIBLE'
                : 'PERFECTA COMPLETA'
            : 'PATRÓN ROTO · TODAVÍA SUMAN ACIERTOS',
        };
        stageScene = {
          ...revealedScene,
          phase: 'result',
          activeLegIndex: (resolvedOrder - 1) as 0 | 1 | 2,
          outcome: resolved.state === 'HIT' ? 'hit' : 'miss',
          legResults: view.scene.legResults,
          progress: 0.18,
        };
      }
      if (resolved?.state === 'HIT') {
        audio.play('PIZARRA_CROWD');
        audio.play('LEG_WON');
        runJuice(machine, 'score-punch', reducedMotion);
      } else if (resolved?.state === 'MISS') {
        audio.play('PIZARRA_MISS');
        runJuice(machine, 'ticket-fall', reducedMotion);
      }
    }
    if (view.phase === 'REVEAL') clock.hold(startReveal);
    else if (view.phase === 'CASHOUT') {
      decisionReady = false;
      clock.hold(() => {
        impact = null;
        stageScene = view.scene;
        decisionReady = true;
        audio.play('CASH_OUT_OFFER');
        runJuice(machine, 'decision-enter', reducedMotion);
        void tick().then(() => cashPrimary?.focus());
      });
    } else if (view.phase === 'JUGADA_RESULT') {
      clock.hold(() => {
        impact = null;
        stageScene = view.scene;
        playResultCue();
      });
    }
  }

  function playResultCue(): void {
    if (view.lastResult?.perfecta) {
      audio.play('PIZARRA_PERFECTA');
      runJuice(machine, 'payout-burst', reducedMotion);
    } else {
      audio.play('PAYOUT_STEP');
      runJuice(machine, 'score-punch', reducedMotion);
    }
  }

  function acceptCashOut(): void {
    clock.stop();
    impact = null;
    decisionReady = false;
    session.acceptCashOut();
    refresh(true);
    audio.play('CASH_OUT_ACCEPTED');
    runJuice(machine, 'ticket-rise', reducedMotion);
  }

  function chasePerfecta(): void {
    impact = null;
    decisionReady = false;
    session.chasePerfecta();
    progress = 0;
    refresh();
    audio.play('PIZARRA_MULTIPLIER');
    startReveal();
  }

  function skipReveal(): void {
    clock.stop();
    impact = null;
    decisionReady = false;
    session.skipReveal();
    progress = 1;
    refresh(true);
    if (view.phase === 'CASHOUT') {
      decisionReady = true;
      audio.play('CASH_OUT_OFFER');
      void tick().then(() => cashPrimary?.focus());
    } else if (view.phase === 'JUGADA_RESULT') playResultCue();
  }

  function continueFlow(): void {
    clock.stop();
    impact = null;
    decisionReady = false;
    session.continueAfterJugada();
    progress = 0;
    refresh();
    audio.phaseChanged();
    if (view.phase === 'CABALA') audio.play('CABALA_OFFERED');
  }

  function chooseCabala(id: CabalaId): void {
    impact = null;
    decisionReady = false;
    session.chooseCabala(id);
    progress = 0;
    refresh();
    audio.play('CABALA_SELECTED');
    audio.play('CABALA_TRIGGERED');
    runJuice(machine, 'cabala-fire', reducedMotion);
  }

  function closeFecha(): void {
    clock.stop();
    impact = null;
    decisionReady = false;
    session.continueAfterJugada();
    refresh();
    if (view.final?.reachedTarget) {
      audio.play('PIZARRA_TARGET');
      runJuice(machine, 'payout-burst', reducedMotion);
    } else audio.play('RUN_LOSS');
  }

  function restart(): void {
    clock.stop();
    impact = null;
    decisionReady = false;
    session.restart();
    progress = 0;
    speed = 1;
    scoreDisplay = 0;
    refresh();
    audio.phaseChanged();
  }

  function setSpeed(next: PresentationSpeed): void {
    speed = next;
    session.setSpeed(next);
    clock.setSpeed(next);
    refresh();
  }

  const teleLegState = (leg: PizarraTicketLegView): string => {
    if (leg.state === 'ACTIVE') return 'EN JUEGO';
    if (leg.state === 'HIT') return `BANCADA +${leg.value}`;
    if (leg.state === 'MISS') return 'CAYÓ';
    if (leg.state === 'CASHED') return 'COBRADA';
    return 'ESPERA';
  };

  const teleLegNeed = (leg: PizarraTicketLegView): string => {
    if (leg.state === 'HIT') return `SALIÓ ${leg.actualOutcomeLabel ?? leg.outcomeLabel}`;
    if (leg.state === 'MISS') return `SALIÓ ${leg.actualOutcomeLabel ?? 'OTRO'}`;
    if (leg.state === 'CASHED') return 'CERRADA';
    return `NECESITA ${leg.outcomeLabel}`;
  };

  const quotaCopy = (gap: number): string => gap === 0 ? 'OBJETIVO CUBIERTO' : `FALTAN ${gap}`;

  function unlockAudio(): void { void audio.unlock(); }
  function setAudioLevel(level: AudioLevel): void { audio.setLevel(level); audioLevel = level; }
  function toggleMotion(): void { reducedMotion = !reducedMotion; }

  const stageLabel = (): string => impact !== null
    ? `Pata ${impact.legNumber}: ${impact.matchup}. ${impact.state}.`
    : view.reveal === null
      ? `La Tele de Pizarra. Fase ${view.phase}.`
      : `Pata ${view.reveal.legNumber}: ${view.reveal.matchup}. ${view.reveal.needText}. ${view.reveal.eventTitle}. ${view.reveal.momentumLabel}.`;

  onDestroy(() => {
    clock.stop();
    cancelScoreCount();
    audio.dispose();
  });
</script>

<svelte:head><title>Combinada — La Pizarra</title></svelte:head>
<svelte:window onpointerdown={unlockAudio} onkeydown={unlockAudio} />

<main
  bind:this={machine}
  class:reduced-motion={reducedMotion}
  class="pizarra-machine"
  data-phase={view.phase.toLowerCase()}
  aria-label="Combinada — La Pizarra, Fecha de tres Jugadas"
>
  <div class="machine-bezel">
    <header class="machine-crown">
      <div class="pizarra-brand">
        <h1>COMBINADA</h1>
        <strong>LA PIZARRA</strong>
      </div>

      <div class="jugada-track" aria-label={`Jugada ${view.jugada} de 3`}>
        {#each [1, 2, 3] as number}
          <span class:current={number === view.jugada} class:cleared={number < view.jugada}>
            <b>{number}</b><span>JUGADA</span>
          </span>
        {/each}
      </div>

      <dl class="score-drum">
        <div><dt>PUNTOS</dt><dd data-testid="fecha-score">{scoreDisplay}</dd></div>
        <div><dt>OBJETIVO</dt><dd>{view.target}</dd></div>
        <div class:target-reached={view.gap === 0}><dt>{view.gap === 0 ? 'SUPERADO' : 'FALTAN'}</dt><dd>{view.gap}</dd></div>
      </dl>

      <div class:loaded={view.activeCabala !== null} class="crown-socket" aria-label={view.activeCabala?.name ?? 'Socket de cábala vacío'}>
        {#if view.activeCabala}
          <CabalaCharm cabala={view.activeCabala} size={64} />
          <strong>{view.activeCabala.name}</strong>
        {:else}
          <i aria-hidden="true"></i><strong>SOCKET VACÍO</strong>
        {/if}
      </div>

      <div class="machine-utility">
        <a href={`?mode=classic&seed=${encodeURIComponent(seed)}`}>MODO CLÁSICO</a>
        <SystemControls {audioLevel} {reducedMotion} onAudioLevel={setAudioLevel} onMotion={toggleMotion} />
      </div>
    </header>

    <section class="machine-deck" aria-label="Mesa de La Pizarra">
      <section class="cartridge-bank" aria-labelledby="cartelera-pizarra-title">
        <header class="cartridge-bank__header">
          <div><h2 id="cartelera-pizarra-title">CARTELERA</h2><p>ANCLA estabiliza · NEXO conecta · BOMBA explota</p></div>
          <strong>{view.ticket.legCount}/3</strong>
        </header>
        <div class="cartridge-stack">
          {#each view.fixtures as fixture, index (fixture.id)}
            <FixtureCartridge
              {fixture}
              {index}
              disabled={view.phase !== 'BUILD'}
              {reducedMotion}
              onSelect={selectOutcome}
            />
          {/each}
        </div>
      </section>

      <section class="machine-center" aria-label="Boleto y La Tele">
        <section class="reveal-chamber" data-testid="reveal-chamber" data-event={stageScene.highlight}>
          <PizarraStage scene={stageScene} {reducedMotion} ariaLabel={stageLabel()} />
          <div class="crt-glass" aria-hidden="true"></div>

          {#if view.phase === 'REVEAL' || view.phase === 'CASHOUT' || impact}
            <ol class="tele-leg-strip" aria-label="Estado en vivo de las tres patas" data-testid="tele-leg-strip">
              {#each view.ticket.legs as leg (leg.fixtureId)}
                <li
                  class:tele-leg-strip__leg--active={leg.state === 'ACTIVE' || impact?.legNumber === leg.order}
                  class:tele-leg-strip__leg--hit={leg.state === 'HIT'}
                  class:tele-leg-strip__leg--miss={leg.state === 'MISS'}
                  class="tele-leg-strip__leg"
                >
                  <span>PATA {leg.order}</span>
                  <strong>{leg.matchup}</strong>
                  <b>{teleLegNeed(leg)}</b>
                  <em>{teleLegState(leg)}</em>
                </li>
              {/each}
            </ol>
          {/if}

          {#if impact}
            <div class:leg-impact--hit={impact.state === 'PEGÓ'} class="broadcast-bug leg-impact" aria-live="assertive">
              <span>FOCO · PATA {impact.legNumber}/3</span>
              <strong>{impact.state}</strong>
              <b>{impact.matchup} · {impact.selection} · {impact.roleLabel}</b>
              <p>{impact.riskLabel} {impact.tokens}/6 · SALIÓ {impact.actualOutcomeLabel ?? '—'}</p>
              <em>{impact.state === 'PEGÓ' ? `VALOR BANCADO +${impact.value}` : `HABÍA ${6 - impact.tokens} FICHAS EN CONTRA`}</em>
              <div class="broadcast-momentum">{impact.momentum}</div>
            </div>
          {:else if view.phase === 'REVEAL' && view.reveal}
            <div class="broadcast-bug broadcast-bug--live" aria-live="polite" data-beat={view.reveal.beat} data-testid="tele-event">
              <span>FOCO · PATA {view.reveal.legNumber}/3</span>
              <strong>{view.reveal.eventTitle}</strong>
              <b>{view.reveal.matchup} · {view.reveal.needText}</b>
              <p>{view.reveal.eventLine}</p>
              <em>{view.reveal.roleLabel} · {view.reveal.riskLabel} {view.reveal.tokens}/6 · VALE +{view.reveal.value}</em>
              <div class="broadcast-momentum">{view.reveal.momentumLabel}</div>
              <div class="tele-pressure" aria-label={`Tensión: ${view.reveal.beat}`}>
                {#each ['ENCUADRE', 'ATAQUE', 'PELIGRO', 'DEFINICIÓN'] as beat, index}
                  <span class:active={index <= view.reveal.beatIndex}>{beat}</span>
                {/each}
              </div>
            </div>
          {:else if view.phase === 'BUILD'}
            <div class="broadcast-idle">
              <span>LA TELE</span>
              <strong>{view.jugada === 1 ? 'ARMÁ LA COMBINACIÓN' : 'LA CÁBALA YA TOCÓ LA MÁQUINA'}</strong>
              <p>Las patas se revelan una por una.</p>
            </div>
          {:else if view.phase === 'JUGADA_RESULT' && view.lastResult}
            <PizarraResult result={view.lastResult} totalScore={view.score} target={view.target} />
          {/if}
        </section>

        <TicketTray ticket={view.ticket} jugada={view.jugada} activeCabala={view.activeCabala} />
      </section>

      <section class="machine-right" aria-label="Patrones y cábala">
        <PatternBoard
          patterns={view.patterns}
          triggerMessage={view.cabalaTrigger?.message ?? null}
        />

        <aside class:loaded={view.activeCabala !== null} class="cabala-socket" aria-label="Socket de cábala">
          <div class="socket-well">
            {#if view.activeCabala}
              <CabalaCharm cabala={view.activeCabala} size={170} />
            {:else}<span aria-hidden="true">◇</span>{/if}
          </div>
          <div>
            <span>CÁBALA ACTIVA</span>
            <strong>{view.activeCabala?.name ?? 'VACÍO'}</strong>
            <p>{view.activeCabala ? `${view.activeCabala.family} · ${view.activeCabala.playstyle}` : 'Se abre después de la Jugada 1.'}</p>
          </div>
        </aside>
      </section>
    </section>

    <footer class="machine-rail">
      <p aria-live="polite">{impact ? `PATA ${impact.legNumber} ${impact.state}` : view.actionMessage}</p>

      <div class="speed-bank" role="group" aria-label="Velocidad de revelación">
        {#each [1, 2, 4] as option}
          <button type="button" aria-label={`Velocidad x${option}`} aria-pressed={speed === option} onclick={() => setSpeed(option as PresentationSpeed)}>x{option}</button>
        {/each}
      </div>

      <div class="rail-actions">
        {#if view.phase === 'BUILD'}
          <button class="machine-primary" type="button" disabled={!view.canLock} onclick={lockJugada}>BLOQUEAR JUGADA</button>
        {:else if view.phase === 'REVEAL' && view.canSkipReveal && impact === null}
          <button class="machine-secondary" type="button" onclick={skipReveal}>SALTAR REVELACIÓN</button>
        {:else if view.phase === 'JUGADA_RESULT' && impact === null}
          {#if view.jugada === 3}
            <button class="machine-primary" type="button" onclick={closeFecha}>CERRAR FECHA</button>
          {:else}
            <button class="machine-primary" type="button" onclick={continueFlow}>{view.jugada === 1 ? 'ABRIR CAJÓN' : 'ARMAR JUGADA 3'}</button>
          {/if}
        {/if}
      </div>
    </footer>
  </div>

  {#if view.phase === 'CABALA'}
    <CabalaDrawer offers={view.cabalaOffers} onChoose={chooseCabala} {reducedMotion} />
  {/if}

  {#if view.phase === 'CASHOUT' && view.cashOut && decisionReady}
    <dialog
      open
      class="perfecta-decision"
      aria-modal="true"
      aria-labelledby="perfecta-decision-title"
      data-testid="pizarra-cashout"
      data-offer={view.cashOut.bankedNow}
      data-miss={view.cashOut.missScore}
      data-full={view.cashOut.chasePotentialScore}
      data-premium={view.cashOut.futureValueSold}
      data-upside={view.cashOut.upsideOverOffer}
    >
      <header>
        <span>DOS BANCADAS · FALTA UNA</span>
        <h2 id="perfecta-decision-title">Cerrá con premio o aguantá</h2>
        <p>{view.cashOut.lastLegMatchup} · NECESITA {view.cashOut.lastLegSelection} · {view.cashOut.lastLegRiskLabel} {view.cashOut.lastLegTokens}/6</p>
        {#if view.cashOut.protectionLabel}<b>{view.cashOut.protectionLabel}</b>{/if}
      </header>
      <div class="decision-balance" aria-label="Costo de la decisión">
        <span>COBRAR COMPRA <strong>+{view.cashOut.futureValueSold}</strong> DE SEGURIDAD</span>
        <i aria-hidden="true"></i>
        <span>AGUANTAR BUSCA <strong>+{view.cashOut.upsideOverOffer}</strong> MÁS</span>
      </div>
      <div class="decision-slabs">
        <section aria-labelledby="bank-title">
          <span>CIERRE</span>
          <h3 id="bank-title">COBRAR Y CERRAR</h3>
          <strong>{view.cashOut.bankedNow}</strong>
          <p>Piso si aguantás y falla: {view.cashOut.missScore}. Cobrar agrega +{view.cashOut.futureValueSold} garantizados.</p>
          <b>FECHA {view.cashOut.cashOutScoreAfter} · {quotaCopy(view.cashOut.cashOutGapAfter)}</b>
          <button bind:this={cashPrimary} class="cash-lever" type="button" onclick={acceptCashOut}>COBRAR {view.cashOut.bankedNow}</button>
        </section>
        <section aria-labelledby="chase-title">
          <span>ÚLTIMA PATA</span>
          <h3 id="chase-title">AGUANTAR</h3>
          <strong>{view.cashOut.chasePotentialScore}</strong>
          <p>Si falla: +{view.cashOut.missScore}. Si pega: {view.cashOut.activePatternName ?? 'SIN PATRÓN'} x{view.cashOut.activePatternMultiplier} · PERFECTA x2.</p>
          <b>FECHA {view.cashOut.chaseScoreAfter} · {quotaCopy(view.cashOut.chaseGapAfter)}</b>
          <button class="chase-lever" type="button" onclick={chasePerfecta}>AGUANTAR POR {view.cashOut.chasePotentialScore}</button>
        </section>
      </div>
    </dialog>
  {/if}

  {#if view.phase === 'FECHA_RESULT' && view.final}
    <section class:unlocked={view.final.reachedTarget} class="fecha-vault" aria-labelledby="fecha-final-title" data-testid="pizarra-final">
      <div class="vault-lock" aria-hidden="true"><span></span><i></i></div>
      <div class="fecha-vault__verdict">
        <span>FECHA COMPLETA</span>
        <h2 id="fecha-final-title">{view.final.title}</h2>
        <strong>{view.final.score}</strong>
        <p>OBJETIVO {view.final.target} · {view.final.reachedTarget ? `SOBRAN ${view.final.gap}` : `FALTAN ${view.final.gap}`}</p>
      </div>
      <ol aria-label="Tres Jugadas de la Fecha">
        {#each view.final.history as entry}
          <li data-testid="jugada-history"><span>JUGADA {entry.number}</span><strong>{entry.result}</strong><b>+{entry.score}</b><em>{entry.patternName ?? 'SIN PATRÓN'}</em></li>
        {/each}
      </ol>
      <div class="vault-cabala">
        {#if view.final.activeCabala}
          <CabalaCharm cabala={view.final.activeCabala} size={128} />
          <div><span>CÁBALA DE LA FECHA</span><strong>{view.final.activeCabala.name}</strong><p>{view.final.activeCabala.playstyle}</p></div>
        {/if}
        <button class="machine-primary vault-restart" type="button" onclick={restart}>OTRA PIZARRA</button>
      </div>
    </section>
  {/if}
</main>
