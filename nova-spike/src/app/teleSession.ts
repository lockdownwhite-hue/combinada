import {
  applyCashOutCabalas,
  applySettlementCabalas,
  cabalaSynergy,
  type CabalaDefinition,
  type CabalaSynergy,
  type CabalaTrigger,
} from '../core/cabalas';
import { evaluateCashOutOpportunity, type CashOutQuote, type PublicCashOutLeg } from '../core/cashOut';
import { cashOutGame, creditCabalaGame, settleGame } from '../core/game';
import {
  createTimelinePlan,
  revealTimeline,
  scoreOutcome,
  type MatchEvent,
  type MatchEventType,
  type PublicMatchSnapshot,
  type PublicTimelineSnapshot,
  type TimelinePlan,
} from '../core/timeline';
import { RUN_TUNING } from '../core/tuning';
import type { FechaNumber, Fixture, GameState, Outcome, Selection } from '../core/types';
import type { LiveLegRead, TicketLegViewModel, TicketViewModel } from './builderSession';

export type TelePhase = 'RUNNING' | 'OFFER' | 'AFTER_DECISION' | 'SETTLED';
export type CashOutDecision = 'ACCEPTED' | 'REJECTED';
export type MatchPhaseLabel = 'PRIMER TIEMPO' | 'SEGUNDO TIEMPO' | 'CIERRE';

export interface LiveMatchViewModel {
  readonly fixtureId: string;
  readonly localShortName: string;
  readonly visitanteShortName: string;
  readonly localScore: number;
  readonly visitanteScore: number;
  readonly selectedOutcome: string;
  readonly status: LiveLegRead;
  readonly condition: string;
}

export interface CurrentEventViewModel {
  readonly fixtureId: string;
  readonly checkpointIndex: number;
  readonly minute: number;
  readonly type: MatchEventType;
  readonly match: string;
  readonly previousScore: string;
  readonly currentScore: string;
  readonly scoreChanged: boolean;
  readonly flavor: string;
  readonly legImpact: string;
}

export interface CashOutViewModel {
  readonly stake: number;
  readonly amount: number;
  readonly potentialReturn: number;
  readonly unresolvedLegs: number;
  readonly reason: string;
  readonly baseAmount: number;
  readonly cabalaBonus: number;
  readonly cabalaImpact: string | null;
  readonly saldoAfterAccepting: number;
  readonly acceptQuotaMessage: string;
  readonly saldoIfWinning: number;
  readonly holdQuotaMessage: string;
  readonly holdCabalaBonus: number;
  readonly isFallback: boolean;
  readonly upsideSacrificed: number;
  readonly offerMultiple: string;
  readonly buildName: string | null;
}

export interface TicketPulseViewModel {
  readonly alive: number;
  readonly favorable: number;
  readonly threatened: number;
  readonly open: number;
  readonly label: string;
}

export interface SettlementLegViewModel {
  readonly fixtureId: string;
  readonly fixture: string;
  readonly selectedOutcome: string;
  readonly finalScore: string;
  readonly result: 'PEGÓ' | 'CAYÓ';
  readonly cause: string;
}

export interface SettlementViewModel {
  readonly result: 'PEGÓ' | 'CAYÓ' | 'COBRADO';
  readonly creditedAmount: number;
  readonly saldoBefore: number;
  readonly saldoAfter: number;
  readonly potentialReturn: number;
  readonly legs: readonly SettlementLegViewModel[];
}

export interface TeleViewModel {
  readonly phase: TelePhase;
  readonly minute: number;
  readonly eventTitle: string;
  readonly eventType: MatchEventType;
  readonly event: CurrentEventViewModel;
  readonly matchPhase: MatchPhaseLabel;
  readonly progress: number;
  readonly matches: readonly LiveMatchViewModel[];
  readonly ticket: TicketViewModel;
  readonly saldo: number;
  readonly actionMessage: string;
  readonly cashOut: CashOutViewModel | null;
  readonly settlement: SettlementViewModel | null;
  readonly canSkip: boolean;
  readonly cabalaTriggers: readonly CabalaTrigger[];
  readonly featuredFixtureId: string;
  readonly ticketPulse: TicketPulseViewModel;
  readonly synergy: CabalaSynergy | null;
}

