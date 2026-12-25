/* eslint-disable no-console */
'use client';

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { useAuth } from './AuthContext';
import {
  GameState,
  createInitialGameState,
  GameEvent,
  Territory,
  EventType,
  EventCategory,
  PolicyId,
  TechId,
  PerkId,
} from '../models/types';
import { getAvailableConfigs } from '../models/territoryConfig';
import {
  generateEventForTerritory,
  checkMilestoneEvent,
  updateEventPool,
  EventTemplate,
} from '../services/eventSystem';
import { detectNewEra } from '../models/eraConfig';
import { PopulationService } from '../services/PopulationService';
import { PolicyService } from '../services/PolicyService';
import { ModifierService } from '../services/ModifierService';
import { TechService } from '../services/TechService';
import { PrestigeService } from '../services/PrestigeService';
import { SaveService } from '../services/SaveService';
import { territoryNames } from '../lib/territoryText';
import { getAge } from '../models/ageConfig';

export type SaveLocation = 'local' | 'cloud';

export interface LocalizedItem {
  key: string;
  en: string;
  fi: string;
}

export type MaybeLocalizedList = string[] | LocalizedItem[];

export interface SystemConfig {
  territoryTypes: MaybeLocalizedList;
  eventTypes: MaybeLocalizedList;
  categories: MaybeLocalizedList;
}

/** What a shooting star brings: stronger clicks for a while, or a crowd at once. */
export type CometReward = 'boost' | 'crowd';

export interface ActiveEra {
  id: string;
  name: string;
  quote: string;
}

