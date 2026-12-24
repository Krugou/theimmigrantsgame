import { EventType, GameEvent, Territory, EventCategory } from '../models/types';
import territoryEventsData from '../data/events/territory_events.json';
import milestoneEventsData from '../data/events/milestone_events.json';

export interface EventTemplate {
  id: string;
  title: string;
  description: string;
  type: EventType;
  populationChange: number;
  probability: number;
  category: EventCategory;
  threshold?: number;
  trigger?: string;
  territoryType?: string;
}

// Asserting the imported JSON perfectly matches the template types
const territoryEvents: Record<string, EventTemplate[]> = territoryEventsData as unknown as Record<
  string,
  EventTemplate[]
>;
const milestoneEvents: EventTemplate[] =
  milestoneEventsData.milestones as unknown as EventTemplate[];

export const updateEventPool = (
  territoryData: Record<string, EventTemplate[]>,
  milestoneData: EventTemplate[],
) => {
  // replace entire pool with provided data (discard any built-in templates)
  Object.keys(territoryEvents).forEach((k) => delete territoryEvents[k]);
  Object.keys(territoryData).forEach((key) => {
    territoryEvents[key] = territoryData[key];
  });
  milestoneEvents.length = 0;
  milestoneEvents.push(...milestoneData);
};

/** Events never move more than this share of a territory, unless the base change is larger. */
const MAX_EVENT_SHARE = 0.02;
const EVENT_SCALE_BASE = 1000;

/** Grow an event's base change with its territory so events still matter at large populations. */
export const scaleEventChange = (baseChange: number, population: number): number => {
  const scaled = Math.abs(baseChange) * Math.max(1, population / EVENT_SCALE_BASE);
  const limit = Math.max(Math.abs(baseChange), population * MAX_EVENT_SHARE);
  return Math.sign(baseChange) * Math.min(scaled, limit);
};

export const generateEventForTerritory = (territory: Territory): GameEvent | null => {
  const eventPool = territoryEvents[territory.type] || [];
  if (eventPool.length === 0) {
    return null;
  }

  for (const template of eventPool) {
    if (Math.random() < template.probability) {
      const event = createEventFromTemplate(template, territory);
      return {
        ...event,
        populationChange: scaleEventChange(event.populationChange, territory.population),
      };
    }
  }
  return null;
};

export const checkMilestoneEvent = (
  totalPopulation: number,
  achievedMilestones: string[],
  territories: Territory[] = [],
): { templateId: string; event: GameEvent } | null => {
  for (const template of milestoneEvents) {
    const reached =
      template.trigger === 'territory_unlock'
        ? territories.some((t) => t.isUnlocked && t.type === template.territoryType)
        : template.threshold !== undefined && totalPopulation >= template.threshold;
    if (reached && !achievedMilestones.includes(template.id)) {
      return { templateId: template.id, event: createEventFromTemplate(template, null) };
    }
  }
  return null;
};

/** Display title of a milestone, or its id if the template no longer exists. */
export const getMilestoneTitle = (id: string): GameEvent['title'] =>
  milestoneEvents.find((m) => m.id === id)?.title ?? id;

export const createEventFromTemplate = (
  template: EventTemplate,
  territory: Territory | null,
): GameEvent => ({
  id: `${template.id}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
  title: template.title,
  description: template.description,
  type: template.type,
  populationChange: template.populationChange,
  targetTerritoryId: territory?.id || null,
  timestamp: Date.now(),
  category: template.category as EventCategory,
});

export const getEventsByCategory = (category: string): EventTemplate[] => {
  const events: EventTemplate[] = [];

  for (const key of Object.keys(territoryEvents)) {
    const list = territoryEvents[key];
    events.push(...list.filter((e) => e.category === category));
  }

  if (milestoneEvents) {
    events.push(...milestoneEvents.filter((e) => e.category === category));
  }

  return events;
};
