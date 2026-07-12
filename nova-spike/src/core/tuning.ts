export const RUN_TUNING = Object.freeze({
  startingSaldo: 100,
  minimumStake: 5,
  defaultStake: 10,
  finalQuota: 110,
  fechaCount: 3,
  agenciaAfterFechas: Object.freeze([1, 2] as const),
  cabalaSlotCount: 2,
});

export const CABALA_TUNING = Object.freeze({
  tizaBlancaReturnBonus: 0.10,
  laXMarcadaCashOutBonus: 0.08,
  contraLaPizarraSaldoBonus: 8,
  pulsoFirmeCashOutBonus: 0.08,
  comprobanteSelladoRefund: 0.12,
  bordeRojoReturnBonus: 0.07,
  monedaRayadaReturnBonus: 0.15,
  monedaRayadaCashOutPenalty: 0.10,
  salNegraRefund: 0.25,
  salNegraWinPenalty: 0.05,
  pizarraLimpiaReturnBonus: 0.05,
  doblePulsoCashOutBonus: 0.04,
  golpeLargoSaldoBonus: 5,
  redDeSeguridadRefund: 0.15,
});
