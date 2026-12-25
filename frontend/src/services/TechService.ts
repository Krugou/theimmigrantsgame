import { TechId, TechNode, GameState, GameEvent, EventCategory, EventType } from '../models/types';

// basic tech catalog, could be extended later
export const techCatalog: Record<TechId, TechNode> = {
  [TechId.welcomeCommittee]: {
    id: TechId.welcomeCommittee,
    name: 'Welcome Committee',
    description: 'Every click brings 2 more people',
    populationMultiplier: 1,
    clickBonus: 2,
    requiredPopulation: 25,
  },
  [TechId.advancedAgriculture]: {
    id: TechId.advancedAgriculture,
    name: 'Advanced Agriculture',
    description: 'Population gains and natural growth are 10% larger',
    populationMultiplier: 1.1,
    requiredPopulation: 150,
  },
  [TechId.settlerCaravans]: {
    id: TechId.settlerCaravans,
    name: 'Settler Caravans',
    description: 'Every click brings 20 more people',
    populationMultiplier: 1,
    clickBonus: 20,
    requiredPopulation: 1_000,
  },
  [TechId.efficientTransport]: {
    id: TechId.efficientTransport,
    name: 'Efficient Transport',
    description: 'Migration-related events get a 15% bonus',
    populationMultiplier: 1.15,
    requiredPopulation: 10_000,
  },
  [TechId.universalHealthcare]: {
    id: TechId.universalHealthcare,
    name: 'Universal Healthcare',
    description: 'Disasters have reduced impact (-20%)',
    populationMultiplier: 0.8,
    requiredPopulation: 50_000,
  },
  [TechId.charterFlights]: {
    id: TechId.charterFlights,
    name: 'Charter Flights',
    description: 'Every click brings 5,000 more people',
    populationMultiplier: 1,
    clickBonus: 5_000,
    requiredPopulation: 250_000,
  },
  [TechId.spaceport]: {
    id: TechId.spaceport,
    name: 'Spaceport',
    description: 'Every click brings 1 billion more people',
    populationMultiplier: 1,
    clickBonus: 1_000_000_000,
    requiredPopulation: 60_000_000_000,
  },
  [TechId.warpCouriers]: {
    id: TechId.warpCouriers,
    name: 'Warp Couriers',
    description: 'Every click brings 20 trillion more people',
    populationMultiplier: 1,
    clickBonus: 2e13,
    requiredPopulation: 1e15,
  },
  [TechId.galacticNetwork]: {
    id: TechId.galacticNetwork,
    name: 'Galactic Network',
    description: 'Population gains and natural growth are 50% larger',
    populationMultiplier: 1.5,
    requiredPopulation: 1e17,
  },
  [TechId.quantumWelcome]: {
    id: TechId.quantumWelcome,
    name: 'Quantum Welcome',
    description: 'Every click brings 2 quintillion more people',
    populationMultiplier: 1,
    clickBonus: 2e18,
    requiredPopulation: 1e20,
  },
};

/** Which events each technology affects. */
const appliesTo: Record<TechId, (event: GameEvent) => boolean> = {
  // click upgrades add people instead of multiplying events
  [TechId.welcomeCommittee]: () => false,
  [TechId.settlerCaravans]: () => false,
  [TechId.charterFlights]: () => false,
  [TechId.spaceport]: () => false,
  [TechId.warpCouriers]: () => false,
  [TechId.quantumWelcome]: () => false,
  [TechId.galacticNetwork]: (e) => e.populationChange > 0,
  [TechId.advancedAgriculture]: (e) => e.populationChange > 0,
  [TechId.efficientTransport]: (e) => e.type === EventType.immigration,
  [TechId.universalHealthcare]: (e) =>
    e.populationChange < 0 &&
    (e.type === EventType.disaster || e.category === EventCategory.disaster),
};

export class TechService {
  static getUnlockedTechs(state: GameState): TechNode[] {
    return state.techs.map((id) => techCatalog[id]).filter(Boolean);
  }

  /** Combined multiplier of the techs that affect `event` (all unlocked techs if omitted). */
  static populationMultiplier(state: GameState, event?: GameEvent): number {
    return this.getUnlockedTechs(state)
      .filter((t) => !event || appliesTo[t.id](event))
      .reduce((m, t) => m * t.populationMultiplier, 1);
  }

  /** Extra people per manual click from all unlocked techs. */
  static clickBonus(state: GameState): number {
    return this.getUnlockedTechs(state).reduce((sum, t) => sum + (t.clickBonus ?? 0), 0);
  }

  /** Multiplier for natural growth between events. */
  static growthMultiplier(state: GameState): number {
    return [TechId.advancedAgriculture, TechId.galacticNetwork]
      .filter((id) => state.techs.includes(id))
      .reduce((m, id) => m * techCatalog[id].populationMultiplier, 1);
  }

  static toggleTech(state: GameState, id: TechId): GameState {
    const has = state.techs.includes(id);
    const techs = has ? state.techs.filter((tid) => tid !== id) : [...state.techs, id];
    return { ...state, techs };
  }
}
