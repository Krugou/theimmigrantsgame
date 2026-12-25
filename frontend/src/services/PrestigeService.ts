import {
  createInitialGameState,
  EventCategory,
  EventType,
  GameState,
  PerkId,
  PrestigeState,
} from '../models/types';

export interface Perk {
  id: PerkId;
  maxLevel: number;
  /** Stars for the next level, given the current one. */
  cost: (level: number) => number;
}

/** People needed before the first ark can leave. */
export const LAUNCH_POPULATION = 1_000_000;
/** Permanent growth and click bonus for each star ever earned. */
const BONUS_PER_STAR = 0.1;
const STAR_EXPONENT = 1.3;
const STARTING_PEOPLE = [1, 50, 250, 1_000];

export const perkCatalog: Perk[] = [
  { id: PerkId.pioneerSpirit, maxLevel: 10, cost: (level) => level + 1 },
  { id: PerkId.strongGuides, maxLevel: 10, cost: (level) => level + 1 },
  { id: PerkId.volunteers, maxLevel: 5, cost: (level) => 2 + level * 2 },
  { id: PerkId.foundingFamilies, maxLevel: 3, cost: (level) => 2 * 2 ** level },
  { id: PerkId.stargazers, maxLevel: 3, cost: (level) => 3 + level * 3 },
  { id: PerkId.archive, maxLevel: 1, cost: () => 12 },
];

/** Prestige: leave everything behind, start on a new world, and be stronger for good. */
export class PrestigeService {
  /** Stars an ark would earn right now: 1 at a million people, about 2 more for every tenfold after that. */
  static starsFor(population: number): number {
    if (population < LAUNCH_POPULATION) {
      return 0;
    }
    return Math.floor((Math.log10(population) - 5) ** STAR_EXPONENT + 1e-9);
  }

  /** Population at which `starsFor` reaches `stars`. */
  static populationFor(stars: number): number {
    return 10 ** (5 + stars ** (1 / STAR_EXPONENT));
  }

  static level(state: GameState, id: PerkId): number {
    return state.prestige.perks[id] ?? 0;
  }

  static starBonus(state: GameState): number {
    return 1 + state.prestige.totalStars * BONUS_PER_STAR;
  }

  static growthMultiplier(state: GameState): number {
    return this.starBonus(state) * (1 + this.level(state, PerkId.pioneerSpirit) * 0.5);
  }

  static clickMultiplier(state: GameState): number {
    return this.starBonus(state) * (1 + this.level(state, PerkId.strongGuides) * 0.25);
  }

  /** Clicks per second made by volunteers. */
  static autoClicks(state: GameState): number {
    return this.level(state, PerkId.volunteers) * 0.1;
  }

  /** Price of the next level, or null when the perk is complete. */
  static nextCost(state: GameState, perk: Perk): number | null {
    const level = this.level(state, perk.id);
    return level < perk.maxLevel ? perk.cost(level) : null;
  }

  static buyPerk(state: GameState, id: PerkId): GameState {
    const perk = perkCatalog.find((p) => p.id === id);
    const cost = perk ? this.nextCost(state, perk) : null;
    if (cost === null || cost > state.prestige.stars) {
      return state;
    }
    return {
      ...state,
      prestige: {
        ...state.prestige,
        stars: state.prestige.stars - cost,
        perks: { ...state.prestige.perks, [id]: this.level(state, id) + 1 },
      },
    };
  }

  /** Start over on a new world. Returns the same state when there is nothing to earn yet. */
  static launch(state: GameState, population: number, now: number = Date.now()): GameState {
    const earned = this.starsFor(population);
    if (earned === 0) {
      return state;
    }
    const fresh = createInitialGameState();
    const people = STARTING_PEOPLE[this.level(state, PerkId.foundingFamilies)] ?? 1;
    const launches = state.prestige.launches + 1;
    return {
      ...state,
      territories: fresh.territories.map((t) => ({ ...t, population: people })),
      techs: this.level(state, PerkId.archive) > 0 ? state.techs : [],
      boostSeconds: 0,
      prestige: {
        ...state.prestige,
        stars: state.prestige.stars + earned,
        totalStars: state.prestige.totalStars + earned,
        launches,
      },
      // `playTime` keeps counting: cloud sync uses it to find the newest save
      eventHistory: [
        {
          id: `launch_${launches}`,
          title: { en: 'Ark Landed', fi: 'Arkki laskeutui' },
          description: {
            en: `World ${launches + 1} begins. You earned ${earned} ★.`,
            fi: `Maailma ${launches + 1} alkaa. Ansaitsit ${earned} ★.`,
          },
          type: EventType.milestone,
          populationChange: 0,
          timestamp: now,
          category: EventCategory.milestone,
        },
      ],
    };
  }

  /** Repair prestige data from older or damaged saves. */
  static clean(raw: Partial<PrestigeState> | undefined): PrestigeState {
    const count = (value: unknown): number =>
      typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
    const perks: PrestigeState['perks'] = {};
    perkCatalog.forEach(({ id, maxLevel }) => {
      const level = Math.min(maxLevel, count(raw?.perks?.[id]));
      if (level > 0) {
        perks[id] = level;
      }
    });
    return {
      stars: count(raw?.stars),
      totalStars: count(raw?.totalStars),
      launches: count(raw?.launches),
      perks,
    };
  }
}
