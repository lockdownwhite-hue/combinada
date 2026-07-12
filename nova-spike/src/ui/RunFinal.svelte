<script lang="ts">
  import { onMount } from 'svelte';
  import type { FinalRunViewModel } from '../app/runSession';
  import CabalaSlots from './CabalaSlots.svelte';
  import { runJuice } from './juice';
  let { final, reducedMotion }: { final: FinalRunViewModel; reducedMotion: boolean } = $props();
  let resultPanel: HTMLElement;
  onMount(() => runJuice(resultPanel, final.won ? 'coin-burst' : 'crt-flicker', reducedMotion));
</script>

<section bind:this={resultPanel} class:run-won={final.won} class:run-lost={!final.won} class="run-final" aria-labelledby="run-final-title" data-testid="run-final">
  <div class="final-atmosphere" aria-hidden="true"><i></i><i></i><i></i></div>

  <header class="final-hero">
    <div class="final-signal" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="final-title" role="status" aria-live="polite">
      <span>CIERRE DE CORRIDA</span>
      <h2 id="run-final-title">{final.title}</h2>
      <p>{final.won ? 'La máquina acepta el pago.' : `La Casa quedó ${final.shortfall} arriba.`}</p>
    </div>
    <div class="final-number">
      <span>{final.won ? 'SALDO AL CIERRE' : 'TE FALTÓ'}</span>
      <div><strong>{final.won ? final.saldoBeforeQuota : final.shortfall}</strong><small>Saldo</small></div>
    </div>
    <p class="final-stamp">{final.won ? 'CUOTA PAGADA' : 'DEUDA PENDIENTE'}</p>
  </header>

  <div class="final-ledger">
    <section class="quota-receipt" aria-labelledby="quota-result-title">
      <div class="receipt-heading">
        <div>
          <span>CUOTA DEL NIVEL</span>
          <h3 id="quota-result-title">{final.won ? 'PAGO ACEPTADO' : 'PAGO RECHAZADO'}</h3>
        </div>
        <strong>{final.won ? 'PAGÓ' : 'NO PAGÓ'}</strong>
      </div>
      <dl class="quota-comparison">
        <div><dt>SALDO FINAL</dt><dd>{final.saldoBeforeQuota}</dd></div>
        <div><dt>CUOTA EXIGIDA</dt><dd>{final.quota}</dd></div>
        <div class="quota-outcome"><dt>{final.won ? 'QUEDA LIBRE' : 'FALTANTE'}</dt><dd>{final.won ? final.remainingSaldo : final.shortfall}</dd></div>
        <div><dt>MEJOR COBRO</dt><dd>{final.bestPayout}</dd></div>
      </dl>
    </section>

    <section class="run-history" aria-labelledby="run-history-title">
      <div class="history-heading">
        <span>LA CORRIDA</span>
        <h3 id="run-history-title">TRES FECHAS. UN VEREDICTO.</h3>
      </div>
      <ol class="run-recap">
        {#each final.fechas as fecha}
          <li data-testid="fecha-recap" data-result={fecha.result}>
            <span class="fecha-number">FECHA {fecha.fecha}</span>
            <strong>{fecha.result}</strong>
            <dl>
              <div><dt>DECISIÓN</dt><dd>{fecha.cashOutDecision}</dd></div>
              <div><dt>COBRO</dt><dd>+{fecha.creditedAmount}</dd></div>
            </dl>
          </li>
        {/each}
      </ol>
    </section>

    <div class="final-cabala">
      <div class="final-build">
        <span>BUILD FINAL</span>
        <strong>{final.buildLabel}</strong>
        {#if final.synergy !== null}<em>{final.synergy.name}</em>{/if}
      </div>
      <CabalaSlots cabalas={final.activeCabalas} synergyName={final.synergy?.name ?? null} label="RITUAL FINAL" compact />
    </div>
  </div>
</section>
