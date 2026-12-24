import { describe, it, expect } from 'vitest';
import { checkMilestoneEvent, scaleEventChange } from './eventSystem';
import { createInitialTerritory, TerritoryType } from '../models/types';
import { territoryConfigs } from '../models/territoryConfig';
import en from '../locales/en/translation.json';
import fi from '../locales/fi/translation.json';

describe('eventSystem', () => {
  it('keeps base changes in small territories and scales them in large ones', () => {
    expect(scaleEventChange(3, 100)).toBe(3);
    expect(scaleEventChange(-3, 100)).toBe(-3);
    expect(scaleEventChange(5, 100_000)).toBe(500);
    expect(scaleEventChange(1000, 1e13)).toBeCloseTo(2e11);
  });

  it('does not award territory milestones before the territory is unlocked', () => {
    const village = createInitialTerritory();
    expect(checkMilestoneEvent(1, [], [village])).toBeNull();
    const underground = { ...village, id: 'u', type: TerritoryType.underground };
    expect(checkMilestoneEvent(1, [], [village, underground])?.templateId).toBe(
      'milestone_underground',
    );
  });

  it('has a translated name and description for every territory', () => {
    for (const id of ['village', ...territoryConfigs.map((c) => c.id)]) {
      expect(en.territory).toHaveProperty(id);
      expect(fi.territory).toHaveProperty(id);
    }
  });
});