export interface FechaRunResult {
  readonly fecha: FechaNumber;
  readonly result: 'PEGÓ' | 'CAYÓ' | 'COBRADO';
  readonly stake: number;
  readonly potentialReturn: number;
  readonly baseCredit: number;
  readonly cabalaCredit: number;
  readonly creditedAmount: number;
  readonly saldoBeforeFecha: number;
  readonly saldoAfter: number;
  readonly cashOutDecision: 'COBRAR' | 'SEGUIR';
  readonly triggers: readonly CabalaTrigger[];
}

function displayOutcome(outcome: Outcome): string {
  return outcome === 'LOCAL' ? 'Local' : outcome === 'VISITANTE' ? 'Visitante' : 'X';
}

export function classifyLiveLeg(
  selection: Outcome,
  localScore: number,
  visitanteScore: number,
  isFinal: boolean,
): LiveLegRead {
  const current = scoreOutcome(localScore, visitanteScore);
  if (isFinal) return current === selection ? 'PEGÓ' : 'CAYÓ';
  if (current === selection) return 'A FAVOR';
  if (current === 'EMPATE' && selection !== 'EMPATE') return 'ABIERTA';
  return 'EN RIESGO';
}

export function describeLegRequirement(
  selection: Outcome,
  localScore: number,
  visitanteScore: number,
  isFinal: boolean,
): string {
  const status = classifyLiveLeg(selection, localScore, visitanteScore, isFinal);
  if (isFinal) return explainFinalLeg(selection, localScore, visitanteScore);
  if (status === 'A FAVOR') {
    if (selection === 'EMPATE') return `empate ${localScore}–${visitanteScore}`;
    const winnerGoals = selection === 'LOCAL' ? localScore : visitanteScore;
    const loserGoals = selection === 'LOCAL' ? visitanteScore : localScore;
    return `gana ${winnerGoals}–${loserGoals}`;
  }
  if (selection === 'EMPATE') {
    const difference = Math.abs(localScore - visitanteScore);
    return `necesita ${difference} ${difference === 1 ? 'gol' : 'goles'}`;
  }
  const selectedScore = selection === 'LOCAL' ? localScore : visitanteScore;
  const rivalScore = selection === 'LOCAL' ? visitanteScore : localScore;
  const goalsNeeded = rivalScore - selectedScore + 1;
  return goalsNeeded === 1 ? 'necesita 1 gol' : `necesita ${goalsNeeded} goles`;
}

export function explainFinalLeg(selection: Outcome, localScore: number, visitanteScore: number): string {
  const won = scoreOutcome(localScore, visitanteScore) === selection;
  if (selection === 'EMPATE') return won ? 'Terminó empatado.' : 'No terminó empatado.';
  const side = selection === 'LOCAL' ? 'El local' : 'El visitante';
  return won ? `${side} ganó.` : `${side} no ganó.`;
}

function flavorFor(type: MatchEventType): string {
  if (type === 'GOL') return 'La red se mueve y cambia la combinada.';
  if (type === 'VAR') return 'El árbitro espera la pantalla.';
  if (type === 'TARJETA') return 'El partido se carga de tensión.';
  if (type === 'DESCANSO') return 'Queda un tiempo para salvar el boleto.';
  if (type === 'FINAL') return 'No queda tiempo para corregir.';
  if (type === 'INICIO') return 'La fecha ya está en juego.';
  return 'La pelota pasa cerca.';
}

function eventPriority(type: MatchEventType): number {
  return ({ GOL: 7, FINAL: 6, VAR: 5, TARJETA: 4, DESCANSO: 3, OCASIÓN: 2, INICIO: 1 })[type];
}

function matchPhase(minute: number): MatchPhaseLabel {
  return minute < 45 ? 'PRIMER TIEMPO' : minute < 73 ? 'SEGUNDO TIEMPO' : 'CIERRE';
}

