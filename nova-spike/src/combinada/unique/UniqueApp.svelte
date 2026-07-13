<script lang="ts">
  import { onDestroy } from 'svelte';
  import { ProceduralAudio, type AudioLevel } from '../audio/proceduralAudio';
  import RollingNumber from '../ui/RollingNumber.svelte';
  import { UniqueSession } from './app/session';
  import {
    STAMP_BY_ID, UNIQUE_PLAY_COST, calculateOutcomeValue, previewFixtureChoice,
    previewStampChange,
    type BuildLabBlueprint, type LeagueFixture, type StampId, type StampOffer,
    type StampPosition, type UniqueCommand, type UniqueRunState, type UniqueSettlement,
  } from './core/unique';
  import { fixtureBonusProgress } from './core/fixtureBonuses';
  import { contextualPerfectPayout, visibleChanceChanges } from './core/presentation';
  import { stampRuleAtLevel } from './core/stampEngine';
  import { UNIQUE_OUTCOME_LABELS } from './core/marketBands';
  import type { OutcomeId, ReelBag, ReelId } from '../core/types';
  import BoothBackdrop from './ui/BoothBackdrop.svelte';
  import FictionalCrest from './ui/FictionalCrest.svelte';
  import './unique.css';
  import './fun-engine.css';

  const query = new URLSearchParams(window.location.search);
  const instant = query.get('clock') === 'instant';
  let seed = $state(query.get('seed')?.slice(0, 64) || `COMBINADA-${Date.now().toString(36).toUpperCase()}`);
  let session = $state<UniqueSession | null>(null);
  let game = $state<UniqueRunState | null>(null);
  let labOpen = $state(false);
  let selectedLab = $state<BuildLabBlueprint>('HOME_CONTROL');
  let selectedOffer = $state<string | null>(null);
  let replacementOffer = $state<string | null>(null);
  let pressedPosition = $state<StampPosition | null>(null);
  let detailsOpen = $state(false);
  let helpOpen = $state(false);
  let speed = $state<1 | 2 | 4>(1);
  let reducedMotion = $state(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const audio = new ProceduralAudio();
  const audioDebugWindow = window as Window & { __COMBINADA_UNIQUE_AUDIO__?: ReturnType<ProceduralAudio['debugSnapshot']> };
  if (query.get('audioDebug') === '1') Object.defineProperty(audioDebugWindow, '__COMBINADA_UNIQUE_AUDIO__', { configurable: true, get: () => audio.debugSnapshot() });
  let audioLevel = $state<AudioLevel>(audio.getLevel());
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pressTimer: ReturnType<typeof setTimeout> | null = null;
  let cascadeTimer: ReturnType<typeof setTimeout> | null = null;
  let cascadeVisible = $state(99);
  let triggerLine = $state('');
  let eventLine = $state('Choose a fixture.');

  const blueprints: readonly { id: BuildLabBlueprint; name: string; line: string }[] = [
    { id: 'HOME_CONTROL', name: 'HOME CONTROL', line: 'Back stable Home, low-score fixtures.' },
    { id: 'DRAW_POT', name: 'DRAW POT', line: 'Miss once, store Cash, then collect.' },
    { id: 'AWAY_VALUE', name: 'AWAY VALUE', line: 'Reject the Public and build an Away payout.' },
    { id: 'MULTIPLIER_CHAOS', name: 'MULTIPLIER CHAOS', line: 'Chain high score, cards and multipliers.' },
  ];
  const labStampPaths: Record<BuildLabBlueprint, readonly StampId[]> = {
    HOME_CONTROL: ['HOME_INK', 'TIGHT_GAME', 'CALM_REF', 'DOUBLE_PRINT'],
    DRAW_POT: ['DRAW_INK', 'OPEN_GAME', 'LOOSE_REF', 'DOUBLE_PRINT'],
    AWAY_VALUE: ['AWAY_INK', 'GOAL_ECHO', 'CALM_REF', 'CROWD_FADE'],
    MULTIPLIER_CHAOS: ['DRAW_INK', 'OPEN_GAME', 'GOLDEN_WHISTLE', 'FAN_FAVORITE'],
  };
  const reelLabels: Record<ReelId, string> = { RESULT: 'RESULT', GOALS: 'GOALS', CARDS: 'TOTAL CARDS' };
  const revealOrder: readonly ReelId[] = ['RESULT', 'GOALS', 'CARDS'];

  const ticketPlan = $derived(game?.activeFixture ? fixtureBonusProgress(game.activeFixture.fixtureBonus, game.selections) : null);
  const buildLines = $derived(game ? game.stamps.map((stamp) => {
    if (stamp.id === 'DRAW_INK') return `DRAW POT ${game!.stampRuntime.stores.drawPotCash} CASH`;
    if (stamp.id === 'AWAY_INK' && game!.stampRuntime.stores.awayStreakCash) return `AWAY STREAK ${game!.stampRuntime.stores.awayStreakCash} CASH`;
    if (stamp.id === 'FAN_FAVORITE') return `ACCUMULATOR ×${(1 + game!.stampRuntime.accumulatorStreak * (stamp.level >= 2 ? .5 : .25)).toFixed(2)}`;
    return stampRuleAtLevel(stamp.id, stamp.level as 1|2|3).toUpperCase();
  }).concat(game.stampRuntime.charges.freePlay ? ['FREE PLAY READY'] : [], game.stampRuntime.charges.holdProtection ? ['NEXT HOLD PROTECTED'] : []) : []);
  const selectedShopOffer = $derived(game?.shop?.offers.find((offer) => offer.offerId === selectedOffer) ?? null);
  const selectedShopStamp = $derived(selectedShopOffer ? STAMP_BY_ID.get(selectedShopOffer.stampId) ?? null : null);
  const selectedStampPreview = $derived(game && selectedShopStamp ? previewStampChange(game, selectedShopStamp.id) : null);
  const replacementStamp = $derived(game && replacementOffer ? game.shop?.offers.find((offer) => offer.offerId === replacementOffer) ?? null : null);
  const replacementDefinition = $derived(replacementStamp ? STAMP_BY_ID.get(replacementStamp.stampId) ?? null : null);
  const replacementCurrent = $derived(game && replacementDefinition ? game.stamps.find((stamp) => STAMP_BY_ID.get(stamp.id)?.position === replacementDefinition.position && stamp.id !== replacementDefinition.id) ?? null : null);

  function dispatch(command: UniqueCommand): void {
    if (!session) return;
    const previousPhase = game?.phase;
    game = session.dispatch(command);
    for (const event of session.events()) eventLine = event.message;
    if (previousPhase !== 'SETTLED' && game.phase === 'SETTLED') beginCascade();
    if (previousPhase !== game.phase) audio.phaseChanged();
  }

  function cascadeBeat(line: string): void {
    eventLine = line;
    const stamp = game?.stamps.find((entry) => line.startsWith(`${STAMP_BY_ID.get(entry.id)?.name.toUpperCase()}:`));
    if (stamp) {
      triggerLine = line;
      animateStamp(STAMP_BY_ID.get(stamp.id)!.position);
      audio.play('CHARM_TRIGGER');
    } else if (line.includes('×')) audio.play('PERFECT_PARLAY');
    else if (line.startsWith('FINAL CASH')) audio.play((game?.settlement?.payout ?? 0) >= 100 ? 'PERFECT_PARLAY' : 'FULL_TIME');
  }

  function scheduleCascade(): void {
    if (!game?.settlement || cascadeVisible >= game.settlement.breakdown.length) return;
    if (cascadeTimer) clearTimeout(cascadeTimer);
    cascadeTimer = setTimeout(() => {
      cascadeVisible += 1;
      cascadeBeat(game!.settlement!.breakdown[cascadeVisible - 1]!);
      scheduleCascade();
    }, Math.round(380 / speed));
  }

  function beginCascade(): void {
    if (!game?.settlement) return;
    triggerLine = '';
    if (!game.settlement.perfect || reducedMotion || instant) {
      cascadeVisible = game.settlement.breakdown.length;
      cascadeBeat(game.settlement.breakdown.at(-1) ?? 'FULL TIME');
      return;
    }
    cascadeVisible = Math.min(1, game.settlement.breakdown.length);
    if (cascadeVisible) cascadeBeat(game.settlement.breakdown[0]!);
    scheduleCascade();
  }

  function start(mode: 'SEASON' | 'BUILD_LAB', blueprint?: BuildLabBlueprint): void {
    session = new UniqueSession(seed.trim() || 'COMBINADA-RUN', mode, blueprint);
    game = session.state(); labOpen = false; selectedOffer = null; replacementOffer = null;
    eventLine = mode === 'SEASON' ? 'Three fixtures are waiting.' : `${blueprints.find((item) => item.id === blueprint)?.name} loaded. Records disabled.`;
    audio.play('BUTTON');
  }

  function chooseFixture(id: string): void { dispatch({ type: 'CHOOSE_FIXTURE', fixtureId: id }); audio.play('BOARD_UPDATE'); }
  function select(reel: ReelId, outcome: OutcomeId): void { dispatch({ type: 'SELECT', reel, outcome }); audio.play('SELECT'); }

  function kickoff(): void {
    dispatch({ type: 'KICK_OFF' });
    if (game?.phase !== 'REVEAL') return;
    audio.play('TICKET');
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => { audio.play('KICKOFF'); scheduleReveal(); }, instant ? 0 : Math.round(210 / speed));
  }

  function scheduleReveal(): void {
    if (timer) clearTimeout(timer);
    if (!game || game.phase !== 'REVEAL') return;
    const delay = instant ? 0 : Math.round((reducedMotion ? 430 : 820) / speed);
    timer = setTimeout(() => {
      const reel = revealOrder[game?.revealIndex ?? 0];
      dispatch({ type: 'REVEAL_NEXT' });
      if (reel && game?.revealedHits[reel] !== undefined) audio.play(game.revealedHits[reel] ? 'PREDICTION_HIT' : 'PREDICTION_MISS');
      if (reel === 'GOALS' && (game?.lockedTruth?.homeGoals ?? 0) + (game?.lockedTruth?.awayGoals ?? 0) > 0) audio.play('GOAL');
      if (reel === 'CARDS' && (game?.lockedTruth?.homeCards ?? 0) + (game?.lockedTruth?.awayCards ?? 0) > 0) audio.play('YELLOW_CARD');
      if (game?.phase === 'REVEAL') scheduleReveal();
      else if (game?.phase === 'BANK_DECISION') audio.play('BANK_OFFER');
    }, delay);
  }

  function bank(): void { dispatch({ type: 'BANK' }); audio.play('BANK'); }
  function hold(): void { dispatch({ type: 'LET_IT_PLAY' }); audio.play('HOLD'); scheduleReveal(); }

  function selectOffer(offer: StampOffer): void {
    selectedOffer = offer.offerId; replacementOffer = null; detailsOpen = false;
    dispatch({ type: 'SELECT_STAMP_OFFER', offerId: offer.offerId });
    const stamp = STAMP_BY_ID.get(offer.stampId)!;
    const occupied = game?.stamps.find((item) => STAMP_BY_ID.get(item.id)?.position === stamp.position);
    eventLine = occupied ? `${stamp.name.toUpperCase()} SELECTED` : `${stamp.name.toUpperCase()} WILL INSTALL IN ${stamp.position}`;
    audio.play('CHARM_INSPECT');
  }

  function animateStamp(position: StampPosition): void {
    pressedPosition = position;
    if (pressTimer) clearTimeout(pressTimer);
    pressTimer = setTimeout(() => pressedPosition = null, reducedMotion ? 0 : 520);
  }

  function completePurchase(offer: StampOffer, replace = false): void {
    const definition = STAMP_BY_ID.get(offer.stampId)!;
    const upgrading = game?.stamps.some((stamp) => stamp.id === offer.stampId) ?? false;
    dispatch({ type: 'BUY_STAMP', offerId: offer.offerId, ...(replace ? { replacePosition: definition.position } : {}) });
    animateStamp(definition.position); selectedOffer = null; replacementOffer = null;
    audio.play(upgrading ? 'CHARM_TRIGGER' : 'CHARM_SOCKET');
  }

  function buyOffer(): void {
    if (!game || !selectedShopOffer || !selectedShopStamp) return;
    const occupied = game.stamps.find((stamp) => STAMP_BY_ID.get(stamp.id)?.position === selectedShopStamp.position && stamp.id !== selectedShopStamp.id);
    if (occupied) { replacementOffer = selectedShopOffer.offerId; return; }
    completePurchase(selectedShopOffer);
  }

  function selectStampSlot(position: StampPosition): void {
    if (!game) return;
    const equipped = game.stamps.find((stamp) => STAMP_BY_ID.get(stamp.id)?.position === position);
    eventLine = equipped ? `${STAMP_BY_ID.get(equipped.id)!.name.toUpperCase()} · ${STAMP_BY_ID.get(equipped.id)!.sentence}` : `${position} POSITION EMPTY`;
  }

  function setAudio(level: AudioLevel): void { audio.setLevel(level); audioLevel = level; }
  function unlockAudio(): void { void audio.unlock(); }
  function crowdPercent(fixture: LeagueFixture, reel: ReelId, outcome: OutcomeId): number { return fixture.crowd.find((market) => market.reel === reel)!.shares.find((share) => share.outcome === outcome)!.percent; }
  function displayedValue(fixture: LeagueFixture, bag: ReelBag, outcome: OutcomeId): number { const row = bag.outcomes.find((item) => item.id === outcome)!; return calculateOutcomeValue(row.tokens, crowdPercent(fixture, bag.id, outcome), row.value); }
  function publicDelta(fixture: LeagueFixture, bag: ReelBag, outcome: OutcomeId): number { const row = bag.outcomes.find((item) => item.id === outcome)!; return displayedValue(fixture, bag, outcome) - row.value; }

  function extraPayout(fixture: LeagueFixture): { label: string; reel: string; chance: number; public: number; pays: number; extra: number } {
    const rows = fixture.bags.flatMap((bag) => bag.outcomes.map((outcome) => ({
      label: UNIQUE_OUTCOME_LABELS[outcome.id], reel: reelLabels[bag.id], chance: outcome.tokens,
      public: crowdPercent(fixture, bag.id, outcome.id), pays: displayedValue(fixture, bag, outcome.id),
      base: outcome.value,
    })));
    const best = [...rows].sort((left, right) => (right.pays - right.base) - (left.pays - left.base) || right.pays - left.pays)[0]!;
    return { ...best, extra: Math.max(1, best.pays - best.base) };
  }

  function tokensFor(fixture: LeagueFixture, reel: ReelId, outcome: OutcomeId | undefined): number { return fixture.bags.find((bag) => bag.id === reel)?.outcomes.find((item) => item.id === outcome)?.tokens ?? 0; }
  function countLabel(value: number, singular: 'GOAL' | 'CARD'): string { return `${value} ${value === 1 ? singular : `${singular}S`}`; }
  function bankReason(settlement: UniqueSettlement): string {
    if (settlement.bankStatus === 'SKIPPED_RESULT') return 'BANK SKIPPED · RESULT MISSED';
    if (settlement.bankStatus === 'SKIPPED_GOALS') return 'BANK SKIPPED · GOALS MISSED';
    return settlement.held ? 'BANK OFFER DECLINED · CARDS PLAYED' : `BANKED ${settlement.bank} CASH · CARDS NOT PLAYED`;
  }
  function runSelect(): void { if (timer) clearTimeout(timer); session = null; game = null; selectedOffer = null; replacementOffer = null; }
  function copySeed(): void { void navigator.clipboard?.writeText(seed); }

  onDestroy(() => {
    if (timer) clearTimeout(timer); if (pressTimer) clearTimeout(pressTimer);
    if (cascadeTimer) clearTimeout(cascadeTimer);
    audio.dispose(); delete audioDebugWindow.__COMBINADA_UNIQUE_AUDIO__;
  });
