import type { PatternId, ProbabilityTokenCount, RiskClass } from './types';

export interface PizarraTuning {
  readonly probabilityTokensPerFixture: 6;
  readonly fixtureCount: 4;
  readonly jugadasPerFecha: 3;
  readonly fechaTarget: number;
  readonly perfectaMultiplier: 2;
  readonly valueByTokens: Readonly<Record<ProbabilityTokenCount, number>>;
  readonly riskByTokens: Readonly<Record<ProbabilityTokenCount, RiskClass>>;
  readonly patternMultipliers: Readonly<Record<PatternId, number>>;
  readonly gualichoVisitanteBonus: number;
  readonly xMarcadaAddedTokens: 1;
  readonly tridenteViejaMultiplier: number;
  readonly boletoGrapadoFraction: 0.5;
  readonly boletoGrapadoMinimumMultiplier: 1.25;
  readonly boletoGrapadoMaximumMultiplier: number;
  readonly pataConejoBonus: number;
  readonly dadoMufaBonus: number;
  readonly cabalaOfferCount: 4;
  readonly cashOutFutureShare: number;
  readonly cashOutMaximumReturnRatio: number;
}

export const PIZARRA_TUNING: PizarraTuning = {
  probabilityTokensPerFixture: 6,
  fixtureCount: 4,
  jugadasPerFecha: 3,
  fechaTarget: 100,
  perfectaMultiplier: 2,
  valueByTokens: {
    1: 20,
    2: 12,
    3: 7,
    4: 4,
  },
  riskByTokens: {
    1: 'RISKY',
    2: 'MEDIUM',
    3: 'MEDIUM',
    4: 'SAFE',
  },
  patternMultipliers: {
    FORTIN: 1.5,
    TRIDENTE: 2,
    CONTRA_LA_CASA: 5,
    ESCALERA_DE_CUOTA: 3,
    MUFA_TOTAL: 12,
  },
  gualichoVisitanteBonus: 5,
  xMarcadaAddedTokens: 1,
  tridenteViejaMultiplier: 3,
  boletoGrapadoFraction: 0.5,
  boletoGrapadoMinimumMultiplier: 1.25,
  boletoGrapadoMaximumMultiplier: 3,
  pataConejoBonus: 6,
  dadoMufaBonus: 6,
  cabalaOfferCount: 4,
  cashOutFutureShare: 0.58,
  cashOutMaximumReturnRatio: 0.68,
};
