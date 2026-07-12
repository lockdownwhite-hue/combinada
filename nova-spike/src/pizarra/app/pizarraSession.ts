import {
  PIZARRA_CABALAS,
  PIZARRA_OUTCOMES,
  PIZARRA_TUNING,
  acceptCashOut,
  applyCabala,
  cabalaOffersForSeed,
  createJugada,
  generatePizarraBoard,
  patternProgress,
  planJugadaTruth,
  previewSelectionDecision,
  principalPattern,
  quoteCashOut,
  settleJugada,
  type CabalaDefinition,
  type CabalaId,
  type CabalaTrigger,
  type CashOutQuote,
  type HighlightTemplate,
  type JugadaNumber,
  type JugadaSettlement,
  type LockedJugada,
  type MarketRole,
  type PatternImpactPreview,
  type PatternImpactKind,
  type PatternProgress,
  type PizarraBoard,
  type PizarraOutcome,
  type PizarraSelection,
  type PresentationSpeed,
  type RevealState,
} from '../core';
import type {
  PizarraHighlightTemplate,
  PizarraLegVisualResult,
  PizarraPublicScene,
} from './pizarraViewContracts';

export type PizarraPhase =
  | 'BUILD'
  | 'REVEAL'
  | 'CASHOUT'
  | 'JUGADA_RESULT'
  | 'CABALA'
  | 'FECHA_RESULT';

export interface PizarraMarketView {
  readonly outcome: PizarraOutcome;
  readonly label: 'LOCAL' | 'X' | 'VISITANTE';
  readonly tokens: number;
  readonly value: number;
  readonly risk: 'SAFE' | 'MEDIUM' | 'RISKY';
  readonly riskLabel: 'SEGURA' | 'MEDIA' | 'SORPRESA';
  readonly roleLabel: 'ANCLA' | 'NEXO' | 'BOMBA';
  readonly roleVerb: 'ESTABILIZA' | 'CONECTA' | 'EXPLOTA';
  readonly probabilityLabel: string;
  readonly againstTokens: number;
  readonly expectedContribution: number;
  readonly patternCue: string;
  readonly patternImpact: PatternImpactKind;
  readonly projectedPerfectScore: number | null;
  readonly paceDelta: number | null;
  readonly selected: boolean;
  readonly disabled: boolean;
  readonly cabalaChanged: boolean;
}

export interface PizarraFixtureView {
  readonly id: string;
  readonly localName: string;
  readonly localShort: string;
  readonly visitanteName: string;
  readonly visitanteShort: string;
  readonly changedByCabala: boolean;
  readonly changeLabel: 'RUEDA MODIFICADA' | 'VALOR MODIFICADO' | null;
  readonly markets: readonly PizarraMarketView[];
}

export interface PizarraTicketLegView {
  readonly order: 1 | 2 | 3;
  readonly fixtureId: string;
  readonly matchup: string;
  readonly outcome: PizarraOutcome;
  readonly outcomeLabel: 'LOCAL' | 'X' | 'VISITANTE';
  readonly value: number;
  readonly tokens: number;
  readonly riskLabel: 'SEGURA' | 'MEDIA' | 'SORPRESA';
  readonly roleLabel: 'ANCLA' | 'NEXO' | 'BOMBA';
  readonly state: 'PENDING' | 'ACTIVE' | 'HIT' | 'MISS' | 'CASHED';
  readonly actualOutcomeLabel: 'LOCAL' | 'X' | 'VISITANTE' | null;
}

export interface PizarraTicketView {
  readonly state: 'EMPTY' | 'DRAFT' | 'LOCKED' | 'RESOLVED' | 'CASHED';
  readonly legCount: number;
  readonly legs: readonly PizarraTicketLegView[];
  readonly hitValueSum: number;
  readonly baseValueSum: number;
  readonly patternName: string | null;
  readonly patternMultiplier: number;
  readonly perfectPotentialScore: number | null;
  readonly paceTarget: number;
  readonly paceDelta: number | null;
  readonly paceStatus: 'OPEN' | 'SHORT' | 'ON_PACE' | 'TARGET_COVERED';
  readonly roleSummary: string;
}

export interface PizarraCashOutView {
  readonly bankedNow: number;
  readonly successfulLegValue: number;
  readonly missScore: number;
  readonly futureValueSold: number;
  readonly upsideOverOffer: number;
  readonly patternStatus: 'PATRÓN EN JUEGO' | 'SIN PATRÓN';
  readonly activePatternName: string | null;
  readonly activePatternMultiplier: number;
  readonly perfectaMultiplier: 2;
  readonly chasePotentialScore: number;
  readonly lastLegTokens: number;
  readonly lastLegProbabilityLabel: string;
  readonly lastLegRiskLabel: 'SEGURA' | 'MEDIA' | 'SORPRESA';
  readonly lastLegMatchup: string;
  readonly lastLegSelection: 'LOCAL' | 'X' | 'VISITANTE';
  readonly cashOutScoreAfter: number;
  readonly missScoreAfter: number;
  readonly chaseScoreAfter: number;
  readonly cashOutGapAfter: number;
  readonly missGapAfter: number;
  readonly chaseGapAfter: number;
  readonly protectionLabel: string | null;
}

