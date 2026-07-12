import {
  createBoleto,
  generateGame,
  placeBoleto,
} from '../core/game';
import {
  cabalaRelevance,
  cabalaSynergy,
  marketRole,
  type CabalaDefinition,
  type CabalaSynergy,
} from '../core/cabalas';
import { RUN_TUNING } from '../core/tuning';
import { OUTCOMES } from '../core/types';
import type { ConfirmedBoleto, FechaNumber, Fixture, GameState, Outcome, Selection, Team } from '../core/types';
import { createTeleSession, type TeleSession } from './teleSession';

type MarketLabel = 'LOCAL' | 'X' | 'VISITANTE';
type MarketClassification = 'Favorito' | 'Parejo' | 'Sorpresa';

export interface TeamViewModel {
  readonly name: string;
  readonly fuerzaSteps: readonly boolean[];
  readonly fuerzaLabel: string;
  readonly racha: readonly ('G' | 'E' | 'P')[];
  readonly localiaLabel: string | null;
}

export interface MarketViewModel {
  readonly outcome: Outcome;
  readonly label: MarketLabel;
  readonly cuota: string;
  readonly classification: MarketClassification;
  readonly isSelected: boolean;
  readonly cabalaLabel: string | null;
}

export interface FixtureViewModel {
  readonly id: string;
  readonly matchLabel: string;
  readonly local: TeamViewModel;
  readonly visitante: TeamViewModel;
  readonly markets: readonly MarketViewModel[];
  readonly isLocked: boolean;
}

export interface TicketLegViewModel {
  readonly id: string;
  readonly match: string;
  readonly outcome: string;
  readonly cuota: string;
  readonly liveStatus: LiveLegRead | null;
  readonly currentScore: string | null;
  readonly requirement: string | null;
  readonly isAffected: boolean;
}

export type LiveLegRead = 'A FAVOR' | 'EN RIESGO' | 'ABIERTA' | 'PEGÓ' | 'CAYÓ';

export interface TicketViewModel {
  readonly state: 'EMPTY' | 'BUILDING' | 'PRINTED' | 'CASHED' | 'SETTLED';
  readonly legs: readonly TicketLegViewModel[];
  readonly combinedCuota: string | null;
  readonly stake: number | null;
  readonly potentialReturn: number | null;
  readonly remainingSaldo: number | null;
  readonly strategyLabel: string;
  readonly riskLabel: 'FIRME' | 'TENSO' | 'BRAVO';
  readonly legCountLabel: string;
}

export interface BuilderViewModel {
  readonly seed: string;
  readonly saldo: number;
  readonly fixtures: readonly FixtureViewModel[];
  readonly ticket: TicketViewModel;
  readonly stake: number;
  readonly canDecreaseStake: boolean;
  readonly canIncreaseStake: boolean;
  readonly canPrint: boolean;
  readonly isPrinted: boolean;
  readonly actionMessage: string;
  readonly fecha: FechaNumber;
  readonly activeCabalas: readonly CabalaDefinition[];
  readonly synergy: CabalaSynergy | null;
}

export interface BuilderOptions {
  readonly fecha?: FechaNumber;
  readonly activeCabalas?: readonly CabalaDefinition[];
}

function outcomeLabel(outcome: Outcome): MarketLabel {
  return outcome === 'EMPATE' ? 'X' : outcome;
}

function boletoOutcomeLabel(outcome: Outcome): string {
  return outcome === 'EMPATE' ? 'Empate' : outcome === 'LOCAL' ? 'Local' : 'Visitante';
}

function rachaMark(result: -1 | 0 | 1): 'G' | 'E' | 'P' {
  return result === 1 ? 'G' : result === -1 ? 'P' : 'E';
}

function localiaLabel(team: Team): string {
  return team.localia >= 4 ? 'Localía fuerte' : team.localia <= 2 ? 'Localía baja' : 'Localía media';
}

