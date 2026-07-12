import { createRng, deriveSeed, shuffled } from '../../core/rng';
import { PIZARRA_TUNING } from './tuning';
import type {
  CabalaApplication,
  CabalaDefinition,
  CabalaId,
  CabalaTrigger,
  FixtureMarket,
  PizarraBoard,
  PizarraFixture,
  PizarraOutcome,
  ProbabilityTokenCount,
} from './types';

export const PIZARRA_CABALAS: readonly CabalaDefinition[] = [
  {
    id: 'LA_X_MARCADA',
    name: 'LA X MARCADA',
    symbol: '✕',
    family: 'CONTROL',
    playstyle: 'ABRÍ UNA RUTA DE EMPATE',
    description: 'La X más débil gana 1 ficha visible.',
    effect: { kind: 'MUTATE_WEAKEST_DRAW', addedTokens: PIZARRA_TUNING.xMarcadaAddedTokens },
  },
  {
    id: 'GUALICHO_VISITANTE',
    name: 'GUALICHO VISITANTE',
    symbol: '↗',
    family: 'CODICIA',
    playstyle: 'CAZÁ VISITANTES DIFÍCILES',
    description: `VISITANTE de 1–2 fichas gana +${PIZARRA_TUNING.gualichoVisitanteBonus} valor.`,
    effect: { kind: 'BOOST_VISITOR_VALUE', maximumTokens: 2, bonusValue: PIZARRA_TUNING.gualichoVisitanteBonus },
  },
  {
    id: 'PIZARRA_VIEJA',
    name: 'PIZARRA VIEJA',
    symbol: '△',
    family: 'PATRON',
    playstyle: 'ARMÁ TRIDENTES',
    description: `TRIDENTE sube de x${PIZARRA_TUNING.patternMultipliers.TRIDENTE} a x${PIZARRA_TUNING.tridenteViejaMultiplier}.`,
    effect: { kind: 'BOOST_PATTERN', patternId: 'TRIDENTE', multiplier: PIZARRA_TUNING.tridenteViejaMultiplier },
  },
  {
    id: 'BOLETO_GRAPADO',
    name: 'BOLETO GRAPADO',
    symbol: '⌇',
    family: 'RESCATE',
    playstyle: 'CERRÁ PATRONES SIN MIEDO',
    description: 'Con una sola falla conserva la mitad del patrón.',
    effect: { kind: 'PRESERVE_BROKEN_PATTERN', failedLegs: 1, multiplierFraction: PIZARRA_TUNING.boletoGrapadoFraction },
  },
  {
    id: 'PATA_DE_CONEJO',
    name: 'PATA DE CONEJO',
    symbol: 'A',
    family: 'CONSTANCIA',
    playstyle: 'APILÁ ANCLAS',
    description: `Cada ANCLA gana +${PIZARRA_TUNING.pataConejoBonus} valor visible.`,
    effect: { kind: 'BOOST_RISK_VALUE', risk: 'SAFE', bonusValue: PIZARRA_TUNING.pataConejoBonus },
  },
  {
    id: 'DADO_MUFA',
    name: 'DADO MUFA',
    symbol: 'B',
    family: 'CAOS',
    playstyle: 'CAZÁ BOMBAS',
    description: `Cada BOMBA gana +${PIZARRA_TUNING.dadoMufaBonus} valor visible.`,
    effect: { kind: 'BOOST_RISK_VALUE', risk: 'RISKY', bonusValue: PIZARRA_TUNING.dadoMufaBonus },
  },
] as const;

export function cabalaOffersForSeed(seed: string): readonly CabalaDefinition[] {
  return shuffled(PIZARRA_CABALAS, createRng(deriveSeed(seed, 'pizarra-cabala-offers')))
    .slice(0, PIZARRA_TUNING.cabalaOfferCount);
}

export function cabalaDefinition(id: CabalaId): CabalaDefinition {
  const definition = PIZARRA_CABALAS.find((candidate) => candidate.id === id);
  if (!definition) {
    throw new Error(`Unknown Pizarra cábala: ${id}.`);
  }
  return definition;
}

function marketWithTokens(market: FixtureMarket, tokens: number): FixtureMarket {
  if (tokens < 1 || tokens > 4 || !Number.isInteger(tokens)) {
    throw new Error(`Invalid probability token mutation: ${tokens}.`);
  }
  const typedTokens = tokens as ProbabilityTokenCount;
  return {
    ...market,
    tokens: typedTokens,
    value: PIZARRA_TUNING.valueByTokens[typedTokens],
    risk: PIZARRA_TUNING.riskByTokens[typedTokens],
  };
}

function updateMarkets(
  fixture: PizarraFixture,
  updates: Partial<Record<PizarraOutcome, FixtureMarket>>,
): PizarraFixture {
  return {
    ...fixture,
    markets: {
      LOCAL: updates.LOCAL ?? fixture.markets.LOCAL,
      EMPATE: updates.EMPATE ?? fixture.markets.EMPATE,
      VISITANTE: updates.VISITANTE ?? fixture.markets.VISITANTE,
    },
  };
}

