<script lang="ts">
  import type { CombinadaView } from '../app/view';
  import type { OutcomeId, ReelId } from '../core/types';

  let { view, focused, onFocus }: { view: CombinadaView; focused: boolean; onFocus: () => void } = $props();

  const labels: Readonly<Record<OutcomeId, string>> = {
    HOME: 'HOME', DRAW: 'DRAW', AWAY: 'AWAY',
    GOALS_0_1: '0–1', GOALS_2_3: '2–3', GOALS_4_PLUS: '4+',
    CARDS_0_3: '0–3', CARDS_4_5: '4–5', CARDS_6_PLUS: '6+',
  };
  const reelIcon: Readonly<Record<ReelId, string>> = { RESULT: 'RESULT', GOALS: 'GOALS', CARDS: 'CARDS' };
  const requirement = (ids: readonly OutcomeId[]): string => ids.map((id) => labels[id]).join(' / ');
</script>

<aside class:focused class="parlay-lines-board spatial-board" aria-labelledby="parlay-lines-title" data-testid="parlay-lines">
  <button type="button" class="board-focus" aria-label="Look at Parlay Lines" onclick={onFocus}><span>RIGHT BOARD</span><b id="parlay-lines-title">PARLAY LINES</b><i>{focused ? 'IN FOCUS' : 'D / →'}</i></button>
  <p class="board-rule">PERFECT PARLAY ONLY · Base ×3 · Global ×{view.globalParlayMultiplier} · strongest line only.</p>
  {#if view.parlayCharmLabels.length}<ul class="parlay-engine" aria-label="Parlay Charm effects">{#each view.parlayCharmLabels as label}<li>{label}</li>{/each}</ul>{/if}
  <ol class="parlay-line-list">
    {#each view.parlayLines as line}
      {@const closest = view.currentPlan?.id === line.id}
      {@const incompatible = Object.entries(line.matched).some(([reel, matched]) => Boolean(view.ticket.find((ticketLine) => ticketLine.reel === reel)?.selection) && !matched)}
      <li class:complete={line.complete} class:reachable={line.progress > 0 && !incompatible} class:closest class:impossible={incompatible} data-line={line.id} data-progress={line.progress}>
        <span class="line-symbol" aria-hidden="true">{line.icon}</span>
        <div><strong>{line.name} ×{line.multiplier}</strong><small>{line.progress} OF 3</small></div>
        <div class="line-requirements">
          {#each ['RESULT', 'GOALS', 'CARDS'] as reel}
            <span class:matched={line.matched[reel as ReelId]}><i>{reelIcon[reel as ReelId]}</i>{requirement(line.requirements[reel as ReelId])}</span>
          {/each}
        </div>
        <b class="line-multiplier">{line.complete ? 'ACTIVE' : closest && line.progress === 2 ? 'ONE PICK AWAY' : `${line.progress}/3`}</b>
      </li>
    {/each}
  </ol>
  <footer class:active={Boolean(view.activeParlayLine)}>
    <span>{view.activeParlayLine ? 'LINE ACTIVE' : view.currentPlan ? 'CLOSEST LINE' : 'NO LINE YET'}</span>
    <strong>{view.activeParlayLine?.name ?? view.currentPlan?.name ?? 'SELECT AN OUTCOME'}</strong>
    <b>{view.activeParlayLine ? `×${view.activeParlayLine.multiplier} ×${view.globalParlayMultiplier}` : `GLOBAL ×${view.globalParlayMultiplier}`}</b>
  </footer>
  {#if view.bookieHistory.length}<section class="call-history" aria-label="Permanent Bookie Calls"><strong>CALL HISTORY</strong>{#each view.bookieHistory as call}<button type="button" title={call.effect}>{call.name}{call.market ? ` · ${call.market}` : ''}</button>{/each}</section>{/if}
</aside>
