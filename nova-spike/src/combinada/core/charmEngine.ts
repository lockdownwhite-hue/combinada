import { charmStrength, findCharm, type CharmId, type CharmInstance } from './charms';
import type { ParlayLineId } from './parlayLines';
import type { Selections } from './types';

export const ACTIVE_CHARM_IDS = ['WILD_CARD', 'SPARE_KEY', 'FREEZE_TAG'] as const satisfies readonly CharmId[];
export type ActiveCharmId = typeof ACTIVE_CHARM_IDS[number];

export function activeCharges(charms: readonly CharmInstance[], used: Readonly<Record<ActiveCharmId, number>>): Record<ActiveCharmId, number> {
  return Object.fromEntries(ACTIVE_CHARM_IDS.map((id) => {
    const charm = findCharm(charms, id);
    return [id, charm ? Math.max(0, charmStrength(id, charm.level) - used[id]) : 0];
  })) as Record<ActiveCharmId, number>;
}

export function reserveInterestCap(charms: readonly CharmInstance[]): number {
  const streak = findCharm(charms, 'STREAK_BOOK');
  return streak?.level === 2 ? 8 : 5;
}

export function closeTicketReward(unusedNormalPlays: number, charms: readonly CharmInstance[]): number {
  const stamp = findCharm(charms, 'GIANT_KILLER');
  return unusedNormalPlays + (stamp && unusedNormalPlays > 0 ? 1 : 0);
}

export function rackExpansionDiscount(charms: readonly CharmInstance[]): number {
  return findCharm(charms, 'ROAD_TRIP') ? 2 : 0;
}

export function charmRerollCost(baseCost: number, rerolls: number, charms: readonly CharmInstance[]): number {
  return rerolls === 0 && findCharm(charms, 'LUCKY_DRAWER') ? 0 : baseCost;
}

export interface ParlayCharmEffects {
  readonly lineBoostBps: number;
  readonly retriggerCount: number;
  readonly globalBonusBps: number;
  readonly bankDisabled: boolean;
  readonly chaosBonusBps: number;
  readonly labels: readonly string[];
}

export function parlayCharmEffects(charms: readonly CharmInstance[], selections: Selections, previousLine: ParlayLineId | null, doublePrintAvailable: boolean, currentLine: ParlayLineId | null = 'CHAOS'): ParlayCharmEffects {
  const booster = findCharm(charms, 'SPLIT_TICKET');
  const printer = findCharm(charms, 'ECHO');
  const copy = findCharm(charms, 'ROAD_TRIP');
  const chaos = findCharm(charms, 'LUCKY_DRAWER');
  const lineBoostBps = booster ? charmStrength(booster.id, booster.level) : 0;
  const retriggerCount = printer && doublePrintAvailable && currentLine ? 1 : 0;
  const globalBonusBps = copy && previousLine && previousLine === currentLine ? charmStrength(copy.id, copy.level) : 0;
  const bankDisabled = Boolean(chaos && currentLine === 'CHAOS' && selections.RESULT === 'DRAW' && selections.GOALS === 'GOALS_4_PLUS' && selections.CARDS === 'CARDS_6_PLUS');
  const chaosBonusBps = bankDisabled && chaos ? charmStrength(chaos.id, chaos.level) : 0;
  const labels = [
    ...(lineBoostBps ? [`LINE BOOSTER +${lineBoostBps / 10_000}`] : []),
    ...(retriggerCount ? ['DOUBLE PRINT ×2'] : []),
    ...(globalBonusBps ? [`COPY SLIP GLOBAL +${globalBonusBps / 10_000}`] : []),
    ...(bankDisabled ? ['CHAOS STAMP BANK OFF'] : []),
  ];
  return { lineBoostBps, retriggerCount, globalBonusBps, bankDisabled, chaosBonusBps, labels };
}
