import { PALETTE } from "../ui/theme";

export const JUICE_TIMING = {
  micro: 90,
  ui: 150,
  stamp: 260,
  fly: 360,
  cascade: 420,
  boss: 1200,
  end: 1500
} as const;

export const REDUCED_TIMING = {
  micro: 50,
  ui: 90,
  stamp: 140,
  fly: 120,
  cascade: 180,
  boss: 360,
  end: 420
} as const;

export const FX_COLORS = {
  select: PALETTE.success,
  deselect: PALETTE.warning,
  invalid: PALETTE.warning,
  money: PALETTE.money,
  cabala: PALETTE.mufa,
  win: PALETTE.success,
  fail: PALETTE.failure,
  void: PALETTE.muted,
  live: PALETTE.crtGreen,
  boss: PALETTE.warning
} as const;

export function timing(
  key: keyof typeof JUICE_TIMING,
  reducedMotion: boolean
): number {
  return reducedMotion ? REDUCED_TIMING[key] : JUICE_TIMING[key];
}

export function flashAlpha(baseAlpha: number, reducedMotion: boolean): number {
  return reducedMotion ? Math.min(baseAlpha, 0.08) : baseAlpha;
}

export function shakeIntensity(
  baseIntensity: number,
  reducedMotion: boolean
): number {
  return reducedMotion ? 0 : baseIntensity;
}
