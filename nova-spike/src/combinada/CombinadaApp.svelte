<script lang="ts">
  import { onDestroy, tick } from 'svelte';
  import { ProceduralAudio, type AudioDebugSnapshot, type AudioLevel, type GameCue } from './audio/proceduralAudio';
  import { RevealClock, type ClockMode, type PresentationSpeed } from './app/revealClock';
  import { publicPresentationFrame, type MatchPresentationPlan, type PublicMatchFrame } from './app/matchPresentation';
  import { copyText, loadMotionPreference, saveMotionPreference, type PreferenceStorage } from './app/desktop';
  import { CombinadaSession, generateRunSeed } from './app/session';
  import type { CombinadaView } from './app/view';
  import { CHARM_BY_ID, type CharmId } from './core/charms';
  import type { RunEvent } from './core/run';
  import type { OutcomeId, ReelId, RunMode, SafeBlueprint } from './core/types';
  import BankDecision from './ui/BankDecision.svelte';
  import AudioDebug from './ui/AudioDebug.svelte';
  import UxDebug from './ui/UxDebug.svelte';
  import BookieCall from './ui/BookieCall.svelte';
  import CabinetViewport from './ui/CabinetViewport.svelte';
  import CharmRack from './ui/CharmRack.svelte';
  import ClubCrest from './ui/ClubCrest.svelte';
  import ReelConsole from './ui/ReelConsole.svelte';
  import RunFinal from './ui/RunFinal.svelte';
  import RunSelect from './ui/RunSelect.svelte';
  import RollingNumber from './ui/RollingNumber.svelte';
  import ShopDrawer from './ui/ShopDrawer.svelte';
  import TicketTray from './ui/TicketTray.svelte';
  import HighlightFeed from './ui/HighlightFeed.svelte';
  import MarketValuesBoard from './ui/MarketValuesBoard.svelte';
  import ParlayLinesBoard from './ui/ParlayLinesBoard.svelte';
  import MatchdayDecision from './ui/MatchdayDecision.svelte';
  import ReserveAtm from './ui/ReserveAtm.svelte';
  import MomentumControl from './ui/MomentumControl.svelte';
  import ActiveCharmControls from './ui/ActiveCharmControls.svelte';
  import CurrentPlan from './ui/CurrentPlan.svelte';
  import ContextHelp from './ui/ContextHelp.svelte';
  import type { FusionRecipeId } from './core/fusion';
  import type { CameraAnchor, HotspotIntent } from './renderer/spatial';
  import './styles/combinada.css';

  const query = new URLSearchParams(window.location.search);
  const previewSession = new CombinadaSession('RANDOM', query.get('seed') || 'COM-PREVIEW');
  const clockMode: ClockMode = query.get('clock') === 'instant' ? 'instant' : query.get('clock') === 'test-hold' ? 'test-hold' : 'normal';
  const audio = new ProceduralAudio();
  let session = $state<CombinadaSession | null>(null);
  let view = $state<CombinadaView>(previewSession.view());
  let events = $state<readonly RunEvent[]>([]);
  let seed = $state(query.get('seed')?.slice(0, 64) || generateRunSeed());
  let speed = $state<PresentationSpeed>(1);
  let audioLevel = $state<AudioLevel>(audio.getLevel());
  let reducedMotion = $state(loadMotionPreference(window.matchMedia('(prefers-reduced-motion: reduce)').matches, preferenceStorage()));
  let clock: RevealClock | null = null;
  let inspectedCharm = $state<CharmId | null>(null);
  let replacementCharm = $state<CharmId | null>(null);
  let eventAnnouncement = $state('Choose one outcome in each prediction.');
  let lastMode = $state<RunMode>('RANDOM');
  let lastBlueprint = $state<SafeBlueprint>('DRAW_ENGINE');
  let copyStatus = $state('');
  let matchPlan = $state<MatchPresentationPlan | null>(null);
  let presentationFrame = $state<PublicMatchFrame | null>(null);
  let presentationIndex = 0;
  let cameraAnchor = $state<CameraAnchor>('CENTER');
  let physicalShopFocus = $state<CharmId | null>(null);
  let charmDetailsOpen = $state(false);
  let settlementDetailsOpen = $state(false);
  let helpOpen = $state(false);
  let dragStartX: number | null = null;
  let lastCameraPhase = '';
  let lastLineId = '';
  let dismissedTips = $state<number[]>([]);
  let tipsDisabled = $state(preferenceStorage()?.getItem('combinada:context-tips-disabled') !== '0');
  let firstRandomRunComplete = $state(preferenceStorage()?.getItem('combinada:first-random-run-complete') === '1');
  const audioDebugEnabled = query.get('audioDebug') === '1';
  const uxDebugEnabled = query.get('uxDebug') === '1';
  let audioDebugSnapshot = $state<AudioDebugSnapshot>(audio.debugSnapshot());
  const audioDebugTimer = audioDebugEnabled ? window.setInterval(() => audioDebugSnapshot = audio.debugSnapshot(), 120) : 0;

  const inspected = $derived(inspectedCharm ? CHARM_BY_ID.get(inspectedCharm) ?? null : null);
  const inspectedOwned = $derived(inspectedCharm ? view.charms.find((charm) => charm.id === inspectedCharm) ?? null : null);
  const contextualHelpId = $derived.by((): 1 | 2 | 3 | 4 | 5 | null => {
    if (!session || view.mode !== 'RANDOM' || firstRandomRunComplete || tipsDisabled) return null;
    const candidates: (1 | 2 | 3 | 4 | 5)[] = [];
    if (view.phase === 'SELECT') {
      if (!view.ticket.some((line) => line.selection)) candidates.push(1);
      if (view.ticket.some((line) => line.selection && line.ticketBonus > 0)) candidates.push(2);
      if (view.currentPlan && view.currentPlan.progress > 0) candidates.push(3);
    }
    if (view.phase === 'BANK_DECISION') candidates.push(4);
    if (view.phase === 'SHOP') candidates.push(5);
    return candidates.find((id) => !dismissedTips.includes(id)) ?? null;
  });

  function preferenceStorage(): PreferenceStorage | undefined {
    try { return window.localStorage; } catch { return undefined; }
  }

  function fallbackCopy(text: string): boolean {
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.style.position = 'fixed';
    field.style.opacity = '0';
    document.body.append(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { copied = false; }
    field.remove();
    return copied;
  }

  async function copySeed(): Promise<void> {
    const clipboard = navigator.clipboard ?? null;
    const copied = await copyText(seed, clipboard, fallbackCopy);
    copyStatus = copied ? 'Seed copied.' : 'Copy failed. Select the seed and copy it manually.';
    eventAnnouncement = copyStatus;
  }

  function cueFor(event: RunEvent): GameCue | null {
    if (event.type === 'SELECTION_CHANGED') return 'SELECT';
    if (event.type === 'PULL_LOCKED') return null;
    if (event.type === 'REEL_REVEALED') return event.hit ? 'PREDICTION_HIT' : 'PREDICTION_MISS';
    if (event.type === 'BANK_OFFERED') return 'BANK_OFFER';
    if (event.type === 'CHARM_TRIGGERED') return null;
    if (event.type === 'TARGET_PAID') return 'TARGET';
    if (event.type === 'SHOP_OPENED') return 'SHOP_DRAWER';
    if (event.type === 'RUN_ENDED') return event.won ? 'RUN_CLEAR' : 'RUN_LOSS';
    return null;
  }

  function sync(next: CombinadaView): void {
    const previousPhase = view.phase;
    view = next;
    events = session?.events() ?? [];
    if (previousPhase !== next.phase) { audio.phaseChanged(); if (next.phase === 'SETTLED') settlementDetailsOpen = false; }
    for (const [eventIndex, event] of events.entries()) {
      const cue = cueFor(event);
      if (cue) audio.play(cue);
      if (event.type === 'CHARM_TRIGGERED') { audio.playCharm(event.trigger.charmId, eventIndex); audio.play('BOARD_UPDATE'); }
      if (event.type === 'SHOP_OPENED') audio.startAmbience('SHOP');
      if (event.type === 'REEL_REVEALED') eventAnnouncement = `${event.reel} ${event.hit ? 'hit' : 'missed'}.`;
      if (event.type === 'BANK_OFFERED') eventAnnouncement = `Bank decision. Secure ${event.amount} Cash or risk it for the Perfect Parlay.`;
      if (event.type === 'PLAY_SETTLED') { eventAnnouncement = `Play settled for ${event.payout} Cash.`; if (next.settlement?.perfecta) audio.play('PERFECT_PARLAY'); }
    }
  }

  function lookAt(anchor: CameraAnchor): void { if (cameraAnchor !== anchor) audio.play('CAMERA_FOCUS'); cameraAnchor = anchor; }
  function hoverPhysical(intent: HotspotIntent | null): void { if (intent) audio.play('HOVER'); }
  function handlePhysicalHotspot(intent: HotspotIntent): void {
    if (intent === 'MARKET_VALUES') lookAt('LEFT');
    else if (intent === 'PARLAY_LINES') lookAt('RIGHT');
    else if (intent === 'CHARM_RACK') lookAt('RACK');
    else if (intent.startsWith('CHARM_')) {
      lookAt('RACK'); const charm = view.charms[Number(intent.slice(6))]; if (charm) inspectCharm(charm.id);
    } else if (intent === 'SHOP_DRAWER') lookAt('SHOP');
    else if (intent.startsWith('SHOP_OFFER_')) {
      lookAt('SHOP'); physicalShopFocus = view.shop?.offers[Number(intent.slice(11))]?.charmId ?? null;
    } else if (intent === 'RESERVE') lookAt('RESERVE');
    else if (intent === 'PHONE') lookAt('PHONE');
    else if (intent === 'BANK_NOW' || intent === 'LET_IT_PLAY') lookAt('BANK');
    else if (intent === 'TICKET' || intent === 'KICK_OFF' || intent === 'FIXTURE' || intent === 'CENTER_CONSOLE') lookAt('CENTER');
    else if (intent === 'TARGET') lookAt(view.phase === 'FINAL' ? 'FINAL' : 'CENTER');
  }
  function spatialPointerDown(event: PointerEvent): void { if (event.button === 0) dragStartX = event.clientX; }
  function spatialPointerUp(event: PointerEvent): void {
    if (dragStartX === null) return;
    const delta = event.clientX - dragStartX;
    dragStartX = null;
    if (Math.abs(delta) < 72) return;
    if (delta > 0) lookAt(cameraAnchor === 'RIGHT' ? 'CENTER' : 'LEFT');
    else lookAt(cameraAnchor === 'LEFT' ? 'CENTER' : 'RIGHT');
  }

  function startRun(mode: RunMode, blueprint?: SafeBlueprint): void {
    clock?.dispose();
    lastMode = mode;
    if (blueprint) lastBlueprint = blueprint;
    const runSeed = seed.trim() || generateRunSeed();
    seed = runSeed;
    session = new CombinadaSession(mode, runSeed, blueprint);
    view = session.view();
    events = [];
    inspectedCharm = null;
    replacementCharm = null;
    matchPlan = null;
    presentationFrame = null;
    presentationIndex = 0;
    cameraAnchor = 'CENTER';
    eventAnnouncement = 'Choose one outcome in each prediction.';
    dismissedTips = [];
    clock = new RevealClock(advancePresentation, clockMode, () => presentationFrame?.durationMs ?? 1000);
    clock.setSpeed(speed);
  }

  function dismissTip(): void { if (contextualHelpId !== null && !dismissedTips.includes(contextualHelpId)) dismissedTips = [...dismissedTips, contextualHelpId]; }
  function disableTips(): void { tipsDisabled = true; preferenceStorage()?.setItem('combinada:context-tips-disabled', '1'); }

  function select(reel: ReelId, outcome: OutcomeId): void { if (session) sync(session.select(reel, outcome)); }
  function toggleWild(): void { if (session) sync(session.toggleWild()); }
  function spareKey(reel: ReelId): void { if (session) { sync(session.useSpareKey(reel)); audio.play('TOKEN_MOVE'); audio.play('CHARM_TRIGGER'); } }
  function luckyCoin(reel: ReelId): void { if (session) { sync(session.useLuckyCoin(reel)); audio.play('TOKEN_MOVE'); audio.play('CHARM_TRIGGER'); } }
  function freezeTag(): void { if (session) { sync(session.armFreezeTag()); audio.play('CHARM_TRIGGER'); } }
  function depositReserve(amount: number): void { if (session) { sync(session.depositReserve(amount)); audio.play('RESERVE'); } }
  function useSecondWind(reel: ReelId): void { if (session) { sync(session.useSecondWind(reel)); audio.play('CHARM_TRIGGER'); } }

  function kickOff(): void {
    if (!session || !view.canPull) return;
    sync(session.lockPull());
    matchPlan = session.presentationPlan();
    presentationIndex = 0;
    presentationFrame = matchPlan ? publicPresentationFrame(matchPlan, 0) : null;
    audio.play('TICKET');
    audio.play('KICKOFF');
    audio.startAmbience('MATCH');
    clock?.start(true);
  }

  function advancePresentation(): { continue: boolean; delayMs: number } {
    if (!session || view.phase !== 'REVEAL' || !matchPlan || presentationIndex >= matchPlan.events.length - 1) return { continue: false, delayMs: 0 };
    presentationIndex += 1;
    presentationFrame = publicPresentationFrame(matchPlan, presentationIndex);
    const frame = presentationFrame;
    if (frame.template.includes('GOAL') || frame.template === 'LATE_EQUALIZER' || frame.template === 'LATE_WINNER') audio.play('GOAL');
    else if (frame.template === 'KEEPER_SAVE') audio.play('SAVE');
    else if (frame.template === 'CROSSBAR') audio.play('POST');
    else if (frame.template === 'SHOT_WIDE' || frame.template === 'AWAY_COUNTERATTACK') audio.play('KICK');
    else if (frame.template === 'YELLOW_CARD') audio.play('YELLOW_CARD');
    else if (frame.template === 'RED_CARD') audio.play('RED_CARD');
    else if (frame.template === 'VAR_REVERSAL') audio.play('VAR');
    else if (frame.template === 'FULL_TIME') audio.play('FULL_TIME');
    if (frame.reveal) sync(session.revealNext());
    eventAnnouncement = `${frame.minute} minutes. ${frame.title}. ${frame.commentary}`;
    return { continue: view.phase === 'REVEAL' && presentationIndex < matchPlan.events.length - 1, delayMs: frame.durationMs };
  }

  function bank(): void { if (session) { sync(session.bank()); audio.play('BANK'); } }
  async function hold(): Promise<void> { if (session) { sync(session.hold()); audio.play('HOLD'); audio.startAmbience('MATCH'); clock?.start(false); await tick(); } }
  function skipReveal(): void { clock?.stop(); if (matchPlan) { presentationIndex = matchPlan.events.length - 1; presentationFrame = publicPresentationFrame(matchPlan, presentationIndex); } while (session && view.phase === 'REVEAL') sync(session.revealNext()); }
  function continuePlay(): void { if (session) { sync(session.continue()); if (view.phase === 'SELECT') { matchPlan = null; presentationFrame = null; presentationIndex = 0; } } }
  function closeMatchday(): void { if (session) { sync(session.closeMatchday()); audio.play('MATCHDAY_CLOSE'); } }
  function keepPlaying(): void { if (session) { audio.play('BUTTON'); sync(session.keepPlaying()); matchPlan = null; presentationFrame = null; presentationIndex = 0; } }
  function payTarget(): void { if (session) { audio.play('BUTTON'); sync(session.payTarget()); } }

  function buyCharm(id: CharmId): void {
    if (!session || !view.shop) return;
    const offer = view.shop.offers.find((candidate) => candidate.charmId === id);
    if (!offer) return;
    if (offer.kind === 'BUY' && view.charms.length >= view.rackCapacity) { replacementCharm = id; return; }
    sync(session.buyCharm(id));
    audio.play('CHARM_SOCKET');
  }

  function replaceCharm(index: number): void {
    if (!session || !replacementCharm) return;
    const id = replacementCharm;
    sync(session.buyCharm(id, index));
    replacementCharm = null;
    audio.play('CHARM_SOCKET');
  }

  function buyService(): void {
    if (!session || !view.shop) return;
    sync(session.buyService());
    audio.play('RACK_EXPAND');
  }
  function fuseCharms(recipeId: FusionRecipeId): void { if (session) { sync(session.fuseCharms(recipeId)); audio.play('FUSION'); } }
  function reroll(): void { if (session) { sync(session.rerollShop()); audio.play('REROLL'); } }
  function inspectCharm(id: CharmId): void { inspectedCharm = id; charmDetailsOpen = false; audio.play('CHARM_INSPECT'); }
  function leaveShop(): void { if (session) { sync(session.leaveShop()); if (view.bookie) audio.play('PHONE_RING'); } }
  function answerBookie(): void { audio.play('PHONE_ANSWER'); }
  function acceptBookie(market?: ReelId): void { if (session) { sync(session.acceptBookie(market)); audio.play('CHARM_SOCKET'); } }
  function declineBookie(): void { if (session) { audio.play('BUTTON'); sync(session.declineBookie()); } }

  function setSpeed(next: PresentationSpeed): void { speed = next; clock?.setSpeed(next); }
  function setAudio(next: AudioLevel): void { audioLevel = next; audio.setLevel(next); }
  function toggleMotion(): void { reducedMotion = !reducedMotion; saveMotionPreference(reducedMotion, preferenceStorage()); }
  function unlockAudio(): void { void audio.unlock(); }
  function runItBack(): void { audio.play('BUTTON'); seed = generateRunSeed(); startRun(lastMode, lastMode === 'SAFE' ? lastBlueprint : undefined); }
  function runSelect(): void { clock?.stop(); audio.stopAmbience(); session = null; view = previewSession.view(); events = []; inspectedCharm = null; matchPlan = null; presentationFrame = null; }

  function handleShortcut(event: KeyboardEvent): void {
    if (event.key === 'Escape' && (inspectedCharm || replacementCharm)) {
      event.preventDefault();
      inspectedCharm = null;
      charmDetailsOpen = false;
      replacementCharm = null;
      return;
    }
    if (event.key === 'Escape' && cameraAnchor !== 'CENTER') { event.preventDefault(); lookAt('CENTER'); return; }
    const target = event.target as HTMLElement | null;
    const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || target?.isContentEditable;
    if (session && !typing && !event.altKey && !event.ctrlKey && !event.metaKey && !event.repeat) {
      const spatialKey = event.key.toLowerCase();
      if (spatialKey === 'a' || event.key === 'ArrowLeft') { event.preventDefault(); lookAt(cameraAnchor === 'RIGHT' ? 'CENTER' : 'LEFT'); return; }
      if (spatialKey === 'd' || event.key === 'ArrowRight') { event.preventDefault(); lookAt(cameraAnchor === 'LEFT' ? 'CENTER' : 'RIGHT'); return; }
      if (spatialKey === 'c' || event.key === 'Home') { event.preventDefault(); lookAt('CENTER'); return; }
    }
    if (!event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const key = event.key.toLowerCase();
    if (!session && (key === 'r' || key === 's')) {
      event.preventDefault();
      startRun(key === 'r' ? 'RANDOM' : 'SAFE', key === 's' ? lastBlueprint : undefined);
      return;
    }
    if (!session) return;
    const selectionShortcuts: Readonly<Record<string, readonly [ReelId, OutcomeId]>> = {
      h: ['RESULT', 'HOME'], d: ['RESULT', 'DRAW'], a: ['RESULT', 'AWAY'],
      '1': ['GOALS', 'GOALS_0_1'], '2': ['GOALS', 'GOALS_2_3'], '4': ['GOALS', 'GOALS_4_PLUS'],
      '3': ['CARDS', 'CARDS_0_3'], '5': ['CARDS', 'CARDS_4_5'], '6': ['CARDS', 'CARDS_6_PLUS'],
    };
    const shortcut = selectionShortcuts[key];
    if (view.phase === 'SELECT' && shortcut) {
      event.preventDefault();
      select(...shortcut);
    } else if (key === 'k' && view.canPull) {
      event.preventDefault();
      kickOff();
    } else if (key === 'b' && view.phase === 'BANK_DECISION') {
      event.preventDefault();
      bank();
    } else if (key === 'p' && view.phase === 'BANK_DECISION') {
      event.preventDefault();
      void hold();
    } else if (key === 'n') {
      if (view.phase === 'SETTLED') { event.preventDefault(); continuePlay(); }
      else if (view.phase === 'MATCHDAY_DECISION') { event.preventDefault(); closeMatchday(); }
      else if (view.phase === 'TARGET') { event.preventDefault(); payTarget(); }
      else if (view.phase === 'SHOP') { event.preventDefault(); leaveShop(); }
      else if (view.phase === 'BOOKIE_CALL') { event.preventDefault(); declineBookie(); }
      else if (view.phase === 'FINAL') { event.preventDefault(); runItBack(); }
    }
  }

  const autorun = query.get('autorun');
  if (autorun === 'random') startRun('RANDOM');
  if (autorun === 'safe') startRun('SAFE', (query.get('blueprint') as SafeBlueprint | null) ?? 'DRAW_ENGINE');

  $effect(() => {
    const phase = session ? view.phase : 'RUN_SELECT';
    if (phase !== lastCameraPhase) {
      lastCameraPhase = phase;
      if (phase === 'SHOP') cameraAnchor = 'SHOP';
      else if (phase === 'BOOKIE_CALL') cameraAnchor = 'PHONE';
      else if (phase === 'BANK_DECISION') cameraAnchor = 'BANK';
      else if (phase === 'FINAL') cameraAnchor = 'FINAL';
      else if (phase === 'SELECT' || phase === 'REVEAL' || phase === 'SETTLED') cameraAnchor = 'CENTER';
    }
  });

  $effect(() => {
    if (session && view.mode === 'RANDOM' && view.phase === 'FINAL' && !firstRandomRunComplete) {
      firstRandomRunComplete = true;
      preferenceStorage()?.setItem('combinada:first-random-run-complete', '1');
    }
  });

  $effect(() => {
    const nextLine = view.activeParlayLine?.id ?? '';
    if (nextLine && nextLine !== lastLineId) audio.play('PARLAY_LINE');
    lastLineId = nextLine;
  });

  onDestroy(() => { if (audioDebugTimer) window.clearInterval(audioDebugTimer); clock?.dispose(); audio.dispose(); });
</script>

<svelte:head><title>COMBINADA</title><meta name="description" content="A football gambling roguelite played through a physical cabinet." /></svelte:head>
<svelte:window onpointerdown={unlockAudio} onkeydown={(event) => { unlockAudio(); handleShortcut(event); }} />

<main class:reduced-motion={reducedMotion} class="combinada-shell" data-phase={session ? view.phase.toLowerCase() : 'run-select'} data-camera={cameraAnchor.toLowerCase()} aria-label="COMBINADA football gambling roguelite">
  <section class="spatial-room" aria-label="Football betting booth" onpointerdown={spatialPointerDown} onpointerup={spatialPointerUp}>
    <CabinetViewport {view} {events} {reducedMotion} frame={presentationFrame} anchor={cameraAnchor} onKickoff={kickOff} onHotspot={handlePhysicalHotspot} onHover={hoverPhysical} />
    {#if session}
      <button type="button" class="room-edge room-edge--left" aria-label="Look left at Market Values" onclick={() => lookAt(cameraAnchor === 'RIGHT' ? 'CENTER' : 'LEFT')}><span>MARKET</span><b>‹</b></button>
      <button type="button" class="room-center-key" aria-label="Look at center station" onclick={() => lookAt('CENTER')} aria-pressed={cameraAnchor === 'CENTER'}>CENTER · C</button>
      <button type="button" class="room-edge room-edge--right" aria-label="Look right at Parlay Lines" onclick={() => lookAt(cameraAnchor === 'LEFT' ? 'CENTER' : 'RIGHT')}><b>›</b><span>PARLAY</span></button>
      <MarketValuesBoard {view} focused={cameraAnchor === 'LEFT'} onFocus={() => lookAt('LEFT')} />
      <ParlayLinesBoard {view} focused={cameraAnchor === 'RIGHT'} onFocus={() => lookAt('RIGHT')} />
      {#if cameraAnchor !== 'CENTER'}<button type="button" class="physical-back" onclick={() => lookAt('CENTER')}>BACK · ESC</button>{/if}
      <nav class="physical-hotspot-mirrors" aria-label="Physical booth controls">
        <button type="button" onclick={() => lookAt('LEFT')}>Focus Market Values</button><button type="button" onclick={() => lookAt('RIGHT')}>Focus Parlay Lines</button><button type="button" onclick={() => lookAt('RACK')}>Focus Charm rack</button><button type="button" onclick={() => lookAt('RESERVE')}>Focus Reserve</button><button type="button" onclick={() => lookAt('CENTER')}>Focus ticket</button><button type="button" onclick={() => lookAt('CENTER')}>Focus target display</button>
        {#if view.phase === 'SHOP'}<button type="button" onclick={() => lookAt('SHOP')}>Focus Charm Shop</button>{/if}
        {#if view.phase === 'BOOKIE_CALL'}<button type="button" onclick={() => lookAt('PHONE')}>Focus Bookie Call</button>{/if}
        {#if view.phase === 'BANK_DECISION'}<button type="button" onclick={() => lookAt('BANK')}>Focus Bank Now and Let It Play</button>{/if}
      </nav>
    {/if}
  </section>

  {#if !session}
    <RunSelect {seed} onSeed={(value) => seed = value} onCopy={copySeed} onRandom={() => startRun('RANDOM')} onSafe={(blueprint) => startRun('SAFE', blueprint)} />
  {:else}
    <header class="cabinet-hud">
      <div class="hud-brand"><h1>COMBINADA</h1><span>{view.mode === 'SAFE' ? 'TEST RUN' : 'RANDOM RUN'}</span></div>
      <div class="matchday-drum"><span>Matchday</span><strong>{view.hud.matchday}<i>/6</i></strong><b>Play {view.hud.play}/{view.hud.plays}</b></div>
      <dl class="currency-drums">
        <div><dt>Cash</dt><dd title={view.hud.cash.toLocaleString('en-US')}><RollingNumber value={view.hud.cash} compact reducedMotion={reducedMotion} /></dd></div>
        <div><dt>Tickets</dt><dd><RollingNumber value={view.hud.tickets} reducedMotion={reducedMotion} /></dd></div>
        <div><dt>{view.phase === 'SHOP' || view.phase === 'BOOKIE_CALL' ? 'Next target' : 'Target'}</dt><dd>{view.hud.target}</dd></div>
        <div><dt>Reserve</dt><dd>{view.hud.reserve}</dd></div>
      </dl>
      <div class="system-controls" aria-label="Game settings">
        <div class="speed-controls">{#each [1, 2, 4] as value}<button type="button" aria-label={`Speed x${value}`} aria-pressed={speed === value} onclick={() => setSpeed(value as PresentationSpeed)}>x{value}</button>{/each}</div>
        <div class="audio-controls">{#each ['mute', 'low', 'high'] as value}<button type="button" aria-label={`Audio ${value}`} aria-pressed={audioLevel === value} onclick={() => setAudio(value as AudioLevel)}>{value === 'mute' ? 'OFF' : value.toUpperCase()}</button>{/each}</div>
        <button type="button" aria-label="Reduced motion" aria-pressed={reducedMotion} onclick={toggleMotion}>MOTION</button><button type="button" aria-label="Help" aria-pressed={helpOpen} onclick={() => helpOpen = !helpOpen}>HELP</button>
      </div>
      <button type="button" class="seed-display" aria-label="Copy seed" title={view.seed} onclick={copySeed}>Seed {view.seed} · COPY</button>
    </header>

    {#if view.safe && view.safeBuild}
      {@const safeStatusLabel = view.safeBuild.status === 'SETTER ONLINE' ? 'BUILD STARTED' : view.safeBuild.status === 'SCALER ONLINE' ? 'BUILD GROWING' : view.safeBuild.status === 'PAYOFF ONLINE' ? 'SYNERGY ONLINE' : view.safeBuild.status}
      <aside class="safe-cheat" data-testid="safe-cheat" data-build-state={view.safeBuild.status.toLowerCase().replaceAll(' ', '-')}><strong>{safeStatusLabel}</strong><span>BUILD TARGET · {view.safeBuild.label}</span><b>STEP {view.safeBuild.step}/{view.safeBuild.totalSteps} · NEXT · {view.safeBuild.nextPurchase}</b><p>{view.safeBuild.connection.replace('Starts the engine.', 'Starts the build.')} · NEXT CALL · {view.safeBuild.nextCall}</p>{#if view.safeBuild.machineChanges.length}<ul>{#each view.safeBuild.machineChanges as change}<li>{change}</li>{/each}</ul>{/if}<em>BREAKPOINT · {view.safeBuild.expectedBreakpoint}</em></aside>
    {/if}

    <section class="fixture-cartridge" aria-label="Current fixture" data-testid="fixture">
      <div><ClubCrest src={view.fixture?.home.crest} initials={view.fixture?.home.shortName ?? 'H'} name={view.fixture?.home.name ?? 'Home'} /><strong>{view.fixture?.home.name}</strong><span>HOME · ADV {view.fixture?.home.homeAdvantage}</span><small>PWR {view.fixture?.home.power} · ATK {view.fixture?.home.attack} · DEF {view.fixture?.home.defense} · DIS {view.fixture?.home.discipline}</small></div>
      <b>VS</b>
      <div><ClubCrest src={view.fixture?.away.crest} initials={view.fixture?.away.shortName ?? 'A'} name={view.fixture?.away.name ?? 'Away'} /><strong>{view.fixture?.away.name}</strong><span>AWAY</span><small>PWR {view.fixture?.away.power} · ATK {view.fixture?.away.attack} · DEF {view.fixture?.away.defense} · DIS {view.fixture?.away.discipline}</small></div>
    </section>

    {#if view.phase !== 'SHOP' && view.phase !== 'BOOKIE_CALL' && view.phase !== 'FINAL'}
      {#if view.phase === 'REVEAL' && presentationFrame}<HighlightFeed {view} frame={presentationFrame} />{/if}
      <section class="reel-console-bank" aria-label="Result, Goals and Cards predictions">
        {#each view.reels as reel}<ReelConsole {reel} disabled={view.phase !== 'SELECT'} onSelect={select} onSpareKey={spareKey} canUseSpareKey={false} />{/each}
      </section>
      <TicketTray {view} frame={presentationFrame} />
      {#if view.phase === 'SELECT'}<CurrentPlan {view} />{/if}
    {/if}

    {#if view.phase === 'SELECT'}<ReserveAtm {view} onDeposit={depositReserve} />{/if}
    {#if view.phase === 'SELECT' || view.phase === 'SETTLED'}<MomentumControl {view} onUse={useSecondWind} />{/if}
    <ActiveCharmControls {view} onLucky={luckyCoin} onSpare={spareKey} onFreeze={freezeTag} />

    <CharmRack charms={view.charms} capacity={view.rackCapacity} triggers={view.triggers} onInspect={inspectCharm} />
    <aside class="build-identity" aria-label="Current build identity" data-testid="build-identity"><span>{view.buildSynergies.length ? 'SYNERGY ONLINE' : 'CURRENT BUILD'}</span><strong>{view.buildSummary}</strong>{#if view.buildSynergies[0]}<em>{view.buildSynergies[0].pieces.join(' + ')}</em>{/if}</aside>

    {#if view.triggers.length}
      <aside class="trigger-conduit" aria-label="Visible trigger pipeline" data-testid="trigger-pipeline"><i aria-hidden="true"></i><ol>{#each view.triggers.slice(-4) as trigger, index}<li><span>{index + 1}</span><b>{trigger.name}</b><em>{trigger.message}</em>{#if trigger.before !== undefined && trigger.after !== undefined}<strong>{trigger.before} → {trigger.after}</strong>{/if}</li>{/each}</ol></aside>
    {/if}

    {#if inspected}
      <aside class="charm-inspector" aria-label={`${inspected.name} details`} data-testid="charm-inspector">
        <button type="button" aria-label="Close Charm details" onclick={() => inspectedCharm = null}>CLOSE</button>
        <div class={`inspector-charm-object charm-object--${inspected.silhouette}`} data-rarity={inspected.rarity} aria-hidden="true"><i></i></div>
        <span>{inspected.rarity}</span><h2>{inspected.name}</h2><p>{inspectedOwned?.rule ?? inspected.effect}</p>
        {#if inspectedOwned?.dormantThisPlay}<em class="dormant-charm">{inspectedOwned.dormantThisPlay}</em>{/if}
        {#if inspectedOwned}<dl class="charm-summary"><div><dt>Current state</dt><dd>{inspectedOwned.currentState}</dd></div><div><dt>Next trigger</dt><dd>{inspectedOwned.nextTrigger}</dd></div>{#if inspectedOwned.charges !== null}<div><dt>Charges</dt><dd>{inspectedOwned.charges}</dd></div>{/if}</dl><button type="button" class="charm-details-toggle" aria-expanded={charmDetailsOpen} onclick={() => charmDetailsOpen = !charmDetailsOpen}>Details</button>{#if charmDetailsOpen}<dl class="charm-details"><div><dt>Upgrade</dt><dd>{inspectedOwned.upgradedRule}</dd></div><div><dt>Latest trigger</dt><dd>{inspectedOwned.recentTrigger ?? 'No trigger yet'}</dd></div><div><dt>Affects</dt><dd>{inspectedOwned.affectedSystem}</dd></div><div><dt>Conflicts</dt><dd>{inspectedOwned.conflicts.length ? inspectedOwned.conflicts.join(' · ') : 'None'}</dd></div></dl>{/if}{/if}
      </aside>
    {/if}

    {#if view.bank}<BankDecision bank={view.bank} currentCards={presentationFrame?.cards ?? null} onBank={bank} onHold={hold} />{/if}

    {#if view.phase === 'SETTLED' && view.settlement}
      <section class:perfect={view.settlement.perfecta} class="play-settlement" data-testid="play-settlement">
        <header><span>{view.settlement.kind.replaceAll('_', ' ')}</span><h2 class:mega-number={view.settlement.payout >= 1_000_000} title={`${view.settlement.payout.toLocaleString('en-US')} Cash`}>{view.settlement.payout.toLocaleString('en-US')} Cash</h2></header>
        <ol>{#each view.ticket as line}<li data-status={line.status}><b>{line.reel}</b><span>{line.label}</span><strong>{line.status}</strong><em>{line.status === 'HIT' || line.status === 'BANKED' ? `+${view.settlement.values[line.reel]}` : '+0'}</em></li>{/each}</ol>
        <p class="settlement-total">Cash now · <strong>{view.hud.cash.toLocaleString('en-US')}</strong></p>
        <button type="button" class="settlement-details-toggle" aria-expanded={settlementDetailsOpen} onclick={() => settlementDetailsOpen = !settlementDetailsOpen}>Details</button>
        {#if settlementDetailsOpen}<dl class="payout-layers"><div><dt>Outcome value</dt><dd>{view.settlement.layers.hitValueSum}</dd></div><div><dt>Market multipliers</dt><dd>R×{view.settlement.layers.marketMultipliers.RESULT} · G×{view.settlement.layers.marketMultipliers.GOALS} · C×{view.settlement.layers.marketMultipliers.CARDS}</dd></div><div><dt>Parlay Line</dt><dd>×{view.settlement.layers.parlayLineMultiplierBps / 10_000}</dd></div><div><dt>Global Parlay</dt><dd>×{view.settlement.layers.globalParlayMultiplierBps / 10_000}</dd></div></dl>{/if}
        {#if view.triggers.length}<ul class="trigger-cascade" aria-label="Charm trigger chain">{#each view.triggers as trigger, index}<li><span>{index + 1}</span><b>{trigger.name}</b><em>{trigger.message}</em></li>{/each}</ul>{/if}
        <button type="button" onclick={continuePlay}>{view.hud.play < view.hud.plays ? 'Load next fixture' : 'Close Matchday'}</button>
      </section>
    {/if}

    {#if view.matchdayDecision}<MatchdayDecision decision={view.matchdayDecision} onClose={closeMatchday} onKeep={keepPlaying} />{/if}

    {#if view.targetPayment}
      <section class="target-plate" data-testid="target-payment"><span>Matchday {view.hud.matchday} complete</span><h2>Target payment</h2><strong>{view.targetPayment.amount} Cash</strong><p>{view.targetPayment.canPay ? `${view.targetPayment.cashAfter} Cash remains.` : `Short by ${view.targetPayment.amount - view.hud.cash} Cash.`}</p><button type="button" onclick={payTarget}>{view.targetPayment.canPay ? `Pay ${view.targetPayment.amount} Cash` : 'Face collection'}</button></section>
    {/if}

    {#if view.phase === 'SHOP'}<ShopDrawer {view} focusId={physicalShopFocus} onBuy={buyCharm} onService={buyService} onFuse={fuseCharms} onReroll={reroll} onLeave={leaveShop} onInspect={inspectCharm} />{/if}
    {#if view.bookie}<BookieCall bookie={view.bookie} onAccept={acceptBookie} onDecline={declineBookie} onAnswer={answerBookie} />{/if}

    {#if replacementCharm}
      <div class="replacement-dialog" role="dialog" aria-modal="true" aria-labelledby="replace-title"><h2 id="replace-title">Choose a Charm to replace</h2><p>{CHARM_BY_ID.get(replacementCharm)?.name} needs a rack socket.</p><div>{#each view.charms as charm, index}<button type="button" onclick={() => replaceCharm(index)}><b>{charm.name}</b><span>Replace slot {index + 1}</span></button>{/each}</div><button type="button" class="cancel" onclick={() => replacementCharm = null}>Cancel</button></div>
    {/if}

    {#if view.phase === 'FINAL'}<RunFinal {view} onRunItBack={runItBack} onRunSelect={runSelect} />{/if}

    {#if contextualHelpId}<ContextHelp id={contextualHelpId} onDismiss={dismissTip} onDisable={disableTips} />{/if}
    {#if helpOpen}<aside class="help-reference" aria-label="How to play"><button type="button" aria-label="Close Help" onclick={() => helpOpen = false}>CLOSE</button><dl><div><dt>TOKENS</dt><dd>More tokens = more likely.</dd></div><div><dt>VALUE</dt><dd>Fewer tokens = more Cash.</dd></div><div><dt>PARLAY LINE</dt><dd>A matching trio boosts a Perfect Parlay.</dd></div><div><dt>CHARMS</dt><dd>They change future Plays.</dd></div></dl></aside>{/if}

    {#if view.phase === 'SELECT' || view.phase === 'REVEAL'}
      <footer class="action-console">
        <p>{view.phase === 'SELECT' ? view.canPull ? 'Ticket ready. Kick off the match.' : 'Choose one outcome in each prediction.' : `Live check: ${view.reels.find((reel) => !reel.revealed)?.label ?? 'result'}…`}</p>
        {#if view.canSkipReveal}<button type="button" onclick={skipReveal}>Skip reveal</button>{/if}
        <button type="button" class="kickoff-mirror" aria-label="Kick off" disabled={!view.canPull} onclick={kickOff}><i></i><span>KICK OFF</span></button>
      </footer>
    {/if}
  {/if}
  {#if uxDebugEnabled}<UxDebug phase={session ? view.phase : 'RUN_SELECT'} camera={cameraAnchor} selected={physicalShopFocus ?? inspectedCharm ?? 'NONE'} />{/if}

  <div class="sr-announcer" aria-live="polite">{eventAnnouncement}</div>
  {#if copyStatus}<div class="copy-status" role="status">{copyStatus}</div>{/if}
  {#if audioDebugEnabled}<AudioDebug snapshot={audioDebugSnapshot} />{/if}
</main>
