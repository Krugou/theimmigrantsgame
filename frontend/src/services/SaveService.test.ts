import { describe, it, expect } from 'vitest';
import { SaveService, MAX_OFFLINE_SECONDS } from './SaveService';
import { createInitialGameState, createInitialTerritory, PolicyId } from '../models/types';

const NOW = 1_800_000_000_000;
const save = (population: number, secondsAgo: number) => ({
  ...createInitialGameState(),
  territories: [{ ...createInitialTerritory(), population, capacity: 1e30 }],
  lastSave: NOW - secondsAgo * 1000,
});

describe('SaveService.hydrate', () => {
  it('repairs milestone ids and policies from older saves', () => {
    const { state } = SaveService.hydrate(
      {
        ...save(10, 0),
        achievedMilestones: [
          'milestone_underground_1798111348767', // awarded without the territory
          'milestone_10_1798111353765',
          'milestone_10_1798111358758',
        ],
        policies: [PolicyId.openBorders, PolicyId.closedBorders],
      },
      NOW,
    );
    expect(state.achievedMilestones).toEqual(['milestone_10']);
    expect(state.policies).toEqual([PolicyId.closedBorders]);
  });

  it('keeps real milestone ids such as milestone_1000', () => {
    const raw = { ...save(10, 0), achievedMilestones: ['milestone_1000'] };
    expect(SaveService.hydrate(raw, NOW).state.achievedMilestones).toEqual(['milestone_1000']);
  });

  it('applies offline growth, capped at the maximum absence', () => {
    const hour = SaveService.hydrate(save(1000, 3600), NOW).offlineGain;
    const max = SaveService.hydrate(save(1000, MAX_OFFLINE_SECONDS), NOW).offlineGain;
    const week = SaveService.hydrate(save(1000, 7 * 86400), NOW).offlineGain;
    expect(hour).toBeGreaterThan(0);
    expect(week).toBe(max);
  });

  it('never grows past capacity', () => {
    const raw = { ...save(1000, 3600), territories: [createInitialTerritory()] };
    const { state } = SaveService.hydrate({ ...raw, lastSave: NOW - 8 * 3600 * 1000 }, NOW);
    expect(state.territories[0].population).toBe(1200);
  });

  it('ignores quick reloads and clocks set backwards', () => {
    expect(SaveService.hydrate(save(1000, 5), NOW).offlineGain).toBe(0);
    expect(SaveService.hydrate(save(1000, -5000), NOW).offlineGain).toBe(0);
  });

  it('falls back to a fresh village when territories are corrupt', () => {
    const { state } = SaveService.hydrate({ ...save(1, 0), territories: [] }, NOW);
    expect(state.territories).toHaveLength(1);
  });
});
