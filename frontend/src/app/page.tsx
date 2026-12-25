'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Footprints, LogOut, Music, Settings, UserCircle, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  MANUAL_EVENT_PREFIX,
  OFFLINE_EVENT_PREFIX,
  UNLOCK_EVENT_PREFIX,
  useGame,
} from '../context/GameContext';
import { useAuth } from '../context/AuthContext';
import { useHighContrast } from '../hooks/useHighContrast';
import { useSoundEngine } from '../hooks/useSoundEngine';
import { useMusic } from '../hooks/useMusic';
import { GuidePoint, useGuideAction } from '../hooks/useGuideAction';
import { useIsClient } from '../hooks/useIsClient';
import AuthModal from '../components/AuthModal';
import SettingsModal from '../components/SettingsModal';
import ClickerPanel from '../components/ClickerPanel';
import ArkDialog from '../components/ArkDialog';
import ArkPanel from '../components/ArkPanel';
import LaunchOverlay, { Launch } from '../components/LaunchOverlay';
import ShootingStar from '../components/ShootingStar';
import WorldScene from '../components/WorldScene';
import JourneyTrack from '../components/JourneyTrack';
import TerritoryCard, { LockedTerritoryCard } from '../components/TerritoryCard';
import EventLog from '../components/EventLog';
import PolicyManager from '../components/PolicyManager';
import UpgradeShop, { availableUpgrades } from '../components/UpgradeShop';
import LoadingScreen from '../components/common/LoadingScreen';
import Logo from '../components/common/Logo';
import EraOverlay from '../components/common/EraOverlay';
import StarField from '../components/common/StarField';
import { getNextUnlockConfig } from '../models/territoryConfig';
import { getAge } from '../models/ageConfig';
import { EventType, GameEvent, PerkId } from '../models/types';
import { PopulationService } from '../services/PopulationService';
import { PrestigeService } from '../services/PrestigeService';
import { ModifierService } from '../services/ModifierService';
import { eventText } from '../lib/eventText';

// an event restored from a save is old news: no sound or flash for it
const FRESH_EVENT_MS = 5000;
const MAX_FLOATS = 20;

const badEvents: EventType[] = [EventType.disaster, EventType.emigration];

type Tab = 'territories' | 'upgrades' | 'log';
const tabs: { id: Tab; labelKey: string }[] = [
  { id: 'territories', labelKey: 'territories' },
  { id: 'upgrades', labelKey: 'ui.councilTab' },
  { id: 'log', labelKey: 'ui.logTab' },
];

interface FloatingNumber {
  id: number;
  x: number;
  y: number;
  text: string;
}