export interface PizarraResultLegView {
  readonly matchup: string;
  readonly selection: 'LOCAL' | 'X' | 'VISITANTE';
  readonly state: 'PEGÓ' | 'CAYÓ' | 'NO REVELADA';
  readonly value: number;
  readonly scoredValue: number;
  readonly tokens: number;
  readonly riskLabel: 'SEGURA' | 'MEDIA' | 'SORPRESA';
  readonly roleLabel: 'ANCLA' | 'NEXO' | 'BOMBA';
  readonly actualOutcomeLabel: 'LOCAL' | 'X' | 'VISITANTE' | null;
  readonly explanation: string;
}

export interface PizarraResultView {
  readonly kind: 'NATURAL' | 'CASHED_OUT';
  readonly title: 'PERFECTA' | 'JUGADA COBRADA' | 'JUGADA RESUELTA';
  readonly score: number;
  readonly legs: readonly PizarraResultLegView[];
  readonly hitValueSum: number;
  readonly cashOutFloor: number | null;
  readonly cashOutPremium: number;
  readonly patternName: string | null;
  readonly patternStatus: 'ACTIVO' | 'ROTO' | 'GRAPADO' | 'SIN PATRÓN' | 'COBRADO';
  readonly patternMultiplier: number;
  readonly perfecta: boolean;
  readonly perfectaMultiplier: 1 | 2;
  readonly triggers: readonly CabalaTrigger[];
  readonly breakdown: readonly string[];
}

export interface PizarraHistoryView {
  readonly number: JugadaNumber;
  readonly score: number;
  readonly result: 'PERFECTA' | 'COBRADA' | 'RESUELTA';
  readonly patternName: string | null;
  readonly hits: number;
}

export interface PizarraRevealView {
  readonly legNumber: 1 | 2 | 3;
  readonly matchup: string;
  readonly selection: 'LOCAL' | 'X' | 'VISITANTE';
  readonly value: number;
  readonly tokens: number;
  readonly riskLabel: 'SEGURA' | 'MEDIA' | 'SORPRESA';
  readonly roleLabel: 'ANCLA' | 'NEXO' | 'BOMBA';
  readonly eventTitle: string;
  readonly eventLine: string;
  readonly beat: 'ENCUADRE' | 'ATAQUE' | 'PELIGRO' | 'DEFINICIÓN';
  readonly beatIndex: 0 | 1 | 2 | 3;
  readonly momentumLabel: string;
  readonly needText: string;
  readonly progressPercent: number;
  readonly state: 'REVELANDO';
}

export interface PizarraFinalView {
  readonly reachedTarget: boolean;
  readonly score: number;
  readonly target: number;
  readonly gap: number;
  readonly title: 'OBJETIVO CUMPLIDO' | 'LA PIZARRA SE CIERRA';
  readonly activeCabala: CabalaDefinition | null;
  readonly history: readonly PizarraHistoryView[];
  readonly bestJugada: number;
}

export interface PizarraViewModel {
  readonly seed: string;
  readonly phase: PizarraPhase;
  readonly jugada: JugadaNumber;
  readonly score: number;
  readonly target: number;
  readonly gap: number;
  readonly speed: PresentationSpeed;
  readonly fixtures: readonly PizarraFixtureView[];
  readonly patterns: readonly PatternProgress[];
  readonly ticket: PizarraTicketView;
  readonly cashOut: PizarraCashOutView | null;
  readonly cabalaOffers: readonly CabalaDefinition[];
  readonly activeCabala: CabalaDefinition | null;
  readonly cabalaTrigger: CabalaTrigger | null;
  readonly reveal: PizarraRevealView | null;
  readonly lastResult: PizarraResultView | null;
  readonly history: readonly PizarraHistoryView[];
  readonly final: PizarraFinalView | null;
  readonly canLock: boolean;
  readonly canSkipReveal: boolean;
  readonly actionMessage: string;
  readonly scene: PizarraPublicScene;
}

const OUTCOME_LABELS: Readonly<Record<PizarraOutcome, 'LOCAL' | 'X' | 'VISITANTE'>> = {
  LOCAL: 'LOCAL',
  EMPATE: 'X',
  VISITANTE: 'VISITANTE',
};

const RISK_LABELS = {
  SAFE: 'SEGURA',
  MEDIUM: 'MEDIA',
  RISKY: 'SORPRESA',
} as const;

const ROLE_LABELS: Readonly<Record<MarketRole, 'ANCLA' | 'NEXO' | 'BOMBA'>> = {
  ANCHOR: 'ANCLA',
  LINK: 'NEXO',
  BLAST: 'BOMBA',
};

const ROLE_VERBS: Readonly<Record<MarketRole, 'ESTABILIZA' | 'CONECTA' | 'EXPLOTA'>> = {
  ANCHOR: 'ESTABILIZA',
  LINK: 'CONECTA',
  BLAST: 'EXPLOTA',
};

function roleForRisk(risk: PizarraMarketView['risk']): MarketRole {
  return risk === 'SAFE' ? 'ANCHOR' : risk === 'MEDIUM' ? 'LINK' : 'BLAST';
}

