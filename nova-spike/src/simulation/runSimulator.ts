import {
  CABALA_POOL,
  CABALA_SYNERGIES,
  agenciaOffers,
  applyCashOutCabalas,
  applySettlementCabalas,
  cabalaSynergy,
  marketRole,
  type CabalaBuild,
  type CabalaDefinition,
  type CabalaId,
  type CabalaSynergyId,
  type MarketRole,
} from '../core/cabalas';
import { evaluateCashOutOpportunity } from '../core/cashOut';
import { createBoleto, generateGame } from '../core/game';
import { createRng, deriveSeed } from '../core/rng';
import { createTimelinePlan, revealTimeline, type TimelinePlan } from '../core/timeline';
import { RUN_TUNING } from '../core/tuning';
import type { Fixture, Outcome, Selection } from '../core/types';

const RUNS_PER_STRATEGY = 300;
const STRATEGIES = [
  'Firme build',
  'Cierre build',
  'Codicia build',
  'Rescate build',
  'balanced',
  'random',
  'always Cash Out',
  'never Cash Out',
] as const;

type Strategy = (typeof STRATEGIES)[number];
type FechaNumber = 1 | 2 | 3;
type TriggerId = CabalaId | CabalaSynergyId;

interface FechaSimulation {
  readonly saldo: number;
  readonly usedCashOut: boolean;
  readonly triggerIds: readonly TriggerId[];
}

interface Metrics {
  runs: number;
  quotaWins: number;
  fechasPlayed: number;
  cashOutUses: number;
  agenciaAcquisitions: number;
  completedLoadouts: number;
  synergyEquippedRuns: number;
  synergyActivatedRuns: number;
  insolvencies: number;
  saldoAfterFecha: [number, number, number];
  insolvencyByFecha: [number, number, number];
}

interface SynergyMetrics {
  equippedRuns: number;
  activatedRuns: number;
  triggerEvents: number;
}

function outcomeByRole(fixture: Fixture, role: MarketRole): Outcome {
  return (['LOCAL', 'EMPATE', 'VISITANTE'] as const).find((outcome) => marketRole(fixture, outcome) === role)
    ?? 'LOCAL';
}

function favoriteWithoutDraw(fixture: Fixture): Outcome {
  return fixture.probabilities.LOCAL >= fixture.probabilities.VISITANTE ? 'LOCAL' : 'VISITANTE';
}

function intendedBuild(strategy: Strategy): CabalaBuild | null {
  if (strategy === 'Firme build' || strategy === 'never Cash Out') return 'Firme';
  if (strategy === 'Cierre build' || strategy === 'always Cash Out') return 'Cierre';
  if (strategy === 'Codicia build') return 'Codicia';
  if (strategy === 'Rescate build') return 'Rescate';
  return null;
}

function activeBuild(strategy: Strategy, loadout: readonly CabalaDefinition[]): CabalaBuild | null {
  if (strategy === 'balanced' || strategy === 'random') return null;
  return loadout[0]?.build ?? intendedBuild(strategy);
}

function selectionsFor(
  strategy: Strategy,
  fixtures: readonly Fixture[],
  seed: string,
  loadout: readonly CabalaDefinition[],
): Selection[] {
  const rng = createRng(deriveSeed(seed, 'strategy-selections'));
  if (strategy === 'random') {
    const legCount = rng.next() < 0.35 ? 3 : 2;
    return fixtures.slice(0, legCount).map((fixture) => ({
      fixtureId: fixture.id,
      outcome: (['LOCAL', 'EMPATE', 'VISITANTE'] as const)[rng.integer(3)]!,
    }));
  }

  const build = activeBuild(strategy, loadout);
  if (build === 'Cierre') {
    return [
      { fixtureId: fixtures[0]!.id, outcome: 'EMPATE' },
      { fixtureId: fixtures[1]!.id, outcome: favoriteWithoutDraw(fixtures[1]!) },
    ];
  }
  if (build === 'Codicia') {
    return fixtures.slice(0, 2).map((fixture) => ({
      fixtureId: fixture.id,
      outcome: outcomeByRole(fixture, 'SORPRESA'),
    }));
  }
  if (build === 'Firme' || build === 'Rescate') {
    return fixtures.slice(0, 2).map((fixture) => ({
      fixtureId: fixture.id,
      outcome: outcomeByRole(fixture, 'FAVORITO'),
    }));
  }

  return [
    { fixtureId: fixtures[0]!.id, outcome: outcomeByRole(fixtures[0]!, 'FAVORITO') },
    { fixtureId: fixtures[1]!.id, outcome: 'EMPATE' },
  ];
}

