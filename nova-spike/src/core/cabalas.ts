import { createRng, deriveSeed, shuffled } from './rng';
import { CABALA_TUNING } from './tuning';
import type { Fixture, Outcome, Selection } from './types';

export type CabalaId =
  | 'TIZA_BLANCA'
  | 'LA_X_MARCADA'
  | 'CONTRA_LA_PIZARRA'
  | 'PULSO_FIRME'
  | 'COMPROBANTE_SELLADO'
  | 'BORDE_ROJO'
  | 'MONEDA_RAYADA'
  | 'SAL_NEGRA';

export type CabalaRarity = 'Común' | 'Rara' | 'Maldita';
export type CabalaFamily = 'Favoritos' | 'Empates' | 'Sorpresas' | 'Cash Out' | 'Rescate' | 'Boleto';
export type CabalaBuild = 'Firme' | 'Cierre' | 'Codicia' | 'Rescate';
export type MarketRole = 'FAVORITO' | 'PAREJO' | 'SORPRESA';
export type CabalaSynergyId = 'PIZARRA_LIMPIA' | 'DOBLE_PULSO' | 'GOLPE_LARGO' | 'RED_DE_SEGURIDAD';

export interface CabalaDefinition {
  readonly id: CabalaId;
  readonly name: string;
  readonly rarity: CabalaRarity;
  readonly family: CabalaFamily;
  readonly build: CabalaBuild;
  readonly description: string;
  readonly partnerId: CabalaId;
}

export interface CabalaSynergy {
  readonly id: CabalaSynergyId;
  readonly name: string;
  readonly build: CabalaBuild;
  readonly description: string;
  readonly cabalaIds: readonly [CabalaId, CabalaId];
}

export interface CabalaTrigger {
  readonly cabalaId: CabalaId | CabalaSynergyId;
  readonly cabalaName: string;
  readonly message: string;
  readonly amount: number;
  readonly before: number;
  readonly after: number;
  readonly isSynergy?: boolean;
}

export interface CabalaCashOutResult {
  readonly amount: number;
  readonly bonus: number;
  readonly triggers: readonly CabalaTrigger[];
  readonly trigger: CabalaTrigger | null;
}

export interface CabalaSettlementContext {
  readonly result: 'WIN' | 'LOSS';
  readonly stake: number;
  readonly potentialReturn: number;
  readonly selections: readonly Selection[];
  readonly fixtures: readonly Fixture[];
  readonly finalResults: Readonly<Record<string, Outcome>>;
}

export interface CabalaSettlementResult {
  readonly bonus: number;
  readonly triggers: readonly CabalaTrigger[];
  readonly trigger: CabalaTrigger | null;
}

export const CABALA_POOL: readonly CabalaDefinition[] = Object.freeze([
  Object.freeze({ id: 'TIZA_BLANCA', name: 'TIZA BLANCA', rarity: 'Común', family: 'Favoritos', build: 'Firme', description: 'Un triunfo hecho sólo de Favoritos retorna +10%.', partnerId: 'BORDE_ROJO' }),
  Object.freeze({ id: 'LA_X_MARCADA', name: 'LA X MARCADA', rarity: 'Común', family: 'Empates', build: 'Cierre', description: 'Exactamente una X mejora el Cash Out +8%.', partnerId: 'PULSO_FIRME' }),
  Object.freeze({ id: 'CONTRA_LA_PIZARRA', name: 'CONTRA LA PIZARRA', rarity: 'Común', family: 'Sorpresas', build: 'Codicia', description: 'Una Sorpresa acertada concede +8 Saldo.', partnerId: 'MONEDA_RAYADA' }),
  Object.freeze({ id: 'COMPROBANTE_SELLADO', name: 'COMPROBANTE SELLADO', rarity: 'Común', family: 'Rescate', build: 'Rescate', description: 'Un boleto perdido devuelve 12% de la apuesta.', partnerId: 'SAL_NEGRA' }),
  Object.freeze({ id: 'BORDE_ROJO', name: 'BORDE ROJO', rarity: 'Rara', family: 'Boleto', build: 'Firme', description: 'Un triunfo natural de dos patas retorna +7%.', partnerId: 'TIZA_BLANCA' }),
  Object.freeze({ id: 'PULSO_FIRME', name: 'PULSO FIRME', rarity: 'Rara', family: 'Cash Out', build: 'Cierre', description: 'Toda oferta de Cash Out mejora +8%.', partnerId: 'LA_X_MARCADA' }),
  Object.freeze({ id: 'MONEDA_RAYADA', name: 'MONEDA RAYADA', rarity: 'Maldita', family: 'Sorpresas', build: 'Codicia', description: 'Una victoria con Sorpresa retorna +15%, pero Cash Out pierde 10%.', partnerId: 'CONTRA_LA_PIZARRA' }),
  Object.freeze({ id: 'SAL_NEGRA', name: 'SAL NEGRA', rarity: 'Rara', family: 'Rescate', build: 'Rescate', description: 'Si cae exactamente una pata, devuelve 25% de la apuesta.', partnerId: 'COMPROBANTE_SELLADO' }),
]);

