import {
  PIZARRA_CABALAS,
  PIZARRA_OUTCOMES,
  applyCabala,
  cabalaOffersForSeed,
  createJugada,
  generatePizarraBoard,
  settleJugada,
  type CabalaId,
  type JugadaTruthPlan,
  type PizarraBoard,
  type PizarraSelection,
  type RiskClass,
} from '../core';

const RUNS = 500;

interface Candidate {
  readonly key: string;
  readonly selections: readonly PizarraSelection[];
  readonly expected: number;
  readonly risks: readonly RiskClass[];
}

function expectedScore(board: PizarraBoard, selections: readonly PizarraSelection[]): number {
  const jugada = createJugada(board, 2, selections);
  let expected = 0;
  for (let mask = 0; mask < 8; mask += 1) {
    let probability = 1;
    const results = jugada.legs.map((leg, index) => {
      const hit = (mask & (1 << index)) !== 0;
      const hitProbability = leg.tokens / 6;
      probability *= hit ? hitProbability : 1 - hitProbability;
      return {
        fixtureId: leg.fixtureId,
        outcome: hit ? leg.outcome : PIZARRA_OUTCOMES.find((outcome) => outcome !== leg.outcome)!,
        highlight: 'SAVE' as const,
      };
    });
    const plan: JugadaTruthPlan = { schemaVersion: 1, seed: 'public-expectation', number: 2, results };
    expected += probability * settleJugada(jugada, plan).totalScore;
  }
  return expected;
}

function candidates(board: PizarraBoard): readonly Candidate[] {
  const output: Candidate[] = [];
  for (let a = 0; a < board.fixtures.length - 2; a += 1) {
    for (let b = a + 1; b < board.fixtures.length - 1; b += 1) {
      for (let c = b + 1; c < board.fixtures.length; c += 1) {
        const fixtures = [board.fixtures[a]!, board.fixtures[b]!, board.fixtures[c]!];
        for (const first of PIZARRA_OUTCOMES) for (const second of PIZARRA_OUTCOMES) for (const third of PIZARRA_OUTCOMES) {
          const outcomes = [first, second, third] as const;
          const selections = fixtures.map((fixture, index) => ({ fixtureId: fixture.id, outcome: outcomes[index]! }));
          output.push({
            key: selections.map((selection) => `${selection.fixtureId}:${selection.outcome}`).join('|'),
            selections,
            expected: expectedScore(board, selections),
            risks: fixtures.map((fixture, index) => fixture.markets[outcomes[index]!].risk),
          });
        }
      }
    }
  }
  return output;
}

function best(board: PizarraBoard): Candidate {
  return [...candidates(board)].sort((left, right) => right.expected - left.expected || left.key.localeCompare(right.key))[0]!;
}

const changed: Record<CabalaId, number> = Object.fromEntries(PIZARRA_CABALAS.map((cabala) => [cabala.id, 0])) as Record<CabalaId, number>;
const roleSelections: Record<CabalaId, Record<RiskClass, number>> = Object.fromEntries(
  PIZARRA_CABALAS.map((cabala) => [cabala.id, { SAFE: 0, MEDIUM: 0, RISKY: 0 }]),
) as Record<CabalaId, Record<RiskClass, number>>;
const offerSets = new Set<string>();
const offerFrequency: Record<CabalaId, number> = Object.fromEntries(PIZARRA_CABALAS.map((cabala) => [cabala.id, 0])) as Record<CabalaId, number>;

for (let index = 0; index < RUNS; index += 1) {
  const seed = `roguelite-audit-${index}`;
  const board = generatePizarraBoard(seed);
  const baseline = best(board);
  const offers = cabalaOffersForSeed(seed);
  offerSets.add(offers.map((offer) => offer.id).sort().join('|'));
  for (const offer of offers) offerFrequency[offer.id] += 1;

  for (const cabala of PIZARRA_CABALAS) {
    const choice = best(applyCabala(board, cabala.id).board);
    if (choice.key !== baseline.key) changed[cabala.id] += 1;
    for (const risk of choice.risks) roleSelections[cabala.id][risk] += 1;
  }
}

const metrics = PIZARRA_CABALAS.map((cabala) => ({
  id: cabala.id,
  family: cabala.family,
  offerRatePercent: +(offerFrequency[cabala.id] / RUNS * 100).toFixed(1),
  decisionChangePercent: +(changed[cabala.id] / RUNS * 100).toFixed(1),
  chosenRiskPercent: Object.fromEntries(
    (['SAFE', 'MEDIUM', 'RISKY'] as const).map((risk) => [risk, +(roleSelections[cabala.id][risk] / (RUNS * 3) * 100).toFixed(1)]),
  ),
}));

console.log(`Pizarra roguelite audit · ${RUNS} deterministic Fechas · ${offerSets.size} distinct offer sets`);
for (const metric of metrics) console.log(JSON.stringify(metric));

const deadChoices = metrics.filter((metric) => metric.decisionChangePercent < 8);
const offerSpread = Object.values(offerFrequency);
if (offerSets.size < 10 || Math.max(...offerSpread) - Math.min(...offerSpread) > RUNS * 0.12 || deadChoices.length > 0) {
  throw new Error(`Roguelite critic gate failed: ${deadChoices.map((choice) => choice.id).join(', ') || 'offer distribution'}`);
}
