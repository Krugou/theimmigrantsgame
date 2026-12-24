import { TechId, TechNode, GameState, GameEvent, EventCategory, EventType } from '../models/types';

// basic tech catalog, could be extended later
export const techCatalog: Record<TechId, TechNode> = {
  [TechId.advancedAgriculture]: {
    id: TechId.advancedAgriculture,
    name: 'Advanced Agriculture',
    description: 'Population gains and natural growth are 10% larger',
    populationMultiplier: 1.1,
  },
  [TechId.efficientTransport]: {
    id: TechId.efficientTransport,
    name: 'Efficient Transport',
    description: 'Migration-related events get a 15% bonus',
    populationMultiplier: 1.15,
  },
  [TechId.universalHealthcare]: {
    id: TechId.universalHealthcare,
    name: 'Universal Healthcare',
    description: 'Disasters have reduced impact (-20%)',
    populationMultiplier: 0.8,
  },
};

/** Which events each technology affects. */
const appliesTo: Record<TechId, (event: GameEvent) => boolean> = {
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

  /** Multiplier for natural growth between events. */
  static growthMultiplier(state: GameState): number {
    return state.techs.includes(TechId.advancedAgriculture)
      ? techCatalog[TechId.advancedAgriculture].populationMultiplier
      : 1;
  }

  static toggleTech(state: GameState, id: TechId): GameState {
    const has = state.techs.includes(id);
    const techs = has ? state.techs.filter((tid) => tid !== id) : [...state.techs, id];
    return { ...state, techs };
  }
}