function stakeFor(strategy: Strategy, saldo: number, seed: string): number {
  const rng = createRng(deriveSeed(seed, 'strategy-stake'));
  const desired = strategy === 'Codicia build' ? 5
    : strategy === 'Firme build' || strategy === 'never Cash Out' ? 15
      : strategy === 'Rescate build' ? 20
        : strategy === 'random' ? 5 + rng.integer(4) * 5
          : 10;
  return Math.min(saldo, Math.max(RUN_TUNING.minimumStake, desired));
}

function cabalaPreference(strategy: Strategy): readonly CabalaId[] {
  if (strategy === 'Firme build' || strategy === 'never Cash Out') {
    return ['TIZA_BLANCA', 'LA_X_MARCADA', 'COMPROBANTE_SELLADO', 'CONTRA_LA_PIZARRA'];
  }
  if (strategy === 'Cierre build' || strategy === 'always Cash Out') {
    return ['LA_X_MARCADA', 'TIZA_BLANCA', 'COMPROBANTE_SELLADO', 'CONTRA_LA_PIZARRA'];
  }
  if (strategy === 'Codicia build') {
    return ['CONTRA_LA_PIZARRA', 'TIZA_BLANCA', 'LA_X_MARCADA', 'COMPROBANTE_SELLADO'];
  }
  if (strategy === 'Rescate build') {
    return ['COMPROBANTE_SELLADO', 'TIZA_BLANCA', 'LA_X_MARCADA', 'CONTRA_LA_PIZARRA'];
  }
  if (strategy === 'balanced') {
    return ['LA_X_MARCADA', 'TIZA_BLANCA', 'COMPROBANTE_SELLADO', 'CONTRA_LA_PIZARRA'];
  }
  return CABALA_POOL.map((cabala) => cabala.id);
}

function chooseCabala(
  strategy: Strategy,
  offers: readonly CabalaDefinition[],
  seed: string,
  afterFecha: 1 | 2,
  loadout: readonly CabalaDefinition[],
): CabalaDefinition {
  if (offers.length === 0) throw new Error('La Agencia no ofreció ninguna cábala.');
  if (afterFecha === 2 && loadout[0] !== undefined) {
    const complement = offers.find((offer) => offer.id === loadout[0]!.partnerId);
    if (complement === undefined) throw new Error('La segunda Agencia no ofreció la pareja determinista.');
    if (strategy !== 'random') return complement;
  }
  if (strategy === 'random') {
    const rng = createRng(deriveSeed(seed, `random-cabala:${afterFecha}`));
    return offers[rng.integer(offers.length)]!;
  }
  const preference = cabalaPreference(strategy);
  const rank = (id: CabalaId): number => {
    const index = preference.indexOf(id);
    return index < 0 ? Number.MAX_SAFE_INTEGER : index;
  };
  return [...offers].sort((a, b) => rank(a.id) - rank(b.id))[0]!;
}

function shouldCashOut(
  strategy: Strategy,
  amount: number,
  potentialReturn: number,
  stake: number,
  seed: string,
): boolean {
  if (strategy === 'always Cash Out') return true;
  if (strategy === 'never Cash Out') return false;
  if (strategy === 'random') return createRng(deriveSeed(seed, 'cash-decision')).next() < 0.5;
  const payoutFraction = amount / potentialReturn;
  if (strategy === 'Cierre build') return amount >= stake * 0.8 || payoutFraction >= 0.24;
  if (strategy === 'Rescate build') return amount >= stake;
  if (strategy === 'Codicia build') return amount >= stake * 2 && payoutFraction >= 0.4;
  if (strategy === 'Firme build') return amount >= stake * 1.5 && payoutFraction >= 0.3;
  return amount >= stake * 1.2 || payoutFraction >= 0.3;
}

function truthFingerprint(plan: TimelinePlan, plannedResults: Readonly<Record<string, Outcome>>): string {
  return JSON.stringify({
    plannedResults,
    matches: plan.matches.map((match) => ({
      fixtureId: match.fixtureId,
      finalScore: match.finalScore,
      finalOutcome: match.finalOutcome,
    })),
  });
}

