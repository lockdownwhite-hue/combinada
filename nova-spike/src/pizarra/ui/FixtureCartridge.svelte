<script lang="ts">
  import type { PizarraFixtureView } from '../app/pizarraSession';
  import type { PizarraOutcome } from '../core';

  let {
    fixture,
    index,
    onSelect,
    disabled = false,
    reducedMotion = false,
  }: {
    fixture: PizarraFixtureView;
    index: number;
    onSelect: (fixtureId: string, outcome: PizarraOutcome) => void;
    disabled?: boolean;
    reducedMotion?: boolean;
  } = $props();

  const cartridgeNumber = (value: number): string => String(value + 1).padStart(2, '0');
</script>

<article
  class:fixture-cartridge--changed={fixture.changedByCabala}
  class:fixture-cartridge--reduced-motion={reducedMotion}
  class="fixture-cartridge"
  aria-labelledby={`fixture-${fixture.id}-title`}
  data-testid="fixture-cartridge"
  data-fixture-id={fixture.id}
>
  <header class="fixture-cartridge__matchup">
    <span class="fixture-cartridge__number" aria-hidden="true">{cartridgeNumber(index)}</span>
    <h3 id={`fixture-${fixture.id}-title`}>
      <span>{fixture.localName}</span>
      <span class="fixture-cartridge__versus" aria-label="contra">VS</span>
      <span>{fixture.visitanteName}</span>
    </h3>
  </header>

  {#if fixture.changedByCabala}
    <p class="fixture-cartridge__cabala-cue" role="status">
      CÁBALA · {fixture.changeLabel}
    </p>
  {/if}

  <div class="fixture-cartridge__markets" role="group" aria-label={`Resultados para ${fixture.localName} contra ${fixture.visitanteName}`}>
    {#each fixture.markets as market (market.outcome)}
      <button
        class:fixture-cartridge__market--selected={market.selected}
        class:fixture-cartridge__market--changed={market.cabalaChanged}
        class:fixture-cartridge__market--safe={market.risk === 'SAFE'}
        class:fixture-cartridge__market--medium={market.risk === 'MEDIUM'}
        class:fixture-cartridge__market--risky={market.risk === 'RISKY'}
        class="fixture-cartridge__market"
        type="button"
        aria-pressed={market.selected}
        aria-label={`${market.label}. ${market.riskLabel}, ${market.tokens} de 6 fichas. ${market.roleLabel}: ${market.roleVerb}. Si pega suma ${market.value}. ${market.patternCue}${market.projectedPerfectScore === null ? '' : `. Techo ${market.projectedPerfectScore}`}`}
        data-outcome={market.outcome}
        data-risk={market.risk}
        data-role={market.roleLabel}
        data-pattern-impact={market.patternImpact}
        data-testid="pizarra-outcome"
        disabled={disabled || market.disabled}
        onclick={() => onSelect(fixture.id, market.outcome)}
      >
        <span class="fixture-cartridge__market-head">
          <strong>{market.label}</strong>
          <span class="fixture-cartridge__value"><span>SI PEGA</span><strong>+{market.value}</strong></span>
        </span>

        <span class="fixture-cartridge__risk-line">
          <b>{market.roleLabel}</b>
          <span>{market.riskLabel} · {market.probabilityLabel}</span>
        </span>

        <span
          class="fixture-cartridge__token-wheel"
          role="img"
          aria-label={`${market.tokens} de 6 fichas de probabilidad`}
        >
          {#each Array.from({ length: 6 }) as _, tokenIndex}
            <span
              class:fixture-cartridge__token--lit={tokenIndex < market.tokens}
              class="fixture-cartridge__token"
              aria-hidden="true"
            ></span>
          {/each}
        </span>

        <span
          class:fixture-cartridge__pattern-cue--complete={market.patternImpact === 'COMPLETE' || market.patternImpact === 'ACTIVE'}
          class="fixture-cartridge__pattern-cue"
        >{market.patternCue}</span>

        {#if market.projectedPerfectScore !== null}
          <span class:fixture-cartridge__ceiling--on-pace={(market.paceDelta ?? -1) >= 0} class="fixture-cartridge__ceiling">
            TECHO {market.projectedPerfectScore} · {market.paceDelta !== null && market.paceDelta >= 0 ? `CUBRE +${market.paceDelta}` : `FALTA ${Math.abs(market.paceDelta ?? 0)}`}
          </span>
        {/if}

        {#if market.cabalaChanged}
          <span class="fixture-cartridge__market-cabala">CAMBIÓ</span>
        {/if}

        {#if market.selected}<span class="fixture-cartridge__lock" aria-hidden="true">FIJADA</span>{/if}
      </button>
    {/each}
  </div>
</article>

<style>
  .fixture-cartridge,
  .fixture-cartridge__matchup,
  .fixture-cartridge__matchup h3,
  .fixture-cartridge__markets,
  .fixture-cartridge__market,
  .fixture-cartridge__market-head,
  .fixture-cartridge__risk-line,
  .fixture-cartridge__token-wheel,
  .fixture-cartridge__value {
    min-width: 0;
  }

  .fixture-cartridge__matchup,
  .fixture-cartridge__matchup h3,
  .fixture-cartridge__market-head,
  .fixture-cartridge__token-wheel,
  .fixture-cartridge__value {
    display: flex;
    align-items: center;
  }

  .fixture-cartridge__matchup h3 {
    flex: 1;
    justify-content: space-between;
  }

  .fixture-cartridge__markets {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .fixture-cartridge__market {
    display: grid;
    grid-template-rows: auto auto auto minmax(18px, 1fr) auto auto;
  }

  .fixture-cartridge__market-head,
  .fixture-cartridge__risk-line,
  .fixture-cartridge__value {
    justify-content: space-between;
  }

  .fixture-cartridge__token-wheel {
    flex-wrap: nowrap;
  }
</style>