function patternCue(impact: PatternImpactPreview): string {
  if (impact.kind === 'NONE') return 'VALOR PURO';
  if (impact.kind === 'COMPLETE') return `ENCIENDE ${impact.patternName} x${impact.multiplier}`;
  if (impact.kind === 'ACTIVE') return `${impact.patternName} ACTIVO x${impact.multiplier}`;
  return `${impact.patternSymbol} ${impact.patternName} ${impact.current}/${impact.required}`;
}

function roleSummary(roles: readonly MarketRole[]): string {
  const counts = roles.reduce<Record<MarketRole, number>>(
    (total, role) => ({ ...total, [role]: total[role] + 1 }),
    { ANCHOR: 0, LINK: 0, BLAST: 0 },
  );
  return (Object.keys(counts) as MarketRole[])
    .filter((role) => counts[role] > 0)
    .map((role) => `${counts[role]} ${counts[role] === 1 ? ROLE_LABELS[role] : `${ROLE_LABELS[role]}S`}`)
    .join(' · ');
}

const HIGHLIGHT_MAP: Readonly<Record<HighlightTemplate, PizarraHighlightTemplate>> = {
  LOCAL_GOAL: 'local-goal',
  VISITOR_GOAL: 'visitor-goal',
  SAVE: 'save',
  SHOT_WIDE: 'shot-off-target',
  LATE_EQUALIZER: 'late-equalizer',
  VAR_REVERSAL: 'var-reversal',
  SCORELESS_FINAL: 'scoreless-final',
  COMEBACK_GOAL: 'comeback-goal',
};

const HIGHLIGHT_COPY: Readonly<Record<HighlightTemplate, readonly [string, string]>> = {
  LOCAL_GOAL: ['ATAQUE LOCAL', 'La pelota viaja al arco.'],
  VISITOR_GOAL: ['RÉPLICA VISITANTE', 'La contra rompe la última línea.'],
  SAVE: ['MANO A MANO', 'El arquero achica el ángulo.'],
  SHOT_WIDE: ['REMATE CRUZADO', 'La pelota busca el segundo palo.'],
  LATE_EQUALIZER: ['ÚLTIMA PELOTA', 'Todo el estadio contiene el aire.'],
  VAR_REVERSAL: ['REVISA EL VAR', 'La imagen vuelve cuadro por cuadro.'],
  SCORELESS_FINAL: ['CERROJO', 'Nadie encuentra el hueco.'],
  COMEBACK_GOAL: ['VUELTA IMPOSIBLE', 'El partido cambia de dueño.'],
};

const DANGER_COPY: Readonly<Record<HighlightTemplate, readonly [string, string]>> = {
  LOCAL_GOAL: ['ENTRA AL ÁREA', 'El local encuentra el último pase.'],
  VISITOR_GOAL: ['CONTRA ABIERTA', 'La visita ataca con espacio.'],
  SAVE: ['MANO A MANO', 'El remate ya busca un rincón.'],
  SHOT_WIDE: ['SACA EL REMATE', 'La pelota cruza toda el área.'],
  LATE_EQUALIZER: ['ÚLTIMA PELOTA', 'Un rebote puede cambiarlo todo.'],
  VAR_REVERSAL: ['JUGADA DUDOSA', 'La cabina pide otra imagen.'],
  SCORELESS_FINAL: ['CERROJO TOTAL', 'Queda una sola ventana.'],
  COMEBACK_GOAL: ['PARTIDO ROTO', 'Nadie logra cerrar la jugada.'],
};

function revealBeat(progress: number): PizarraRevealView['beat'] {
  if (progress < 0.18) return 'ENCUADRE';
  if (progress < 0.58) return 'ATAQUE';
  if (progress < 0.84) return 'PELIGRO';
  return 'DEFINICIÓN';
}

function beatCopy(
  highlight: HighlightTemplate,
  beat: PizarraRevealView['beat'],
): readonly [string, string] {
  if (beat === 'ENCUADRE') return ['SEÑAL EN VIVO', 'La cámara encuentra la jugada.'];
  if (beat === 'ATAQUE') return HIGHLIGHT_COPY[highlight];
  if (beat === 'PELIGRO') return DANGER_COPY[highlight];
  return ['ÚLTIMO TOQUE', 'La pata se define ahora.'];
}

function fixtureMatchup(board: PizarraBoard, fixtureId: string): string {
  const fixture = board.fixtures.find((candidate) => candidate.id === fixtureId);
  if (!fixture) throw new Error(`Fixture desconocido: ${fixtureId}.`);
  return `${fixture.local.shortName} — ${fixture.visitante.shortName}`;
}

function revealToVisual(state: RevealState): PizarraLegVisualResult {
  return state === 'HIT' ? 'hit' : state === 'MISS' ? 'miss' : 'pending';
}

export class PizarraSession {
  private board: PizarraBoard;
  private readonly cabalaOffers: readonly CabalaDefinition[];
  private phase: PizarraPhase = 'BUILD';
  private jugada: JugadaNumber = 1;
  private selections: PizarraSelection[] = [];
  private locked: LockedJugada | null = null;
  private plan: ReturnType<typeof planJugadaTruth> | null = null;
  private revealStates: RevealState[] = ['UNRESOLVED', 'UNRESOLVED', 'UNRESOLVED'];
  private activeLegIndex: 0 | 1 | 2 | null = null;
  private score = 0;
  private speed: PresentationSpeed = 1;
  private cashOutQuote: CashOutQuote | null = null;
  private cashOutDecision: 'ACCEPT' | 'CHASE' | null = null;
  private lastResult: PizarraResultView | null = null;
  private history: PizarraHistoryView[] = [];
  private cabalaTrigger: CabalaTrigger | null = null;
  private creditedCurrentJugada = false;