function simulateFecha(
  rootSeed: string,
  saldo: number,
  strategy: Strategy,
  loadout: readonly CabalaDefinition[],
): FechaSimulation {
  if (saldo < RUN_TUNING.minimumStake) return Object.freeze({ saldo, usedCashOut: false, triggerIds: Object.freeze([]) });

  const game = generateGame(rootSeed, saldo);
  const plan = createTimelinePlan(game.seed, game.fecha, game.plannedResults);
  const immutableTruth = truthFingerprint(plan, game.plannedResults);
  const selections = selectionsFor(strategy, game.fecha.fixtures, rootSeed, loadout);
  const stake = stakeFor(strategy, saldo, rootSeed);
  const boleto = createBoleto(game.fecha, selections, stake);
  const afterStake = saldo - stake;
  const fixtures = new Map(game.fecha.fixtures.map((fixture) => [fixture.id, fixture]));
  let quote: ReturnType<typeof evaluateCashOutOpportunity>['quote'] | null = null;

  for (let checkpointIndex = 0; checkpointIndex < plan.checkpoints.length; checkpointIndex += 1) {
    const publicState = revealTimeline(plan, checkpointIndex);
    const matches = new Map(publicState.matches.map((match) => [match.fixtureId, match]));
    const opportunity = evaluateCashOutOpportunity({
      minute: publicState.minute,
      stake,
      potentialReturn: boleto.potentialReturn,
      legs: selections.map((selection) => {
        const match = matches.get(selection.fixtureId)!;
        return {
          selection: selection.outcome,
          lockedProbability: fixtures.get(selection.fixtureId)!.probabilities[selection.outcome],
          localScore: match.localScore,
          visitanteScore: match.visitanteScore,
          isFinal: match.isFinal,
        };
      }),
    });
    if (opportunity.shouldOffer) {
      quote = opportunity.quote;
      break;
    }
  }
  if (quote === null) throw new Error('La simulación no encontró el Cash Out obligatorio.');

  const modifiedQuote = applyCashOutCabalas(loadout, quote.amount, boleto.potentialReturn, selections);
  const useCashOut = shouldCashOut(strategy, modifiedQuote.amount, boleto.potentialReturn, stake, rootSeed);
  let result: FechaSimulation;
  if (useCashOut) {
    result = Object.freeze({
      saldo: afterStake + modifiedQuote.amount,
      usedCashOut: true,
      triggerIds: Object.freeze(modifiedQuote.triggers.map((trigger) => trigger.cabalaId)),
    });
  } else {
    const won = selections.every((selection) => game.plannedResults[selection.fixtureId] === selection.outcome);
    const baseCredit = won ? boleto.potentialReturn : 0;
    const effect = applySettlementCabalas(loadout, {
      result: won ? 'WIN' : 'LOSS',
      stake,
      potentialReturn: boleto.potentialReturn,
      selections,
      fixtures: game.fecha.fixtures,
      finalResults: game.plannedResults,
    });
    result = Object.freeze({
      saldo: afterStake + baseCredit + effect.bonus,
      usedCashOut: false,
      triggerIds: Object.freeze(effect.triggers.map((trigger) => trigger.cabalaId)),
    });
  }

  if (truthFingerprint(plan, game.plannedResults) !== immutableTruth) {
    throw new Error('Una decisión económica alteró la verdad de los partidos.');
  }
  return result;
}

function emptyMetrics(): Metrics {
  return {
    runs: 0,
    quotaWins: 0,
    fechasPlayed: 0,
    cashOutUses: 0,
    agenciaAcquisitions: 0,
    completedLoadouts: 0,
    synergyEquippedRuns: 0,
    synergyActivatedRuns: 0,
    insolvencies: 0,
    saldoAfterFecha: [0, 0, 0],
    insolvencyByFecha: [0, 0, 0],
  };
}

const cabalaSelections = Object.fromEntries(CABALA_POOL.map((cabala) => [cabala.id, 0])) as Record<CabalaId, number>;
const cabalaTriggers = Object.fromEntries(CABALA_POOL.map((cabala) => [cabala.id, 0])) as Record<CabalaId, number>;
const synergyMetrics = Object.fromEntries(CABALA_SYNERGIES.map((synergy) => [synergy.id, {
  equippedRuns: 0,
  activatedRuns: 0,
  triggerEvents: 0,
}])) as Record<CabalaSynergyId, SynergyMetrics>;
const synergyIds = new Set<CabalaSynergyId>(CABALA_SYNERGIES.map((synergy) => synergy.id));
const results: Record<string, Metrics> = {};

