import { describe, expect, it } from 'vitest';
import { createInitialGameState, GameState, PerkId, TechId } from '../models/types';
import { ModifierService } from './ModifierService';
import { PopulationService } from './PopulationService';
import { PrestigeService } from './PrestigeService';
import { SaveService } from './SaveService';

const withPrestige = (prestige: Partial<GameState['prestige']>): GameState => {
  const state = createInitialGameState();
  return { ...state, prestige: { ...state.prestige, ...prestige } };
};

describe('PrestigeService', () => {
  it('earns more stars the further the player gets', () => {
    expect([999_999, 1e6, 1e9, 1e13, 1e23].map((p) => PrestigeService.starsFor(p))).toEqual([
      0, 1, 6, 14, 42,
    ]);
    expect(PrestigeService.starsFor(PrestigeService.populationFor(5) * 1.0001)).toBe(5);
  });

  it('launch resets the world but keeps stars, perks, milestones and play time', () => {
    const state: GameState = {
      ...withPrestige({ stars: 1, totalStars: 4, perks: { foundingFamilies: 1 } }),
      techs: [TechId.spaceport],
      achievedMilestones: ['milestone_10'],
      playTime: 500,
    };
    const next = PrestigeService.launch(state, 1e9);
    expect(next.territories).toHaveLength(1);
    expect(next.territories[0].population).toBe(50);
    expect(next.techs).toEqual([]);
    expect(next.prestige).toMatchObject({ stars: 7, totalStars: 10, launches: 1 });
    expect(next.achievedMilestones).toEqual(['milestone_10']);
    expect(next.playTime).toBe(500);
    expect(PrestigeService.launch(state, 1000)).toBe(state);
  });

  it('keeps upgrades with the archive perk', () => {
    const state = { ...withPrestige({ perks: { archive: 1 } }), techs: [TechId.spaceport] };
    expect(PrestigeService.launch(state, 1e6).techs).toEqual([TechId.spaceport]);
  });

  it('sells perks only for enough stars and up to the last level', () => {
    const rich = withPrestige({ stars: 12 });
    const bought = PrestigeService.buyPerk(rich, PerkId.archive);
    expect(bought.prestige).toMatchObject({ stars: 0, perks: { archive: 1 } });
    expect(PrestigeService.buyPerk(bought, PerkId.pioneerSpirit)).toBe(bought);
    const complete = withPrestige({ stars: 99, perks: { archive: 1 } });
    expect(PrestigeService.buyPerk(complete, PerkId.archive)).toBe(complete);
  });

  it('makes clicks and growth stronger', () => {
    const state = withPrestige({ totalStars: 10, perks: { strongGuides: 4, pioneerSpirit: 2 } });
    expect(ModifierService.manualAmount(state)).toBeCloseTo(4);
    expect(ModifierService.growthMultiplier(state)).toBeCloseTo(4);
    expect(ModifierService.manualAmount({ ...state, boostSeconds: 5 })).toBeCloseTo(20);
  });

  it('makes distant worlds slower to fill', () => {
    const at = (population: number) => {
      const state = createInitialGameState();
      const territories = state.territories.map((t) => ({ ...t, population }));
      return ModifierService.growthMultiplier({ ...state, territories });
    };
    expect(at(1e6)).toBe(1);
    expect(at(1e11)).toBeCloseTo(1 / 11);
  });

  it('repairs prestige data in saves', () => {
    const raw = {
      ...createInitialGameState(),
      prestige: { stars: NaN, totalStars: 3, launches: 1, perks: { archive: 9 } },
    };
    expect(SaveService.hydrate(raw).state.prestige).toEqual({
      stars: 0,
      totalStars: 3,
      launches: 1,
      perks: { archive: 1 },
    });
    expect(SaveService.hydrate({ ...raw, prestige: undefined }).state.prestige.launches).toBe(0);
  });
});

describe('huge numbers', () => {
  it('have names beyond a trillion', () => {
    expect(PopulationService.formatCompact(1.5e15, 'en')).toBe('1.5Qa');
    expect(PopulationService.formatCompact(2e18, 'en')).toBe('2Qi');
    expect(PopulationService.formatCompact(1e23, 'en')).toBe('100Sx');
    expect(PopulationService.formatCompact(1e24, 'fi')).toBe('1 kvadriljoonaa');
  });
});
