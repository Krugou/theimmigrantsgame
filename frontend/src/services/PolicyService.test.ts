import { describe, it, expect } from 'vitest';
import { PolicyService } from './PolicyService';
import { TechService } from './TechService';
import {
  createInitialGameState,
  EventCategory,
  EventType,
  GameEvent,
  PolicyId,
  TechId,
} from '../models/types';

const event = (type: EventType, populationChange: number, category: EventCategory): GameEvent => ({
  id: 'e',
  title: '',
  description: '',
  type,
  populationChange,
  category,
  timestamp: 0,
});

describe('modifiers', () => {
  it('replaces the active policy instead of stacking', () => {
    const open = PolicyService.togglePolicy(createInitialGameState(), PolicyId.openBorders);
    const closed = PolicyService.togglePolicy(open, PolicyId.closedBorders);
    expect(closed.policies).toEqual([PolicyId.closedBorders]);
    expect(PolicyService.togglePolicy(closed, PolicyId.closedBorders).policies).toEqual([]);
  });

  it('applies healthcare to disaster losses only', () => {
    const state = { ...createInitialGameState(), techs: [TechId.universalHealthcare] };
    const arrival = event(EventType.immigration, 5, EventCategory.opportunity);
    const loss = event(EventType.emigration, -5, EventCategory.disaster);
    expect(TechService.populationMultiplier(state, arrival)).toBe(1);
    expect(TechService.populationMultiplier(state, loss)).toBe(0.8);
  });
});