  constructor(readonly seed: string) {
    this.board = generatePizarraBoard(seed);
    this.cabalaOffers = cabalaOffersForSeed(seed);
  }

  toggleSelection(fixtureId: string, outcome: PizarraOutcome): void {
    if (this.phase !== 'BUILD') return;
    const fixture = this.board.fixtures.find((candidate) => candidate.id === fixtureId);
    if (!fixture) throw new Error(`Fixture desconocido: ${fixtureId}.`);
    const index = this.selections.findIndex((selection) => selection.fixtureId === fixtureId);
    if (index >= 0 && this.selections[index]!.outcome === outcome) {
      this.selections.splice(index, 1);
      return;
    }
    if (index >= 0) {
      this.selections[index] = { fixtureId, outcome };
      return;
    }
    if (this.selections.length >= 3) return;
    this.selections.push({ fixtureId, outcome });
  }

  lockJugada(): void {
    if (this.phase !== 'BUILD' || this.selections.length !== 3) return;
    this.locked = createJugada(this.board, this.jugada, this.selections);
    this.plan = planJugadaTruth(this.board, this.jugada);
    this.revealStates = ['UNRESOLVED', 'UNRESOLVED', 'UNRESOLVED'];
    this.activeLegIndex = 0;
    this.cashOutQuote = null;
    this.cashOutDecision = null;
    this.lastResult = null;
    this.creditedCurrentJugada = false;
    this.phase = 'REVEAL';
  }

  resolveActiveLeg(): void {
    if (this.phase !== 'REVEAL' || this.locked === null || this.plan === null || this.activeLegIndex === null) return;
    const index = this.activeLegIndex;
    const leg = this.locked.legs[index]!;
    const result = this.plan.results.find((candidate) => candidate.fixtureId === leg.fixtureId);
    if (!result) throw new Error(`La verdad no contiene ${leg.fixtureId}.`);
    this.revealStates[index] = result.outcome === leg.outcome ? 'HIT' : 'MISS';

    if (index === 1 && this.revealStates[0] === 'HIT' && this.revealStates[1] === 'HIT') {
      this.cashOutQuote = quoteCashOut(this.locked, this.revealStates);
      this.activeLegIndex = 2;
      this.phase = 'CASHOUT';
      return;
    }
    if (index < 2) {
      this.activeLegIndex = (index + 1) as 1 | 2;
      return;
    }
    this.finishNatural();
  }

  acceptCashOut(): void {
    if (this.phase !== 'CASHOUT' || this.cashOutQuote === null || this.creditedCurrentJugada) return;
    const settlement = acceptCashOut(this.cashOutQuote);
    this.cashOutDecision = 'ACCEPT';
    this.creditedCurrentJugada = true;
    this.score += settlement.creditedScore;
    this.lastResult = this.cashOutResult(settlement.creditedScore);
    this.recordHistory(this.lastResult);
    this.activeLegIndex = null;
    this.phase = 'JUGADA_RESULT';
  }

  chasePerfecta(): void {
    if (this.phase !== 'CASHOUT') return;
    this.cashOutDecision = 'CHASE';
    this.phase = 'REVEAL';
    this.activeLegIndex = 2;
  }

  continueAfterJugada(): void {
    if (this.phase !== 'JUGADA_RESULT') return;
    if (this.jugada === 1) {
      this.phase = 'CABALA';
      return;
    }
    if (this.jugada === 3) {
      this.phase = 'FECHA_RESULT';
      return;
    }
    this.beginNextJugada(3);
  }

  chooseCabala(id: CabalaId): void {
    if (this.phase !== 'CABALA') return;
    const application = applyCabala(this.board, id);
    this.board = application.board;
    this.cabalaTrigger = application.trigger;
    this.beginNextJugada(2);
  }

  setSpeed(speed: PresentationSpeed): void {
    this.speed = speed;
  }

  skipReveal(): void {
    while (this.phase === 'REVEAL') this.resolveActiveLeg();
  }

  restart(): void {
    this.board = generatePizarraBoard(this.seed);
    this.phase = 'BUILD';
    this.jugada = 1;
    this.selections = [];
    this.locked = null;
    this.plan = null;
    this.revealStates = ['UNRESOLVED', 'UNRESOLVED', 'UNRESOLVED'];
    this.activeLegIndex = null;
    this.score = 0;
    this.speed = 1;
    this.cashOutQuote = null;
    this.cashOutDecision = null;
    this.lastResult = null;
    this.history = [];
    this.cabalaTrigger = null;
    this.creditedCurrentJugada = false;
  }

