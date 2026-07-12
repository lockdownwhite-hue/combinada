import { applyCashOutCabala, cabalaById, marketRole, type MarketRole } from '../core/cabalas';
import { evaluateCashOutOpportunity, type CashOutQuote } from '../core/cashOut';
import { createBoleto, generateGame } from '../core/game';
import { createRng, deriveSeed } from '../core/rng';
import { createTimelinePlan, revealTimeline } from '../core/timeline';
import { RUN_TUNING } from '../core/tuning';
import type { Fixture, Outcome, Selection } from '../core/types';

const RUN_COUNT = 600;
const STAKE = 10;
const PULSO = cabalaById('PULSO_FIRME');

interface AuditedOffer {
  readonly seed: string;
  readonly selections: readonly Selection[];
  readonly minute: number;
  readonly quote: CashOutQuote;
  readonly potentialReturn: number;
  readonly won: boolean;
}

function outcomeByRole(fixture: Fixture, role: MarketRole): Outcome {
  return (['LOCAL', 'EMPATE', 'VISITANTE'] as const).find((outcome) => marketRole(fixture, outcome) === role)!;
}

function auditSelections(fixtures: readonly Fixture[], seed: string, index: number): Selection[] {
  const rng = createRng(deriveSeed(seed, 'audit-selections'));
  const legCount = index % 4 === 0 ? 3 : 2;
  const mode = index % 3;
  return fixtures.slice(0, legCount).map((fixture, legIndex) => {
    const outcome = mode === 0
      ? outcomeByRole(fixture, 'FAVORITO')
      : mode === 1
        ? legIndex === 0 ? outcomeByRole(fixture, 'FAVORITO') : 'EMPATE'
        : (['LOCAL', 'EMPATE', 'VISITANTE'] as const)[rng.integer(3)]!;
    return { fixtureId: fixture.id, outcome };
  });
}

function auditFecha(seed: string, index: number): AuditedOffer {
  const game = generateGame(seed, RUN_TUNING.startingSaldo);
  const selections = auditSelections(game.fecha.fixtures, seed, index);
  const boleto = createBoleto(game.fecha, selections, STAKE);
  const plan = createTimelinePlan(game.seed, game.fecha, game.plannedResults);
  const fixtures = new Map(game.fecha.fixtures.map((fixture) => [fixture.id, fixture]));

  for (let checkpointIndex = 0; checkpointIndex < plan.checkpoints.length; checkpointIndex += 1) {
    const snapshot = revealTimeline(plan, checkpointIndex);
    const matches = new Map(snapshot.matches.map((match) => [match.fixtureId, match]));
    const opportunity = evaluateCashOutOpportunity({
      minute: snapshot.minute,
      stake: STAKE,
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
      return Object.freeze({
        seed,
        selections: Object.freeze(selections),
        minute: snapshot.minute,
        quote: opportunity.quote,
        potentialReturn: boleto.potentialReturn,
        won: selections.every((selection) => game.plannedResults[selection.fixtureId] === selection.outcome),
      });
    }
  }
  throw new Error(`No hubo oferta para ${seed}.`);
}

function percentile(values: readonly number[], fraction: number): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((sorted.length - 1) * fraction))]!;
}

function distribution(values: readonly number[]): Record<string, number> {
  return Object.fromEntries([0.1, 0.25, 0.5, 0.75, 0.9].map((point) => [
    `p${point * 100}`,
    +percentile(values, point).toFixed(2),
  ]));
}

function scenarioLabel(offer: AuditedOffer): 'ATTRACTIVE' | 'HOLD' | 'AMBIGUOUS' | null {
  const payoutRatio = offer.quote.amount / offer.potentialReturn;
  const stakeRatio = offer.quote.amount / STAKE;
  if (payoutRatio >= 0.4 && stakeRatio >= 1.5) return 'ATTRACTIVE';
  if (payoutRatio <= 0.14 && stakeRatio >= 0.4 && stakeRatio <= 0.9) return 'HOLD';
  if (payoutRatio >= 0.18 && payoutRatio <= 0.35 && stakeRatio >= 0.9 && stakeRatio <= 1.8) return 'AMBIGUOUS';
  return null;
}

const offers: AuditedOffer[] = [];
let alwaysSaldoTotal = 0;
let neverSaldoTotal = 0;
let alwaysQuotaWins = 0;
let neverQuotaWins = 0;
let pulsoBonusTotal = 0;
let pulsoChanged = 0;
let pulsoQuotaWins = 0;
let baseCashOutQuotaWins = 0;
const scenarios = new Map<string, AuditedOffer>();

