import type { Team } from '../core/types';

export const TEAMS: readonly Team[] = Object.freeze([
  { id: 'astilleros', name: 'Astilleros del Sur', shortName: 'Astilleros', fuerza: 4, racha: [0, 1, 1, 1, 0], localia: 4 },
  { id: 'bruma', name: 'Bruma Central', shortName: 'Bruma', fuerza: 3, racha: [-1, 0, 0, 1, -1], localia: 3 },
  { id: 'caldera', name: 'Caldera Roja', shortName: 'Caldera', fuerza: 5, racha: [1, 1, 1, 0, 1], localia: 5 },
  { id: 'ferrovia', name: 'Ferrovia Norte', shortName: 'Ferrovia', fuerza: 2, racha: [0, -1, -1, 0, 1], localia: 4 },
  { id: 'luceros', name: 'Luceros del Puerto', shortName: 'Luceros', fuerza: 3, racha: [1, 0, 1, -1, 0], localia: 2 },
  { id: 'martillos', name: 'Martillos Unidos', shortName: 'Martillos', fuerza: 1, racha: [-1, 0, -1, -1, 0], localia: 3 },
]);
