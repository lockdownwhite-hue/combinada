import type { StampId } from './stamps';

export interface StoryStampContribution { cash: number; triggers: number; storesConsumed: number }
export interface StoryClubRead { hits: number; misses: number }
export interface StoryStats {
  readonly stamps: Record<string, StoryStampContribution>;
  readonly clubs: Record<string, StoryClubRead>;
  fixtureBonusesCompleted: number;
  largestCascade: number;
  strongestTicket: number;
}

export function createStoryStats(): StoryStats { return { stamps: {}, clubs: {}, fixtureBonusesCompleted: 0, largestCascade: 10_000, strongestTicket: 0 }; }
export function recordStampContribution(state: StoryStats, id: StampId, value: Partial<StoryStampContribution>): StoryStats {
  const current = state.stamps[id] ?? { cash: 0, triggers: 0, storesConsumed: 0 };
  return { ...state, stamps: { ...state.stamps, [id]: { cash: current.cash + (value.cash ?? 0), triggers: current.triggers + (value.triggers ?? 0), storesConsumed: current.storesConsumed + (value.storesConsumed ?? 0) } } };
}
export function recordClubResult(state: StoryStats, clubId: string, hit: boolean): StoryStats {
  const current = state.clubs[clubId] ?? { hits: 0, misses: 0 };
  return { ...state, clubs: { ...state.clubs, [clubId]: { hits: current.hits + (hit ? 1 : 0), misses: current.misses + (hit ? 0 : 1) } } };
}
export function buildStoryStats(state: StoryStats): { definingStampId: StampId | null; nemesisClubId: string | null } {
  const definingStampId = Object.entries(state.stamps).sort((a, b) => (b[1].cash - a[1].cash) || (b[1].triggers - a[1].triggers) || a[0].localeCompare(b[0]))[0]?.[0] as StampId | undefined;
  const nemesisClubId = Object.entries(state.clubs).filter(([, value]) => value.misses > 0).sort((a, b) => b[1].misses - a[1].misses || a[0].localeCompare(b[0]))[0]?.[0];
  return { definingStampId: definingStampId ?? null, nemesisClubId: nemesisClubId ?? null };
}