export const CABALA_SYNERGIES: readonly CabalaSynergy[] = Object.freeze([
  Object.freeze({ id: 'PIZARRA_LIMPIA', name: 'PIZARRA LIMPIA', build: 'Firme', description: 'Dos Favoritos, dos patas: +5% extra al retorno.', cabalaIds: Object.freeze(['TIZA_BLANCA', 'BORDE_ROJO'] as const) }),
  Object.freeze({ id: 'DOBLE_PULSO', name: 'DOBLE PULSO', build: 'Cierre', description: 'Una X en vivo: +4% extra al Cash Out.', cabalaIds: Object.freeze(['LA_X_MARCADA', 'PULSO_FIRME'] as const) }),
  Object.freeze({ id: 'GOLPE_LARGO', name: 'GOLPE LARGO', build: 'Codicia', description: 'Cada Sorpresa acertada suma +5, aunque caiga el boleto.', cabalaIds: Object.freeze(['CONTRA_LA_PIZARRA', 'MONEDA_RAYADA'] as const) }),
  Object.freeze({ id: 'RED_DE_SEGURIDAD', name: 'RED DE SEGURIDAD', build: 'Rescate', description: 'Perder por una pata mejora el rescate +15%.', cabalaIds: Object.freeze(['COMPROBANTE_SELLADO', 'SAL_NEGRA'] as const) }),
]);

const STARTERS = Object.freeze(['TIZA_BLANCA', 'LA_X_MARCADA', 'CONTRA_LA_PIZARRA', 'COMPROBANTE_SELLADO'] as const);

export function cabalaById(id: CabalaId): CabalaDefinition {
  const definition = CABALA_POOL.find((cabala) => cabala.id === id);
  if (definition === undefined) throw new Error(`Cábala desconocida: ${id}.`);
  return definition;
}

function normalizeLoadout(loadout: CabalaDefinition | null | readonly CabalaDefinition[]): readonly CabalaDefinition[] {
  if (loadout === null) return Object.freeze([]);
  return Array.isArray(loadout) ? loadout : Object.freeze([loadout as CabalaDefinition]);
}

function stableLoadout(loadout: readonly CabalaDefinition[]): readonly CabalaDefinition[] {
  const order = new Map(CABALA_POOL.map((cabala, index) => [cabala.id, index]));
  return Object.freeze([...loadout].sort((a, b) => order.get(a.id)! - order.get(b.id)!));
}

export function cabalaSynergy(loadout: readonly CabalaDefinition[]): CabalaSynergy | null {
  const ids = new Set(loadout.map((cabala) => cabala.id));
  return CABALA_SYNERGIES.find((synergy) => synergy.cabalaIds.every((id) => ids.has(id))) ?? null;
}

export function cabalaBuildLabel(loadout: readonly CabalaDefinition[]): string {
  const synergy = cabalaSynergy(loadout);
  if (synergy !== null) return synergy.name;
  if (loadout.length === 0) return 'SIN RITUAL';
  return loadout.length === 1 ? `${loadout[0]!.build.toUpperCase()} EN MARCHA` : 'RITUAL MIXTO';
}

export function agenciaOffers(
  seed: string,
  afterFecha: 1 | 2 = 1,
  equippedIds: readonly CabalaId[] = [],
): readonly CabalaDefinition[] {
  const rng = createRng(deriveSeed(seed, `agencia:${afterFecha}`));
  const equipped = new Set(equippedIds);
  if (afterFecha === 1) {
    return Object.freeze(shuffled(STARTERS.map(cabalaById), rng).slice(0, 3));
  }

  const first = equippedIds[0] === undefined ? null : cabalaById(equippedIds[0]);
  const complement = first === null || equipped.has(first.partnerId) ? null : cabalaById(first.partnerId);
  const open = shuffled(CABALA_POOL.filter((cabala) => !equipped.has(cabala.id) && cabala.id !== complement?.id), rng);
  return Object.freeze([...(complement === null ? [] : [complement]), ...open].slice(0, 3));
}