function currentEvent(
  snapshot: PublicTimelineSnapshot,
  selections: readonly Selection[],
): CurrentEventViewModel {
  const selectionByFixture = new Map(selections.map((selection) => [selection.fixtureId, selection]));
  const selectedMatches = snapshot.matches.filter((match) => selectionByFixture.has(match.fixtureId));
  const highestPriority = Math.max(...selectedMatches.map((match) => eventPriority(match.currentEvent)));
  const candidates = selectedMatches.filter((match) => eventPriority(match.currentEvent) === highestPriority);
  const match = candidates[snapshot.checkpointIndex % candidates.length]!;
  const selection = selectionByFixture.get(match.fixtureId)!;
  const current = match.revealedEvents.at(-1)!;
  const previous = match.revealedEvents.at(-2) ?? current;
  const previousStatus = classifyLiveLeg(selection.outcome, previous.localScore, previous.visitanteScore, false);
  const currentStatus = classifyLiveLeg(selection.outcome, current.localScore, current.visitanteScore, match.isFinal);
  const outcome = displayOutcome(selection.outcome).toUpperCase();
  const legImpact = previousStatus === currentStatus
    ? `La pata ${outcome} sigue ${currentStatus}.`
    : `La pata ${outcome} pasa de ${previousStatus} a ${currentStatus}.`;
  return Object.freeze({
    fixtureId: match.fixtureId,
    checkpointIndex: snapshot.checkpointIndex,
    minute: snapshot.minute,
    type: current.type,
    match: `${match.localShortName} — ${match.visitanteShortName}`,
    previousScore: `${previous.localScore}–${previous.visitanteScore}`,
    currentScore: `${current.localScore}–${current.visitanteScore}`,
    scoreChanged: previous.localScore !== current.localScore || previous.visitanteScore !== current.visitanteScore,
    flavor: flavorFor(current.type),
    legImpact,
  });
}

function selectedFixtureMap(fixtures: readonly Fixture[]): Map<string, Fixture> {
  return new Map(fixtures.map((fixture) => [fixture.id, fixture]));
}

function buildCashOutLeg(fixture: Fixture, match: PublicMatchSnapshot, selection: Selection): PublicCashOutLeg {
  return {
    selection: selection.outcome,
    lockedProbability: fixture.probabilities[selection.outcome],
    localScore: match.localScore,
    visitanteScore: match.visitanteScore,
    isFinal: match.isFinal,
  };
}

export function quotaContextMessage(saldo: number, quota: number): string {
  return saldo >= quota ? 'ALCANZA LA CUOTA' : `TODAVÍA FALTAN ${quota - saldo}`;
}

function settlementLeg(
  selection: Selection,
  fixture: Fixture,
  match: PublicMatchSnapshot,
): SettlementLegViewModel {
  const won = scoreOutcome(match.localScore, match.visitanteScore) === selection.outcome;
  return Object.freeze({
    fixtureId: selection.fixtureId,
    fixture: `${fixture.local.shortName} — ${fixture.visitante.shortName}`,
    selectedOutcome: displayOutcome(selection.outcome),
    finalScore: `${match.localScore}–${match.visitanteScore}`,
    result: won ? 'PEGÓ' : 'CAYÓ',
    cause: explainFinalLeg(selection.outcome, match.localScore, match.visitanteScore),
  });
}

export class TeleSession {
  private readonly plan: TimelinePlan;
  private checkpointIndex = 0;
  private phase: TelePhase = 'RUNNING';
  private decision: CashOutDecision | null = null;
  private offer: CashOutViewModel | null = null;
  private summary: SettlementViewModel | null = null;
  private saldoBeforeSettlement: number | null = null;
  private readonly triggers: CabalaTrigger[] = [];
  private baseCredit = 0;
  private cabalaCredit = 0;
  private readonly saldoBeforeFecha: number;
  private readonly activeCabalas: readonly CabalaDefinition[];

  constructor(
    private game: GameState,
    activeCabalas: readonly CabalaDefinition[] = [],
    private readonly fecha: FechaNumber = 1,
  ) {
    if (game.boleto === null) throw new Error('La Tele requiere un boleto confirmado.');
    this.plan = createTimelinePlan(game.seed, game.fecha, game.plannedResults);
    this.saldoBeforeFecha = game.saldo + game.boleto.stake;
    this.activeCabalas = Object.freeze([...activeCabalas]);
  }

