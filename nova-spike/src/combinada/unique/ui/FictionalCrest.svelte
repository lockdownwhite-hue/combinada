<script lang="ts">
  import type { FictionalClub } from '../content/fictionalClubs';
  let { club }: { club: FictionalClub } = $props();
</script>

<img src={club.crest256} alt={`${club.name} crest`} width="256" height="256" draggable="false" />
