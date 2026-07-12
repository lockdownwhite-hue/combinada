export interface PizarraTeam {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
}

/** Fictional identities created for the isolated Pizarra slice. */
export const PIZARRA_TEAMS: readonly PizarraTeam[] = [
  { id: 'caldera', name: 'Deportivo Caldera', shortName: 'CAL' },
  { id: 'luceros', name: 'Club Luceros', shortName: 'LUC' },
  { id: 'remolino', name: 'Atlético Remolino', shortName: 'REM' },
  { id: 'candil', name: 'Unión Candil', shortName: 'CAN' },
  { id: 'talleres-norte', name: 'Talleres del Norte', shortName: 'TNO' },
  { id: 'puerto-gris', name: 'Puerto Gris', shortName: 'PGR' },
  { id: 'ferrovia', name: 'Ferrovia Central', shortName: 'FEC' },
  { id: 'monte-rojo', name: 'Monte Rojo', shortName: 'MRO' },
  { id: 'estacion-sur', name: 'Estación Sur', shortName: 'ESU' },
  { id: 'diamante', name: 'Social Diamante', shortName: 'DIA' },
] as const;