  view(progress = 0): PizarraViewModel {
    const patterns = patternProgress(this.board, this.selectionsForPatterns());
    const activeCabala = this.board.activeCabalaId === null
      ? null
      : PIZARRA_CABALAS.find((cabala) => cabala.id === this.board.activeCabalaId) ?? null;
    return {
      seed: this.seed,
      phase: this.phase,
      jugada: this.jugada,
      score: this.score,
      target: this.board.targetScore,
      gap: Math.max(0, this.board.targetScore - this.score),
      speed: this.speed,
      fixtures: this.fixtureViews(),
      patterns,
      ticket: this.ticketView(),
      cashOut: this.cashOutView(),
      cabalaOffers: this.cabalaOffers,
      activeCabala,
      cabalaTrigger: this.cabalaTrigger,
      reveal: this.revealView(progress),
      lastResult: this.lastResult,
      history: [...this.history],
      final: this.phase === 'FECHA_RESULT' ? this.finalView(activeCabala) : null,
      canLock: this.phase === 'BUILD' && this.selections.length === 3,
      canSkipReveal: this.phase === 'REVEAL'
        && (this.cashOutDecision === 'CHASE' || this.revealStates.includes('MISS')),
      actionMessage: this.actionMessage(),
      scene: this.scene(progress),
    };
  }

  private beginNextJugada(number: 2 | 3): void {
    this.jugada = number;
    this.phase = 'BUILD';
    this.selections = [];
    this.locked = null;
    this.plan = null;
    this.revealStates = ['UNRESOLVED', 'UNRESOLVED', 'UNRESOLVED'];
    this.activeLegIndex = null;
    this.cashOutQuote = null;
    this.cashOutDecision = null;
    this.lastResult = null;
    this.creditedCurrentJugada = false;
  }

  private finishNatural(): void {
    if (this.locked === null || this.plan === null || this.creditedCurrentJugada) return;
    const settlement = settleJugada(this.locked, this.plan, this.speed);
    this.creditedCurrentJugada = true;
    this.score += settlement.totalScore;
    this.lastResult = this.naturalResult(settlement);
    this.recordHistory(this.lastResult);
    this.activeLegIndex = null;
    this.phase = 'JUGADA_RESULT';
  }

  private recordHistory(result: PizarraResultView): void {
    this.history.push({
      number: this.jugada,
      score: result.score,
      result: result.perfecta ? 'PERFECTA' : result.kind === 'CASHED_OUT' ? 'COBRADA' : 'RESUELTA',
      patternName: result.patternName,
      hits: result.legs.filter((leg) => leg.state === 'PEGÓ').length,
    });
  }

  private naturalResult(settlement: JugadaSettlement): PizarraResultView {
    const patternName = this.locked?.principalPattern?.name ?? null;
    const patternStatus = settlement.patternStatus === 'ACTIVE'
      ? 'ACTIVO'
      : settlement.patternStatus === 'BROKEN'
        ? 'ROTO'
        : settlement.patternStatus === 'GRAPADO'
          ? 'GRAPADO'
          : 'SIN PATRÓN';
    const legs = settlement.legs.map((leg): PizarraResultLegView => ({
      matchup: fixtureMatchup(this.board, leg.fixtureId),
      selection: OUTCOME_LABELS[leg.outcome],
      state: leg.hit ? 'PEGÓ' : 'CAYÓ',
      value: leg.value,
      scoredValue: leg.scoredValue,
      tokens: leg.tokens,
      riskLabel: RISK_LABELS[leg.risk],
      roleLabel: ROLE_LABELS[roleForRisk(leg.risk)],
      actualOutcomeLabel: OUTCOME_LABELS[leg.actualOutcome],
      explanation: leg.hit
        ? `${RISK_LABELS[leg.risk]} ${leg.tokens}/6 · SALIÓ ${OUTCOME_LABELS[leg.actualOutcome]}`
        : `${RISK_LABELS[leg.risk]} ${leg.tokens}/6 · SALIÓ ${OUTCOME_LABELS[leg.actualOutcome]} · HABÍA ${6 - leg.tokens} FICHAS EN CONTRA`,
    }));
    const breakdown = [
      ...legs.map((leg) => `${leg.selection} ${leg.state} · +${leg.scoredValue}`),
      patternName === null ? 'SIN PATRÓN' : `${patternName} ${patternStatus}`,
      ...(settlement.perfecta ? [`PERFECTA x${settlement.perfectaMultiplier}`] : []),
      `TOTAL ${settlement.totalScore}`,
    ];
    return {
      kind: 'NATURAL',
      title: settlement.perfecta ? 'PERFECTA' : 'JUGADA RESUELTA',
      score: settlement.totalScore,
      legs,
      hitValueSum: settlement.hitValueSum,
      cashOutFloor: null,
      cashOutPremium: 0,
      patternName,
      patternStatus,
      patternMultiplier: settlement.appliedPatternMultiplier,
      perfecta: settlement.perfecta,
      perfectaMultiplier: settlement.perfectaMultiplier,
      triggers: settlement.triggers,
      breakdown,
    };
  }

