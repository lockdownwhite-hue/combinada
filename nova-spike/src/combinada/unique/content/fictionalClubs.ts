export type ClubTraitCode =
  | 'AWAY_FORCE' | 'BALANCED' | 'HOME_FORCE' | 'PHYSICAL'
  | 'HIGH_SCORING' | 'VOLATILE' | 'DRAW_PRONE' | 'LOW_SCORING'
  | 'ELITE_ATTACK' | 'PUBLIC_FAVORITE' | 'LATE_GOALS' | 'RESILIENT'
  | 'FAST_ATTACK' | 'VULNERABLE_DEFENSE' | 'DEFENSIVE' | 'DISCIPLINED'
  | 'IGNORED' | 'POWERFUL' | 'OVERBACKED' | 'HIGH_CARDS';

export interface FictionalClubTrait {
  readonly code: ClubTraitCode;
  readonly label: string;
  readonly rule: string;
}

export interface FictionalClub {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly power: number;
  readonly attack: number;
  readonly defense: number;
  readonly discipline: number;
  readonly popularity: number;
  readonly homeAdvantage: number;
  readonly colors: readonly [string, string];
  readonly crest128: string;
  readonly crest256: string;
  readonly traits: readonly [FictionalClubTrait, FictionalClubTrait];
}

const crest = (id: string): string => `/assets/unique/crests/${id}.png`;
const trait = (code: ClubTraitCode, label: string, rule: string): FictionalClubTrait => ({ code, label, rule });

