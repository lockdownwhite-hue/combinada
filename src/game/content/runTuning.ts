export const RUN_TUNING = {
  maxFechas: 5,
  startingSaldo: 150,
  defaultStake: 30,
  defaultTicketsPerFecha: 2,
  closureDurationsSeconds: {
    1: 60,
    2: 56,
    3: 52,
    4: 48,
    5: 44
  },
  objectives: {
    1: 165,
    2: 185,
    3: 285,
    4: 425,
    5: 600
  },
  devStartingSaldoByFecha: {
    1: 150,
    2: 200,
    3: 310,
    4: 460,
    5: 650
  }
} as const;

type PrototypeFecha = keyof typeof RUN_TUNING.objectives;

export function targetSaldoForFecha(fecha: number): number {
  const tuned = RUN_TUNING.objectives[fecha as PrototypeFecha];

  if (tuned !== undefined) {
    return tuned;
  }

  return RUN_TUNING.objectives[5] + (fecha - 5) * 240;
}

export function closureDurationForFecha(fecha: number): number {
  const tuned = RUN_TUNING.closureDurationsSeconds[fecha as PrototypeFecha];

  if (tuned !== undefined) {
    return tuned;
  }

  return Math.max(30, RUN_TUNING.closureDurationsSeconds[5] - (fecha - 5) * 4);
}

export function defaultTicketsForFecha(): number {
  return RUN_TUNING.defaultTicketsPerFecha;
}

export function devStartingSaldoForFecha(fecha: number): number {
  const tuned = RUN_TUNING.devStartingSaldoByFecha[fecha as PrototypeFecha];

  if (tuned !== undefined) {
    return tuned;
  }

  return Math.max(150, targetSaldoForFecha(fecha) - 70);
}
