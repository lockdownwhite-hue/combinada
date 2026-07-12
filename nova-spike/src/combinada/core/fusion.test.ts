import { describe, expect, it } from 'vitest';
import { FUSION_RECIPES, eligibleFusionRecipes, fuseCharms } from './fusion';
import type { CharmInstance } from './charms';

describe('Fusion Press', () => {
  it('defines four deterministic slot-compressing recipes', () => {
    expect(FUSION_RECIPES.map((recipe) => recipe.result)).toEqual(['MIRROR_MAGNET', 'GOAL_STORM', 'ROAD_KING', 'IRON_TICKET']);
    expect(new Set(FUSION_RECIPES.flatMap((recipe) => recipe.inputs)).size).toBe(8);
  });

  it('only exposes owned valid pairs and consumes two Charms into one', () => {
    const owned: CharmInstance[] = [{ id: 'DRAW_MAGNET', level: 1 }, { id: 'DOUBLE_VISION', level: 2 }, { id: 'SAFETY_PIN', level: 1 }];
    expect(eligibleFusionRecipes(owned).map((recipe) => recipe.id)).toEqual(['MIRROR_MAGNET_RECIPE']);
    expect(fuseCharms(owned, 'MIRROR_MAGNET_RECIPE')).toEqual([{ id: 'SAFETY_PIN', level: 1 }, { id: 'MIRROR_MAGNET', level: 2 }]);
  });
});
