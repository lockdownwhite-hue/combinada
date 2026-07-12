<script lang="ts">
  import { onDestroy } from 'svelte';
  import { ProceduralAudio, type AudioLevel } from '../audio/proceduralAudio';
  import ClubCrest from '../ui/ClubCrest.svelte';
  import { UniqueSession } from './app/session';
  import {
    STAMP_BY_ID, UNIQUE_PLAY_COST, calculateOutcomeValue, detectTicketBonus,
    type BuildLabBlueprint, type LeagueFixture,
    type StampId, type StampOffer, type StampPosition, type UniqueCommand, type UniqueRunState,
  } from './core/unique';
  import type { OutcomeId, ReelBag, ReelId } from '../core/types';
  import BoothBackdrop from './ui/BoothBackdrop.svelte';
  import './unique.css';

  const query = new URLSearchParams(window.location.search);
  const instant = query.get('clock') === 'instant';
  let seed = $state(query.get('seed')?.slice(0, 64) || `COMBINADA-${Date.now().toString(36).toUpperCase()}`);
  let session = $state<UniqueSession | null>(null);
  let game = $state<UniqueRunState | null>(null);
  let labOpen = $state(false);
  let selectedLab = $state<BuildLabBlueprint>('HOME_CONTROL');
  let selectedOffer = $state<string | null>(null);
  let selectedStampSlot = $state<StampPosition | null>(null);
  let detailsOpen = $state(false);
  let speed = $state<1 | 2 | 4>(1);
  let reducedMotion = $state(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const audio = new ProceduralAudio();
  const audioDebugWindow = window as Window & { __COMBINADA_UNIQUE_AUDIO__?: ReturnType<ProceduralAudio['debugSnapshot']> };
  if (query.get('audioDebug') === '1') Object.defineProperty(audioDebugWindow, '__COMBINADA_UNIQUE_AUDIO__', { configurable: true, get: () => audio.debugSnapshot() });
  let audioLevel = $state<AudioLevel>(audio.getLevel());
  let timer: ReturnType<typeof setTimeout> | null = null;
  let eventLine = $state('Choose a fixture.');
  const blueprints: readonly { id: BuildLabBlueprint; name: string; line: string }[] = [
    { id: 'HOME_CONTROL', name: 'Home Control', line: 'Home Ink · tight match · controlled ticket' },
    { id: 'AWAY_HEIST', name: 'Away Heist', line: 'Away Ink · Crowd fade · stolen value' },
    { id: 'CHAOS_PRESS', name: 'Chaos Press', line: 'Draw Ink · open game · loose referee' },
  ];
  const labStampPaths: Record<BuildLabBlueprint, readonly StampId[]> = {
    HOME_CONTROL: ['HOME_INK', 'TIGHT_GAME', 'CALM_REF', 'DOUBLE_PRINT'],
    AWAY_HEIST: ['AWAY_INK', 'GOAL_ECHO', 'CALM_REF', 'CROWD_FADE'],
    CHAOS_PRESS: ['DRAW_INK', 'OPEN_GAME', 'LOOSE_REF', 'DOUBLE_PRINT'],
  };
  const outcomeLabels: Record<OutcomeId, string> = { HOME: 'HOME', DRAW: 'DRAW', AWAY: 'AWAY', GOALS_0_1: '0–1', GOALS_2_3: '2–3', GOALS_4_PLUS: '4+', CARDS_0_3: '0–3', CARDS_4_5: '4–5', CARDS_6_PLUS: '6+' };
  const reelLabels: Record<ReelId, string> = { RESULT: 'RESULT', GOALS: 'GOALS', CARDS: 'CARDS' };

  const currentBonus = $derived(game ? detectTicketBonus(game.selections) : null);
  const selectedShopOffer = $derived(game?.shop?.offers.find((offer) => offer.offerId === selectedOffer) ?? null);
  const selectedShopStamp = $derived(selectedShopOffer ? STAMP_BY_ID.get(selectedShopOffer.stampId) ?? null : null);

  function dispatch(command: UniqueCommand): void {
    if (!session) return;
    const previousPhase = game?.phase;
    game = session.dispatch(command);
    for (const event of session.events()) eventLine = event.message;
    if (previousPhase !== game.phase) audio.phaseChanged();
  }
  function start(mode: 'SEASON' | 'BUILD_LAB', blueprint?: BuildLabBlueprint): void {
    session = new UniqueSession(seed.trim() || 'COMBINADA-RUN', mode, blueprint);
    game = session.state(); labOpen = false; selectedOffer = null; eventLine = mode === 'SEASON' ? 'Three fixtures are waiting.' : `${blueprint!.replaceAll('_', ' ')} loaded. Records disabled.`; audio.play('BUTTON');
  }
  function chooseFixture(id: string): void { dispatch({ type: 'CHOOSE_FIXTURE', fixtureId: id }); audio.play('BOARD_UPDATE'); }
  function select(reel: ReelId, outcome: OutcomeId): void { dispatch({ type: 'SELECT', reel, outcome }); audio.play('SELECT'); }
  function kickoff(): void { dispatch({ type: 'KICK_OFF' }); audio.play('KICKOFF'); scheduleReveal(); }
  function scheduleReveal(): void {
    if (timer) clearTimeout(timer);
    if (!game || game.phase !== 'REVEAL') return;
    const delay = instant ? 0 : Math.round((reducedMotion ? 520 : 950) / speed);
    timer = setTimeout(() => { dispatch({ type: 'REVEAL_NEXT' }); if (game?.phase === 'REVEAL') scheduleReveal(); else if (game?.phase === 'BANK_DECISION') audio.play('BANK_OFFER'); else if (game?.phase === 'SETTLED') audio.play(game.settlement?.perfect ? 'PERFECT_PARLAY' : 'FULL_TIME'); }, delay);
  }
  function bank(): void { dispatch({ type: 'BANK' }); audio.play('BANK'); }
  function hold(): void { dispatch({ type: 'LET_IT_PLAY' }); audio.play('HOLD'); scheduleReveal(); }
  function selectOffer(offer: StampOffer): void {
    selectedOffer = offer.offerId;
    selectedStampSlot = null;
    detailsOpen = false;
    dispatch({ type: 'SELECT_STAMP_OFFER', offerId: offer.offerId });
    const stamp = STAMP_BY_ID.get(offer.stampId)!;
    eventLine = `SELECT THE ${stamp.position} SLOT ON YOUR TICKET`;
    audio.play('CHARM_INSPECT');
  }
  function selectStampSlot(position: StampPosition): void {
    if (!game) return;
    if (game.phase === 'PRINT_SHOP' && selectedShopStamp) {
      if (selectedShopStamp.position !== position) {
        eventLine = `${position} SLOT CANNOT TAKE ${selectedShopStamp.name.toUpperCase()}`;
        return;
      }
      selectedStampSlot = position;
      eventLine = `${position} SLOT READY`;
      audio.play('SELECT');
      return;
    }
    const equipped = game.stamps.find((stamp) => STAMP_BY_ID.get(stamp.id)?.position === position);
    eventLine = equipped ? `${STAMP_BY_ID.get(equipped.id)!.name.toUpperCase()} · ${STAMP_BY_ID.get(equipped.id)!.sentence}` : `${position} SLOT EMPTY`;
  }
  function buyOffer(): void {
    if (!game || !selectedShopOffer || !selectedShopStamp || selectedStampSlot !== selectedShopStamp.position) return;
    const occupied = game.stamps.find((stamp) => STAMP_BY_ID.get(stamp.id)?.position === selectedShopStamp.position && stamp.id !== selectedShopStamp.id);
    dispatch({ type: 'BUY_STAMP', offerId: selectedShopOffer.offerId, ...(occupied ? { replacePosition: selectedShopStamp.position } : {}) });
    selectedOffer = null; selectedStampSlot = null; audio.play('CHARM_SOCKET');
  }
  function setAudio(level: AudioLevel): void { audio.setLevel(level); audioLevel = level; }
  function unlockAudio(): void { void audio.unlock(); }
  function crowdPercent(fixture: LeagueFixture, reel: ReelId, outcome: OutcomeId): number { return fixture.crowd.find((market) => market.reel === reel)!.shares.find((share) => share.outcome === outcome)!.percent; }
  function displayedValue(fixture: LeagueFixture, bag: ReelBag, outcome: OutcomeId): number { const row = bag.outcomes.find((item) => item.id === outcome)!; return calculateOutcomeValue(row.tokens, crowdPercent(fixture, bag.id, outcome), row.value); }
  function payoutCeiling(fixture: LeagueFixture): number { return fixture.bags.reduce((sum, bag) => Math.max(...bag.outcomes.map((item) => displayedValue(fixture, bag, item.id))) + sum, 0) * 3; }
  function difference(fixture: LeagueFixture): number { return Math.max(...fixture.bags.flatMap((bag) => bag.outcomes.map((item) => Math.abs(Math.round(item.tokens / 6 * 100) - crowdPercent(fixture, bag.id, item.id))))); }
  function tokensFor(fixture: LeagueFixture, reel: ReelId, outcome: OutcomeId | undefined): number { return fixture.bags.find((bag) => bag.id === reel)?.outcomes.find((item) => item.id === outcome)?.tokens ?? 0; }
  function bonusProgress(): { name: string; progress: number; need: string } {
    if (!game) return { name: 'NO BONUS', progress: 0, need: 'SELECT A FIXTURE' };
    const recipes = [
      { name: 'CONTROLLED WIN', entries: [['RESULT', ['HOME']], ['GOALS', ['GOALS_0_1']], ['CARDS', ['CARDS_0_3']]] as const, mult: '×1.5' },
      { name: 'AWAY HEIST', entries: [['RESULT', ['AWAY']], ['GOALS', ['GOALS_0_1', 'GOALS_2_3']], ['CARDS', ['CARDS_0_3', 'CARDS_4_5']]] as const, mult: '×2.5' },
      { name: 'CHAOS', entries: [['RESULT', ['DRAW']], ['GOALS', ['GOALS_4_PLUS']], ['CARDS', ['CARDS_6_PLUS']]] as const, mult: '×5' },
    ];
    const scored = recipes.map((recipe) => { let progress = 0; let need = ''; for (const [reel, allowed] of recipe.entries) { const value = game!.selections[reel]; if (value && (allowed as readonly string[]).includes(value)) progress += 1; else if (!value && !need) need = reel; else if (value) return { ...recipe, progress: -1, need: 'INCOMPATIBLE' }; } return { ...recipe, progress, need }; }).filter((item) => item.progress >= 0).sort((a, b) => b.progress - a.progress);
    const best = scored[0]; return best ? { name: `${best.name} ${best.mult}`, progress: best.progress, need: best.progress === 3 ? 'ACTIVE' : `NEEDS ${best.need}` } : { name: 'NO BONUS', progress: 0, need: 'TRY ANOTHER COMBINATION' };
  }
  function runSelect(): void { if (timer) clearTimeout(timer); session = null; game = null; selectedOffer = null; selectedStampSlot = null; }
  function copySeed(): void { void navigator.clipboard?.writeText(seed); }
  const ticketPlan = $derived.by(() => bonusProgress());
  onDestroy(() => { if (timer) clearTimeout(timer); audio.dispose(); delete audioDebugWindow.__COMBINADA_UNIQUE_AUDIO__; });
</script>

<svelte:head><title>COMBINADA</title></svelte:head>
<svelte:window onpointerdown={unlockAudio} onkeydown={unlockAudio} />
<main class:reduced-motion={reducedMotion} class="unique-game" data-phase={game?.phase ?? 'RUN_SELECT'}>
  <BoothBackdrop />
  {#if !game}
    <section class="unique-start" aria-labelledby="unique-title" data-testid="unique-run-select">
      <div class="stadium-sign"><h1 id="unique-title">COMBINADA</h1><p>BUILD THE TICKET. READ THE LEAGUE. BEAT THE CROWD.</p></div>
      <div class="start-console">
        <button class="primary-machine" type="button" onclick={() => start('SEASON')}><strong>NEW SEASON</strong><span>Six Matchdays · seeded league</span></button>
        <button class="secondary-machine" type="button" aria-expanded={labOpen} onclick={() => labOpen = !labOpen}><strong>BUILD LAB</strong><span>Scripted broken tickets</span></button>
        <label class="seed-plate"><span>SEED</span><input bind:value={seed} maxlength="64" /><button type="button" onclick={copySeed}>COPY</button></label>
      </div>
      {#if labOpen}<section class="lab-cartridges" aria-label="Build Lab">
        {#each blueprints as blueprint}<button type="button" class:active={selectedLab === blueprint.id} onclick={() => selectedLab = blueprint.id}><b>{blueprint.name}</b><span>{blueprint.line}</span></button>{/each}
        <button class="lab-start" type="button" onclick={() => start('BUILD_LAB', selectedLab)}>LOAD {blueprints.find((item) => item.id === selectedLab)?.name.toUpperCase()}</button>
      </section>{/if}
    </section>
  {:else}
    <header class="unique-hud">
      <div class="mini-brand">COMBINADA</div>
      <dl><div><dt>CASH</dt><dd>{game.cash}</dd></div><div><dt>TICKETS</dt><dd>{game.tickets}</dd></div><div><dt>TARGET</dt><dd>{game.target}</dd></div><div><dt>MATCHDAY</dt><dd>{game.matchday}/6</dd></div><div><dt>PLAY</dt><dd>{game.play}/3</dd></div></dl>
      <div class="system-strip"><span>#{game.seed}</span>{#each [1,2,4] as value}<button class:active={speed === value} type="button" onclick={() => speed = value as 1|2|4}>×{value}</button>{/each}<button type="button" onclick={() => setAudio(audioLevel === 'mute' ? 'low' : audioLevel === 'low' ? 'high' : 'mute')}>{audioLevel.toUpperCase()}</button><button type="button" onclick={() => reducedMotion = !reducedMotion}>MOTION {reducedMotion ? 'LOW' : 'ON'}</button></div>
    </header>

    <div class="unique-layout">
      <aside class="league-board" aria-labelledby="league-title">
        <div class="board-title"><span>LIVE TABLE</span><h2 id="league-title">THE LEAGUE</h2></div>
        <ol>{#each game.table as row}<li><span>{row.position}</span><b>{row.shortName}</b><i>{row.form.join('') || '—'}</i><strong>{row.points}</strong></li>{/each}</ol>
        <div class="headline-strip"><span>HEADLINE</span><strong>{game.headline || 'THE SEASON IS WAITING'}</strong></div>
      </aside>

      <section class="center-station" aria-live="polite">
        {#if game.phase === 'FIXTURE_CHOICE'}
          <div class="phase-heading"><span>MATCHDAY {game.matchday} · PLAY {game.play}</span><h2>CHOOSE YOUR FIXTURE</h2><p>Model and Crowd do not always agree.</p></div>
          <div class="fixture-rack" data-testid="fixture-choices">
            {#each game.fixtureOffers as fixtureId}
              {@const fixture = game.rounds[game.matchday - 1]!.fixtures.find((item) => item.id === fixtureId)!}
              <button type="button" class="fixture-cartridge" onclick={() => chooseFixture(fixture.id)}>
                <div class="club-pair"><div><ClubCrest src={fixture.home.crest128} initials={fixture.home.shortName} name={fixture.home.name}/><b>{fixture.home.name}</b><span>#{game.table.find((row) => row.clubId === fixture.home.id)?.position} · {game.table.find((row) => row.clubId === fixture.home.id)?.form.join('') || '—'}</span></div><em>VS</em><div><ClubCrest src={fixture.away.crest128} initials={fixture.away.shortName} name={fixture.away.name}/><b>{fixture.away.name}</b><span>#{game.table.find((row) => row.clubId === fixture.away.id)?.position} · {game.table.find((row) => row.clubId === fixture.away.id)?.form.join('') || '—'}</span></div></div>
                <footer><span>{difference(fixture)} PT DISAGREEMENT</span><strong>CEILING {payoutCeiling(fixture)} CASH</strong></footer>
              </button>
            {/each}
          </div>
        {:else if game.phase === 'SELECT' && game.activeFixture}
          <div class="fixture-plate"><div><ClubCrest src={game.activeFixture.home.crest256} initials={game.activeFixture.home.shortName} name={game.activeFixture.home.name}/><strong>{game.activeFixture.home.name}</strong></div><span>MODEL <i>VS</i> CROWD</span><div><ClubCrest src={game.activeFixture.away.crest256} initials={game.activeFixture.away.shortName} name={game.activeFixture.away.name}/><strong>{game.activeFixture.away.name}</strong></div></div>
          <div class="prediction-console">
            {#each game.activeFixture.bags as bag}
              <fieldset><legend>{reelLabels[bag.id]}</legend>
                {#each bag.outcomes as outcome}<button type="button" class:selected={game.selections[bag.id] === outcome.id} onclick={() => select(bag.id, outcome.id)}>
                  <strong>{outcomeLabels[outcome.id]}</strong><span class="pips" aria-label={`${outcome.tokens} of 6 Model tokens`}>{#each Array(6) as _, index}<i class:on={index < outcome.tokens}></i>{/each}</span><span>CROWD {crowdPercent(game.activeFixture!, bag.id, outcome.id)}%</span><b>{displayedValue(game.activeFixture!, bag, outcome.id)} CASH</b>{#if outcome.tokens === 1}<em>+1 TICKET ON HIT</em>{/if}
                </button>{/each}
              </fieldset>
            {/each}
          </div>
          <button class="kickoff" type="button" disabled={Object.keys(game.selections).length !== 3 || game.cash < UNIQUE_PLAY_COST} onclick={kickoff}><span>PLACE TICKET</span><strong>KICK OFF</strong><small>COST {UNIQUE_PLAY_COST} CASH</small></button>
        {:else if game.phase === 'REVEAL'}
          <div class="highlight-terminal"><span>LIVE · {game.activeFixture?.home.shortName} / {game.activeFixture?.away.shortName}</span><h2>{game.revealIndex === 0 ? 'KICK OFF' : game.revealIndex === 1 ? 'RESULT CONFIRMED' : 'GOALS CONFIRMED'}</h2><div class="scan-pitch"><i></i><b></b><em></em></div><p>{eventLine}</p></div>
        {:else if game.phase === 'BANK_DECISION' && game.activeFixture}
          {@const bankFixture = game.activeFixture}
          <div class="bank-surface"><header><span>TWO PREDICTIONS HIT</span><h2>CARDS STILL UNRESOLVED</h2></header><div class="resolved-lines"><p><b>RESULT</b><strong>{outcomeLabels[game.selections.RESULT!]} — HIT</strong></p><p><b>GOALS</b><strong>{outcomeLabels[game.selections.GOALS!]} — HIT</strong></p><p class="risk"><b>AT RISK</b><strong>{outcomeLabels[game.selections.CARDS!]}</strong><span>{tokensFor(bankFixture, 'CARDS', game.selections.CARDS)}/6 MODEL TOKENS</span></p></div><div class="bank-actions"><button type="button" onclick={bank}><span>BANK {game.bankAmount}</span><b>KEEP {game.bankAmount} CASH</b><small>{game.cash + game.bankAmount >= game.target ? 'TARGET COVERED' : `${game.target - game.cash - game.bankAmount} SHORT`}</small></button><button type="button" class="hold" onclick={hold}><span>LET IT PLAY</span><b>RISK {game.bankAmount}</b><small>HIT {currentBonus ? 'WITH ' + currentBonus.name : 'PERFECT TICKET'} · MISS {game.stamps.some((stamp) => stamp.id === 'SAFETY_STAMP') ? 'HALF BANK' : '0'}</small></button></div></div>
        {:else if game.phase === 'SETTLED' && game.settlement}
          <div class:perfect={game.settlement.perfect} class="settlement"><span>{game.settlement.perfect ? 'PERFECT TICKET' : game.settlement.payout > 0 ? 'TICKET PAID' : 'TICKET LOST'}</span><h2>{game.settlement.payout} CASH</h2><div class="result-stamps">{#each ['RESULT','GOALS','CARDS'] as reel}<p class:hit={game.settlement.hits[reel as ReelId]}><b>{reel}</b><strong>{game.settlement.hits[reel as ReelId] ? 'HIT' : 'MISS'}</strong></p>{/each}</div><div class="breakdown">{#each game.settlement.breakdown as line}<span>{line}</span>{/each}{#if game.settlement.tickets}<strong>+{game.settlement.tickets} TICKET</strong>{/if}</div><button type="button" onclick={() => dispatch({type:'CONTINUE'})}>NEXT DECISION</button></div>
        {:else if game.phase === 'MATCHDAY_DECISION'}
          <div class="close-decision"><span>TARGET READY</span><h2>CLOSE THE MATCHDAY?</h2><div><button type="button" onclick={() => dispatch({type:'CLOSE_MATCHDAY'})}><b>CLOSE MATCHDAY</b><strong>PAY {game.target}</strong><span>+{Math.max(0, 3-game.play)} UNUSED-PLAY TICKETS</span></button><button type="button" onclick={() => dispatch({type:'KEEP_PLAYING'})}><b>KEEP PLAYING</b><strong>{3-game.play} PLAYS LEFT</strong><span>TARGET COVERAGE CAN BE LOST</span></button></div></div>
        {:else if game.phase === 'HEADLINE'}
          <div class="headline-event"><span>MATCHDAY {game.matchday} COMPLETE</span><h2>{game.headline}</h2><div class="table-movers"><b>{game.table[0]?.shortName} LEADS</b><b>{game.table[game.table.length-1]?.shortName} UNDER PRESSURE</b></div><button type="button" onclick={() => dispatch({type:'CONTINUE_HEADLINE'})}>{game.matchday === 6 ? 'YOUR SEASON' : 'OPEN PRINT SHOP'}</button></div>
        {:else if game.phase === 'PRINT_SHOP' && game.shop}
          <div class="print-shop"><header><span>AFTER HOURS</span><h2>PRINT SHOP</h2><p>FIVE STAMPS · ONE TICKET</p></header><div class="stamp-bays">{#each game.shop.offers as offer}{@const stamp = STAMP_BY_ID.get(offer.stampId)!}<button type="button" class:selected={selectedOffer === offer.offerId} onclick={() => selectOffer(offer)}><i class={`stamp-prop stamp-${stamp.position.toLowerCase()}`}></i><b>{stamp.name}</b><span>{offer.price} TICKETS</span></button>{/each}</div>{#if selectedShopOffer && selectedShopStamp}<section class="stamp-inspect"><div><span>{selectedShopStamp.position} STAMP</span><h3>{selectedShopStamp.name}</h3><p>{selectedShopStamp.sentence}</p>{#if detailsOpen}<small>Level after purchase: {Math.min(3, (game.stamps.find((item) => item.id === selectedShopStamp.id)?.level ?? 0)+1)}. It changes {selectedShopStamp.position === 'SPECIAL' ? 'ticket settlement rules' : `${selectedShopStamp.position} before truth locks`}.</small>{/if}</div><button type="button" onclick={() => detailsOpen = !detailsOpen}>{detailsOpen ? 'LESS' : 'DETAILS'}</button><button type="button" disabled={game.tickets < selectedShopOffer.price || selectedStampSlot !== selectedShopStamp.position} onclick={buyOffer}>{selectedStampSlot !== selectedShopStamp.position ? `SELECT ${selectedShopStamp.position} SLOT` : game.stamps.some((item) => STAMP_BY_ID.get(item.id)?.position === selectedShopStamp.position && item.id !== selectedShopStamp.id) ? 'REPLACE & PRESS' : game.stamps.some((item) => item.id === selectedShopStamp.id) ? 'UPGRADE STAMP' : 'BUY & PRESS'}</button></section>{/if}<footer><button type="button" disabled={game.cash < 3 + game.shop.reroll*2} onclick={() => dispatch({type:'REROLL_SHOP'})}>REROLL ALL · {3+game.shop.reroll*2} CASH</button><button type="button" onclick={() => dispatch({type:'LEAVE_SHOP'})}>LEAVE SHOP</button></footer></div>
        {:else if game.phase === 'FINAL' && game.story}
          <div class:won={game.story.won} class="season-story"><span>{game.story.won ? 'SEASON SURVIVED' : 'RUN OVER'}</span><h2>YOUR SEASON</h2><ul>{#each game.story.facts as fact}<li>{fact}</li>{/each}</ul><p>SEED #{game.story.seed}</p><div><button type="button" onclick={() => {dispatch({type:'RUN_IT_BACK'}); game = session!.state();}}>RUN IT BACK</button><button type="button" onclick={runSelect}>RUN SELECT</button></div></div>
        {/if}
      </section>

      <aside class="ticket-wall" aria-labelledby="ticket-title">
        <div class="ticket-paper"><header><span>THERMAL TICKET</span><h2 id="ticket-title">THE TICKET</h2></header>
          {#if game.activeFixture}<div class="ticket-fixture"><b>{game.activeFixture.home.shortName}</b><span>VS</span><b>{game.activeFixture.away.shortName}</b></div>{/if}
          <div class="ticket-lines">{#each ['RESULT','GOALS','CARDS'] as reel}<p><span>{reel}</span><strong>{game.selections[reel as ReelId] ? outcomeLabels[game.selections[reel as ReelId]!] : '—'}</strong>{#if game.settlement}<i class:hit={game.settlement.hits[reel as ReelId]}>{game.settlement.hits[reel as ReelId] ? 'HIT' : 'MISS'}</i>{/if}</p>{/each}</div>
          <div class:active={ticketPlan.progress === 3} class="ticket-bonus"><span>TICKET BONUS</span><b>{ticketPlan.name}</b><strong>{ticketPlan.progress}/3 · {ticketPlan.need}</strong></div>
          <div class="stamp-slots">{#each ['RESULT','GOALS','CARDS','SPECIAL'] as position}{@const equipped = game.stamps.find((stamp) => STAMP_BY_ID.get(stamp.id)?.position === position)}{@const canPress = game.phase === 'PRINT_SHOP' && selectedShopStamp?.position === position}<button type="button" class:filled={equipped} class:ready={canPress} disabled={!equipped && !canPress} title={equipped ? STAMP_BY_ID.get(equipped.id)?.sentence : `${position} Stamp slot`} onclick={() => selectStampSlot(position as StampPosition)}><i></i><span>{position}</span><b>{equipped ? STAMP_BY_ID.get(equipped.id)?.name : 'EMPTY'}</b>{#if equipped}<em>LV {equipped.level}</em>{/if}</button>{/each}</div>
          {#if game.lab}{@const labPath = labStampPaths[game.lab.blueprint]}{@const installedLabStamps = labPath.filter((id) => game!.stamps.some((stamp) => stamp.id === id))}<div class="lab-strip"><span>BUILD LAB · RECORDS DISABLED</span><b>{game.lab.buildName} · {installedLabStamps.length}/4 STAMPS</b>{#each labPath as id}<i class:on={game.stamps.some((stamp) => stamp.id === id)}>{game.stamps.some((stamp) => stamp.id === id) ? 'PRESSED' : 'NEXT'} · {STAMP_BY_ID.get(id)!.name}</i>{/each}{#if installedLabStamps.length === 4}<strong>{game.matchday >= 4 ? 'BROKEN PAYOUT ONLINE' : 'BUILD COMPLETE · BREAKPOINT MATCHDAY 4'}</strong>{/if}</div>{/if}
        </div>
      </aside>
    </div>
    <footer class="event-rail"><span>{eventLine}</span><button type="button" onclick={runSelect}>RUN SELECT</button></footer>
  {/if}
</main>