  advance(): boolean {
    if (this.phase === 'OFFER' || this.phase === 'SETTLED') return false;
    if (this.checkpointIndex >= this.plan.checkpoints.length - 1) return false;
    this.checkpointIndex += 1;
    if (this.decision === null) {
      const opportunity = this.currentOpportunity();
      if (opportunity.shouldOffer) {
        this.offer = this.createOffer(opportunity.quote, opportunity.isFallback);
        this.phase = 'OFFER';
        return false;
      }
    }
    if (this.checkpointIndex === this.plan.checkpoints.length - 1) {
      this.finish();
      return false;
    }
    return true;
  }

  acceptCashOut(): void {
    if (this.phase !== 'OFFER' || this.offer === null || this.decision !== null) return;
    this.saldoBeforeSettlement = this.game.saldo;
    this.game = cashOutGame(this.game, this.offer.amount);
    this.baseCredit = this.offer.baseAmount;
    this.cabalaCredit = this.offer.cabalaBonus;
    this.decision = 'ACCEPTED';
    this.phase = 'AFTER_DECISION';
  }

  rejectCashOut(): void {
    if (this.phase !== 'OFFER' || this.decision !== null) return;
    this.decision = 'REJECTED';
    this.phase = 'AFTER_DECISION';
  }

  skipToFinal(): void {
    if (this.phase !== 'AFTER_DECISION') return;
    while (this.advance()) {
      // The immutable plan advances without consuming RNG.
    }
  }

  view(): TeleViewModel {
    const boleto = this.game.boleto!;
    const snapshot = revealTimeline(this.plan, this.checkpointIndex);
    const event = currentEvent(snapshot, boleto.selections);
    const byMatch = new Map(snapshot.matches.map((match) => [match.fixtureId, match]));
    const byFixture = selectedFixtureMap(this.game.fecha.fixtures);
    const matches = boleto.selections.map((selection) => {
      const match = byMatch.get(selection.fixtureId)!;
      return {
        fixtureId: selection.fixtureId,
        localShortName: match.localShortName,
        visitanteShortName: match.visitanteShortName,
        localScore: match.localScore,
        visitanteScore: match.visitanteScore,
        selectedOutcome: displayOutcome(selection.outcome),
        status: classifyLiveLeg(selection.outcome, match.localScore, match.visitanteScore, match.isFinal),
        condition: describeLegRequirement(selection.outcome, match.localScore, match.visitanteScore, match.isFinal),
      };
    });
    const legs: TicketLegViewModel[] = boleto.selections.map((selection) => {
      const fixture = byFixture.get(selection.fixtureId)!;
      const match = byMatch.get(selection.fixtureId)!;
      return {
        id: selection.fixtureId,
        match: `${fixture.local.shortName} / ${fixture.visitante.shortName}`,
        outcome: displayOutcome(selection.outcome),
        cuota: fixture.cuotas[selection.outcome].toFixed(2),
        liveStatus: classifyLiveLeg(selection.outcome, match.localScore, match.visitanteScore, match.isFinal),
        currentScore: `${match.localScore}–${match.visitanteScore}`,
        requirement: describeLegRequirement(selection.outcome, match.localScore, match.visitanteScore, match.isFinal),
        isAffected: event.fixtureId === selection.fixtureId,
      };
    });
    const favorable = matches.filter((match) => match.status === 'A FAVOR' || match.status === 'PEGÓ').length;
    const threatened = matches.filter((match) => match.status === 'EN RIESGO' || match.status === 'CAYÓ').length;
    const open = matches.filter((match) => match.status === 'ABIERTA').length;
    const alive = matches.filter((match) => match.status !== 'CAYÓ').length;
    const pulseLabel = threatened > 0
      ? `${alive} VIVAS · ${threatened} EN PELIGRO`
      : favorable > 0
        ? `${favorable} A FAVOR · ${open} ABIERTAS`
        : `${alive} PATAS SIGUEN VIVAS`;

    return {
      phase: this.phase,
      minute: snapshot.minute,
      eventTitle: event.type,
      eventType: event.type,
      event,
      matchPhase: matchPhase(snapshot.minute),
      progress: Math.round((snapshot.minute / 90) * 100),
      matches,
      ticket: {
        state: this.decision === 'ACCEPTED' ? 'CASHED' : this.phase === 'SETTLED' ? 'SETTLED' : 'PRINTED',
        legs,
        combinedCuota: boleto.combinedCuota.toFixed(2),
        stake: boleto.stake,
        potentialReturn: boleto.potentialReturn,
        remainingSaldo: this.game.saldo,
        strategyLabel: 'BOLETO EN VIVO',
        riskLabel: boleto.combinedCuota < 4.5 ? 'FIRME' : boleto.combinedCuota < 10 ? 'TENSO' : 'BRAVO',
        legCountLabel: `${boleto.selections.length}/3 PATAS`,
      },
      saldo: this.game.saldo,
      actionMessage: this.actionMessage(),
      cashOut: this.phase === 'OFFER' ? this.offer : null,
      settlement: this.summary,
      canSkip: this.phase === 'AFTER_DECISION',
      cabalaTriggers: Object.freeze([...this.triggers]),
      featuredFixtureId: event.fixtureId,
      ticketPulse: Object.freeze({ alive, favorable, threatened, open, label: pulseLabel }),
      synergy: cabalaSynergy(this.activeCabalas),
    };
  }

