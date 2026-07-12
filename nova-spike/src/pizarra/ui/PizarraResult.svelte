<script lang="ts">
  import type { PizarraResultView } from '../app/pizarraSession';

  let {
    result,
    totalScore,
    target,
  }: {
    result: PizarraResultView;
    totalScore: number;
    target: number;
  } = $props();
</script>

<section
  class:pizarra-result--perfecta={result.perfecta}
  class:pizarra-result--cashed={result.kind === 'CASHED_OUT'}
  class="pizarra-result"
  aria-labelledby="jugada-result-title"
  data-testid="jugada-result"
>
  <header class="pizarra-result__header">
    <div>
      <p>RESULTADO DE LA JUGADA</p>
      <h2 id="jugada-result-title">{result.title}</h2>
    </div>
    <strong class="pizarra-result__score">+{result.score}</strong>
  </header>

  <ol class="pizarra-result__legs" aria-label="Desglose de las tres patas">
    {#each result.legs as leg, index}
      <li
        class:pizarra-result__leg--hit={leg.state === 'PEGÓ'}
        class:pizarra-result__leg--miss={leg.state === 'CAYÓ'}
        class:pizarra-result__leg--unrevealed={leg.state === 'NO REVELADA'}
        class="pizarra-result__leg"
      >
        <span class="pizarra-result__leg-number" aria-hidden="true">{index + 1}</span>
        <span class="pizarra-result__leg-copy">
          <strong>{leg.matchup}</strong>
          <span>ELEGISTE {leg.selection} · {leg.roleLabel}</span>
          <span class="pizarra-result__leg-explanation">{leg.explanation}</span>
        </span>
        <strong class="pizarra-result__leg-state">{leg.state}</strong>
        <span class="pizarra-result__leg-value">+{leg.scoredValue}</span>
      </li>
    {/each}
  </ol>

  {#if result.kind === 'CASHED_OUT'}
    <div class="pizarra-result__equation pizarra-result__equation--cashout" aria-label="Cálculo del Cash Out">
      <div><span>PISO POR DOS PATAS</span><strong>{result.cashOutFloor}</strong></div>
      <span class="pizarra-result__operator" aria-hidden="true">+</span>
      <div class="pizarra-result__factor--active"><span>FUTURO VENDIDO</span><strong>+{result.cashOutPremium}</strong><b>GARANTIZADO</b></div>
      <span class="pizarra-result__operator" aria-hidden="true">=</span>
      <div class="pizarra-result__jugada-total"><span>COBRADO</span><strong>{result.score}</strong></div>
    </div>
  {:else}
    <div class="pizarra-result__equation" aria-label="Cálculo de la puntuación">
      <div>
        <span>ACIERTOS</span>
        <strong>{result.hitValueSum}</strong>
      </div>
      <span class="pizarra-result__operator" aria-hidden="true">×</span>
      <div class:pizarra-result__factor--broken={result.patternStatus === 'ROTO'} class="pizarra-result__factor">
        <span>{result.patternName ?? 'SIN PATRÓN'}</span>
        <strong>x{result.patternMultiplier}</strong>
        <b>{result.patternStatus}</b>
      </div>
      <span class="pizarra-result__operator" aria-hidden="true">×</span>
      <div class:pizarra-result__factor--active={result.perfecta} class="pizarra-result__factor">
        <span>PERFECTA</span>
        <strong>x{result.perfectaMultiplier}</strong>
        <b>{result.perfecta ? 'ACTIVA' : 'NO ACTIVADA'}</b>
      </div>
      <span class="pizarra-result__operator" aria-hidden="true">=</span>
      <div class="pizarra-result__jugada-total">
        <span>TOTAL JUGADA</span>
        <strong>{result.score}</strong>
      </div>
    </div>
  {/if}

  {#if result.triggers.length > 0}
    <ul class="pizarra-result__triggers" aria-label="Efectos de cábala activados">
      {#each result.triggers as trigger (trigger.message)}
        <li>
          <strong>{trigger.cabalaName}</strong>
          <span>{trigger.message}</span>
        </li>
      {/each}
    </ul>
  {/if}

  <div class="pizarra-result__fecha-total" role="status" aria-live="polite" aria-atomic="true">
    <span>TOTAL DE LA FECHA</span>
    <strong>{totalScore}</strong>
    <span>OBJETIVO {target}</span>
  </div>
</section>

<style>
  .pizarra-result,
  .pizarra-result__header,
  .pizarra-result__legs,
  .pizarra-result__leg,
  .pizarra-result__leg-copy,
  .pizarra-result__equation,
  .pizarra-result__factor,
  .pizarra-result__triggers,
  .pizarra-result__fecha-total {
    min-width: 0;
  }

  .pizarra-result__header,
  .pizarra-result__leg,
  .pizarra-result__equation,
  .pizarra-result__fecha-total {
    display: flex;
    align-items: center;
  }

  .pizarra-result__header {
    justify-content: space-between;
  }

  .pizarra-result__legs,
  .pizarra-result__triggers {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .pizarra-result__leg {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
  }

  .pizarra-result__leg-copy,
  .pizarra-result__factor {
    display: flex;
    flex-direction: column;
  }

  .pizarra-result__equation {
    justify-content: space-between;
  }

  .pizarra-result__fecha-total {
    justify-content: flex-end;
  }
</style>
