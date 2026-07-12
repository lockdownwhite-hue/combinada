<script lang="ts">
  import type { PatternProgress } from '../core';

  let {
    patterns,
    triggerMessage,
  }: {
    patterns: readonly PatternProgress[];
    triggerMessage: string | null;
  } = $props();

  const statusFor = (progress: PatternProgress): string => {
    if (progress.principal) return 'ACTIVO';
    if (progress.complete) return 'COMPLETO';
    if (!progress.possible) return `CERRADO · ${progress.needText}`;
    return progress.needText;
  };

  const activePattern = (): PatternProgress | null => patterns.find((progress) => progress.principal) ?? null;
</script>

<section class="pattern-board" aria-labelledby="pattern-board-title" data-testid="pattern-board">
  <header class="pattern-board__header">
    <div>
      <p class="pattern-board__machine-label">LA PIZARRA</p>
      <h2 id="pattern-board-title">Patrones de la jugada</h2>
    </div>

    <strong class="pattern-board__counter">{patterns.filter((progress) => progress.complete).length}/5</strong>
  </header>

  <ol class="pattern-board__rows" aria-label="Patrones disponibles">
    {#each patterns as progress (progress.pattern.id)}
      <li
        class:pattern-board__row--active={progress.principal}
        class:pattern-board__row--progress={progress.current > 0 && !progress.principal}
        class:pattern-board__row--closed={!progress.possible && !progress.complete}
        class="pattern-board__row"
        data-pattern-id={progress.pattern.id}
        data-testid={progress.principal ? 'active-pattern' : undefined}
      >
        <span class="pattern-board__symbol" aria-hidden="true">{progress.pattern.symbol}</span>

        <span class="pattern-board__identity">
          <strong>{progress.pattern.name}</strong>
          <span>{progress.current > 0 ? statusFor(progress) : progress.pattern.requirementText}</span>
        </span>

        <span
          class="pattern-board__lamps"
          role="img"
          aria-label={`${progress.current} de ${progress.required} requisitos completos`}
        >
          {#each Array.from({ length: progress.required }) as _, lampIndex}
            <span
              class:pattern-board__lamp--lit={lampIndex < progress.current}
              class="pattern-board__lamp"
              aria-hidden="true"
            ></span>
          {/each}
        </span>

        <strong class="pattern-board__multiplier">x{progress.effectiveMultiplier}</strong>
      </li>
    {/each}
  </ol>

  <div class="pattern-board__trigger" role="status" aria-live="polite" aria-atomic="true">
    {triggerMessage ?? (activePattern()
      ? `${activePattern()!.pattern.name} ENCENDIDO · x${activePattern()!.effectiveMultiplier}`
      : 'Completá una línea para encender su multiplicador.')}
  </div>
</section>

<style>
  .pattern-board,
  .pattern-board__header,
  .pattern-board__row,
  .pattern-board__identity,
  .pattern-board__lamps {
    min-width: 0;
  }

  .pattern-board__rows {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .pattern-board__row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto auto;
    align-items: center;
  }

  .pattern-board__identity {
    display: flex;
    flex-direction: column;
  }

  .pattern-board__lamps {
    display: flex;
    align-items: center;
  }
</style>