export function marketRole(fixture: Fixture, outcome: Outcome): MarketRole {
  const probability = fixture.probabilities[outcome];
  const values = Object.values(fixture.probabilities);
  if (probability === Math.max(...values)) return 'FAVORITO';
  if (probability === Math.min(...values)) return 'SORPRESA';
  return 'PAREJO';
}

export function cabalaRelevance(
  cabalas: CabalaDefinition | null | readonly CabalaDefinition[],
  fixture: Fixture,
  outcome: Outcome,
): string | null {
  const role = marketRole(fixture, outcome);
  const labels = stableLoadout(normalizeLoadout(cabalas)).flatMap((cabala) => {
    if (cabala.id === 'TIZA_BLANCA' && role === 'FAVORITO') return ['TIZA: FAVORITO'];
    if (cabala.id === 'LA_X_MARCADA' && outcome === 'EMPATE') return ['X MARCADA'];
    if ((cabala.id === 'CONTRA_LA_PIZARRA' || cabala.id === 'MONEDA_RAYADA') && role === 'SORPRESA') return ['BUSCA SORPRESA'];
    // Ticket-wide and Cash Out effects live in the physical cábala sockets.
    // Repeating them on every market would suggest that one outcome is special.
    return [];
  });
  return labels.length === 0 ? null : [...new Set(labels)].slice(0, 2).join(' · ');
}

function trigger(
  source: CabalaDefinition | CabalaSynergy,
  label: string,
  amount: number,
  before: number,
): CabalaTrigger {
  const after = before + amount;
  return Object.freeze({
    cabalaId: source.id,
    cabalaName: source.name,
    message: `${source.name} · ${label} ${amount >= 0 ? '+' : ''}${amount} · ${before} → ${after}`,
    amount,
    before,
    after,
    ...('cabalaIds' in source ? { isSynergy: true } : {}),
  });
}

export function applyCashOutCabalas(
  loadout: readonly CabalaDefinition[],
  baseAmount: number,
  potentialReturn: number,
  selections: readonly Selection[],
): CabalaCashOutResult {
  const equipped = stableLoadout(loadout);
  const exactOneDraw = selections.filter((selection) => selection.outcome === 'EMPATE').length === 1;
  const changes: Array<{ source: CabalaDefinition | CabalaSynergy; rate: number; label: string }> = [];
  for (const cabala of equipped) {
    if (cabala.id === 'LA_X_MARCADA' && exactOneDraw) changes.push({ source: cabala, rate: CABALA_TUNING.laXMarcadaCashOutBonus, label: 'CASH OUT +8%' });
    if (cabala.id === 'PULSO_FIRME') changes.push({ source: cabala, rate: CABALA_TUNING.pulsoFirmeCashOutBonus, label: 'CASH OUT +8%' });
    if (cabala.id === 'MONEDA_RAYADA') changes.push({ source: cabala, rate: -CABALA_TUNING.monedaRayadaCashOutPenalty, label: 'CASH OUT -10%' });
  }
  const synergy = cabalaSynergy(equipped);
  if (synergy?.id === 'DOBLE_PULSO' && exactOneDraw) {
    changes.push({ source: synergy, rate: CABALA_TUNING.doblePulsoCashOutBonus, label: 'SINERGIA' });
  }

  let running = baseAmount;
  const triggers: CabalaTrigger[] = [];
  for (const change of changes) {
    const delta = change.rate >= 0
      ? Math.ceil(baseAmount * change.rate)
      : -Math.ceil(baseAmount * Math.abs(change.rate));
    if (delta === 0) continue;
    const applied = Math.max(-running, Math.min(potentialReturn - running, delta));
    if (applied === 0) continue;
    const next = trigger(change.source, change.label, applied, running);
    triggers.push(next);
    running = next.after;
  }
  return Object.freeze({
    amount: running,
    bonus: running - baseAmount,
    triggers: Object.freeze(triggers),
    trigger: triggers[0] ?? null,
  });
}

export function applyCashOutCabala(
  cabala: CabalaDefinition | null,
  baseAmount: number,
  potentialReturn: number,
  selections: readonly Selection[],
): CabalaCashOutResult {
  return applyCashOutCabalas(normalizeLoadout(cabala), baseAmount, potentialReturn, selections);
}

function failedLegCount(context: CabalaSettlementContext): number {
  return context.selections.filter((selection) => context.finalResults[selection.fixtureId] !== selection.outcome).length;
}

