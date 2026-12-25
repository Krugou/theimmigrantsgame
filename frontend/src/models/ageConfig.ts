import { Territory } from './types';
import { territoryConfigs } from './territoryConfig';

/** The looks of the game. Colours, scenery and music all follow the current age. */
export type AgeId = 'dawn' | 'city' | 'frontier' | 'space' | 'stars' | 'beyond';

/** Every territory in unlock order, starting with the village the player begins in. */
export const territoryOrder: string[] = ['village', ...territoryConfigs.map((c) => c.id)];

const ageStarts: { id: AgeId; firstTerritory: string }[] = [
  { id: 'beyond', firstTerritory: 'wormhole_gate' },
  { id: 'stars', firstTerritory: 'exoplanet' },
  { id: 'space', firstTerritory: 'moon_colony' },
  { id: 'frontier', firstTerritory: 'cave_network' },
  { id: 'city', firstTerritory: 'urban_center' },
];

export const getAge = (territories: Territory[]): AgeId =>
  ageStarts.find((age) => territories.some((t) => t.id === age.firstTerritory))?.id ?? 'dawn';
