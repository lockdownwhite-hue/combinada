<script lang="ts">
  import type { AudioLevel } from '../platform/audioManager';

  const audioOptions: readonly { readonly level: AudioLevel; readonly label: string }[] = [
    { level: 'mute', label: 'MUTE' },
    { level: 'low', label: 'BAJO' },
    { level: 'high', label: 'ALTO' },
  ];

  let { audioLevel, reducedMotion, onAudioLevel, onMotion }: {
    audioLevel: AudioLevel;
    reducedMotion: boolean;
    onAudioLevel: (level: AudioLevel) => void;
    onMotion: () => void;
  } = $props();
</script>

<div class="system-controls">
  <div class="audio-level" role="group" aria-label="Volumen">
    {#each audioOptions as option}
      <button
        type="button"
        aria-label={`Audio ${option.label.toLowerCase()}`}
        aria-pressed={audioLevel === option.level}
        onclick={() => onAudioLevel(option.level)}
      >{option.label}</button>
    {/each}
  </div>
  <button
    class="motion-control"
    type="button"
    aria-label="Movimiento reducido"
    aria-pressed={reducedMotion}
    onclick={onMotion}
  >MOV. {reducedMotion ? 'REDUCIDO' : 'NORMAL'}</button>
</div>
