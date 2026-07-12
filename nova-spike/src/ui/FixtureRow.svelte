<script lang="ts">
  import type { FixtureViewModel } from '../app/builderSession';
  import type { Outcome } from '../core/types';
  import { runJuice } from './juice';

  let { fixture, fixtureNumber, reducedMotion, onOutcome, onHover }: {
    fixture: FixtureViewModel;
    fixtureNumber: number;
    reducedMotion: boolean;
    onOutcome: (fixtureId: string, outcome: Outcome) => void;
    onHover: () => void;
  } = $props();

</script>

<section class="fixture" aria-label={fixture.matchLabel} data-testid="fixture">
  <header class="matchup">
    <span class="fixture-number" aria-hidden="true">0{fixtureNumber}</span>
    <div class="team team-local">
      <p class="team-name">{fixture.local.name}</p>
      <div class="cue-line">
        <span class="cue-label">FUERZA</span>
        <span class="strength" aria-label={fixture.local.fuerzaLabel}>
          {#each fixture.local.fuerzaSteps as active}
            <i class:active aria-hidden="true"></i>
          {/each}
        </span>
        <span class="racha" aria-label={`Racha: ${fixture.local.racha.join(', ')}`}>
          {#each fixture.local.racha as mark}<b data-mark={mark}>{mark}</b>{/each}
        </span>
      </div>
      <span class="home-cue">{fixture.local.localiaLabel}</span>
    </div>

    <span class="versus" aria-hidden="true"><b>VS</b><i></i></span>

    <div class="team team-away">
      <p class="team-name">{fixture.visitante.name}</p>
      <div class="cue-line">
        <span class="cue-label">FUERZA</span>
        <span class="strength" aria-label={fixture.visitante.fuerzaLabel}>
          {#each fixture.visitante.fuerzaSteps as active}
            <i class:active aria-hidden="true"></i>
          {/each}
        </span>
        <span class="racha" aria-label={`Racha: ${fixture.visitante.racha.join(', ')}`}>
          {#each fixture.visitante.racha as mark}<b data-mark={mark}>{mark}</b>{/each}
        </span>
      </div>
    </div>
  </header>

  <div class="markets" role="group" aria-label={`Resultados para ${fixture.matchLabel}`}>
    {#each fixture.markets as market}
      <button
        type="button"
        class:selected={market.isSelected}
        aria-pressed={market.isSelected}
        aria-label={`${fixture.matchLabel}: ${market.label}, cuota ${market.cuota}, ${market.classification}`}
        data-outcome={market.outcome}
        data-market-role={market.classification}
        disabled={fixture.isLocked}
        onpointerenter={onHover}
        onclick={(event) => {
          onOutcome(fixture.id, market.outcome);
          runJuice(event.currentTarget as HTMLElement, 'press', reducedMotion);
        }}
      >
        <span class="market-top"><b class="market-label">{market.label}</b><em class="market-classification">{market.classification}</em></span>
        <strong class="market-cuota"><span class="quota-x">x</span>{market.cuota}</strong>
        <span class="market-commit">{market.isSelected ? 'ELEGIDO' : 'AGREGAR'}</span>
        {#if market.cabalaLabel !== null}<span class="cabala-relevance">{market.cabalaLabel}</span>{/if}
      </button>
    {/each}
  </div>
</section>