  private cashOutResult(score: number): PizarraResultView {
    const quote = this.cashOutQuote;
    if (quote?.available !== true) throw new Error('Cash Out result requires an available quote.');
    const legs = this.locked!.legs.map((leg, index): PizarraResultLegView => ({
      matchup: fixtureMatchup(this.board, leg.fixtureId),
      selection: OUTCOME_LABELS[leg.outcome],
      state: index < 2 ? 'PEGÓ' : 'NO REVELADA',
      value: leg.value,
      scoredValue: index < 2 ? leg.value : 0,
      tokens: leg.tokens,
      riskLabel: RISK_LABELS[leg.risk],
      roleLabel: ROLE_LABELS[roleForRisk(leg.risk)],
      actualOutcomeLabel: index < 2
        ? OUTCOME_LABELS[this.plan!.results.find((result) => result.fixtureId === leg.fixtureId)!.outcome]
        : null,
      explanation: index < 2
        ? `${RISK_LABELS[leg.risk]} ${leg.tokens}/6 · SALIÓ ${OUTCOME_LABELS[this.plan!.results.find((result) => result.fixtureId === leg.fixtureId)!.outcome]}`
        : `${RISK_LABELS[leg.risk]} ${leg.tokens}/6 · COBRADA SIN REVELAR`,
    }));
    return {
      kind: 'CASHED_OUT',
      title: 'JUGADA COBRADA',
      score,
      legs,
      hitValueSum: quote.successfulLegValue,
      cashOutFloor: quote.missScore,
      cashOutPremium: quote.futureValueSold,
      patternName: this.locked!.principalPattern?.name ?? null,
      patternStatus: 'COBRADO',
      patternMultiplier: 1,
      perfecta: false,
      perfectaMultiplier: 1,
      triggers: [],
      breakdown: [
        ...legs.map((leg) => `${leg.selection} ${leg.state} · +${leg.scoredValue}`),
        `PISO ${quote.missScore}`,
        `FUTURO VENDIDO +${quote.futureValueSold}`,
        `COBRADO ${score}`,
      ],
    };
  }

  private fixtureViews(): readonly PizarraFixtureView[] {
    const changedIds = new Set(this.cabalaTrigger?.affectedFixtureIds ?? []);
    const lockedPhase = this.phase !== 'BUILD';
    const activeEffect = this.board.activeCabalaId === null
      ? null
      : PIZARRA_CABALAS.find((cabala) => cabala.id === this.board.activeCabalaId)?.effect ?? null;
    return this.board.fixtures.map((fixture) => ({
      id: fixture.id,
      localName: fixture.local.name,
      localShort: fixture.local.shortName,
      visitanteName: fixture.visitante.name,
      visitanteShort: fixture.visitante.shortName,
      changedByCabala: changedIds.has(fixture.id),
      changeLabel: changedIds.has(fixture.id)
        ? activeEffect?.kind === 'MUTATE_WEAKEST_DRAW'
          ? 'RUEDA MODIFICADA'
          : 'VALOR MODIFICADO'
        : null,
      markets: PIZARRA_OUTCOMES.map((outcome) => {
        const market = fixture.markets[outcome];
        const preview = previewSelectionDecision(this.board, this.selections, {
          fixtureId: fixture.id,
          outcome,
        });
        const role = preview.role;
        const pace = this.paceTarget();
        return {
          outcome,
          label: OUTCOME_LABELS[outcome],
          tokens: market.tokens,
          value: market.value,
          risk: market.risk,
          riskLabel: RISK_LABELS[market.risk],
          roleLabel: ROLE_LABELS[role],
          roleVerb: ROLE_VERBS[role],
          probabilityLabel: `${market.tokens}/6`,
          againstTokens: preview.againstTokens,
          expectedContribution: preview.expectedContribution,
          patternCue: patternCue(preview.patternImpact),
          patternImpact: preview.patternImpact.kind,
          projectedPerfectScore: preview.projectedPerfectScore,
          paceDelta: preview.projectedPerfectScore === null ? null : preview.projectedPerfectScore - pace,
          selected: this.selections.some((selection) => selection.fixtureId === fixture.id && selection.outcome === outcome),
          disabled: lockedPhase || !preview.legal,
          cabalaChanged: changedIds.has(fixture.id)
            && (activeEffect?.kind === 'BOOST_VISITOR_VALUE'
              ? outcome === 'VISITANTE'
              : activeEffect?.kind === 'MUTATE_WEAKEST_DRAW'
                ? outcome === 'EMPATE'
                : activeEffect?.kind === 'BOOST_RISK_VALUE'
                  ? market.risk === activeEffect.risk
                  : false),
        };
      }),
    }));
  }

  private selectionsForPatterns(): readonly PizarraSelection[] {
    return this.locked?.legs.map(({ fixtureId, outcome }) => ({ fixtureId, outcome })) ?? this.selections;
  }