export const FICTIONAL_CLUBS: readonly FictionalClub[] = Object.freeze([
  {
    id: 'greyport-rovers', name: 'Greyport Rovers', shortName: 'GRP',
    power: 78, attack: 76, defense: 77, discipline: 72, popularity: 55, homeAdvantage: 4,
    colors: ['#102a46', '#2fa7a2'], crest128: crest('greyport-rovers'), crest256: crest('greyport-rovers'),
    traits: [trait('AWAY_FORCE', 'STRONG AWAY', 'Away Chance gains one step away from home.'), trait('BALANCED', 'BALANCED', 'Draw Chance gains one step in close matches.')],
  },
  {
    id: 'ironvale-athletic', name: 'Ironvale Athletic', shortName: 'IRV',
    power: 76, attack: 72, defense: 78, discipline: 52, popularity: 66, homeAdvantage: 8,
    colors: ['#25282b', '#e87525'], crest128: crest('ironvale-athletic'), crest256: crest('ironvale-athletic'),
    traits: [trait('HOME_FORCE', 'STRONG HOME', 'Home Chance gains one step at Ironvale.'), trait('PHYSICAL', 'PHYSICAL', '5+ Cards Chance gains one step.')],
  },
  {
    id: 'red-quarry-fc', name: 'Red Quarry FC', shortName: 'RQU',
    power: 74, attack: 85, defense: 61, discipline: 58, popularity: 62, homeAdvantage: 5,
    colors: ['#b62d2d', '#17191b'], crest128: crest('red-quarry-fc'), crest256: crest('red-quarry-fc'),
    traits: [trait('HIGH_SCORING', 'HIGH SCORING', '4+ Goals Chance gains one step.'), trait('VOLATILE', 'VOLATILE', 'The trailing Result Chance gains one step.')],
  },
  {
    id: 'saint-bruma', name: 'Saint Bruma', shortName: 'BRU',
    power: 70, attack: 62, defense: 79, discipline: 84, popularity: 47, homeAdvantage: 5,
    colors: ['#ede7d5', '#6e2637'], crest128: crest('saint-bruma'), crest256: crest('saint-bruma'),
    traits: [trait('DRAW_PRONE', 'DRAW PRONE', 'Draw Chance gains one step.'), trait('LOW_SCORING', 'LOW SCORING', '0–1 Goals Chance gains one step.')],
  },
  {
    id: 'cobalt-city', name: 'Cobalt City', shortName: 'COB',
    power: 86, attack: 91, defense: 78, discipline: 69, popularity: 90, homeAdvantage: 6,
    colors: ['#1648a5', '#d6b13f'], crest128: crest('cobalt-city'), crest256: crest('cobalt-city'),
    traits: [trait('ELITE_ATTACK', 'ELITE ATTACK', '4+ Goals Chance gains one step.'), trait('PUBLIC_FAVORITE', 'PUBLIC FAVORITE', 'Public support rises and payout falls.')],
  },
  {
    id: 'lantern-united', name: 'Lantern United', shortName: 'LAN',
    power: 73, attack: 75, defense: 72, discipline: 76, popularity: 57, homeAdvantage: 5,
    colors: ['#d79222', '#183a2a'], crest128: crest('lantern-united'), crest256: crest('lantern-united'),
    traits: [trait('LATE_GOALS', 'LATE GOALS', '2–3 Goals Chance gains one step.'), trait('RESILIENT', 'RESILIENT', 'Draw Chance gains one step when away.')],
  },
  {
    id: 'northline-04', name: 'Northline 04', shortName: 'N04',
    power: 72, attack: 83, defense: 59, discipline: 64, popularity: 59, homeAdvantage: 4,
    colors: ['#29b7d2', '#111416'], crest128: crest('northline-04'), crest256: crest('northline-04'),
    traits: [trait('FAST_ATTACK', 'FAST ATTACK', '4+ Goals Chance gains one step.'), trait('VULNERABLE_DEFENSE', 'OPEN DEFENSE', 'The opponent gains one Result step.')],
  },
  {
    id: 'marrowgate-town', name: 'Marrowgate Town', shortName: 'MAR',
    power: 71, attack: 61, defense: 85, discipline: 89, popularity: 42, homeAdvantage: 6,
    colors: ['#742b42', '#eadfbd'], crest128: crest('marrowgate-town'), crest256: crest('marrowgate-town'),
    traits: [trait('DEFENSIVE', 'DEFENSIVE', '0–1 Goals Chance gains one step.'), trait('DISCIPLINED', 'DISCIPLINED', '0–2 Cards Chance gains one step.')],
  },
  {
    id: 'ash-coast-fc', name: 'Ash Coast FC', shortName: 'ASH',
    power: 74, attack: 80, defense: 65, discipline: 60, popularity: 50, homeAdvantage: 3,
    colors: ['#767b7d', '#a82938'], crest128: crest('ash-coast-fc'), crest256: crest('ash-coast-fc'),
    traits: [trait('AWAY_FORCE', 'DANGEROUS AWAY', 'Away Chance gains one step away from home.'), trait('VOLATILE', 'HIGH VARIANCE', 'The trailing Result Chance gains one step.')],
  },
  {
    id: 'blackwater-rovers', name: 'Blackwater Rovers', shortName: 'BLK',
    power: 69, attack: 62, defense: 76, discipline: 79, popularity: 28, homeAdvantage: 5,
    colors: ['#111315', '#35b7b2'], crest128: crest('blackwater-rovers'), crest256: crest('blackwater-rovers'),
    traits: [trait('LOW_SCORING', 'LOW SCORING', '0–1 Goals Chance gains one step.'), trait('IGNORED', 'PUBLIC IGNORES THEM', 'Public support falls and payout rises.')],
  },
  {
    id: 'crown-borough', name: 'Crown Borough', shortName: 'CRN',
    power: 82, attack: 84, defense: 79, discipline: 65, popularity: 93, homeAdvantage: 7,
    colors: ['#5c347d', '#d5ae3d'], crest128: crest('crown-borough'), crest256: crest('crown-borough'),
    traits: [trait('POWERFUL', 'POWERFUL', 'Their Result Chance gains one step.'), trait('OVERBACKED', 'OVERBACKED', 'Public support rises and payout falls.')],
  },
  {
    id: 'dock-nine-athletic', name: 'Dock Nine Athletic', shortName: 'D09',
    power: 70, attack: 68, defense: 73, discipline: 47, popularity: 46, homeAdvantage: 7,
    colors: ['#a54d2f', '#e9dfc4'], crest128: crest('dock-nine-athletic'), crest256: crest('dock-nine-athletic'),
    traits: [trait('PHYSICAL', 'PHYSICAL', '5+ Cards Chance gains one step.'), trait('HIGH_CARDS', 'HIGH CARDS', '5+ Cards Chance gains one step in close fixtures.')],
  },
]);

export const FICTIONAL_CLUB_BY_ID = new Map(FICTIONAL_CLUBS.map((club) => [club.id, club]));
