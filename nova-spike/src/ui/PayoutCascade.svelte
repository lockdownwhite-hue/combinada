<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import {
    buildPayoutSteps,
    PayoutCascadeController,
    type PayoutCascadeInput,
    type PayoutCascadeSnapshot,
    type PayoutStep,
  } from '../app/payoutCascade';
  import { countUp } from './juice';

  export type PayoutCue = 'STEP' | 'CABALA' | 'COMPLETE_WIN';

  let { input, reducedMotion, onCue, onComplete }: {
    input: PayoutCascadeInput;
    reducedMotion: boolean;
    onCue: (cue: PayoutCue) => void;
    onComplete: () => void;
  } = $props();

  const steps = $derived(buildPayoutSteps(input));
  let snapshot = $state<PayoutCascadeSnapshot>({ revealedCount: 0, canSkip: false, complete: false });
  let displayedValues = $state<Record<number, number>>({});
  let controller: PayoutCascadeController | null = null;
  const cancelCounts: (() => void)[] = [];

  function revealStep(step: PayoutStep, index: number): void {
    if (step.value !== undefined) {
      cancelCounts[index]?.();
      cancelCounts[index] = countUp(step.value, (value) => { displayedValues[index] = value; }, reducedMotion);
    }
    onCue(step.kind === 'CABALA' ? 'CABALA' : 'STEP');
  }

  onMount(() => {
    controller = new PayoutCascadeController(steps, {
      onChange: (next) => { snapshot = next; },
      onStep: revealStep,
      onComplete: () => {
        if (input.result === 'PEGÓ') onCue('COMPLETE_WIN');
        onComplete();
      },
    }, reducedMotion);
    controller.start();
  });

  onDestroy(() => {
    controller?.stop();
    for (const cancel of cancelCounts) cancel?.();
  });
</script>

<section
  class="payout-cascade"
  aria-label="Desglose del cobro"
  aria-live="polite"
  data-testid="payout-cascade"
  data-cascade-complete={snapshot.complete}
>
  <h4>LIQUIDACIÓN</h4>
  <ol>
    {#each steps.slice(0, snapshot.revealedCount) as step, index}
      <li class:cabala-step={step.kind === 'CABALA'} class:quota-step={step.kind === 'QUOTA'} data-step={step.kind}>
        <span>{step.label}</span>
        {#if step.value !== undefined}<strong>{displayedValues[index] ?? 0}</strong>
        {:else if step.suffix !== undefined}<strong>{step.suffix}</strong>{/if}
      </li>
    {/each}
  </ol>
  {#if snapshot.canSkip && !snapshot.complete}
    <button type="button" onclick={() => controller?.skip()}>SALTAR CONTEO</button>
  {/if}
</section>