export function applySettlementCabalas(
  loadout: readonly CabalaDefinition[],
  context: CabalaSettlementContext,
): CabalaSettlementResult {
  const equipped = stableLoadout(loadout);
  const fixtures = new Map(context.fixtures.map((fixture) => [fixture.id, fixture]));
  const allFavorites = context.selections.every((selection) => marketRole(fixtures.get(selection.fixtureId)!, selection.outcome) === 'FAVORITO');
  const surpriseHits = context.selections.filter((selection) => (
    marketRole(fixtures.get(selection.fixtureId)!, selection.outcome) === 'SORPRESA'
      && context.finalResults[selection.fixtureId] === selection.outcome
  )).length;
  const failed = failedLegCount(context);
  const synergy = cabalaSynergy(equipped);
  const changes: Array<{ source: CabalaDefinition | CabalaSynergy; amount: number; label: string }> = [];

  if (context.result === 'WIN') {
    for (const cabala of equipped) {
      if (cabala.id === 'TIZA_BLANCA' && allFavorites) changes.push({ source: cabala, amount: Math.round(context.potentialReturn * CABALA_TUNING.tizaBlancaReturnBonus), label: 'RETORNO +10%' });
      if (cabala.id === 'BORDE_ROJO' && context.selections.length === 2) changes.push({ source: cabala, amount: Math.round(context.potentialReturn * CABALA_TUNING.bordeRojoReturnBonus), label: 'RETORNO +7%' });
      if (cabala.id === 'MONEDA_RAYADA' && surpriseHits > 0) changes.push({ source: cabala, amount: Math.round(context.potentialReturn * CABALA_TUNING.monedaRayadaReturnBonus), label: 'RETORNO +15%' });
    }
  }

  const contra = equipped.find((cabala) => cabala.id === 'CONTRA_LA_PIZARRA');
  if (contra !== undefined && surpriseHits > 0) {
    changes.push({ source: contra, amount: CABALA_TUNING.contraLaPizarraSaldoBonus * surpriseHits, label: `${surpriseHits} SORPRESA${surpriseHits === 1 ? '' : 'S'}` });
  }

  if (context.result === 'LOSS') {
    const comprobante = equipped.find((cabala) => cabala.id === 'COMPROBANTE_SELLADO');
    const sal = equipped.find((cabala) => cabala.id === 'SAL_NEGRA');
    const refundCandidates = [
      comprobante === undefined ? null : { source: comprobante, rate: CABALA_TUNING.comprobanteSelladoRefund, label: 'REEMBOLSO' },
      sal === undefined || failed !== 1 ? null : { source: sal, rate: CABALA_TUNING.salNegraRefund, label: 'UNA PATA' },
    ].filter((candidate): candidate is NonNullable<typeof candidate> => candidate !== null);
    const refund = refundCandidates.sort((a, b) => b.rate - a.rate)[0];
    if (refund !== undefined) changes.push({ source: refund.source, amount: Math.round(context.stake * refund.rate), label: refund.label });
  }

  if (synergy?.id === 'PIZARRA_LIMPIA' && context.result === 'WIN' && allFavorites && context.selections.length === 2) {
    changes.push({ source: synergy, amount: Math.round(context.potentialReturn * CABALA_TUNING.pizarraLimpiaReturnBonus), label: 'SINERGIA' });
  }
  if (synergy?.id === 'GOLPE_LARGO' && surpriseHits > 0) {
    changes.push({ source: synergy, amount: CABALA_TUNING.golpeLargoSaldoBonus * surpriseHits, label: `${surpriseHits} GOLPE${surpriseHits === 1 ? '' : 'S'}` });
  }
  if (synergy?.id === 'RED_DE_SEGURIDAD' && context.result === 'LOSS' && failed === 1) {
    changes.push({ source: synergy, amount: Math.round(context.stake * CABALA_TUNING.redDeSeguridadRefund), label: 'SINERGIA' });
  }

  let running = context.result === 'WIN' ? context.potentialReturn : 0;
  const triggers: CabalaTrigger[] = [];
  for (const change of changes) {
    if (change.amount === 0) continue;
    const next = trigger(change.source, change.label, change.amount, running);
    triggers.push(next);
    running = next.after;
  }
  return Object.freeze({
    bonus: running - (context.result === 'WIN' ? context.potentialReturn : 0),
    triggers: Object.freeze(triggers),
    trigger: triggers[0] ?? null,
  });
}

export function applySettlementCabala(
  cabala: CabalaDefinition | null,
  context: CabalaSettlementContext,
): CabalaSettlementResult {
  return applySettlementCabalas(normalizeLoadout(cabala), context);
}
