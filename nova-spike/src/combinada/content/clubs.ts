import { CLUB_ASSETS } from './clubAssets.generated';
import type { ClubRating } from '../core/types';

type ClubInput = readonly [id: keyof typeof CLUB_ASSETS, name: string, shortName: string, power: number, attack: number, defense: number, discipline: number, home: number];

const INPUTS: readonly ClubInput[] = [
  ['arsenal', 'Arsenal', 'ARS', 94, 93, 94, 78, 4],
  ['manchester-city', 'Manchester City', 'MCI', 93, 95, 89, 76, 4],
  ['liverpool', 'Liverpool', 'LIV', 86, 90, 82, 72, 4],
  ['chelsea', 'Chelsea', 'CHE', 85, 88, 81, 67, 3],
  ['manchester-united', 'Manchester United', 'MUN', 85, 84, 85, 71, 3],
  ['aston-villa', 'Aston Villa', 'AVL', 81, 83, 79, 70, 4],
  ['tottenham-hotspur', 'Tottenham Hotspur', 'TOT', 80, 86, 72, 64, 3],
  ['newcastle-united', 'Newcastle United', 'NEW', 79, 81, 77, 66, 4],
  ['brighton', 'Brighton & Hove Albion', 'BHA', 78, 80, 76, 73, 3],
  ['afc-bournemouth', 'AFC Bournemouth', 'BOU', 77, 78, 75, 68, 3],
  ['brentford', 'Brentford', 'BRE', 76, 77, 74, 66, 3],
  ['crystal-palace', 'Crystal Palace', 'CRY', 75, 76, 75, 64, 3],
  ['sunderland', 'Sunderland', 'SUN', 75, 75, 73, 61, 4],
  ['nottingham-forest', 'Nottingham Forest', 'NFO', 74, 74, 75, 63, 3],
  ['everton', 'Everton', 'EVE', 74, 71, 78, 70, 3],
  ['fulham', 'Fulham', 'FUL', 73, 74, 72, 68, 3],
  ['leeds-united', 'Leeds United', 'LEE', 72, 74, 69, 60, 4],
  ['ipswich-town', 'Ipswich Town', 'IPS', 69, 70, 67, 62, 3],
  ['coventry-city', 'Coventry City', 'COV', 68, 70, 65, 63, 4],
  ['hull-city', 'Hull City', 'HUL', 64, 65, 62, 60, 4],
];

export const CLUBS: readonly ClubRating[] = Object.freeze(INPUTS.map(([id, name, shortName, power, attack, defense, discipline, home]) => ({
  id,
  name,
  shortName,
  power,
  attack,
  defense,
  discipline,
  home,
  crest128: CLUB_ASSETS[id]['128'],
  crest256: CLUB_ASSETS[id]['256'],
})));

export const CLUBS_BY_ID: ReadonlyMap<string, ClubRating> = new Map(CLUBS.map((club) => [club.id, club]));
