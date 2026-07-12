<script lang="ts">
  import type { CombinadaView } from '../app/view';
  let { decision, onClose, onKeep }: { decision: NonNullable<CombinadaView['matchdayDecision']>; onClose: () => void; onKeep: () => void } = $props();
</script>

<section class="matchday-choice" aria-labelledby="matchday-choice-title" data-testid="matchday-decision">
  <h2 id="matchday-choice-title">TARGET READY</h2>
  <p>{decision.cashAndReserve} Cash plus Reserve covers the {decision.target} target.</p>
  <div>
    <button type="button" aria-label={`CLOSE MATCHDAY · pay ${decision.target} · gain ${decision.ticketBonus} Tickets`} onclick={onClose}><strong>CLOSE NOW</strong><span>PAY {decision.target}</span><span>RESERVE INTEREST +{decision.reserveInterest}</span><span>GAIN {decision.ticketBonus} TICKETS</span><b>KEEP {decision.cashAfterClose} CASH</b></button>
    <button type="button" onclick={onKeep}><strong>KEEP PLAYING</strong><span>{decision.playsRemaining} PLAY{decision.playsRemaining === 1 ? '' : 'S'} LEFT</span><span>{decision.remainingPullCost} CASH REQUIRED</span><span>PERFECT + TICKET REWARDS REMAIN</span><b>TARGET COVERAGE AT RISK</b></button>
  </div>
</section>
