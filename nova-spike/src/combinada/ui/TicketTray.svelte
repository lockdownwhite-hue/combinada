<script lang="ts">
  import type { CombinadaView } from '../app/view';
  import { readPredictionStatus, type PublicMatchFrame } from '../app/matchPresentation';
  let { view, frame = null }: { view: CombinadaView; frame?: PublicMatchFrame | null } = $props();

  function publicStatus(line: CombinadaView['ticket'][number]): string {
    if (line.status === 'HIT' || line.status === 'MISS' || line.status === 'BANKED') return line.status;
    if (view.phase === 'SELECT' && line.selection) return 'READY';
    if (!frame || !line.selection) return line.status === 'LOCKED' ? 'LIVE' : line.status;
    return readPredictionStatus(line.reel, line.selection, frame).status;
  }
  const bankWindow = $derived.by(() => {
    const result = publicStatus(view.ticket[0]!);
    const goals = publicStatus(view.ticket[1]!);
    if (view.phase === 'BANK_DECISION') return 'BANK AVAILABLE';
    if (result === 'MISS') return 'BANK LOST — RESULT MISSED';
    if (goals === 'MISS') return 'BANK LOST — GOALS MISSED';
    if (result === 'HIT' && goals === 'HIT') return 'BANK AVAILABLE';
    if (result === 'HIT') return 'RESULT HIT · NEEDS GOALS';
    return 'NEEDS RESULT + GOALS TO HIT';
  });
</script>

<section class:printed={view.phase !== 'SELECT'} class="ticket-tray" aria-label="Printed ticket" data-testid="ticket">
  <header><span>COMBINADA</span><b>MD {view.hud.matchday} · PLAY {view.hud.play}</b></header>
  <p class="bank-window" data-state={bankWindow.includes('AVAILABLE') ? 'available' : bankWindow.includes('LOST') ? 'lost' : 'waiting'}><span>BANK WINDOW</span><strong>{bankWindow}</strong></p>
  <div class="ticket-fixture">{view.fixture?.home.shortName ?? 'HOME'} / {view.fixture?.away.shortName ?? 'AWAY'}</div>
  <ol>
    {#each view.ticket as line}
      <li data-status={publicStatus(line)}>
        <span>{line.reel}</span>
        <strong>{line.label}</strong>
        <em>{line.tokens ? `${line.tokens}/${line.totalTokens}` : '—'}</em>
        <b>{line.value ? `+${line.value * view.marketMultipliers[line.reel]}` : '—'}{#if line.value && view.marketMultipliers[line.reel] !== 1}<small>{line.value} × {view.marketMultipliers[line.reel]}</small>{/if}</b>
        {#if line.ticketBonus}<small class="ticket-bonus">+1 TICKET</small>{/if}
        <i>{publicStatus(line)}</i>
      </li>
    {/each}
  </ol>
  <dl>
    <div><dt>Play cost</dt><dd>{view.pullCost}</dd></div>
    <div><dt>Bank after two</dt><dd>{view.ticketBankPotential}</dd></div>
    <div class="ticket-perfect"><dt>Perfect Parlay</dt><dd>{view.ticketPerfectPotential}</dd></div>
    <div class:active={Boolean(view.activeParlayLine)} class="ticket-line-bonus"><dt>Parlay Line</dt><dd>{view.activeParlayLine ? `${view.activeParlayLine.name} ×${view.activeParlayLine.multiplier}` : '—'}</dd></div>
    <div><dt>Global Parlay</dt><dd>×{view.globalParlayMultiplier}</dd></div>
    <div><dt>Possible Tickets</dt><dd>+{view.possibleLongshotTickets}</dd></div>
  </dl>
  {#if view.ticket.every((line) => line.selection)}<p class:covered={view.targetImpact.covered} class="target-impact"><b>Cash after hit: {view.targetImpact.cashAfterPerfect}</b><span>{view.targetImpact.covered ? 'TARGET COVERED' : `STILL ${view.targetImpact.targetGap} SHORT`}</span></p>{/if}
  {#if view.wildArmed}<p class="ticket-warning">Lucky Coin armed · token moves before KICK OFF</p>{/if}
  {#if view.triggers.length}
    <ul class="ticket-triggers" aria-label="Charm triggers">{#each view.triggers as trigger}<li><b>{trigger.name}</b> · {trigger.message}</li>{/each}</ul>
  {/if}
</section>
