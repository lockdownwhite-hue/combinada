export type TeamId = string;

export type TeamArchetype =
  | "grande de presión"
  | "copero viejo"
  | "ascenso picante"
  | "local fuerte"
  | "visitante peligroso"
  | "under de cancha pesada"
  | "equipo de tarjetas"
  | "equipo de goles tardíos"
  | "equipo irregular"
  | "equipo defensivo"
  | "equipo mufa"
  | "equipo de clásicos";

export type TeamGameplayTrait =
  | "tarjetas"
  | "goles"
  | "under"
  | "80+"
  | "localía"
  | "visitante"
  | "mufa"
  | "clásico";

export type TeamTendency = "baja" | "media" | "alta" | "muy-alta";

export interface TeamRating {
  readonly attack: number;
  readonly defense: number;
  readonly discipline: number;
  readonly pace: number;
  readonly mufa: number;
}

export interface Team {
  readonly id: TeamId;
  readonly leagueId?: string;
  readonly displayName: string;
  readonly name: string;
  readonly shortName: string;
  readonly code: string;
  readonly barrio: string;
  readonly colorHint: string;
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly badgeStyle: string;
  readonly archetype: TeamArchetype;
  readonly gameplayTraits: readonly TeamGameplayTrait[];
  readonly rivalryIds: readonly TeamId[];
  readonly flavorLine: string;
  readonly homeTendency: TeamTendency;
  readonly awayTendency: TeamTendency;
  readonly disciplineTendency: TeamTendency;
  readonly lateGameTendency: TeamTendency;
  readonly mufaTendency: TeamTendency;
  readonly rating: TeamRating;
}

export function assertEnoughTeams(teams: readonly Team[], minimum = 8): void {
  if (teams.length < minimum) {
    throw new Error(
      `Combinada necesita al menos ${minimum} equipos ficticios.`
    );
  }
}

export function getTeamById(
  teams: readonly Team[],
  teamId: TeamId
): Team | undefined {
  return teams.find((team) => team.id === teamId);
}

export function getTeamByIdOrThrow(
  teams: readonly Team[],
  teamId: TeamId
): Team {
  const team = getTeamById(teams, teamId);

  if (!team) {
    throw new Error(`No existe el equipo ficticio con id "${teamId}".`);
  }

  return team;
}