function toTeamView(team: Team, isLocal: boolean): TeamViewModel {
  return {
    name: team.name,
    fuerzaSteps: [1, 2, 3, 4, 5].map((step) => step <= team.fuerza),
    fuerzaLabel: `Fuerza ${team.fuerza} de 5`,
    racha: team.racha.map(rachaMark),
    localiaLabel: isLocal ? localiaLabel(team) : null,
  };
}

function classifyMarket(fixture: Fixture, outcome: Outcome): MarketClassification {
  const values = OUTCOMES.map((item) => fixture.probabilities[item]);
  const highest = Math.max(...values);
  const lowest = Math.min(...values);
  const probability = fixture.probabilities[outcome];

  if (highest - lowest < 0.06) {
    return 'Parejo';
  }
  if (probability >= highest - 0.015) {
    return 'Favorito';
  }
  if (probability <= lowest + 0.015) {
    return 'Sorpresa';
  }
  return 'Parejo';
}

function toFixtureView(
  fixture: Fixture,
  selections: readonly Selection[],
  isLocked: boolean,
  activeCabalas: readonly CabalaDefinition[],
): FixtureViewModel {
  const selected = selections.find((selection) => selection.fixtureId === fixture.id)?.outcome;
  return {
    id: fixture.id,
    matchLabel: `${fixture.local.shortName} contra ${fixture.visitante.shortName}`,
    local: toTeamView(fixture.local, true),
    visitante: toTeamView(fixture.visitante, false),
    markets: OUTCOMES.map((outcome) => ({
      outcome,
      label: outcomeLabel(outcome),
      cuota: fixture.cuotas[outcome].toFixed(2),
      classification: classifyMarket(fixture, outcome),
      isSelected: selected === outcome,
      cabalaLabel: cabalaRelevance(activeCabalas, fixture, outcome),
    })),
    isLocked,
  };
}

function ticketIdentity(fixtures: readonly Fixture[], selections: readonly Selection[], combinedCuota: number | null): {
  readonly strategyLabel: string;
  readonly riskLabel: 'FIRME' | 'TENSO' | 'BRAVO';
} {
  const byId = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
  const roles = selections.map((selection) => marketRole(byId.get(selection.fixtureId)!, selection.outcome));
  const drawCount = selections.filter((selection) => selection.outcome === 'EMPATE').length;
  const strategyLabel = selections.length === 0
    ? 'ARMÁ TU JUGADA'
    : roles.every((role) => role === 'FAVORITO')
      ? 'CARGA DE FAVORITOS'
      : roles.includes('SORPRESA')
        ? 'BUSCA EL GOLPE'
        : drawCount === 1
          ? 'UNA X EN JUEGO'
          : 'BOLETO MIXTO';
  const riskLabel = combinedCuota === null || combinedCuota < 4.5 ? 'FIRME' : combinedCuota < 10 ? 'TENSO' : 'BRAVO';
  return { strategyLabel, riskLabel };
}

function ticketLegs(fixtures: readonly Fixture[], selections: readonly Selection[]): TicketLegViewModel[] {
  const byId = new Map(fixtures.map((fixture) => [fixture.id, fixture]));
  return selections.map((selection) => {
    const fixture = byId.get(selection.fixtureId)!;
    return {
      id: selection.fixtureId,
      match: `${fixture.local.shortName} / ${fixture.visitante.shortName}`,
      outcome: boletoOutcomeLabel(selection.outcome),
      cuota: fixture.cuotas[selection.outcome].toFixed(2),
      liveStatus: null,
      currentScore: null,
      requirement: null,
      isAffected: false,
    };
  });
}

export class BuilderSession {
  private game: GameState;
  private selections: Selection[] = [];
  private stake: number = RUN_TUNING.defaultStake;
  private readonly fecha: FechaNumber;
  private readonly activeCabalas: readonly CabalaDefinition[];

