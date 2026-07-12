<script lang="ts">
  import type { AudioDebugSnapshot } from '../audio/proceduralAudio';
  let { snapshot }: { snapshot: AudioDebugSnapshot } = $props();
</script>

<aside class="audio-debug" aria-label="Audio lifecycle debug" data-testid="audio-debug">
  <strong>AUDIO NODES</strong><span>SRC {snapshot.activeSources}</span><span>OSC {snapshot.activeOscillators}</span><span>LOOP {snapshot.continuousSources}</span><span>OWNER {snapshot.phaseOwner ?? 'NONE'}</span>
  {#each snapshot.nodes as node}<small>#{node.id} {node.kind} · {node.bus} · {node.ageMs}/{node.declaredDurationMs}ms</small>{/each}
</aside>