const Game = () => {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const {
    gameState,
    manualImmigration,
    activeEra,
    completeEra,
    latestEvent,
    tickCount,
    launchArk,
    catchComet,
  } = useGame();
  const { user, signOut } = useAuth();
  const [openDialog, setOpenDialog] = useState<'auth' | 'settings' | 'ark' | null>(null);
  const [launch, setLaunch] = useState<Launch | null>(null);
  const [tab, setTab] = useState<Tab>('territories');
  const { isHighContrast, toggle: toggleContrast } = useHighContrast();
  const age = getAge(gameState.territories);
  const { isMusicOn, toggleMusic } = useMusic(age);
  const {
    isMuted,
    toggleMute,
    playClick,
    playEraChime,
    playLaunch,
    playMilestone,
    playDisaster,
    playImmigration,
  } = useSoundEngine();
  const [hudEffect, setHudEffect] = useState<'glitch' | 'glow' | null>(null);

  const { territories } = gameState;
  const totalPopulation = Math.floor(PopulationService.totalPopulation(territories));
  const passiveGain = ModifierService.passiveGain(gameState, 1);
  const starsReady = PrestigeService.starsFor(totalPopulation);
  const nextUnlock = getNextUnlockConfig(totalPopulation);
  const perClick = ModifierService.manualAmount(gameState);
  const perSecond = Math.min(
    Math.max(0, PopulationService.totalCapacity(territories) - totalPopulation),
    passiveGain * gameState.gameSpeed,
  );
  const settlingId = PopulationService.bestAvailableTerritory(territories).id;
  const hasUpgrade = availableUpgrades(gameState, totalPopulation).length > 0;
  const territoryKey = territories.map((territory) => territory.id).join();
  const unlockedIds = useMemo(() => territoryKey.split(','), [territoryKey]);

  // ── Guiding people in: the big button, the phone bar and Space ───────
  const orbRef = useRef<HTMLButtonElement>(null);
  const floatId = useRef(0);
  const [floats, setFloats] = useState<FloatingNumber[]>([]);
  const [arrivals, setArrivals] = useState(0);

  const showFloat = (x: number, y: number, text: string) => {
    floatId.current += 1;
    const float: FloatingNumber = { id: floatId.current, x, y, text };
    setFloats((prev) => [...prev, float].slice(-MAX_FLOATS));
  };

  const catchStar = (point: { x: number; y: number }) => {
    const isBoost = Math.random() < 0.6;
    catchComet(isBoost ? 'boost' : 'crowd');
    playEraChime();
    showFloat(point.x, point.y, t('ui.cometBoost'));
  };

  const startLaunch = () => {
    setOpenDialog(null);
    // the overlay shows the world that is left, while the game already moves to the new one
    setLaunch({
      worldNumber: gameState.prestige.launches + 1,
      population: totalPopulation,
      age,
      stars: starsReady,
    });
    launchArk();
    playLaunch();
  };

  const guide = (point: GuidePoint) => {
    manualImmigration();
    playClick();
    setArrivals((n) => n + 1);
    const orb = orbRef.current?.getBoundingClientRect();
    const origin = point ?? {
      x: orb ? orb.left + orb.width / 2 : window.innerWidth / 2,
      y: orb ? orb.top + orb.height / 3 : window.innerHeight / 2,
    };
    showFloat(
      origin.x + (Math.random() - 0.5) * 50,
      origin.y,
      `+${PopulationService.formatRate(perClick, language)}`,
    );
  };
  const guideProps = useGuideAction(guide);

  // On phones a bar with the same button appears once the big one is scrolled away
  const [isOrbVisible, setIsOrbVisible] = useState(true);
  useEffect(() => {
    const orb = orbRef.current;
    if (!orb || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => setIsOrbVisible(entry.isIntersecting));
    observer.observe(orb);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (e.ctrlKey && key === 'h') {
        e.preventDefault();
        toggleContrast();
      }
      const isTyping = e.target instanceof HTMLElement && e.target.matches('input, select');
      if (key === 'm' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && !isTyping) {
        toggleMusic();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [toggleContrast, toggleMusic]);

  // ── World events: sound and a flash ──────────────────────────────────
  useEffect(() => {
    if (!latestEvent || Date.now() - latestEvent.timestamp > FRESH_EVENT_MS) {
      return undefined;
    }
    const isBad = badEvents.includes(latestEvent.type);
    if (isBad) {
      playDisaster();
    } else if (latestEvent.type === EventType.milestone) {
      playMilestone();
    } else {
      playImmigration();
    }
    queueMicrotask(() => setHudEffect(isBad ? 'glitch' : 'glow'));
    const timer = setTimeout(() => setHudEffect(null), 600);
    return () => clearTimeout(timer);
  }, [latestEvent, playDisaster, playImmigration, playMilestone]);

  const news = gameState.eventHistory.find(
    (e) => !e.id.startsWith(MANUAL_EVENT_PREFIX) && !e.id.startsWith(OFFLINE_EVENT_PREFIX),
  );
  const newsChange = Math.round(news?.populationChange ?? 0);

  // ── Welcome back: only for a gain found in this visit ────────────────
  const [openedAt] = useState(() => Date.now());
  const [isWelcomeClosed, setIsWelcomeClosed] = useState(false);
  const offline: GameEvent | undefined = gameState.eventHistory.find(
    (e) => e.id.startsWith(OFFLINE_EVENT_PREFIX) && e.timestamp >= openedAt - 1000,
  );

  // the count in the tab title lets players keep an eye on the game from another tab
  const compactPopulation = PopulationService.formatCompact(totalPopulation, language);
  useEffect(() => {
    document.title = `${compactPopulation} · ${t('appTitle')}`;
  }, [compactPopulation, t]);

  const shownOn = (id: Tab) => (tab === id ? '' : 'hidden lg:block');

  return (
    <div className="relative mx-auto max-w-[1560px] px-4 pb-28 lg:px-6 lg:pb-10">
      <StarField population={totalPopulation} territoryCount={territories.length} />

      {activeEra && (
        <EraOverlay
          key={activeEra.id}
          eraName={t(`eras.${activeEra.id}.name`, { defaultValue: activeEra.name })}
          quote={t(`eras.${activeEra.id}.quote`, { defaultValue: activeEra.quote })}
          population={totalPopulation}
          age={age}
          onFinished={() => {
            completeEra();
            playEraChime();
          }}
        />
      )}

      {launch && (
        <LaunchOverlay
          {...launch}
          onFinished={() => {
            setLaunch(null);
            playEraChime();
            setOpenDialog('ark'); // straight to spending the new stars
          }}
        />
      )}
      {!launch && !activeEra && !openDialog && (
        <ShootingStar
          level={PrestigeService.level(gameState, PerkId.stargazers)}
          onCatch={catchStar}
        />
      )}

      {floats.map((float) => (
        <span
          key={float.id}
          aria-hidden="true"
          className="float-number"
          style={{ left: float.x, top: float.y }}
          onAnimationEnd={() => setFloats((prev) => prev.filter((f) => f.id !== float.id))}
        >
          {float.text}
        </span>
      ))}

      <header className="relative z-10 flex items-center justify-between gap-3 py-3">
        <h1 className="m-0">
          <span className="sr-only">{t('appTitle')}</span>
          <Logo className="w-40 sm:w-64" />
        </h1>
        <nav className="flex items-center" aria-label={t('settings')}>
          {process.env.NODE_ENV !== 'production' && (
            <Link href="/admin" className="mr-2 hidden text-xs text-slate-400 underline sm:block">
              Admin
            </Link>
          )}
          <button
            type="button"
            onClick={toggleMusic}
            className="icon-btn relative"
            aria-label={t(isMusicOn ? 'ui.musicOff' : 'ui.musicOn')}
            title={t(isMusicOn ? 'ui.musicOff' : 'ui.musicOn')}
          >
            <Music size={20} aria-hidden="true" className={isMusicOn ? 'text-accent' : ''} />
            {!isMusicOn && (
              <span
                aria-hidden="true"
                className="absolute h-0.5 w-6 -rotate-45 rounded bg-slate-300"
              />
            )}
          </button>
          <Link
            href="/profile"
            className="icon-btn"
            aria-label={t('profilePage.title')}
            title={t('profilePage.title')}
          >
            <UserCircle size={20} aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => setOpenDialog('settings')}
            className="icon-btn"
            aria-label={t('settings')}
            title={t('settings')}
          >
            <Settings size={20} aria-hidden="true" />
          </button>
          {user ? (
            <button
              type="button"
              className="icon-btn"
              onClick={signOut}
              aria-label={t('signOut')}
              title={t('signOut')}
            >
              <LogOut size={20} aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="btn btn-secondary ml-2 min-h-11 px-4 max-sm:hidden"
              onClick={() => setOpenDialog('auth')}
            >
              {t('ui.signInUp')}
            </button>
          )}
        </nav>
      </header>

      {offline && !isWelcomeClosed && (
        <div
          role="status"
          className="panel relative z-10 mb-4 flex items-center gap-3 py-2 pl-4 pr-2"
        >
          <p className="m-0 flex-1 text-sm font-medium text-white">
            {t('ui.welcomeBack', {
              amount: PopulationService.formatCompact(offline.populationChange, language),
            })}
          </p>
          <button
            type="button"
            className="icon-btn"
            aria-label={t('ui.close')}
            onClick={() => setIsWelcomeClosed(true)}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
      )}

      <main className="relative z-10 grid items-start gap-4 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_330px]">
        <div className="lg:sticky lg:top-4 lg:row-span-2 xl:row-span-1">
          <ClickerPanel
            population={totalPopulation}
            perSecond={perSecond}
            perClick={perClick}
            arrivals={gameState.totalImmigrants}
            capacityPercentage={PopulationService.capacityPercentage(territories)}
            nextUnlock={nextUnlock}
            secondsToUnlock={
              nextUnlock
                ? PopulationService.secondsUntil(
                    totalPopulation,
                    nextUnlock.threshold,
                    passiveGain / PopulationService.naturalGrowth(territories, 1),
                  )
                : 0
            }
            hudEffect={hudEffect}
            tickCount={tickCount}
            boostSeconds={gameState.boostSeconds}
            orbRef={orbRef}
            guideProps={guideProps}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="panel relative h-60 overflow-hidden md:h-96">
            <WorldScene
              population={totalPopulation}
              age={age}
              arrivals={arrivals}
              isPaused={activeEra !== null || launch !== null}
              hasArk={starsReady > 0}
              label={t('ui.scene', {
                territory: t(`territory.${territories[territories.length - 1].id}.name`),
                population: compactPopulation,
              })}
            />
            <p
              aria-live="polite"
              className="absolute left-3 top-3 m-0 max-w-[calc(100%-1.5rem)] truncate rounded-lg bg-black/65 px-3 py-1.5 text-sm text-white empty:hidden"
            >
              {news && (
                <>
                  {eventText(
                    // an unlock is only news with the name of the new territory in it
                    news.id.startsWith(UNLOCK_EVENT_PREFIX) ? news.description : news.title,
                    language,
                  )}
                  {newsChange !== 0 && (
                    <span
                      className={`ml-2 font-semibold ${newsChange > 0 ? 'text-brand-success' : 'text-brand-danger'}`}
                    >
                      {newsChange > 0 ? '+' : '−'}
                      {PopulationService.formatCompact(Math.abs(newsChange), language)}
                    </span>
                  )}
                </>
              )}
            </p>
          </div>

          <JourneyTrack unlockedIds={unlockedIds} />

          <ArkPanel
            gameState={gameState}
            population={totalPopulation}
            onOpen={() => setOpenDialog('ark')}
          />

          <div
            className="panel grid grid-cols-3 gap-1 p-1 lg:hidden"
            role="group"
            aria-label={t('ui.sections')}
          >
            {tabs.map(({ id, labelKey }) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className={`relative min-h-11 cursor-pointer rounded-lg text-sm font-medium ${
                  tab === id ? 'bg-accent text-accent-ink' : 'text-slate-300'
                }`}
              >
                {t(labelKey)}
                {id === 'upgrades' && hasUpgrade && tab !== id && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2 top-2 size-2 rounded-full bg-accent"
                  />
                )}
              </button>
            ))}
          </div>

          <section className={shownOn('territories')} aria-labelledby="territories-title">
            <h2 id="territories-title" className="m-0 mb-3 text-lg font-semibold text-white">
              {t('territories')}
            </h2>
            <div className="scanner-sweep relative grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {territories.map((territory) => (
                <TerritoryCard
                  key={territory.id}
                  territory={territory}
                  isSettling={territory.id === settlingId}
                  event={latestEvent?.targetTerritoryId === territory.id ? latestEvent : null}
                />
              ))}
              {nextUnlock && <LockedTerritoryCard config={nextUnlock} />}
            </div>
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-4 lg:col-start-2 xl:col-start-3">
          <div className={shownOn('upgrades')}>
            <div className="flex flex-col gap-4">
              <UpgradeShop population={totalPopulation} onUpgrade={playMilestone} />
              <PolicyManager />
            </div>
          </div>
          <div className={shownOn('log')}>
            <EventLog events={gameState.eventHistory} />
          </div>
        </div>
      </main>

      {!isOrbVisible && (
        <div className="fixed inset-x-0 bottom-0 z-40 flex items-center gap-4 border-t border-cinematic-border bg-cinematic-bg/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <div className="min-w-0 flex-1">
            <div className="font-display text-xl font-bold tabular-nums text-white">
              {compactPopulation}
            </div>
            <div className="truncate text-xs text-accent">
              {t('ui.perSecond', { amount: PopulationService.formatRate(perSecond, language) })}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary min-h-12 touch-manipulation select-none"
            {...guideProps}
          >
            <Footprints size={18} aria-hidden="true" /> {t('ui.guideImmigrants')}
          </button>
        </div>
      )}

      {openDialog === 'ark' && (
        <ArkDialog
          population={totalPopulation}
          onLaunch={startLaunch}
          onBuy={playMilestone}
          onClose={() => setOpenDialog(null)}
        />
      )}
      {openDialog === 'auth' && <AuthModal onClose={() => setOpenDialog(null)} />}
      {openDialog === 'settings' && (
        <SettingsModal
          onClose={() => setOpenDialog(null)}
          onSignIn={() => setOpenDialog('auth')}
          isMusicOn={isMusicOn}
          toggleMusic={toggleMusic}
          isSoundOn={!isMuted}
          toggleSound={toggleMute}
          isHighContrast={isHighContrast}
          toggleContrast={toggleContrast}
        />
      )}
    </div>
  );
};

/** Language, sound settings and the save exist only in the browser, so the game starts there. */
const Home = () => {
  const isClient = useIsClient();
  const [isTitleShown, setIsTitleShown] = useState(true);
  const hideTitle = useCallback(() => setIsTitleShown(false), []);

  return (
    <>
      {isTitleShown && <LoadingScreen isReady={isClient} onFinished={hideTitle} />}
      {isClient && <Game />}
    </>
  );
};

export default Home;
