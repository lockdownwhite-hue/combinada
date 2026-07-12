<script lang="ts">
  let { src, initials, name }: { src: string | undefined; initials: string; name: string } = $props();
  let failed = $state(false);
</script>

{#if src && !failed}<img {src} alt={`${name} crest`} onerror={() => failed = true} />{:else}<span class="fallback-crest" aria-label={`${name} fallback crest`}><b>{initials}</b><i></i></span>{/if}