for (let index = 0; index < RUN_COUNT; index += 1) {
  const rootSeed = `cashout-audit-${index}`;
  const fecha1 = auditFecha(`${rootSeed}::fecha-1`, index * 2);
  const fecha2 = auditFecha(`${rootSeed}::fecha-2`, index * 2 + 1);
  offers.push(fecha1, fecha2);

  const modified = applyCashOutCabala(PULSO, fecha2.quote.amount, fecha2.potentialReturn, fecha2.selections);
  pulsoBonusTotal += modified.bonus;
  if (modified.bonus > 0) pulsoChanged += 1;

  const alwaysSaldo = RUN_TUNING.startingSaldo - STAKE + fecha1.quote.amount - STAKE + modified.amount;
  const alwaysWithoutPulso = RUN_TUNING.startingSaldo - STAKE + fecha1.quote.amount - STAKE + fecha2.quote.amount;
  const neverSaldo = RUN_TUNING.startingSaldo - STAKE + (fecha1.won ? fecha1.potentialReturn : 0)
    - STAKE + (fecha2.won ? fecha2.potentialReturn : 0);
  alwaysSaldoTotal += alwaysSaldo;
  neverSaldoTotal += neverSaldo;
  if (alwaysSaldo >= RUN_TUNING.finalQuota) alwaysQuotaWins += 1;
  if (alwaysWithoutPulso >= RUN_TUNING.finalQuota) baseCashOutQuotaWins += 1;
  if (alwaysSaldo >= RUN_TUNING.finalQuota) pulsoQuotaWins += 1;
  if (neverSaldo >= RUN_TUNING.finalQuota) neverQuotaWins += 1;

  for (const offer of [fecha1, fecha2]) {
    const label = scenarioLabel(offer);
    if (label !== null && !scenarios.has(label)) scenarios.set(label, offer);
  }
}

if (scenarios.size !== 3) throw new Error(`Faltan arquetipos de QA: ${[...scenarios.keys()].join(', ')}`);

const payoutRatios = offers.map((offer) => offer.quote.amount / offer.potentialReturn);
const stakeRatios = offers.map((offer) => offer.quote.amount / STAKE);
const minutes = Object.fromEntries([...new Set(offers.map((offer) => offer.minute))].sort((a, b) => a - b).map((minute) => [
  minute,
  offers.filter((offer) => offer.minute === minute).length,
]));

console.log(`Cash Out audit · ${RUN_COUNT} paired runs · ${offers.length} Fecha offers`);
console.log(JSON.stringify({
  offerToFullPayout: distribution(payoutRatios),
  offerToStake: distribution(stakeRatios),
  checkpointMinutes: minutes,
  offersBelowStakePercent: +(offers.filter((offer) => offer.quote.amount < STAKE).length / offers.length * 100).toFixed(1),
  offersAboveHalfPayoutPercent: +(offers.filter((offer) => offer.quote.amount > offer.potentialReturn * 0.5).length / offers.length * 100).toFixed(1),
}));
console.log(JSON.stringify({
  alwaysCashOut: {
    averageFinalSaldo: +(alwaysSaldoTotal / RUN_COUNT).toFixed(1),
    quotaSuccessPercent: +(alwaysQuotaWins / RUN_COUNT * 100).toFixed(1),
  },
  neverCashOut: {
    averageFinalSaldo: +(neverSaldoTotal / RUN_COUNT).toFixed(1),
    quotaSuccessPercent: +(neverQuotaWins / RUN_COUNT * 100).toFixed(1),
  },
  quotaSuccessDifferencePoints: +((alwaysQuotaWins - neverQuotaWins) / RUN_COUNT * 100).toFixed(1),
  pulsoFirme: {
    averageBonus: +(pulsoBonusTotal / RUN_COUNT).toFixed(2),
    offersChangedPercent: +(pulsoChanged / RUN_COUNT * 100).toFixed(1),
    quotaSuccessWithoutModifierPercent: +(baseCashOutQuotaWins / RUN_COUNT * 100).toFixed(1),
    quotaSuccessWithModifierPercent: +(pulsoQuotaWins / RUN_COUNT * 100).toFixed(1),
  },
}));
console.log(JSON.stringify({
  qaScenarios: Object.fromEntries([...scenarios.entries()].map(([label, offer]) => [label, {
    seed: offer.seed,
    selections: offer.selections.map((selection) => selection.outcome),
    minute: offer.minute,
    offer: offer.quote.amount,
    fullPayout: offer.potentialReturn,
    reason: offer.quote.reason,
  }])),
}));
