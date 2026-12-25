import { createInitialGameState, GameState, Territory, TerritoryType } from '../models/types';
import { PopulationService } from './PopulationService';
import { ModifierService } from './ModifierService';
import { PrestigeService } from './PrestigeService';

/** Absences shorter than this are not worth reporting to the player. */
const MIN_OFFLINE_SECONDS = 60;
/** Offline progress stops accumulating after eight hours. */
export const MAX_OFFLINE_SECONDS = 8 * 60 * 60;

export interface HydratedSave {
  state: GameState;
  /** People gained while the game was closed. */
  offlineGain: number;
}

/** Milestones that older builds awarded before their territory was unlocked. */
const TERRITORY_MILESTONES: Record<string, TerritoryType> = {
  milestone_underground: TerritoryType.underground,
  milestone_space: TerritoryType.orbital,
};

/** Older builds stored milestones as `<templateId>_<timestamp>`, which never matched again. */
const cleanMilestones = (ids: string[], territories: Territory[]): string[] =>
  [...new Set(ids.map((id) => id.replace(/_\d{12,}$/, '')))].filter(
    (id) =>
      !(id in TERRITORY_MILESTONES) || territories.some((t) => t.type === TERRITORY_MILESTONES[id]),
  );

const isValidTerritory = (t: Territory): boolean =>
  Boolean(t?.id) && Number.isFinite(t.population) && Number.isFinite(t.capacity);

export class SaveService {
  /** Turn a raw save into a playable state, repairing old data and applying offline growth. */
  static hydrate(raw: Partial<GameState>, now: number = Date.now()): HydratedSave {
    const initial = createInitialGameState();
    const territories = (raw.territories ?? []).filter(isValidTerritory);
    const state: GameState = {
      ...initial,
      ...raw,
      territories: territories.length > 0 ? territories : initial.territories,
      achievedMilestones: cleanMilestones(raw.achievedMilestones ?? [], territories),
      // policies are mutually exclusive; older saves could hold several
      policies: (raw.policies ?? []).slice(-1),
      prestige: PrestigeService.clean(raw.prestige),
      boostSeconds: 0,
      lastSave: now,
    };

    const away = Math.min(MAX_OFFLINE_SECONDS, (now - (raw.lastSave ?? now)) / 1000);
    if (away < MIN_OFFLINE_SECONDS) {
      return { state, offlineGain: 0 };
    }

    const before = PopulationService.totalPopulation(state.territories);
    const growth = ModifierService.passiveGain(state, away * state.gameSpeed);
    const grown = PopulationService.distributePopulation(state.territories, growth);
    return {
      state: { ...state, territories: grown },
      offlineGain: Math.floor(PopulationService.totalPopulation(grown) - before),
    };
  }
}