  result(): FechaRunResult {
    if (this.phase !== 'SETTLED' || this.summary === null) throw new Error('La Fecha todavía no terminó.');
    return Object.freeze({
      fecha: this.fecha,
      result: this.summary.result,
      stake: this.game.boleto!.stake,
      potentialReturn: this.game.boleto!.potentialReturn,
      baseCredit: this.baseCredit,
      cabalaCredit: this.cabalaCredit,
      creditedAmount: this.baseCredit + this.cabalaCredit,
      saldoBeforeFecha: this.saldoBeforeFecha,
      saldoAfter: this.game.saldo,
      cashOutDecision: this.decision === 'ACCEPTED' ? 'COBRAR' : 'SEGUIR',
      triggers: Object.freeze([...this.triggers]),
    });
  }

  private currentOpportunity(): ReturnType<typeof evaluateCashOutOpportunity> {
    const boleto = this.game.boleto!;
    const snapshot = revealTimeline(this.plan, this.checkpointIndex);
    const matches = new Map(snapshot.matches.map((match) => [match.fixtureId, match]));
    const fixtures = selectedFixtureMap(this.game.fecha.fixtures);
    return evaluateCashOutOpportunity({
      minute: snapshot.minute,
      stake: boleto.stake,
      potentialReturn: boleto.potentialReturn,
      legs: boleto.selections.map((selection) => buildCashOutLeg(
        fixtures.get(selection.fixtureId)!,
        matches.get(selection.fixtureId)!,
        selection,
      )),
    });
  }

