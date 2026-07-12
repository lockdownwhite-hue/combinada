<script lang="ts">
  const copy = {
    1: 'MORE TOKENS = MORE LIKELY',
    2: 'FEWER TOKENS = MORE CASH + POSSIBLE TICKET',
    3: 'PARLAY LINES BOOST A PERFECT PARLAY',
    4: 'BANK SAVES TWO HITS — LET IT PLAY RISKS THEM',
    5: 'CHARMS CHANGE FUTURE PLAYS',
  } as const;
  let { id, onDismiss, onDisable }: { id: keyof typeof copy; onDismiss: () => void; onDisable: () => void } = $props();
</script>

<aside class="context-help" role="note" data-testid="context-help">
  <strong>{copy[id]}</strong>
  <button type="button" onclick={onDismiss}>GOT IT</button>
  <button type="button" onclick={onDisable}>TURN TIPS OFF</button>
</aside>