  private ticketView(): PizarraTicketView {
    const draftPattern = principalPattern(this.board, this.selections);
    const draftLegs = this.selections.map((selection, index) => {
      const market = this.board.fixtures.find((fixture) => fixture.id === selection.fixtureId)!.markets[selection.outcome];
      return {
        ...selection,
        order: (index + 1) as 1 | 2 | 3,
        value: market.value,
        tokens: market.tokens,
        risk: market.risk,
      };
    });
    const source = this.locked?.legs ?? draftLegs;
    const legs = source.map((leg, index): PizarraTicketLegView => {
      const reveal = this.revealStates[index] ?? 'UNRESOLVED';
      const planResult = reveal === 'UNRESOLVED'
        ? null
        : this.plan?.results.find((result) => result.fixtureId === leg.fixtureId)?.outcome ?? null;
      const state = this.lastResult?.kind === 'CASHED_OUT'
        ? index < 2 ? 'HIT' : 'CASHED'
        : reveal === 'HIT'
          ? 'HIT'
          : reveal === 'MISS'
            ? 'MISS'
            : this.phase === 'REVEAL' && this.activeLegIndex === index
              ? 'ACTIVE'
              : 'PENDING';
      return {
        order: leg.order,
        fixtureId: leg.fixtureId,
        matchup: fixtureMatchup(this.board, leg.fixtureId),
        outcome: leg.outcome,
        outcomeLabel: OUTCOME_LABELS[leg.outcome],
        value: leg.value,
        tokens: leg.tokens,
        riskLabel: RISK_LABELS[leg.risk],
        roleLabel: ROLE_LABELS[roleForRisk(leg.risk)],
        state,
        actualOutcomeLabel: planResult === null ? null : OUTCOME_LABELS[planResult],
      };
    });
    const pattern = this.locked?.principalPattern ?? draftPattern;
    const baseValueSum = source.reduce((sum, leg) => sum + leg.value, 0);
    const paceTarget = this.paceTarget();
    const perfectPotentialScore = this.locked?.perfectPotentialScore
      ?? (this.selections.length === 3
        ? Math.round(baseValueSum * (pattern?.multiplier ?? 1) * PIZARRA_TUNING.perfectaMultiplier)
        : null);
    const paceDelta = perfectPotentialScore === null ? null : perfectPotentialScore - paceTarget;
    return {
      state: this.lastResult?.kind === 'CASHED_OUT'
        ? 'CASHED'
        : this.lastResult !== null
          ? 'RESOLVED'
          : this.locked !== null
            ? 'LOCKED'
            : source.length === 0 ? 'EMPTY' : 'DRAFT',
      legCount: source.length,
      legs,
      hitValueSum: this.lastResult?.hitValueSum ?? 0,
      baseValueSum,
      patternName: pattern?.name ?? null,
      patternMultiplier: pattern?.multiplier ?? 1,
      perfectPotentialScore,
      paceTarget,
      paceDelta,
      paceStatus: this.score >= this.board.targetScore
        ? 'TARGET_COVERED'
        : paceDelta === null
          ? 'OPEN'
          : paceDelta >= 0 ? 'ON_PACE' : 'SHORT',
      roleSummary: roleSummary(source.map((leg) => roleForRisk(leg.risk))),
    };
  }

  private cashOutView(): PizarraCashOutView | null {
    if (this.phase !== 'CASHOUT' || this.cashOutQuote?.available !== true || this.locked === null) return null;
    const last = this.locked.legs[2]!;
    const cashOutScoreAfter = this.score + this.cashOutQuote.bankedNow;
    const missScoreAfter = this.score + this.cashOutQuote.missScore;
    const chaseScoreAfter = this.score + this.cashOutQuote.chasePotentialScore;
    return {
      bankedNow: this.cashOutQuote.bankedNow,
      successfulLegValue: this.cashOutQuote.successfulLegValue,
      missScore: this.cashOutQuote.missScore,
      futureValueSold: this.cashOutQuote.futureValueSold,
      upsideOverOffer: this.cashOutQuote.upsideOverOffer,
      patternStatus: this.cashOutQuote.patternStatus === 'CHASE_ACTIVE' ? 'PATRÓN EN JUEGO' : 'SIN PATRÓN',
      activePatternName: this.locked.principalPattern?.name ?? null,
      activePatternMultiplier: this.locked.principalPattern?.multiplier ?? 1,
      perfectaMultiplier: 2,
      chasePotentialScore: this.cashOutQuote.chasePotentialScore,
      lastLegTokens: this.cashOutQuote.lastLegTokens,
      lastLegProbabilityLabel: `${this.cashOutQuote.lastLegTokens} de 6 fichas`,
      lastLegRiskLabel: RISK_LABELS[last.risk],
      lastLegMatchup: fixtureMatchup(this.board, last.fixtureId),
      lastLegSelection: OUTCOME_LABELS[last.outcome],
      cashOutScoreAfter,
      missScoreAfter,
      chaseScoreAfter,
      cashOutGapAfter: Math.max(0, this.board.targetScore - cashOutScoreAfter),
      missGapAfter: Math.max(0, this.board.targetScore - missScoreAfter),
      chaseGapAfter: Math.max(0, this.board.targetScore - chaseScoreAfter),
      protectionLabel: this.cashOutQuote.missScore > this.cashOutQuote.successfulLegValue
        ? `BOLETO GRAPADO · PISO ${this.cashOutQuote.successfulLegValue} → ${this.cashOutQuote.missScore}`
        : null,
    };
  }

