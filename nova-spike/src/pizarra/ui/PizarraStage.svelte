<script lang="ts">
  import { onMount } from 'svelte';
  import type { PizarraPublicScene } from '../app/pizarraViewContracts';
  import {
    createPizarraRenderer,
    type PizarraRenderer,
  } from '../renderer/pizarraRenderer';

  let {
    scene,
    reducedMotion,
    ariaLabel,
    className = '',
  }: {
    scene: PizarraPublicScene;
    reducedMotion: boolean;
    ariaLabel: string;
    className?: string;
  } = $props();

  let host: HTMLDivElement;
  let renderer: PizarraRenderer | null = null;

  const publicScene = (source: PizarraPublicScene): PizarraPublicScene => ({
    phase: source.phase,
    sceneKey: source.sceneKey,
    activeLegIndex: source.activeLegIndex,
    outcome: source.outcome,
    legResults: [...source.legResults],
    highlight: source.highlight,
    progress: source.progress,
    reducedMotion,
  });

  onMount(() => {
    const instance = createPizarraRenderer();
    let disposed = false;
    let observer: ResizeObserver | null = null;

    renderer = instance;
    instance.setReducedMotion(reducedMotion);
    instance.render(publicScene(scene));

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(([entry]) => {
        if (entry === undefined) return;
        instance.resize(entry.contentRect.width, entry.contentRect.height);
      });
      observer.observe(host);
    }

    void instance.mount(host).then(() => {
      if (disposed) return;
      const bounds = host.getBoundingClientRect();
      instance.resize(bounds.width, bounds.height);
      instance.setReducedMotion(reducedMotion);
      instance.render(publicScene(scene));
    });

    return () => {
      disposed = true;
      observer?.disconnect();
      if (renderer === instance) renderer = null;
      instance.dispose();
    };
  });

  $effect(() => {
    renderer?.setReducedMotion(reducedMotion);
  });

  $effect(() => {
    renderer?.render(publicScene(scene));
  });
</script>

<div
  bind:this={host}
  class={['pizarra-stage', className].filter(Boolean).join(' ')}
  role="img"
  aria-label={ariaLabel}
></div>

<style>
  .pizarra-stage {
    width: 100%;
    height: 100%;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
  }
</style>
