<script lang="ts">
  import type { CombinadaView } from '../app/view';
  import { readPredictionStatus, type PublicMatchFrame } from '../app/matchPresentation';
  import ClubCrest from './ClubCrest.svelte';

  let { view, frame }: { view: CombinadaView; frame: PublicMatchFrame } = $props();
  const active = $derived(view.reels.find((reel) => !reel.revealed) ?? view.reels.at(-1));
</script>

<section class="live-broadcast-stage" data-testid="live-broadcast" data-template={frame.template} data-intensity={frame.intensity} aria-label="Live football match">
  <header class="broadcast-event" aria-live="polite">
    <span>LIVE</span><strong>{frame.minute}'</strong><div><b>{frame.title}</b><p>{frame.commentary}</p></div>
  </header>
  <div class="broadcast-scorebug" aria-label={`Score ${view.fixture?.home.shortName} ${frame.homeGoals}, ${view.fixture?.away.shortName} ${frame.awayGoals}. ${frame.cards} cards.`}>
    <div><ClubCrest src={view.fixture?.home.crest} initials={view.fixture?.home.shortName ?? 'H'} name={view.fixture?.home.name ?? 'Home'} /><b>{view.fixture?.home.shortName}</b></div>
    <strong>{frame.homeGoals}<i>–</i>{frame.awayGoals}</strong>
    <div><b>{view.fixture?.away.shortName}</b><ClubCrest src={view.fixture?.away.crest} initials={view.fixture?.away.shortName ?? 'A'} name={view.fixture?.away.name ?? 'Away'} /></div>
    <span class="card-count"><i></i>{frame.cards} CARDS</span>
  </div>
  <div class="broadcast-pitch" aria-hidden="true">
    <div class="goal goal--home"></div><div class="goal goal--away"></div><i class="pitch-center"></i><i class="pitch-ball"></i><i class="pitch-referee"></i>
    {#each Array(10) as _, index}<i class:away={index > 4} class="pitch-player" style={`left:${8 + (index % 5) * 17 + (index > 4 ? 7 : 0)}%;top:${17 + (index % 5) * 14 + (index > 4 ? 7 : 0)}%`}></i>{/each}
  </div>
  <ol class="broadcast-predictions" aria-label="Prediction status">
    {#each view.reels as reel}
      {@const pick = reel.choices.find((choice) => choice.selected)}
      {@const read = pick ? readPredictionStatus(reel.id, pick.id, frame) : null}
      {@const status = reel.revealed ? reel.hit ? 'HIT' : 'MISS' : read?.status ?? 'LIVE'}
      <li data-state={status.toLowerCase().replace(' ', '-')} class:active={reel.id === active?.id}>
        <b>{reel.label}</b><span>{pick?.label}</span><strong>{status}</strong><small>{reel.revealed ? `Actual: ${reel.choices.find((choice) => choice.id === reel.actual)?.label}` : read?.detail}</small>
      </li>
    {/each}
  </ol>
  {#if view.triggers.length}
    <aside class="live-charm-chain" aria-label="Active Charm trigger queue">
      {#each view.triggers.slice(-3) as trigger, index}<div><span>{index + 1}</span><b>{trigger.name}</b><small>{trigger.message}</small></div>{/each}
    </aside>
  {/if}
</section>
