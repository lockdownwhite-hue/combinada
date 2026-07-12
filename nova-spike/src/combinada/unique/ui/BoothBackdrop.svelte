<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { UniqueBooth } from '../renderer/UniqueBooth';
  let host: HTMLDivElement;
  let booth: UniqueBooth | null = null;
  onMount(() => booth = new UniqueBooth(host));
  onDestroy(() => booth?.dispose());
</script>
<div class="unique-booth" bind:this={host} data-testid="unique-booth"></div>
