<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import type { CombinadaView } from '../app/view';
  import type { RunEvent } from '../core/run';
  import type { PublicMatchFrame } from '../app/matchPresentation';
  import { CabinetScene } from '../renderer/CabinetScene';
  import type { CameraAnchor, HotspotIntent } from '../renderer/spatial';

  let { view, events, reducedMotion, frame, anchor, onKickoff, onHotspot, onHover }: { view: CombinadaView; events: readonly RunEvent[]; reducedMotion: boolean; frame: PublicMatchFrame | null; anchor: CameraAnchor; onKickoff: () => void; onHotspot: (intent: HotspotIntent) => void; onHover: (intent: HotspotIntent | null) => void } = $props();
  let host: HTMLDivElement;
  let scene: CabinetScene | null = null;
  let hoverLabel = $state<string | null>(null);

  onMount(() => {
    scene = new CabinetScene(host, onKickoff, onHotspot, (intent, label) => { hoverLabel = label; onHover(intent); });
    scene.update(view, events, reducedMotion, frame, anchor);
  });

  $effect(() => { scene?.update(view, events, reducedMotion, frame, anchor); });
  onDestroy(() => scene?.dispose());
</script>

<div bind:this={host} class="cabinet-viewport" data-testid="three-cabinet"></div>
{#if hoverLabel}<div class="physical-hover-label" role="status">{hoverLabel}</div>{/if}
