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
import { SaveService } from '../services/SaveService';
import { territoryNames } from '../lib/territoryText';
import StorageModal from '../components/StorageModal';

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

interface GameContextType {
  gameState: GameState;
  manualImmigration: () => void;
  togglePolicy: (id: PolicyId) => void;
  toggleTech: (id: TechId) => void;
  resetGame: () => void;
  openStorageSettings: () => void;
  activeEra: { name: string; quote: string; image: string } | null;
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
const MANUAL_EVENT_PREFIX = 'manual_';
const OFFLINE_EVENT_PREFIX = 'offline_';
const UNLOCK_EVENT_PREFIX = 'unlock_';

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

// track whether player chose local or cloud persistence; `null` means prompt not answered yet

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, saveGameStateToCloud, loadGameStateFromCloud } = useAuth();
  const [gameState, setGameState] = useState<GameState>(createInitialGameState());
  const [isLoaded, setIsLoaded] = useState(false);

  // Determine where to store game: cloud vs local.  a real cloud
  // option would involve an auth/login flow and API calls; here we
  // simply ask once via confirm and use a flag for the rest of the
  // session.  null indicates the user hasn't chosen yet.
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
  const [showStorageModal, setShowStorageModal] = useState(false);
  const [activeEra, setActiveEra] = useState<{ name: string; quote: string; image: string } | null>(
    null,
  );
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

  useEffect(() => {
    if (useCloud === null) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShowStorageModal(true);
    }
  }, [useCloud]);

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
  }, [useCloud]);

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
    if (useCloud && uid && isLoaded) {
      start();
    }

    return () => {
      cancelled = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', saveWhenHidden);
    };
  }, [useCloud, uid, isLoaded]);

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
      let newState = { ...prev, playTime: prev.playTime + prev.gameSpeed };
      newState.territories = PopulationService.distributePopulation(
        newState.territories,
        PopulationService.naturalGrowth(
          newState.territories,
          newState.gameSpeed,
          TechService.growthMultiplier(newState),
        ),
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
          name: newEra.name,
          quote: newEra.quote,
          image: newEra.image,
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
      const amount = PopulationService.manualImmigrationAmount(prev.territories);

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
    localStorage.removeItem('useCloudChoice');
    localStorage.removeItem(STORAGE_KEY);
    if (useCloud && uid) {
      cloudApi.current.saveGameStateToCloud(fresh);
    }
  }, [useCloud, uid]);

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

  const openStorageSettings = useCallback(() => {
    setShowStorageModal(true);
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
        resetGame,
        openStorageSettings,
        activeEra,
        completeEra,
        latestEvent,
        tickCount,
        simulateTicks,
        sysConfig,
      }}
    >
      {children}
      {!(typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) && (
        <StorageModal
          isOpen={showStorageModal}
          onClose={() => setShowStorageModal(false)}
          canClose={useCloud !== null}
          onSelectLocal={() => {
            setUseCloud(false);
            localStorage.setItem('useCloudChoice', 'false');
            setShowStorageModal(false);
          }}
          onSelectCloud={() => {
            setUseCloud(true);
            localStorage.setItem('useCloudChoice', 'true');
            setShowStorageModal(false);
          }}
          onReset={() => {
            if (
              window.confirm(
                'Are you absolutely sure you want to reset all game data? This cannot be undone.',
              )
            ) {
              resetGame();
              setShowStorageModal(false);
            }
          }}
        />
      )}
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
