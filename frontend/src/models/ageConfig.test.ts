import { describe, expect, it } from 'vitest';
import { getAge, territoryOrder } from './ageConfig';
import { createInitialGameState, createInitialTerritory, TechId } from './types';
import { ModifierService } from '../services/ModifierService';
import { PopulationService } from '../services/PopulationService';

const withTerritories = (count: number) =>
  territoryOrder.slice(0, count).map((id) => ({ ...createInitialTerritory(), id }));

describe('getAge', () => {
  it('moves from dawn to space as territories open', () => {
    expect([1, 2, 3, 6, 7, 11, 12, 15].map((n) => getAge(withTerritories(n)))).toEqual([
      'dawn',
      'dawn',
      'city',
      'city',
      'frontier',
      'frontier',
      'space',
      'space',
    ]);
  });
});

describe('click upgrades', () => {
  it('add their people to every click', () => {
    const state = createInitialGameState();
    expect(ModifierService.manualAmount(state)).toBe(1);
    const upgraded = { ...state, techs: [TechId.welcomeCommittee, TechId.settlerCaravans] };
    expect(ModifierService.manualAmount(upgraded)).toBe(23);
  });
});

describe('secondsUntil', () => {
  it('matches natural growth', () => {
    const seconds = PopulationService.secondsUntil(100, 200);
    const territories = [{ ...createInitialTerritory(), population: 100 }];
    expect(PopulationService.naturalGrowth(territories, seconds)).toBeCloseTo(100);
    expect(PopulationService.secondsUntil(300, 200)).toBe(0);
  });
});