  private revealView(progress: number): PizarraRevealView | null {
    if (this.phase !== 'REVEAL' || this.locked === null || this.plan === null || this.activeLegIndex === null) return null;
    const leg = this.locked.legs[this.activeLegIndex]!;
    const planned = this.plan.results.find((result) => result.fixtureId === leg.fixtureId)!;
    const normalizedProgress = Math.max(0, Math.min(1, progress));
    const beat = revealBeat(normalizedProgress);
    const copy = beatCopy(planned.highlight, beat);
    const beatIndex = (beat === 'ENCUADRE' ? 0 : beat === 'ATAQUE' ? 1 : beat === 'PELIGRO' ? 2 : 3) as 0 | 1 | 2 | 3;
    const missCount = this.revealStates.filter((state) => state === 'MISS').length;
    const momentumLabel = missCount > 0
      ? 'PATRÓN ROTO · CADA ACIERTO SUMA'
      : this.activeLegIndex === 0
        ? 'PERFECTA VIVA · TRES PATAS'
        : this.activeLegIndex === 1
          ? 'UNA BANCADA · FALTAN DOS'
          : 'DOS BANCADAS · TODO EN ESTA PATA';
    return {
      legNumber: leg.order,
      matchup: fixtureMatchup(this.board, leg.fixtureId),
      selection: OUTCOME_LABELS[leg.outcome],
      value: leg.value,
      tokens: leg.tokens,
      riskLabel: RISK_LABELS[leg.risk],
      roleLabel: ROLE_LABELS[roleForRisk(leg.risk)],
      eventTitle: copy[0],
      eventLine: copy[1],
      beat,
      beatIndex,
      momentumLabel,
      needText: `NECESITA ${OUTCOME_LABELS[leg.outcome]}`,
      progressPercent: Math.round(normalizedProgress * 100),
      state: 'REVELANDO',
    };
  }

  private finalView(activeCabala: CabalaDefinition | null): PizarraFinalView {
    const reachedTarget = this.score >= this.board.targetScore;
    return {
      reachedTarget,
      score: this.score,
      target: this.board.targetScore,
      gap: reachedTarget ? this.score - this.board.targetScore : this.board.targetScore - this.score,
      title: reachedTarget ? 'OBJETIVO CUMPLIDO' : 'LA PIZARRA SE CIERRA',
      activeCabala,
      history: [...this.history],
      bestJugada: Math.max(0, ...this.history.map((entry) => entry.score)),
    };
  }

  private actionMessage(): string {
    if (this.phase === 'BUILD') {
      const rows = patternProgress(this.board, this.selections);
      const active = rows.find((row) => row.principal);
      if (active) return `${active.pattern.name} x${active.effectiveMultiplier} · BLOQUEÁ`;
      const closest = [...rows]
        .filter((row) => row.current > 0 && row.possible)
        .sort((left, right) =>
          right.current / right.required - left.current / left.required
          || right.effectiveMultiplier - left.effectiveMultiplier,
        )[0];
      if (this.selections.length === 3) return 'SIN PATRÓN · SOLO SUMAN LAS PATAS';
      if (closest) return `${closest.pattern.name} · ${closest.needText}`;
      return `ELEGÍ ${3 - this.selections.length} RESULTADO${3 - this.selections.length === 1 ? '' : 'S'} MÁS`;
    }
    if (this.phase === 'REVEAL') return `PATA ${(this.activeLegIndex ?? 0) + 1} EN LA TELE`;
    if (this.phase === 'CASHOUT') return 'COBRÁ CON PREMIO O AGUANTÁ';
    if (this.phase === 'CABALA') return 'ELEGÍ QUÉ PARTE DE LA MÁQUINA ROMPER';
    if (this.phase === 'JUGADA_RESULT') return this.jugada === 3 ? 'CERRÁ LA FECHA' : 'PREPARÁ LA PRÓXIMA JUGADA';
    return this.score >= this.board.targetScore ? 'LA MÁQUINA ABRE' : 'LA MÁQUINA SE QUEDA CON EL OBJETIVO';
  }

  private paceTarget(): number {
    const gap = Math.max(0, this.board.targetScore - this.score);
    if (gap === 0) return 0;
    return Math.ceil(gap / (4 - this.jugada));
  }

  private scene(progress: number): PizarraPublicScene {
    const phase = this.phase === 'REVEAL'
      ? 'reveal'
      : this.phase === 'CASHOUT'
        ? 'cashout'
        : this.phase === 'JUGADA_RESULT' || this.phase === 'FECHA_RESULT'
          ? 'result'
          : 'build';
    const currentPlan = this.phase !== 'REVEAL'
      || this.activeLegIndex === null
      || this.locked === null
      || this.plan === null
      ? null
      : this.plan.results.find((result) => result.fixtureId === this.locked!.legs[this.activeLegIndex!]!.fixtureId) ?? null;
    const resultOutcome: PizarraLegVisualResult = this.phase === 'JUGADA_RESULT'
      ? this.lastResult?.kind === 'CASHED_OUT'
        ? 'pending'
        : this.lastResult?.perfecta ? 'hit' : 'miss'
      : 'pending';
    return {
      phase,
      sceneKey: `${this.seed}:jugada-${this.jugada}:leg-${this.activeLegIndex ?? 'none'}`,
      activeLegIndex: this.phase === 'REVEAL' ? this.activeLegIndex : null,
      outcome: resultOutcome,
      legResults: this.revealStates.map(revealToVisual),
      highlight: currentPlan === null ? 'idle' : HIGHLIGHT_MAP[currentPlan.highlight],
      progress: Math.max(0, Math.min(1, progress)),
    };
  }
}

export const createPizarraSession = (seed: string): PizarraSession => new PizarraSession(seed);