  constructor(
    private readonly seed: string,
    private readonly startingSaldo: number = RUN_TUNING.startingSaldo,
    options: BuilderOptions = {},
  ) {
    this.fecha = options.fecha ?? 1;
    this.activeCabalas = Object.freeze([...(options.activeCabalas ?? [])]);
    this.game = generateGame(seed, startingSaldo, this.fecha);
  }

  toggleSelection(fixtureId: string, outcome: Outcome): void {
    if (this.game.boleto !== null) {
      return;
    }
    const existing = this.selections.findIndex((selection) => selection.fixtureId === fixtureId);
    if (existing === -1) {
      this.selections = [...this.selections, { fixtureId, outcome }];
      return;
    }
    if (this.selections[existing]!.outcome === outcome) {
      this.selections = this.selections.filter((selection) => selection.fixtureId !== fixtureId);
      return;
    }
    this.selections = this.selections.map((selection, index) => (
      index === existing ? { fixtureId, outcome } : selection
    ));
  }

  adjustStake(delta: number): void {
    if (this.game.boleto !== null) {
      return;
    }
    const next = this.stake + delta;
    this.stake = Math.max(RUN_TUNING.minimumStake, Math.min(this.game.saldo, next));
  }

  confirm(): void {
    if (this.game.boleto !== null || this.selections.length < 2) {
      return;
    }
    this.game = placeBoleto(this.game, createBoleto(this.game.fecha, this.selections, this.stake));
  }

  startTele(): TeleSession | null {
    return this.game.boleto === null ? null : createTeleSession(this.game, this.activeCabalas, this.fecha);
  }

  reset(): void {
    this.game = generateGame(this.seed, this.startingSaldo, this.fecha);
    this.selections = [];
    this.stake = RUN_TUNING.defaultStake;
  }

  view(): BuilderViewModel {
    const confirmed = this.game.boleto;
    const currentSelections = confirmed?.selections ?? this.selections;
    const draft = confirmed === null && this.selections.length >= 2
      ? createBoleto(this.game.fecha, this.selections, this.stake)
      : null;
    const ticket = confirmed ?? draft;
    const preview = draft === null ? this.game : placeBoleto(this.game, draft);
    const identity = ticketIdentity(this.game.fecha.fixtures, currentSelections, ticket?.combinedCuota ?? null);

    return {
      seed: this.seed,
      saldo: this.game.saldo,
      fixtures: this.game.fecha.fixtures.map((fixture) => toFixtureView(fixture, currentSelections, confirmed !== null, this.activeCabalas)),
      ticket: {
        state: confirmed !== null ? 'PRINTED' : currentSelections.length === 0 ? 'EMPTY' : 'BUILDING',
        legs: ticketLegs(this.game.fecha.fixtures, currentSelections),
        combinedCuota: ticket?.combinedCuota.toFixed(2) ?? null,
        stake: ticket?.stake ?? null,
        potentialReturn: ticket?.potentialReturn ?? null,
        remainingSaldo: ticket === null ? null : preview.saldo,
        strategyLabel: identity.strategyLabel,
        riskLabel: identity.riskLabel,
        legCountLabel: `${currentSelections.length}/3 PATAS`,
      },
      stake: this.stake,
      canDecreaseStake: confirmed === null && this.stake > RUN_TUNING.minimumStake,
      canIncreaseStake: confirmed === null && this.stake < this.game.saldo,
      canPrint: draft !== null,
      isPrinted: confirmed !== null,
      actionMessage: confirmed !== null
        ? 'BOLETO IMPRESO'
        : this.selections.length === 0
          ? 'ELEGÍ 2 O 3 RESULTADOS'
          : this.selections.length === 1
            ? 'FALTA 1 PATA'
            : 'AJUSTÁ LA APUESTA O IMPRIMÍ',
      fecha: this.fecha,
      activeCabalas: this.activeCabalas,
      synergy: cabalaSynergy(this.activeCabalas),
    };
  }
}

export function createBuilderSession(seed: string, startingSaldo?: number, options?: BuilderOptions): BuilderSession {
  return new BuilderSession(seed, startingSaldo, options);
}
