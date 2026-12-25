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
import { PrestigeService } from './PrestigeService';

/** Up to here people come easily; further out every tenfold is harder. */
const EASY_POPULATION = 1_000_000;
const RESISTANCE_PER_TENFOLD = 2;

/** Click strength while a shooting star's boost lasts. */
export const BOOST_MULTIPLIER = 5;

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
      (PopulationService.manualImmigrationAmount(state.territories) +
        TechService.clickBonus(state)) *
      PrestigeService.clickMultiplier(state) *
      ModifierService.distanceFactor(state) *
      (state.boostSeconds > 0 ? BOOST_MULTIPLIER : 1)
    );
  }

  /** Distant worlds are slower to fill, so stars from ark launches decide how far one gets. */
  private static distanceFactor(state: GameState): number {
    const population = PopulationService.totalPopulation(state.territories);
    const tenfolds = Math.max(0, Math.log10(Math.max(1, population) / EASY_POPULATION));
    return 1 / (1 + tenfolds * RESISTANCE_PER_TENFOLD);
  }

  /** Natural growth multiplier from upgrades, stars and perks. */
  static growthMultiplier(state: GameState): number {
    return (
      TechService.growthMultiplier(state) *
      PrestigeService.growthMultiplier(state) *
      ModifierService.distanceFactor(state)
    );
  }

  /** People gained without clicking over `seconds`: natural growth plus volunteers. */
  static passiveGain(state: GameState, seconds: number): number {
    const natural = PopulationService.naturalGrowth(
      state.territories,
      seconds,
      ModifierService.growthMultiplier(state),
    );
    const clicks = PrestigeService.autoClicks(state);
    // the boost is a reward for the player's own clicks
    const perClick = clicks > 0 ? ModifierService.manualAmount({ ...state, boostSeconds: 0 }) : 0;
    return natural + perClick * clicks * seconds;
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
