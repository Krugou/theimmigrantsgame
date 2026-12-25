import {
  GameEvent,
  GameState,
  Territory,
  TerritoryType,
  EventType,
  EventCategory,
} from '../models/types';
import { PopulationService } from './PopulationService';
import { TechService } from './TechService';
import { PolicyService } from './PolicyService';

export class ModifierService {
  /**
   * Apply a fully composable chain of multipliers to an event's population change.
   * Base Change × Territory Multiplier × Tech Bonus × Policy Multiplier
   */
  static applyModifiers(state: GameState, event: GameEvent, territory?: Territory): GameEvent {
    let change = event.populationChange;

    // 1. Territory multiplier
    change *= ModifierService.territoryMultiplier(territory);

    // 2. Tech multiplier
    change *= TechService.populationMultiplier(state, event);

    // 3. Policy multiplier
    if (event.type === EventType.immigration) {
      change *= PolicyService.immigrationMultiplier(state);
    } else if (event.type === EventType.emigration) {
      change *= PolicyService.emigrationMultiplier(state);
    }

    return { ...event, populationChange: change };
  }

  /** People one manual click brings in, before event modifiers. */
  static manualBaseAmount(state: GameState): number {
    return (
      PopulationService.manualImmigrationAmount(state.territories) + TechService.clickBonus(state)
    );
  }

  /** People one manual click brings in, after all modifiers. */
  static manualAmount(state: GameState): number {
    const click: GameEvent = {
      id: '',
      title: '',
      description: '',
      type: EventType.immigration,
      populationChange: ModifierService.manualBaseAmount(state),
      timestamp: 0,
      category: EventCategory.opportunity,
    };
    return ModifierService.applyModifiers(state, click).populationChange;
  }

  static territoryMultiplier(territory?: Territory): number {
    if (!territory) {
      return 1;
    }
    // simple example: space station type yields 1.5x
    if (territory.type === TerritoryType.spaceStation) {
      return 1.5;
    }
    // example: desert outposts are harsh so events are weaker
    if (territory.type === TerritoryType.desert) {
      return 0.8;
    }
    return 1;
  }
}
