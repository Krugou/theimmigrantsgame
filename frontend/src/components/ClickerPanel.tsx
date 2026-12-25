import React, { RefObject } from 'react';
import { Footprints } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import OdometerCounter from './common/OdometerCounter';
import { TerritoryConfig } from '../models/territoryConfig';
import { BOOST_MULTIPLIER } from '../services/ModifierService';
import { PopulationService } from '../services/PopulationService';
import { useGuideAction } from '../hooks/useGuideAction';

// above this the rolling digits no longer fit in the panel
const ODOMETER_LIMIT = 10_000_000;
const RING_RADIUS = 47;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

interface Props {
  population: number;
  perSecond: number;
  perClick: number;
  arrivals: number;
  capacityPercentage: number;
  nextUnlock: TerritoryConfig | null;
  secondsToUnlock: number;
  hudEffect: 'glitch' | 'glow' | null;
  tickCount: number;
  /** Seconds left of a shooting star's boost. */
  boostSeconds: number;
  orbRef: RefObject<HTMLButtonElement | null>;
  guideProps: ReturnType<typeof useGuideAction>;
}

const Fact = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-xs text-slate-400">{label}</dt>
    <dd className="m-0 font-display text-lg font-semibold tabular-nums text-white">{value}</dd>
  </div>
);

const ClickerPanel = ({
  population,
  perSecond,
  perClick,
  arrivals,
  capacityPercentage,
  nextUnlock,
  secondsToUnlock,
  hudEffect,
  tickCount,
  boostSeconds,
  orbRef,
  guideProps,
}: Props) => {
  const { t, i18n } = useTranslation();
  const language = i18n.language;
  const progress = nextUnlock ? Math.min(1, population / nextUnlock.threshold) : 1;

  const formatDuration = (seconds: number): string => {
    if (seconds < 60) {
      return t('ui.seconds', { count: Math.ceil(seconds) });
    }
    return seconds < 3600
      ? t('ui.minutes', { count: Math.round(seconds / 60) })
      : t('ui.hours', { count: Math.round(seconds / 3600) });
  };

  return (
    <section
      className={`panel flex flex-col items-center p-5 text-center ${hudEffect === 'glitch' ? 'hud-glitch' : ''}`}
      aria-label={t('ui.guideImmigrants')}
    >
      {/* Only this overlay re-mounts per tick, so the button keeps focus and never drops a click */}
      <div
        key={`heartbeat-${tickCount}`}
        aria-hidden="true"
        className="hud-heartbeat pointer-events-none absolute inset-0 rounded-xl border border-transparent"
      />
      <div
        className={`font-display text-4xl font-bold leading-none transition-colors ${
          hudEffect === 'glow' ? 'text-brand-success' : 'text-white'
        }`}
      >
        {population < ODOMETER_LIMIT ? (
          <OdometerCounter value={population} label={t('ui.population')} locale={language} />
        ) : (
          PopulationService.formatCompact(population, language)
        )}
      </div>
      <p className="m-0 mt-1 text-sm text-slate-300">{t('ui.people')}</p>
      <p className="m-0 mt-1 text-sm font-medium text-accent">
        {t('ui.perSecond', { amount: PopulationService.formatRate(perSecond, language) })}
      </p>

      <div className="relative my-5 grid size-60 place-items-center">
        {/* the ring fills up towards the next territory */}
        <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
          <circle cx="50" cy="50" r={RING_RADIUS} fill="none" stroke="#29395f" strokeWidth="2" />
          <circle
            cx="50"
            cy="50"
            r={RING_RADIUS}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray={RING_LENGTH}
            strokeDashoffset={RING_LENGTH * (1 - progress)}
            className="transition-[stroke-dashoffset] duration-300"
          />
        </svg>
        <button
          ref={orbRef}
          type="button"
          className={`guide-orb ${boostSeconds > 0 ? 'is-boosted' : ''}`}
          {...guideProps}
        >
          <span className="pointer-events-none flex flex-col items-center gap-1 px-4">
            <Footprints size={44} strokeWidth={1.75} aria-hidden="true" />
            <span className="font-display text-xl font-bold leading-tight">
              {t('ui.guideImmigrants')}
            </span>
            <span className="text-sm font-semibold">
              {t('ui.perClick', { amount: PopulationService.formatRate(perClick, language) })}
            </span>
          </span>
        </button>
      </div>

      {boostSeconds > 0 && (
        <p className="m-0 mb-3 rounded-full bg-star px-3 py-1 text-sm font-bold text-[#2a1c00]">
          {t('ui.boost', { amount: BOOST_MULTIPLIER, seconds: boostSeconds })}
        </p>
      )}

      {nextUnlock ? (
        <div className="w-full">
          <p className="m-0 text-sm font-medium text-white">
            {t('nextUnlock', {
              territory: t(nextUnlock.nameKey),
              threshold: PopulationService.formatCompact(nextUnlock.threshold, language),
            })}
          </p>
          <p className="m-0 mt-0.5 text-xs text-slate-400">
            {t('ui.readyIn', { time: formatDuration(secondsToUnlock) })}
          </p>
        </div>
      ) : (
        <p className="m-0 text-sm font-medium text-white">{t('allTerritoriesUnlocked')}</p>
      )}

      <dl className="m-0 mt-4 grid w-full grid-cols-2 gap-2 border-t border-cinematic-border pt-4">
        <Fact
          label={t('ui.totalImmigrants')}
          value={PopulationService.formatCompact(arrivals, language)}
        />
        <Fact label={t('ui.capacityUsage')} value={`${capacityPercentage}%`} />
      </dl>
      {population < 50 && <p className="m-0 mt-3 text-xs text-slate-400">{t('ui.holdHint')}</p>}
    </section>
  );
};

export default ClickerPanel;
