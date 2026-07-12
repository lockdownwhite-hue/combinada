import type { CharmId, CharmInstance } from './charms';

export type FusionRecipeId = 'MIRROR_MAGNET_RECIPE' | 'GOAL_STORM_RECIPE' | 'ROAD_KING_RECIPE' | 'IRON_TICKET_RECIPE';

export interface FusionRecipe {
  readonly id: FusionRecipeId;
  readonly inputs: readonly [CharmId, CharmId];
  readonly result: CharmId;
  readonly name: string;
  readonly rule: string;
  readonly ticketPrice: number;
}

export const FUSION_RECIPES: readonly FusionRecipe[] = Object.freeze([
  { id: 'MIRROR_MAGNET_RECIPE', inputs: ['DRAW_MAGNET', 'DOUBLE_VISION'], result: 'MIRROR_MAGNET', name: 'Mirror Magnet', rule: 'DRAW gains one token; a DRAW hit repeats its value once.', ticketPrice: 5 },
  { id: 'GOAL_STORM_RECIPE', inputs: ['GOAL_RUSH', 'GOLDEN_WHISTLE'], result: 'GOAL_STORM', name: 'Goal Storm', rule: 'Move one Goals token toward 4+; a 6+ Cards hit repeats Goals value twice.', ticketPrice: 5 },
  { id: 'ROAD_KING_RECIPE', inputs: ['AWAY_STREAK', 'GIANT_KILLER'], result: 'ROAD_KING', name: 'Road King', rule: 'AWAY miss growth persists; a one-token AWAY hit grants +2 Tickets.', ticketPrice: 5 },
  { id: 'IRON_TICKET_RECIPE', inputs: ['SAFETY_PIN', 'KEEPERS_GLOVE'], result: 'IRON_TICKET', name: 'Iron Ticket', rule: 'First failed Let It Play preserves Goals value and returns half Bank.', ticketPrice: 5 },
]);

export function eligibleFusionRecipes(charms: readonly CharmInstance[]): readonly FusionRecipe[] {
  const ids = new Set(charms.map((charm) => charm.id));
  return FUSION_RECIPES.filter((recipe) => recipe.inputs.every((id) => ids.has(id)) && !ids.has(recipe.result));
}

export function fuseCharms(charms: readonly CharmInstance[], recipeId: FusionRecipeId): CharmInstance[] {
  const recipe = FUSION_RECIPES.find((candidate) => candidate.id === recipeId);
  if (!recipe || !recipe.inputs.every((id) => charms.some((charm) => charm.id === id))) return [...charms];
  const level = recipe.inputs.some((id) => charms.find((charm) => charm.id === id)?.level === 2) ? 2 : 1;
  return [...charms.filter((charm) => !recipe.inputs.includes(charm.id)), { id: recipe.result, level }];
}