interface GameContextType {
  gameState: GameState;
  manualImmigration: () => void;
  togglePolicy: (id: PolicyId) => void;
  toggleTech: (id: TechId) => void;
  /** Prestige: leave for a new world and collect stars. */
  launchArk: () => void;
  buyPerk: (id: PerkId) => void;
  catchComet: (reward: CometReward) => void;
  resetGame: () => void;
  saveLocation: SaveLocation;
  setSaveLocation: (location: SaveLocation) => void;
  activeEra: ActiveEra | null;
  completeEra: () => void;
  latestEvent: GameEvent | null;
  tickCount: number;
  simulateTicks: (count: number) => void; // developer helper for fast-forward testing
  sysConfig: SystemConfig;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

// storage key used for local saves; name expanded for clarity
// if we add cloud saving the same identifier would be handled by the server
const STORAGE_KEY = 'immigrants_game_save';
const CLOUD_SAVE_INTERVAL_MS = 60_000;
const BOOST_SECONDS = 20;
// a shooting star's crowd: this many clicks plus a share of the population
const COMET_CLICKS = 25;
const COMET_SHARE = 0.03;
export const MANUAL_EVENT_PREFIX = 'manual_';
export const OFFLINE_EVENT_PREFIX = 'offline_';
export const UNLOCK_EVENT_PREFIX = 'unlock_';

const uniqueId = (prefix: string): string =>
  `${prefix}${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

/** Load a raw save and log what happened while the player was away. */
const restoreSave = (raw: Partial<GameState>): GameState => {
  const { state, offlineGain } = SaveService.hydrate(raw);
  if (offlineGain <= 0) {
    return state;
  }
  const offlineEvent: GameEvent = {
    id: uniqueId(OFFLINE_EVENT_PREFIX),
    title: { en: 'Welcome Back', fi: 'Tervetuloa takaisin' },
    description: {
      en: 'Your settlements kept growing while you were away.',
      fi: 'Asutuksesi jatkoivat kasvuaan poissa ollessasi.',
    },
    type: EventType.opportunity,
    populationChange: offlineGain,
    timestamp: Date.now(),
    category: EventCategory.opportunity,
  };
  return { ...state, eventHistory: [offlineEvent, ...state.eventHistory].slice(0, 50) };
};

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, saveGameStateToCloud, loadGameStateFromCloud } = useAuth();
  const [gameState, setGameState] = useState<GameState>(createInitialGameState());
  const [isLoaded, setIsLoaded] = useState(false);

  // Where to keep the game. `null` means the player never chose: the game then stays on this
  // device, and follows the account as soon as the player signs in.
  const [useCloud, setUseCloud] = useState<boolean | null>(() => {
    if (typeof window !== 'undefined') {
      const choice = localStorage.getItem('useCloudChoice');
      if (choice === 'true') {
        return true;
      }
      if (choice === 'false') {
        return false;
      }
    }
    return null;
  });
  const [activeEra, setActiveEra] = useState<ActiveEra | null>(null);
  const [tickCount, setTickCount] = useState(0);
  const [sysConfig, setSysConfig] = useState<SystemConfig>({
    territoryTypes: [
      'rural',
      'suburbs',
      'urban',
      'metropolis',
      'border',
      'coastal',
      'caves',
      'underground',
      'mountains',
      'desert',
      'arctic',
      'moon',
      'orbital',
      'spaceStation',
      'interstellar',
      'exoplanet',
      'ringworld',
      'dysonSwarm',
      'nebula',
      'pulsar',
      'wormhole',
      'galacticCore',
      'andromeda',
      'voidCitadel',
      'multiverse',
      'milestone',
    ],
    eventTypes: ['immigration', 'emigration', 'disaster', 'opportunity', 'milestone'],
    categories: ['opportunity', 'disaster', 'milestone', 'neutral'],
  });

  // Load system configuration from API
  useEffect(() => {
    const fetchConfig = async () => {
      // avoid running in non-browser environments where relative URLs fail
      if (typeof window === 'undefined' || !window.location) {
        return;
      }
      try {
        const res = await fetch(`${window.location.origin}/api/admin/config`);
        if (res.ok) {
          const data = await res.json();
          setSysConfig(data);
        }
      } catch (e) {
        console.warn('Failed to fetch system config, using hardcoded fallbacks', e);
      }
    };
    fetchConfig();
  }, []);

  // Load the local save. It is kept in cloud mode too, as an offline backup.
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setGameState(restoreSave(JSON.parse(saved)));
      } catch (e) {
        console.error('Failed to load game save', e);
      }
    }
    setIsLoaded(true);
  }, []);

  // Colours follow the age the player has reached (see globals.css)
  const age = getAge(gameState.territories);
  useEffect(() => {
    document.documentElement.dataset.age = age;
  }, [age]);

  // Load events from API to bridge with Admin UI
  useEffect(() => {
    const fetchAdminEvents = async () => {
      try {
        const res = await fetch('/api/admin/events');
        if (res.ok) {
          const eventsRaw: unknown = await res.json();
          let events = eventsRaw as EventTemplate[];

          // only keep templates where title/description are translation objects
          events = events.filter(
            (ev) => typeof ev.title !== 'string' && typeof ev.description !== 'string',
          );

          const territoryData: Record<string, EventTemplate[]> = {};
          const milestoneData: EventTemplate[] = [];

          events.forEach((ev) => {
            if (ev.territoryType === 'milestone') {
              milestoneData.push(ev);
            } else if (ev.territoryType) {
              if (!territoryData[ev.territoryType]) {
                territoryData[ev.territoryType] = [];
              }
              territoryData[ev.territoryType].push(ev);
            }
          });

          // an empty or incompatible response must not wipe the built-in events
          if (events.length > 0) {
            updateEventPool(territoryData, milestoneData);
            console.log('Synchronized with admin event pool');
          }
        }
      } catch (e) {
        console.warn('Failed to fetch admin events, using local defaults', e);
      }
    };
    fetchAdminEvents();
  }, []);

  // Save game on interval to whichever storage was chosen
  useEffect(() => {
    // always return a cleanup function
    let saveInterval: number | undefined;
    if (isLoaded) {
      saveInterval = setInterval(() => {
        const now = Date.now();
        setGameState((prev) => ({ ...prev, lastSave: now }));
      }, 10000) as unknown as number;
    }
    return () => {
      if (saveInterval !== undefined) {
        clearInterval(saveInterval);
      }
    };
  }, [isLoaded]);

  // Persist locally on every change
  const latestState = useRef(gameState);
  useEffect(() => {
    latestState.current = gameState;
    if (isLoaded) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
    }
  }, [isLoaded, gameState]);

  // Cloud sync: load the account's save first, and only then start writing to it
  const cloudApi = useRef({ saveGameStateToCloud, loadGameStateFromCloud });
  useEffect(() => {
    cloudApi.current = { saveGameStateToCloud, loadGameStateFromCloud };
  });
  const uid = user?.uid;
  const cloudEnabled = useCloud ?? Boolean(uid);
  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    const save = () => cloudApi.current.saveGameStateToCloud(latestState.current);
    const saveWhenHidden = () => {
      if (document.visibilityState === 'hidden') {
        save();
      }
    };

    const start = async () => {
      try {
        const cloud = (await cloudApi.current.loadGameStateFromCloud()) as GameState | null;
        if (cancelled) {
          return;
        }
        setGameState((prev) => {
          const isOtherPlayer = Boolean(prev.userId) && prev.userId !== uid;
          if (cloud && (isOtherPlayer || (cloud.playTime ?? 0) > prev.playTime)) {
            return { ...restoreSave(cloud), userId: uid };
          }
          return { ...(isOtherPlayer ? createInitialGameState() : prev), userId: uid };
        });
        timer = setInterval(save, CLOUD_SAVE_INTERVAL_MS) as unknown as number;
        document.addEventListener('visibilitychange', saveWhenHidden);
      } catch (e) {
        console.error('Cloud save unavailable, progress is kept on this device', e);
      }
    };
    if (cloudEnabled && uid && isLoaded) {
      start();
    }

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', saveWhenHidden);
    };
  }, [cloudEnabled, uid, isLoaded]);

  const processEvent = useCallback((state: GameState, event: GameEvent): GameState => {
    const newState = { ...state };
    // run the full modifier pipeline (territory, tech, policy)
    const territory = event.targetTerritoryId
      ? newState.territories.find((t) => t.id === event.targetTerritoryId) || undefined
      : undefined;
    const modifiedEvent = ModifierService.applyModifiers(newState, event, territory);
    const populationBefore = PopulationService.totalPopulation(newState.territories);

    if (event.targetTerritoryId) {
      const tIndex = newState.territories.findIndex((t) => t.id === event.targetTerritoryId);
      if (tIndex >= 0) {
        newState.territories = [...newState.territories];
        newState.territories[tIndex] = PopulationService.applyPopulationDelta(
          newState.territories[tIndex],
          modifiedEvent.populationChange,
        );
      }
    } else {
      newState.territories = PopulationService.distributePopulation(
        newState.territories,
        modifiedEvent.populationChange,
      );
    }

    // Report what actually happened: full or empty territories limit the change
    const applied = PopulationService.totalPopulation(newState.territories) - populationBefore;
    const logged = { ...modifiedEvent, populationChange: applied };
    const [previous, ...older] = newState.eventHistory;
    const isRepeatedClick =
      logged.id.startsWith(MANUAL_EVENT_PREFIX) && previous?.id.startsWith(MANUAL_EVENT_PREFIX);
    // merge consecutive clicks into one row so they don't push real events out of the log
    newState.eventHistory = isRepeatedClick
      ? [
          { ...logged, id: previous.id, populationChange: previous.populationChange + applied },
          ...older,
        ]
      : [logged, ...newState.eventHistory].slice(0, 50);

    if (applied > 0) {
      newState.totalImmigrants += Math.round(applied);
    }

    return newState;
  }, []);

  // Helper functions used by both worker messages and inline intervals
  const runGameTick = useCallback(() => {
    setGameState((prev) => {
      let newState = {
        ...prev,
        playTime: prev.playTime + prev.gameSpeed,
        boostSeconds: Math.max(0, prev.boostSeconds - 1),
      };
      newState.territories = PopulationService.distributePopulation(
        newState.territories,
        ModifierService.passiveGain(newState, newState.gameSpeed),
      );
      const currentTotalPop = PopulationService.totalPopulation(newState.territories);

      // Check locks
      const availableConfigs = getAvailableConfigs(currentTotalPop);
      for (const config of availableConfigs) {
        if (!newState.territories.find((t) => t.id === config.id)) {
          const newTerritory: Territory = {
            id: config.id,
            name: config.nameKey,
            description: config.descriptionKey,
            type: config.type,
            capacity: config.threshold * config.capacityMultiplier * config.capacityBaseMultiplier,
            population: 0,
            isUnlocked: true,
          };
          newState.territories = [...newState.territories, newTerritory];

          const names = territoryNames(config.id);
          const unlockEvent: GameEvent = {
            id: uniqueId(`${UNLOCK_EVENT_PREFIX}${config.id}_`),
            title: { en: 'Territory Unlocked', fi: 'Alue avattu' },
            description: {
              en: `New territory available: ${names.en}`,
              fi: `Uusi alue käytettävissä: ${names.fi}`,
            },
            type: EventType.milestone,
            populationChange: 0,
            targetTerritoryId: config.id,
            timestamp: Date.now(),
            category: EventCategory.milestone,
          };
          newState = processEvent(newState, unlockEvent);
        }
      }

      // Era Detection (centralized)
      const territoryIds = newState.territories.map((t) => t.id);
      const newEra = detectNewEra(territoryIds, newState.achievedEras);
      if (newEra) {
        newState.achievedEras = [...newState.achievedEras, newEra.id];
        setActiveEra({
          id: newEra.id,
          name: newEra.name,
          quote: newEra.quote,
        });
        PopulationService.triggerMilestoneHaptic();
      }

      return newState;
    });
  }, [processEvent]);

  const runEventTick = useCallback(() => {
    setGameState((prev) => {
      let newState = { ...prev };
      const currentTotalPop = PopulationService.totalPopulation(newState.territories);

      // Check milestones
      const milestone = checkMilestoneEvent(
        currentTotalPop,
        newState.achievedMilestones,
        newState.territories,
      );
      if (milestone) {
        newState = processEvent(newState, milestone.event);
        newState.achievedMilestones = [...newState.achievedMilestones, milestone.templateId];
        PopulationService.triggerHaptic();
      }

      // Territory events
      for (const territory of newState.territories) {
        if (territory.isUnlocked) {
          const event = generateEventForTerritory(territory);
          if (event) {
            newState = processEvent(newState, event);
          }
        }
      }

      return newState;
    });

    setTickCount((c) => c + 1);
  }, [processEvent]);

  // Core Game Loop
  useEffect(() => {
    let gameTimer: number | undefined;
    let eventTimer: number | undefined;
    let worker: Worker | null = null;

    if (isLoaded) {
      if (typeof window !== 'undefined' && 'Worker' in window) {
        worker = new Worker(new URL('../workers/gameLoop.worker.ts', import.meta.url));
        worker.onmessage = (e) => {
          if (e.data.type === 'gameTick') {
            runGameTick();
          } else if (e.data.type === 'eventTick') {
            runEventTick();
          }
        };
        worker.postMessage({ action: 'start' });
      } else if (typeof window !== 'undefined') {
        // fallback to timers if we are in a browser without worker support
        // use global setInterval to avoid narrowing issues with `window`
        gameTimer = setInterval(runGameTick, 1000) as unknown as number;
        eventTimer = setInterval(runEventTick, 5000) as unknown as number;
      }
    }

    return () => {
      if (worker) {
        worker.postMessage({ action: 'stop' });
        worker.terminate();
      } else {
        if (gameTimer !== undefined) {
          clearInterval(gameTimer);
        }
        if (eventTimer !== undefined) {
          clearInterval(eventTimer);
        }
      }
    };
  }, [isLoaded, runGameTick, runEventTick]);

  const manualImmigration = useCallback(() => {
    setGameState((prev) => {
      const amount = ModifierService.manualBaseAmount(prev);

      const manualEvent: GameEvent = {
        id: uniqueId(MANUAL_EVENT_PREFIX),
        title: { en: 'Guided Immigration', fi: 'Opastettu maahanmuutto' },
        description: {
          en: 'You helped new immigrants settle in.',
          fi: 'Autoit uusia siirtolaisia asettumaan.',
        },
        type: EventType.immigration,
        populationChange: amount,
        timestamp: Date.now(),
        category: EventCategory.opportunity,
      };

      return processEvent(prev, manualEvent);
    });
  }, [processEvent]);

  const resetGame = useCallback(() => {
    const fresh = { ...createInitialGameState(), userId: uid ?? null };
    setGameState(fresh);
    localStorage.removeItem(STORAGE_KEY);
    if (cloudEnabled && uid) {
      cloudApi.current.saveGameStateToCloud(fresh);
    }
  }, [cloudEnabled, uid]);

  // newest world event, ignoring the player's own clicks and bookkeeping entries
  const latestEvent = useMemo(
    () =>
      gameState.eventHistory.find(
        (e) =>
          ![MANUAL_EVENT_PREFIX, OFFLINE_EVENT_PREFIX, UNLOCK_EVENT_PREFIX].some((prefix) =>
            e.id.startsWith(prefix),
          ),
      ) ?? null,
    [gameState.eventHistory],
  );

  const setSaveLocation = useCallback((location: SaveLocation) => {
    setUseCloud(location === 'cloud');
    localStorage.setItem('useCloudChoice', String(location === 'cloud'));
  }, []);

  const completeEra = useCallback(() => {
    setActiveEra(null);
  }, []);

  const togglePolicy = useCallback((id: PolicyId) => {
    setGameState((prev) => PolicyService.togglePolicy(prev, id));
  }, []);

  const toggleTech = useCallback((id: TechId) => {
    setGameState((prev) => TechService.toggleTech(prev, id));
  }, []);

  const launchArk = useCallback(() => {
    setActiveEra(null);
    setGameState((prev) =>
      PrestigeService.launch(prev, PopulationService.totalPopulation(prev.territories)),
    );
  }, []);

  const buyPerk = useCallback((id: PerkId) => {
    setGameState((prev) => PrestigeService.buyPerk(prev, id));
  }, []);

  const catchComet = useCallback(
    (reward: CometReward) => {
      setGameState((prev) => {
        if (reward === 'boost') {
          const level = PrestigeService.level(prev, PerkId.stargazers);
          return { ...prev, boostSeconds: BOOST_SECONDS + level * 10 };
        }
        const population = PopulationService.totalPopulation(prev.territories);
        return processEvent(prev, {
          id: uniqueId('comet_'),
          title: { en: 'Shooting Star', fi: 'Tähdenlento' },
          description: {
            en: 'A crowd followed the light to your settlement.',
            fi: 'Väkijoukko seurasi valoa asutukseesi.',
          },
          type: EventType.opportunity,
          populationChange:
            ModifierService.manualAmount(prev) * COMET_CLICKS + population * COMET_SHARE,
          timestamp: Date.now(),
          category: EventCategory.opportunity,
        });
      });
    },
    [processEvent],
  );

  const simulateTicks = useCallback(
    (count: number) => {
      // run both game and event ticks sequentially for deterministic testing
      for (let i = 0; i < count; i++) {
        runGameTick();
        runEventTick();
      }
    },
    [runGameTick, runEventTick],
  );

  return (
    <GameContext.Provider
      value={{
        gameState,
        manualImmigration,
        togglePolicy,
        toggleTech,
        launchArk,
        buyPerk,
        catchComet,
        resetGame,
        saveLocation: cloudEnabled ? 'cloud' : 'local',
        setSaveLocation,
        activeEra,
        completeEra,
        latestEvent,
        tickCount,
        simulateTicks,
        sysConfig,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export const useGame = () => {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
};
