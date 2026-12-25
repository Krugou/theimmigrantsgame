import { TerritoryType } from './types';

export interface TerritoryConfig {
  id: string;
  nameKey: string;
  descriptionKey: string;
  type: TerritoryType;
  threshold: number;
  capacityMultiplier: number;
  capacityBaseMultiplier: number;
}

const _thousand: number = 1000.0;
const _million: number = 1000000.0;
const _billion: number = 1000000000.0;
const _trillion: number = 1000000000000.0;

export const territoryConfigs: TerritoryConfig[] = [
  {
    id: 'suburbs',
    nameKey: 'territory.suburbs.name',
    descriptionKey: 'territory.suburbs.description',
    type: TerritoryType.suburbs,
    threshold: 500,
    capacityMultiplier: 25,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'urban_center',
    nameKey: 'territory.urban_center.name',
    descriptionKey: 'territory.urban_center.description',
    type: TerritoryType.urban,
    threshold: 5 * _thousand,
    capacityMultiplier: 40,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'metropolis',
    nameKey: 'territory.metropolis.name',
    descriptionKey: 'territory.metropolis.description',
    type: TerritoryType.metropolis,
    threshold: 100 * _thousand,
    capacityMultiplier: 20,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'border_town',
    nameKey: 'territory.border_town.name',
    descriptionKey: 'territory.border_town.description',
    type: TerritoryType.border,
    threshold: _million,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'coastal_port',
    nameKey: 'territory.coastal_port.name',
    descriptionKey: 'territory.coastal_port.description',
    type: TerritoryType.coastal,
    threshold: 5 * _million,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'cave_network',
    nameKey: 'territory.cave_network.name',
    descriptionKey: 'territory.cave_network.description',
    type: TerritoryType.caves,
    threshold: 25 * _million,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'underground_city',
    nameKey: 'territory.underground_city.name',
    descriptionKey: 'territory.underground_city.description',
    type: TerritoryType.underground,
    threshold: 100 * _million,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'mountain_settlement',
    nameKey: 'territory.mountain_settlement.name',
    descriptionKey: 'territory.mountain_settlement.description',
    type: TerritoryType.mountains,
    threshold: 500 * _million,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'desert_outpost',
    nameKey: 'territory.desert_outpost.name',
    descriptionKey: 'territory.desert_outpost.description',
    type: TerritoryType.desert,
    threshold: 2.5 * _billion,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'arctic_base',
    nameKey: 'territory.arctic_base.name',
    descriptionKey: 'territory.arctic_base.description',
    type: TerritoryType.arctic,
    threshold: 10 * _billion,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'moon_colony',
    nameKey: 'territory.moon_colony.name',
    descriptionKey: 'territory.moon_colony.description',
    type: TerritoryType.moon,
    threshold: 50 * _billion,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'orbital_platform',
    nameKey: 'territory.orbital_platform.name',
    descriptionKey: 'territory.orbital_platform.description',
    type: TerritoryType.orbital,
    threshold: 250 * _billion,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'space_station_alpha',
    nameKey: 'territory.space_station_alpha.name',
    descriptionKey: 'territory.space_station_alpha.description',
    type: TerritoryType.spaceStation,
    threshold: _trillion,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'interstellar_ark',
    nameKey: 'territory.interstellar_ark.name',
    descriptionKey: 'territory.interstellar_ark.description',
    type: TerritoryType.interstellar,
    threshold: 10 * _trillion,
    capacityMultiplier: 100,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'exoplanet',
    nameKey: 'territory.exoplanet.name',
    descriptionKey: 'territory.exoplanet.description',
    type: TerritoryType.exoplanet,
    threshold: 1e14,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'ringworld',
    nameKey: 'territory.ringworld.name',
    descriptionKey: 'territory.ringworld.description',
    type: TerritoryType.ringworld,
    threshold: 1e15,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'dyson_swarm',
    nameKey: 'territory.dyson_swarm.name',
    descriptionKey: 'territory.dyson_swarm.description',
    type: TerritoryType.dysonSwarm,
    threshold: 1e16,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'nebula_cradle',
    nameKey: 'territory.nebula_cradle.name',
    descriptionKey: 'territory.nebula_cradle.description',
    type: TerritoryType.nebula,
    threshold: 1e17,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'pulsar_beacon',
    nameKey: 'territory.pulsar_beacon.name',
    descriptionKey: 'territory.pulsar_beacon.description',
    type: TerritoryType.pulsar,
    threshold: 1e18,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'wormhole_gate',
    nameKey: 'territory.wormhole_gate.name',
    descriptionKey: 'territory.wormhole_gate.description',
    type: TerritoryType.wormhole,
    threshold: 1e19,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'galactic_core',
    nameKey: 'territory.galactic_core.name',
    descriptionKey: 'territory.galactic_core.description',
    type: TerritoryType.galacticCore,
    threshold: 1e20,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'andromeda',
    nameKey: 'territory.andromeda.name',
    descriptionKey: 'territory.andromeda.description',
    type: TerritoryType.andromeda,
    threshold: 1e21,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'void_citadel',
    nameKey: 'territory.void_citadel.name',
    descriptionKey: 'territory.void_citadel.description',
    type: TerritoryType.voidCitadel,
    threshold: 1e22,
    capacityMultiplier: 10,
    capacityBaseMultiplier: 1,
  },
  {
    id: 'multiverse',
    nameKey: 'territory.multiverse.name',
    descriptionKey: 'territory.multiverse.description',
    type: TerritoryType.multiverse,
    threshold: 1e23,
    capacityMultiplier: 100,
    capacityBaseMultiplier: 1,
  },
];

export const getCapacity = (config: TerritoryConfig): number =>
  config.threshold * config.capacityMultiplier * config.capacityBaseMultiplier;

export const getAvailableConfigs = (totalPopulation: number): TerritoryConfig[] =>
  territoryConfigs.filter((config) => totalPopulation >= config.threshold);

export const getNextUnlockConfig = (totalPopulation: number): TerritoryConfig | null => {
  const nextTarget = territoryConfigs.find((config) => totalPopulation < config.threshold);
  return nextTarget || null;
};

export const getConfigById = (id: string): TerritoryConfig | null =>
  territoryConfigs.find((config) => config.id === id) || null;

export const getConfigByType = (type: TerritoryType): TerritoryConfig | null =>
  territoryConfigs.find((config) => config.type === type) || null;