function trigger(
  id: CabalaId,
  kind: CabalaTrigger['kind'],
  message: string,
  affectedFixtureIds: readonly string[],
  before: number,
  after: number,
): CabalaTrigger {
  return {
    cabalaId: id,
    cabalaName: cabalaDefinition(id).name,
    kind,
    message,
    affectedFixtureIds,
    before,
    after,
  };
}

export function applyCabala(board: PizarraBoard, id: CabalaId): CabalaApplication {
  if (board.activeCabalaId !== null) {
    throw new Error('The Pizarra demo has exactly one active cábala socket.');
  }

  if (id === 'LA_X_MARCADA') {
    const target = [...board.fixtures].sort(
      (left, right) =>
        left.markets.EMPATE.tokens - right.markets.EMPATE.tokens ||
        left.id.localeCompare(right.id),
    )[0];
    if (!target) {
      throw new Error('Cannot apply LA X MARCADA to an empty board.');
    }
    const donorOutcome: 'LOCAL' | 'VISITANTE' =
      target.markets.LOCAL.tokens >= target.markets.VISITANTE.tokens ? 'LOCAL' : 'VISITANTE';
    const before = target.markets.EMPATE.tokens;
    const fixtures = board.fixtures.map((fixture) => {
      if (fixture.id !== target.id) return fixture;
      return updateMarkets(fixture, {
        EMPATE: marketWithTokens(fixture.markets.EMPATE, before + 1),
        [donorOutcome]: marketWithTokens(
          fixture.markets[donorOutcome],
          fixture.markets[donorOutcome].tokens - 1,
        ),
      });
    });
    return {
      board: { ...board, activeCabalaId: id, fixtures },
      trigger: trigger(
        id,
        'BOARD',
        `LA X MARCADA · ${target.local.shortName}–${target.visitante.shortName} · X ${before} → ${before + 1} FICHAS`,
        [target.id],
        before,
        before + 1,
      ),
    };
  }

  if (id === 'GUALICHO_VISITANTE') {
    const effect = cabalaDefinition(id).effect;
    if (effect.kind !== 'BOOST_VISITOR_VALUE') {
      throw new Error('GUALICHO VISITANTE has an invalid effect definition.');
    }
    const affectedFixtureIds: string[] = [];
    let before = 0;
    let after = 0;
    const fixtures = board.fixtures.map((fixture) => {
      const market = fixture.markets.VISITANTE;
      if (market.tokens > effect.maximumTokens) return fixture;
      affectedFixtureIds.push(fixture.id);
      before += market.value;
      after += market.value + effect.bonusValue;
      return updateMarkets(fixture, {
        VISITANTE: { ...market, value: market.value + effect.bonusValue },
      });
    });
    return {
      board: { ...board, activeCabalaId: id, fixtures },
      trigger: trigger(
        id,
        'VALUE',
        `GUALICHO VISITANTE · ${affectedFixtureIds.length} VALORES GANAN +${effect.bonusValue}`,
        affectedFixtureIds,
        before,
        after,
      ),
    };
  }

  if (id === 'PIZARRA_VIEJA') {
    const before = PIZARRA_TUNING.patternMultipliers.TRIDENTE;
    const after = PIZARRA_TUNING.tridenteViejaMultiplier;
    return {
      board: { ...board, activeCabalaId: id },
      trigger: trigger(id, 'PATTERN', `PIZARRA VIEJA · TRIDENTE x${before} → x${after}`, [], before, after),
    };
  }

  if (id === 'PATA_DE_CONEJO' || id === 'DADO_MUFA') {
    const effect = cabalaDefinition(id).effect;
    if (effect.kind !== 'BOOST_RISK_VALUE') throw new Error(`${id} has an invalid effect definition.`);
    const affectedFixtureIds: string[] = [];
    let before = 0;
    let after = 0;
    const fixtures = board.fixtures.map((fixture) => {
      let changed = false;
      const updates: Partial<Record<PizarraOutcome, FixtureMarket>> = {};
      for (const outcome of ['LOCAL', 'EMPATE', 'VISITANTE'] as const) {
        const market = fixture.markets[outcome];
        if (market.risk !== effect.risk) continue;
        changed = true;
        before += market.value;
        after += market.value + effect.bonusValue;
        updates[outcome] = { ...market, value: market.value + effect.bonusValue };
      }
      if (!changed) return fixture;
      affectedFixtureIds.push(fixture.id);
      return updateMarkets(fixture, updates);
    });
    const role = effect.risk === 'SAFE' ? 'ANCLAS' : 'BOMBAS';
    return {
      board: { ...board, activeCabalaId: id, fixtures },
      trigger: trigger(id, 'VALUE', `${cabalaDefinition(id).name} · ${role} GANAN +${effect.bonusValue}`, affectedFixtureIds, before, after),
    };
  }

  return {
    board: { ...board, activeCabalaId: id },
    trigger: trigger(id, 'SCORING', 'BOLETO GRAPADO · UNA FALLA CONSERVA ½ PATRÓN', [], 0, 0.5),
  };
}