for (const strategy of STRATEGIES) {
  const metrics = emptyMetrics();
  for (let index = 0; index < RUNS_PER_STRATEGY; index += 1) {
    const seed = `balance-${strategy}-${index}`;
    const loadout: CabalaDefinition[] = [];
    const activatedSynergies = new Set<CabalaSynergyId>();
    let saldo: number = RUN_TUNING.startingSaldo;
    let stopped = false;
    metrics.runs += 1;

    for (let fechaIndex = 0; fechaIndex < RUN_TUNING.fechaCount; fechaIndex += 1) {
      const fecha = (fechaIndex + 1) as FechaNumber;
      const simulation = simulateFecha(`${seed}::fecha-${fecha}`, saldo, strategy, loadout);
      saldo = simulation.saldo;
      metrics.fechasPlayed += 1;
      metrics.saldoAfterFecha[fechaIndex] = (metrics.saldoAfterFecha[fechaIndex] ?? 0) + saldo;
      if (simulation.usedCashOut) metrics.cashOutUses += 1;

      for (const triggerId of simulation.triggerIds) {
        if (synergyIds.has(triggerId as CabalaSynergyId)) {
          const synergyId = triggerId as CabalaSynergyId;
          synergyMetrics[synergyId].triggerEvents += 1;
          activatedSynergies.add(synergyId);
        } else {
          const cabalaId = triggerId as CabalaId;
          cabalaTriggers[cabalaId] += 1;
        }
      }

      if (saldo < RUN_TUNING.minimumStake) {
        metrics.insolvencies += 1;
        metrics.insolvencyByFecha[fechaIndex] = (metrics.insolvencyByFecha[fechaIndex] ?? 0) + 1;
        for (let remaining = fechaIndex + 1; remaining < RUN_TUNING.fechaCount; remaining += 1) {
          metrics.saldoAfterFecha[remaining] = (metrics.saldoAfterFecha[remaining] ?? 0) + saldo;
        }
        stopped = true;
        break;
      }

      if (fecha < RUN_TUNING.fechaCount) {
        const afterFecha = fecha as 1 | 2;
        const offers = agenciaOffers(seed, afterFecha, loadout.map((cabala) => cabala.id));
        const chosen = chooseCabala(strategy, offers, seed, afterFecha, loadout);
        loadout.push(chosen);
        cabalaSelections[chosen.id] += 1;
        metrics.agenciaAcquisitions += 1;

        if (loadout.length === RUN_TUNING.cabalaSlotCount) {
          metrics.completedLoadouts += 1;
          const synergy = cabalaSynergy(loadout);
          if (synergy !== null) {
            metrics.synergyEquippedRuns += 1;
            synergyMetrics[synergy.id].equippedRuns += 1;
          }
        }
      }
    }

    if (!stopped && saldo >= RUN_TUNING.finalQuota) metrics.quotaWins += 1;
    if (activatedSynergies.size > 0) metrics.synergyActivatedRuns += 1;
    for (const synergyId of activatedSynergies) synergyMetrics[synergyId].activatedRuns += 1;
  }
  results[strategy] = metrics;
}

console.log(`Combinada balance simulation · ${RUNS_PER_STRATEGY * STRATEGIES.length} runs · 3 Fechas · 2 slots · quota ${RUN_TUNING.finalQuota}`);
for (const strategy of STRATEGIES) {
  const metrics = results[strategy]!;
  console.log(JSON.stringify({
    strategy,
    runs: metrics.runs,
    quotaSuccessRate: +(metrics.quotaWins / metrics.runs * 100).toFixed(1),
    averageSaldoAfterFecha1: +(metrics.saldoAfterFecha[0] / metrics.runs).toFixed(1),
    averageSaldoAfterFecha2: +(metrics.saldoAfterFecha[1] / metrics.runs).toFixed(1),
    averageSaldoAfterFecha3: +(metrics.saldoAfterFecha[2] / metrics.runs).toFixed(1),
    cashOutUsageRate: +(metrics.cashOutUses / Math.max(1, metrics.fechasPlayed) * 100).toFixed(1),
    averageAgenciaAcquisitions: +(metrics.agenciaAcquisitions / metrics.runs).toFixed(2),
    twoSlotLoadoutRate: +(metrics.completedLoadouts / metrics.runs * 100).toFixed(1),
    pairSynergyEquippedRate: +(metrics.synergyEquippedRuns / metrics.runs * 100).toFixed(1),
    pairSynergyActivationRate: +(metrics.synergyActivatedRuns / metrics.runs * 100).toFixed(1),
    insolvencyRate: +(metrics.insolvencies / metrics.runs * 100).toFixed(1),
    insolvencyByFecha: metrics.insolvencyByFecha.map((count) => +(count / metrics.runs * 100).toFixed(1)),
  }));
}

console.log(JSON.stringify({
  currency: 'Saldo',
  cabalaSelections,
  cabalaTriggers,
  pairSynergies: Object.fromEntries(CABALA_SYNERGIES.map((synergy) => {
    const metrics = synergyMetrics[synergy.id];
    return [synergy.id, {
      equippedRuns: metrics.equippedRuns,
      activatedRuns: metrics.activatedRuns,
      triggerEvents: metrics.triggerEvents,
      activationRateWhenEquipped: +(metrics.activatedRuns / Math.max(1, metrics.equippedRuns) * 100).toFixed(1),
    }];
  })),
}));
