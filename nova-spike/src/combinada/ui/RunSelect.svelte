<script lang="ts">
  import type { SafeBlueprint } from '../core/types';

  let { seed, onSeed, onCopy, onRandom, onSafe }: { seed: string; onSeed: (seed: string) => void; onCopy: () => void; onRandom: () => void; onSafe: (blueprint: SafeBlueprint) => void } = $props();
  let blueprint = $state<SafeBlueprint>('DRAW_ENGINE');
  let labOpen = $state(false);
  const blueprints: readonly { id: SafeBlueprint; name: string; path: string }[] = [
    { id: 'DRAW_ENGINE', name: 'Draw Engine', path: 'Draw tokens → copied hits → streak cash' },
    { id: 'CARD_STORM', name: 'Card Storm', path: 'High cards → Goals value → extra pulls' },
    { id: 'AWAY_SNOWBALL', name: 'Away Snowball', path: 'Miss value → Away tokens → Tickets' },
    { id: 'HOLD_FORTRESS', name: 'Hold Fortress', path: 'Low goals → protection → aggressive Hold' },
  ];
</script>

<section class="run-select" aria-labelledby="run-select-title" data-testid="run-select">
  <div class="run-select__plate">
    <h1 id="run-select-title">COMBINADA</h1>
    <p>Pick three outcomes.<br />Build the machine.<br />Survive six Matchdays.</p>
  </div>
  <label class="seed-entry">
    <span>Run seed</span>
    <input value={seed} maxlength="64" spellcheck="false" oninput={(event) => onSeed(event.currentTarget.value)} />
    <button type="button" aria-label="Copy seed" onclick={onCopy}>COPY</button>
  </label>
  <div class:lab-open={labOpen} class="run-select__modes">
    <button type="button" class="run-primary" onclick={onRandom}><strong>NEW RANDOM RUN</strong><span>Honest seeded run · six Matchdays</span></button>
    <button type="button" class="run-secondary" aria-expanded={labOpen} onclick={() => labOpen = !labOpen}><strong>BUILD LAB</strong><span>Scripted test builds · records disabled</span></button>
    {#if labOpen}
      <section class="build-lab" aria-label="Build Lab">
      <div class="blueprint-list" role="radiogroup" aria-label="Safe Run blueprint">
        {#each blueprints as option}
          <button type="button" role="radio" aria-checked={blueprint === option.id} class:active={blueprint === option.id} onclick={() => blueprint = option.id}>
            <b>{option.name}</b><span>{option.path}</span>
          </button>
        {/each}
      </div>
      <button type="button" class="safe-start" onclick={() => onSafe(blueprint)}>START {blueprints.find((option) => option.id === blueprint)?.name.toUpperCase()}</button>
      </section>
    {/if}
  </div>
</section>
