<script lang="ts">
  import type { CombinadaView } from '../app/view';
  import { readPredictionStatus, type PublicMatchFrame } from '../app/matchPresentation';
  import ClubCrest from './ClubCrest.svelte';

  let { view, frame }: { view: CombinadaView; frame: PublicMatchFrame } = $props();
  const active = $derived(view.reels.find((reel) => !reel.revealed) ?? view.reels.at(-1));
  const eventKind = $derived(frame.template.includes('GOAL') || frame.template.includes('WINNER') || frame.template.includes('EQUALIZER') ? 'goal' : frame.template.includes('CARD') ? 'card' : frame.template.includes('VAR') ? 'var' : frame.template === 'FULL_TIME' ? 'final' : 'play');
</script>

<section class="highlight-feed" data-testid="live-broadcast" data-highlight-feed="true" data-event-kind={eventKind} data-template={frame.template} aria-label="Rapid football highlight feed">
  <div class="highlight-flash" aria-hidden="true"><i></i><b>{eventKind === 'goal' ? 'GOAL' : eventKind === 'card' ? 'CARD' : eventKind === 'var' ? 'VAR' : 'LIVE'}</b></div>
  <header class="highlight-head" aria-live="polite"><span>{frame.minute}'</span><div><b>{frame.title}</b><p>{frame.commentary}</p></div></header>
  <div class="highlight-score" aria-label={`Score ${view.fixture?.home.shortName} ${frame.homeGoals}, ${view.fixture?.away.shortName} ${frame.awayGoals}. ${frame.cards} cards.`}>
    <div><ClubCrest src={view.fixture?.home.crest} initials={view.fixture?.home.shortName ?? 'H'} name={view.fixture?.home.name ?? 'Home'} /><b>{view.fixture?.home.shortName}</b></div>
    <strong>{frame.homeGoals}<i>–</i>{frame.awayGoals}</strong>
    <div><b>{view.fixture?.away.shortName}</b><ClubCrest src={view.fixture?.away.crest} initials={view.fixture?.away.shortName ?? 'A'} name={view.fixture?.away.name ?? 'Away'} /></div>
    <span><i></i>{frame.cards} CARDS</span>
  </div>
  <ol class="highlight-ticket" aria-label="Ticket prediction status">
    {#each view.reels as reel}
      {@const pick = reel.choices.find((choice) => choice.selected)}
      {@const read = pick ? readPredictionStatus(reel.id, pick.id, frame) : null}
      {@const status = reel.revealed ? reel.hit ? 'HIT' : 'MISS' : read?.status ?? 'LIVE'}
      <li class:active={reel.id === active?.id} data-state={status.toLowerCase().replace(' ', '-')}><b>{reel.label}</b><span>{pick?.label}</span><strong>{status}</strong><small>{reel.revealed ? `Actual: ${reel.choices.find((choice) => choice.id === reel.actual)?.label}` : read?.detail}</small></li>
    {/each}
  </ol>
</section>