  private createOffer(quote: CashOutQuote, isFallback: boolean): CashOutViewModel {
    const boleto = this.game.boleto!;
    const modified = applyCashOutCabalas(
      this.activeCabalas,
      quote.amount,
      boleto.potentialReturn,
      boleto.selections,
    );
    for (const trigger of modified.triggers) {
      if (!this.triggers.some((existing) => existing.message === trigger.message)) this.triggers.push(trigger);
    }
    const hypotheticalResults = Object.freeze(Object.fromEntries(
      boleto.selections.map((selection) => [selection.fixtureId, selection.outcome]),
    )) as Readonly<Record<string, Outcome>>;
    const holdEffect = applySettlementCabalas(this.activeCabalas, {
      result: 'WIN',
      stake: boleto.stake,
      potentialReturn: boleto.potentialReturn,
      selections: boleto.selections,
      fixtures: this.game.fecha.fixtures,
      finalResults: hypotheticalResults,
    });
    const saldoAfterAccepting = this.game.saldo + modified.amount;
    const saldoIfWinning = this.game.saldo + boleto.potentialReturn + holdEffect.bonus;
    return Object.freeze({
      stake: boleto.stake,
      amount: modified.amount,
      potentialReturn: boleto.potentialReturn,
      unresolvedLegs: quote.unresolvedLegs,
      reason: quote.reason,
      baseAmount: quote.amount,
      cabalaBonus: modified.bonus,
      cabalaImpact: modified.triggers.length > 0
        ? modified.triggers.map((trigger) => trigger.message).join(' / ')
        : null,
      saldoAfterAccepting,
      acceptQuotaMessage: quotaContextMessage(saldoAfterAccepting, RUN_TUNING.finalQuota),
      saldoIfWinning,
      holdQuotaMessage: quotaContextMessage(saldoIfWinning, RUN_TUNING.finalQuota),
      holdCabalaBonus: holdEffect.bonus,
      isFallback,
      upsideSacrificed: Math.max(0, boleto.potentialReturn + holdEffect.bonus - modified.amount),
      offerMultiple: `x${(modified.amount / Math.max(1, boleto.stake)).toFixed(1)} TU APUESTA`,
      buildName: cabalaSynergy(this.activeCabalas)?.name ?? null,
    });
  }

  private finish(): void {
    const boleto = this.game.boleto!;
    if (this.decision !== 'ACCEPTED') {
      this.saldoBeforeSettlement = this.game.saldo;
      this.game = settleGame(this.game);
      this.baseCredit = this.game.settlement!.returnAmount;
      const effect = applySettlementCabalas(this.activeCabalas, {
        result: this.game.settlement!.outcome === 'WIN' ? 'WIN' : 'LOSS',
        stake: boleto.stake,
        potentialReturn: boleto.potentialReturn,
        selections: boleto.selections,
        fixtures: this.game.fecha.fixtures,
        finalResults: this.game.plannedResults,
      });
      this.cabalaCredit = effect.bonus;
      this.triggers.push(...effect.triggers);
      this.game = creditCabalaGame(this.game, effect.bonus);
    }
    const snapshot = revealTimeline(this.plan, this.checkpointIndex);
    const finalMatches = new Map(snapshot.matches.map((match) => [match.fixtureId, match]));
    const fixtures = selectedFixtureMap(this.game.fecha.fixtures);
    const result = this.game.settlement!.outcome === 'CASHED_OUT'
      ? 'COBRADO'
      : this.game.settlement!.outcome === 'WIN' ? 'PEGÓ' : 'CAYÓ';
    this.summary = Object.freeze({
      result,
      creditedAmount: this.baseCredit + this.cabalaCredit,
      saldoBefore: this.saldoBeforeSettlement!,
      saldoAfter: this.game.saldo,
      potentialReturn: boleto.potentialReturn,
      legs: Object.freeze(boleto.selections.map((selection) => settlementLeg(
        selection,
        fixtures.get(selection.fixtureId)!,
        finalMatches.get(selection.fixtureId)!,
      ))),
    });
    this.phase = 'SETTLED';
  }

  private actionMessage(): string {
    if (this.phase === 'OFFER') return 'COBRÁ AHORA O AGUANTÁ';
    if (this.phase === 'AFTER_DECISION') return this.decision === 'ACCEPTED' ? 'BOLETO COBRADO' : 'SEGUÍ HASTA EL FINAL';
    if (this.phase === 'SETTLED') {
      if (this.summary?.result === 'PEGÓ') return 'PEGÓ LA COMBINADA';
      if (this.summary?.result === 'CAYÓ') return 'SE CAYÓ EL BOLETO';
      return 'BOLETO COBRADO';
    }
    return 'MIRÁ CÓMO VIVE EL BOLETO';
  }
}

export function createTeleSession(
  game: GameState,
  activeCabalas: CabalaDefinition | readonly CabalaDefinition[] | null = null,
  fecha: FechaNumber = 1,
): TeleSession {
  const loadout = activeCabalas === null ? [] : Array.isArray(activeCabalas) ? activeCabalas : [activeCabalas as CabalaDefinition];
  return new TeleSession(game, loadout, fecha);
}