</script>

<svelte:head><title>COMBINADA</title></svelte:head>
<svelte:window onpointerdown={unlockAudio} onkeydown={unlockAudio} />

<main class:reduced-motion={reducedMotion} class="unique-game" data-phase={game?.phase ?? 'RUN_SELECT'}>
  <BoothBackdrop />
  {#if !game}
    <section class="unique-start" aria-labelledby="unique-title" data-testid="unique-run-select">
      <div class="stadium-sign"><h1 id="unique-title">COMBINADA</h1><p>BUILD THE TICKET. READ THE LEAGUE. BEAT THE PUBLIC.</p></div>
      <div class="start-console">
        <button class="primary-machine" type="button" onclick={() => start('SEASON')}><strong>NEW SEASON</strong><span>Six Matchdays · seeded league</span></button>
        <button class="secondary-machine" type="button" aria-expanded={labOpen} onclick={() => labOpen = !labOpen}><strong>BUILD LAB</strong><span>Four normal-rule engine demonstrations</span></button>
        <label class="seed-plate"><span>SEED</span><input bind:value={seed} maxlength="64" /><button type="button" onclick={copySeed}>COPY</button></label>
      </div>
      {#if labOpen}
        <section class="lab-cartridges" aria-label="Build Lab">
          {#each blueprints as blueprint}
            <button type="button" class:active={selectedLab === blueprint.id} onclick={() => selectedLab = blueprint.id}><b>{blueprint.name}</b><span>{blueprint.line}</span></button>
          {/each}
          <button class="lab-start" type="button" onclick={() => start('BUILD_LAB', selectedLab)}>LOAD BUILD</button>
        </section>
      {/if}
    </section>
  {:else}
    <header class="unique-hud">
      <div class="mini-brand">COMBINADA</div>
      <dl><div><dt>CASH</dt><dd>{game.cash}</dd></div><div><dt>TICKETS</dt><dd>{game.tickets}</dd></div><div><dt>TARGET</dt><dd>{game.target}</dd></div><div><dt>MATCHDAY</dt><dd class="matchday-progress">{game.matchday === 6 ? 'FINAL' : game.matchday}<small>1 · 2 · 3 · 4 · 5 · FINAL</small></dd></div><div><dt>PLAY</dt><dd>{game.play}/3</dd></div></dl>
      <div class="system-strip"><span>#{game.seed}</span>{#each [1,2,4] as value}<button class:active={speed === value} type="button" onclick={() => speed = value as 1|2|4}>×{value}</button>{/each}<button type="button" onclick={() => setAudio(audioLevel === 'mute' ? 'low' : audioLevel === 'low' ? 'high' : 'mute')}>{audioLevel.toUpperCase()}</button><button type="button" onclick={() => reducedMotion = !reducedMotion}>MOTION {reducedMotion ? 'LOW' : 'ON'}</button><button type="button" aria-expanded={helpOpen} onclick={() => helpOpen = !helpOpen}>HELP</button></div>
    </header>

    <div class="unique-layout">
      <aside class="league-board" aria-labelledby="league-title">
        <div class="board-title"><h2 id="league-title">THE LEAGUE</h2></div>
        <table><thead><tr><th>POS</th><th>CLUB</th><th>FORM</th><th>PTS</th></tr></thead><tbody>{#each game.table as row}<tr class:moved={game.tableMovement.some((move) => move.clubId === row.clubId)}><td>{row.position}</td><th>{row.name}</th><td>{row.form.join('') || '—'}</td><td>{row.points}</td></tr>{/each}</tbody></table>
        <div class="headline-strip"><span>HEADLINE</span><strong>{game.headline || 'THE SEASON IS WAITING'}</strong>{#if game.headlineConsequence}<small>{game.headlineConsequence}</small>{/if}</div>
      </aside>

      <section class="center-station" aria-live="polite">
        {#if game.phase === 'FIXTURE_CHOICE'}
          <div class="phase-heading"><span>{game.matchday === 6 ? 'FINAL MATCHDAY' : `MATCHDAY ${game.matchday}`} · PLAY {game.play}</span><h2>CHOOSE A FIXTURE</h2><p>{game.matchday === 6 ? `FINAL MATCHDAY · TARGET ${game.target}` : 'Match the recipe or follow your build.'}</p></div>
          <div class="fixture-rack" data-testid="fixture-choices">
            {#each game.fixtureOffers as fixtureId}
              {@const fixture = game.rounds[game.matchday - 1]!.fixtures.find((item) => item.id === fixtureId)!}
              {@const preview = previewFixtureChoice(game, fixture.id)}
              {@const displayFixture = {...fixture, bags: preview.bags}}
              {@const extra = extraPayout(displayFixture)}
              <button type="button" class="fixture-cartridge" onclick={() => chooseFixture(fixture.id)}>
                <div class="club-pair"><div><FictionalCrest club={fixture.home}/><b>{fixture.home.name}</b><span>POSITION {game.table.find((row) => row.clubId === fixture.home.id)?.position} · FORM {game.table.find((row) => row.clubId === fixture.home.id)?.form.join('') || '—'}</span></div><em>VS</em><div><FictionalCrest club={fixture.away}/><b>{fixture.away.name}</b><span>POSITION {game.table.find((row) => row.clubId === fixture.away.id)?.position} · FORM {game.table.find((row) => row.clubId === fixture.away.id)?.form.join('') || '—'}</span></div></div>
                <div class="fixture-context">{#each visibleChanceChanges([...fixture.contextChanges, ...preview.contextChanges], preview.bags).slice(0, 2) as change}<span>{change}</span>{/each}</div>
                <div class="fixture-bonus-preview"><span>FIXTURE BONUS ×{fixture.fixtureBonus.multiplierBps/10_000}</span>{#each fixture.fixtureBonus.labels as line}<b>{line}</b>{/each}</div>
                {#if preview.stampChanges.length}<div class="fixture-stamp-fit"><span>YOUR STAMPS</span>{#each preview.stampChanges as change}<b>{change}</b>{/each}</div>{/if}
                <footer><div><span>VALUE</span><strong>{extra.label} +{extra.extra} CASH</strong></div><div><span>MAX PERFECT</span><strong>{contextualPerfectPayout(displayFixture)} CASH</strong></div></footer>
              </button>
            {/each}
          </div>
        {:else if game.phase === 'SELECT' && game.activeFixture}
          <div class="fixture-plate"><div><FictionalCrest club={game.activeFixture.home}/><strong>{game.activeFixture.home.name}</strong></div><span>FIXTURE BONUS ×{game.activeFixture.fixtureBonus.multiplierBps/10_000}</span><div><FictionalCrest club={game.activeFixture.away}/><strong>{game.activeFixture.away.name}</strong></div></div>
          {@const visibleChanges = visibleChanceChanges([...new Set([...game.activeFixture.contextChanges, ...game.activeChanges])], game.activeFixture.bags).slice(0, 4)}
          {#if visibleChanges.length}<div class="active-changes">{#each visibleChanges as change}<span>{change}</span>{/each}</div>{/if}
          <div class="prediction-console">
            {#each game.activeFixture.bags as bag}
              <fieldset aria-label={reelLabels[bag.id]}><legend>{reelLabels[bag.id]}</legend>
                {#each bag.outcomes as outcome}
                  <button type="button" class:selected={game.selections[bag.id] === outcome.id} onclick={() => select(bag.id, outcome.id)}>
                    <strong>{UNIQUE_OUTCOME_LABELS[outcome.id]}</strong>
                    <span class="pips" aria-label={`${outcome.tokens} of 6 Chance pips`}>{#each Array(6) as _, index}<i class:on={index < outcome.tokens}></i>{/each}</span>
                    <b>PAYS {displayedValue(game.activeFixture!, bag, outcome.id)} CASH</b>
                    {#if Math.abs(publicDelta(game.activeFixture!, bag, outcome.id)) >= 2}<em class:negative={publicDelta(game.activeFixture!, bag, outcome.id) < 0}>{publicDelta(game.activeFixture!, bag, outcome.id) > 0 ? 'UNDERBACKED +' : 'OVERBACKED '}{publicDelta(game.activeFixture!, bag, outcome.id)} </em>{/if}
                    {#if helpOpen}<small>PUBLIC PRESSURE CHANGES PAYOUT, NOT TRUTH · {crowdPercent(game.activeFixture!, bag.id, outcome.id)}%</small>{/if}
                    {#if outcome.tokens === 1}<em>+1 TICKET ON HIT</em>{/if}
                  </button>
                {/each}
              </fieldset>
            {/each}
          </div>
          <button class="kickoff" type="button" disabled={Object.keys(game.selections).length !== 3 || game.cash < UNIQUE_PLAY_COST} onclick={kickoff}><span>YOUR TICKET</span><strong>KICK OFF</strong><small>COST {UNIQUE_PLAY_COST} CASH</small></button>
        {:else if game.phase === 'REVEAL' && game.activeFixture}
          {@const activeReel = game.revealIndex > 0 ? revealOrder[game.revealIndex - 1] : null}
          <div class="highlight-terminal" data-beat={activeReel ?? 'KICK_OFF'}>
            <span>{activeReel ?? 'KICK OFF'}</span>
            <h2>{activeReel ? `${activeReel === 'CARDS' ? 'TOTAL CARDS' : activeReel} ${game.revealedHits[activeReel] ? 'HIT' : 'MISS'}` : 'KICK OFF'}</h2>
            <div class="reveal-score">
              <FictionalCrest club={game.activeFixture.home}/><b>{game.activeFixture.home.name}</b>
              {#if game.revealIndex >= 2}<strong>{game.lockedTruth?.homeGoals}–{game.lockedTruth?.awayGoals}</strong>{:else}<strong>VS</strong>{/if}
              <b>{game.activeFixture.away.name}</b><FictionalCrest club={game.activeFixture.away}/>
            </div>
            <div class="scan-pitch"><i></i><b></b><em></em></div><p>{eventLine}</p>
          </div>
        {:else if game.phase === 'BANK_DECISION' && game.activeFixture && game.bankQuote}
          <div class="bank-surface">
            <header><span>BANK AVAILABLE</span><h2>RESULT + GOALS HIT</h2><p>{game.activeFixture.home.name} {game.lockedTruth?.homeGoals}–{game.lockedTruth?.awayGoals} {game.activeFixture.away.name}</p></header>
            <div class="resolved-lines"><p><b>RESULT HIT</b><strong>{UNIQUE_OUTCOME_LABELS[game.selections.RESULT!]}</strong></p><p><b>GOALS HIT</b><strong>{UNIQUE_OUTCOME_LABELS[game.selections.GOALS!]} · {countLabel(game.settlement?.totalGoals ?? (game.lockedTruth!.homeGoals + game.lockedTruth!.awayGoals), 'GOAL')}</strong></p><p class="risk"><b>CARDS UNRESOLVED</b><strong>{UNIQUE_OUTCOME_LABELS[game.bankQuote.cardsPick]}</strong><span>CHANCE {game.bankQuote.cardsChance}/6</span></p></div>
            <div class="bank-actions">
              <button type="button" onclick={bank}><span>BANK {game.bankQuote.bank}</span><b>KEEP {game.bankQuote.bank} CASH</b><small>{game.bankQuote.targetAfterBank >= 0 ? 'TARGET COVERED' : `${Math.abs(game.bankQuote.targetAfterBank)} SHORT`}</small></button>
              <button type="button" class="hold" onclick={hold}><span>LET IT PLAY</span><b>RISK {game.bankQuote.bank}</b><small>CARDS PICK: {UNIQUE_OUTCOME_LABELS[game.bankQuote.cardsPick]} · CHANCE {game.bankQuote.cardsChance}/6</small><small>HIT: {game.bankQuote.hit} · MISS: {game.bankQuote.miss}</small>{#if game.bankQuote.bonusMultiplier}<small>FIXTURE BONUS ×{game.bankQuote.bonusMultiplier}</small>{/if}{#if game.stamps.some((stamp) => stamp.id === 'SAFETY_STAMP')}<small>SAFETY NET ACTIVE</small>{/if}{#if game.bankQuote.ticketOnHit}<small>HIT: +{game.bankQuote.ticketOnHit} TICKET</small>{/if}</button>
            </div>
          </div>
        {:else if game.phase === 'SETTLED' && game.settlement && game.activeFixture}
          <div class:perfect={game.settlement.perfect} class="settlement">
            <span>FULL TIME</span><h2><RollingNumber value={game.settlement.payout} reducedMotion={reducedMotion} /> CASH</h2>
            <section class="settlement-score"><span>FINAL SCORE</span><strong>{game.activeFixture.home.name} {game.settlement.finalScore.home}–{game.settlement.finalScore.away} {game.activeFixture.away.name}</strong><div><b>TOTAL GOALS</b><em>{game.settlement.totalGoals}</em><b>TOTAL CARDS</b><em>{game.settlement.totalCards}</em></div></section>
            <p class="bank-status">{bankReason(game.settlement)}</p>
            <div class="prediction-explanations">{#each revealOrder as reel}<p class:hit={game.settlement.hits[reel]}><b>{UNIQUE_OUTCOME_LABELS[game.selections[reel]!]}</b><strong>{game.settlement.explanations[reel]}</strong></p>{/each}</div>
            <div class="breakdown">{#each game.settlement.breakdown.slice(0, cascadeVisible) as line, index}<span class:current={index === cascadeVisible - 1}>{line}</span>{/each}{#if cascadeVisible >= game.settlement.breakdown.length && game.settlement.tickets}<strong>+{game.settlement.tickets} TICKET</strong>{/if}</div>
            <button type="button" disabled={cascadeVisible < game.settlement.breakdown.length} onclick={() => dispatch({type:'CONTINUE'})}>CONTINUE</button>
          </div>
        {:else if game.phase === 'MATCHDAY_DECISION'}
          <div class="close-decision"><span>TARGET READY</span><h2>CLOSE THE MATCHDAY?</h2><div><button type="button" onclick={() => dispatch({type:'CLOSE_MATCHDAY'})}><b>CLOSE MATCHDAY</b><strong>PAY {game.target}</strong><span>+{Math.max(0, 3-game.play)} UNUSED-PLAY TICKETS</span></button><button type="button" onclick={() => dispatch({type:'KEEP_PLAYING'})}><b>KEEP PLAYING</b><strong>{3-game.play} PLAYS LEFT</strong><span>TARGET COVERAGE CAN BE LOST</span></button></div></div>
        {:else if game.phase === 'HEADLINE'}
          <div class="headline-event">
            <span>{game.matchday === 6 ? 'FINAL MATCHDAY COMPLETE' : `MATCHDAY ${game.matchday} COMPLETE`}</span>
            {#if game.settlement && game.activeFixture}<div class="last-match"><b>LAST MATCH</b><strong>{game.activeFixture.home.name} {game.settlement.finalScore.home}–{game.settlement.finalScore.away} {game.activeFixture.away.name}</strong><small>{game.settlement.totalCards} TOTAL CARDS</small></div>{/if}
            <h2>{game.headline}</h2>
            {#if game.tableMovement.length}<div class="table-movers">{#each game.tableMovement.slice(0,3) as move}<b>{move.name.toUpperCase()} · {move.from} → {move.to}</b>{/each}</div>{/if}
            {#if game.headlineConsequence}<p class="headline-consequence">{game.headlineConsequence}</p>{/if}
            <button type="button" onclick={() => dispatch({type:'CONTINUE_HEADLINE'})}>{game.matchday === 6 ? 'YOUR SEASON' : 'OPEN PRINT SHOP'}</button>
          </div>
        {:else if game.phase === 'PRINT_SHOP' && game.shop}
          <div class="print-shop">
            <header><span>PRINT SHOP</span><h2>FIVE STAMPS</h2><p>Buy installs into an empty position.</p></header>
            <div class="stamp-bays">{#each game.shop.offers as offer}{@const stamp = STAMP_BY_ID.get(offer.stampId)!}{@const owned = game.stamps.find((item) => item.id === offer.stampId)}<button type="button" class:selected={selectedOffer === offer.offerId} class:upgrade-offer={Boolean(owned)} onclick={() => selectOffer(offer)}><i class={`stamp-prop stamp-${stamp.position.toLowerCase()}`}></i><b>{stamp.name}</b>{#if owned}<em>UPGRADE AVAILABLE</em>{/if}<span>{stamp.rarity} · {offer.price} TICKETS</span><small>{stampRuleAtLevel(stamp.id, (owned ? Math.min(3, owned.level + 1) : 1) as 1|2|3)}</small></button>{/each}</div>
            {#if selectedShopOffer && selectedShopStamp && selectedStampPreview}
              {@const ownedSelected = game.stamps.find((item) => item.id === selectedShopStamp.id)}
              <section class="stamp-inspect"><div><span>{selectedShopStamp.object}</span><h3>{selectedShopStamp.name}</h3><p>{ownedSelected ? `LV${ownedSelected.level} · ${stampRuleAtLevel(ownedSelected.id, ownedSelected.level as 1|2|3)}` : stampRuleAtLevel(selectedShopStamp.id, 1)}</p><div class="stamp-preview"><b>{ownedSelected ? `LV${ownedSelected.level} → LV${Math.min(3, ownedSelected.level+1)}` : selectedStampPreview.heading}</b><strong>{selectedStampPreview.line}</strong>{#if selectedStampPreview.worksWith}<small>{selectedStampPreview.worksWith}</small>{/if}</div>{#if detailsOpen}<small>UPGRADE LIMIT 3 · {selectedShopStamp.id === 'CROWD_FADE' ? 'UNDERBACKED MEANS PUBLIC ADDS AT LEAST 2 CASH TO PAYOUT' : selectedShopStamp.position === 'SPECIAL' ? 'APPLIES AT SETTLEMENT' : 'APPLIES BEFORE KICK OFF'}</small>{/if}</div><button type="button" onclick={() => detailsOpen = !detailsOpen}>{detailsOpen ? 'LESS' : 'DETAILS'}</button><button type="button" disabled={game.tickets < selectedShopOffer.price || Boolean(ownedSelected && ownedSelected.level >= 3)} onclick={buyOffer}>{ownedSelected ? `UPGRADE LV${ownedSelected.level} → LV${Math.min(3, ownedSelected.level+1)}` : game.stamps.some((item) => STAMP_BY_ID.get(item.id)?.position === selectedShopStamp.position) ? 'COMPARE' : 'BUY'}</button></section>
            {/if}
            {#if replacementOffer && replacementStamp && replacementDefinition && replacementCurrent}
              <section class="replacement-compare" aria-label="Replace Stamp"><h3>REPLACE {replacementDefinition.position}</h3><div><p><span>CURRENT RULE</span><b>{STAMP_BY_ID.get(replacementCurrent.id)!.name}</b><small>{STAMP_BY_ID.get(replacementCurrent.id)!.sentence}</small></p><p><span>NEW RULE</span><b>{replacementDefinition.name}</b><small>{replacementDefinition.sentence}</small></p></div><footer><button type="button" onclick={() => replacementOffer = null}>CANCEL</button><button type="button" onclick={() => completePurchase(replacementStamp, true)}>REPLACE</button></footer></section>
            {/if}
            <footer><button type="button" disabled={game.cash < 3 + game.shop.reroll*2} onclick={() => dispatch({type:'REROLL_SHOP'})}>REROLL ALL · {3+game.shop.reroll*2} CASH</button><button type="button" onclick={() => dispatch({type:'LEAVE_SHOP'})}>LEAVE SHOP</button></footer>
          </div>
        {:else if game.phase === 'FINAL' && game.story}
          <div class:won={game.story.won} class="season-story"><span>{game.story.won ? 'SEASON SURVIVED' : 'RUN OVER'}</span><h2>YOUR SEASON</h2><ul>{#each game.story.facts as fact}<li>{fact}</li>{/each}</ul><p>SEED #{game.story.seed}</p><div><button type="button" onclick={() => {dispatch({type:'RUN_IT_BACK'}); game = session!.state();}}>RUN IT BACK</button><button type="button" onclick={runSelect}>RUN SELECT</button></div></div>
        {/if}
      </section>

      <aside class="ticket-wall" aria-labelledby="ticket-title">
        <div class="ticket-paper"><header><h2 id="ticket-title">THE TICKET</h2></header>
          {#if game.activeFixture}<div class="ticket-fixture"><b>{game.activeFixture.home.name}</b><span>VS</span><b>{game.activeFixture.away.name}</b></div>{/if}
          <div class="ticket-lines">{#each revealOrder as reel}<p><span>{reel === 'CARDS' ? 'TOTAL CARDS' : reel}</span><strong>{game.selections[reel] ? UNIQUE_OUTCOME_LABELS[game.selections[reel]!] : '—'}</strong>{#if game.settlement}<i class:hit={game.settlement.hits[reel]}>{game.settlement.hits[reel] ? 'HIT' : 'MISS'}</i>{/if}</p>{/each}</div>
          <p class="ticket-rule">BANK OPENS IF RESULT + GOALS HIT</p>
          {#if ticketPlan && game.activeFixture}<div class:active={ticketPlan.complete} class="ticket-bonus"><span>FIXTURE BONUS · {ticketPlan.progress}/3</span><b>×{game.activeFixture.fixtureBonus.multiplierBps/10_000}</b>{#each ticketPlan.lines as line}<p><strong>{line.label}</strong><i>{line.matched ? 'MATCH' : 'OPEN'}</i></p>{/each}<em>{ticketPlan.complete ? 'FIXTURE BONUS READY' : 'MATCH ALL THREE'}</em></div>{/if}
          <p class="ticket-multiplier">TICKET MULTIPLIER <b>×{game.ticketMultiplierBps/10_000}</b></p>
          <div class="stamp-slots">{#each ['RESULT','GOALS','CARDS','SPECIAL'] as position}{@const equipped = game.stamps.find((stamp) => STAMP_BY_ID.get(stamp.id)?.position === position)}{@const upgradeReady = equipped && game.shop?.offers.some((offer) => offer.stampId === equipped.id)}<button type="button" class:filled={equipped} class:pressed={pressedPosition === position} class:upgrade-ready={Boolean(upgradeReady)} disabled={!equipped} title={equipped ? stampRuleAtLevel(equipped.id, equipped.level as 1|2|3) : `${position} position empty`} onclick={() => selectStampSlot(position as StampPosition)}><i></i><span>{position}</span><b>{equipped ? STAMP_BY_ID.get(equipped.id)?.name : 'EMPTY'}</b>{#if equipped}<em>LEVEL {equipped.level}</em>{/if}</button>{/each}</div>
          <div class="build-summary"><span>YOUR BUILD</span>{#if buildLines.length}{#each buildLines as line}<b>{line}</b>{/each}{:else}<b>NO STAMPS YET</b>{/if}</div>
          {#if triggerLine}<p class="stamp-trigger-note">{triggerLine}</p>{/if}
          {#if game.lab}{@const labPath = labStampPaths[game.lab.blueprint]}{@const installedLabStamps = labPath.filter((id) => game!.stamps.some((stamp) => stamp.id === id))}<div class="lab-strip"><span>BUILD LAB · RECORDS DISABLED</span><b>{game.lab.buildName}</b><strong>{game.lab.steps[Math.max(0, Math.min(installedLabStamps.length - 1, 3))]}</strong>{#each labPath as id}<i class:on={game.stamps.some((stamp) => stamp.id === id)}>{game.stamps.some((stamp) => stamp.id === id) ? 'INSTALLED' : 'NEXT'} · {STAMP_BY_ID.get(id)!.name}</i>{/each}</div>{/if}
        </div>
      </aside>
    </div>
    <footer class="event-rail"><span>{eventLine}</span><button type="button" onclick={runSelect}>RUN SELECT</button></footer>
  {/if}
</main>
