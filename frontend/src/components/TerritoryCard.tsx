import React from 'react';
import { Check, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { EventType, GameEvent, Territory } from '../models/types';
import { TerritoryConfig } from '../models/territoryConfig';
import { PopulationService } from '../services/PopulationService';
import { territoryVisuals } from '../lib/territoryVisuals';

interface Props {
  territory: Territory;
  /** New arrivals are moving here right now. */
  isSettling?: boolean;
  /** Latest world event, if it happened in this territory. */
  event?: GameEvent | null;
}

const isBadNews = (event: GameEvent): boolean =>
  event.type === EventType.disaster || event.type === EventType.emigration;

const TerritoryCard = React.memo(({ territory, isSettling = false, event }: Props) => {
  const { t, i18n } = useTranslation();
  const name = t(`territory.${territory.id}.name`);
  const percentage = Math.min(100, (territory.population / territory.capacity) * 100);
  const isFull = percentage >= 99.95;
  const { icon: Icon, color } = territoryVisuals[territory.type];

  return (
    <article
      className="panel flex flex-col gap-3 p-4 animate-slide-up"
      aria-label={name}
      style={isSettling ? { borderColor: color } : undefined}
    >
      {event && (
        <span
          key={event.id}
          aria-hidden="true"
          className="card-pulse"
          style={
            {
              '--pulse-color': isBadNews(event)
                ? 'var(--color-brand-danger)'
                : 'var(--color-brand-success)',
            } as React.CSSProperties
          }
        />
      )}
      <div className="flex items-start gap-3">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-lg"
          style={{ color, backgroundColor: `${color}1f` }}
        >
          <Icon size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="m-0 text-base font-semibold leading-tight text-white wrap-anywhere hyphens-auto">
            {name}
          </h3>
          <p className="m-0 mt-1 text-xs leading-relaxed text-slate-400">
            {t(`territory.${territory.id}.description`)}
          </p>
        </div>
      </div>

      <div className="mt-auto">
        <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
          <span className="font-display font-semibold tabular-nums text-white">
            {PopulationService.formatCompact(territory.population, i18n?.language)}
            <span className="font-normal text-slate-400">
              {' / '}
              {PopulationService.formatCompact(territory.capacity, i18n?.language)}
            </span>
          </span>
          {isFull && (
            <span className="flex items-center gap-1 text-xs text-slate-300">
              <Check size={14} aria-hidden="true" /> {t('ui.full')}
            </span>
          )}
          {isSettling && !isFull && (
            <span className="text-xs font-medium" style={{ color }}>
              {t('ui.settlingHere')}
            </span>
          )}
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-black/40">
          <div
            className="h-full rounded-full transition-[width] duration-500 ease-out"
            style={{ width: `${percentage}%`, backgroundColor: color, opacity: isFull ? 0.55 : 1 }}
          />
        </div>
      </div>
    </article>
  );
});

TerritoryCard.displayName = 'TerritoryCard';

/** Teaser for the next territory, so there is always something to look forward to. */
export const LockedTerritoryCard = ({ config }: { config: TerritoryConfig }) => {
  const { t, i18n } = useTranslation();
  return (
    <article className="flex items-center gap-3 rounded-xl border border-dashed border-slate-600 p-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-slate-800/60 text-slate-400">
        <Lock size={18} aria-hidden="true" />
      </span>
      <div>
        <h3 className="m-0 text-base font-semibold leading-tight text-slate-300">
          {t(config.nameKey)}
        </h3>
        <p className="m-0 mt-1 text-xs text-slate-400">
          {t('ui.opensAt', {
            amount: PopulationService.formatCompact(config.threshold, i18n?.language),
          })}
        </p>
      </div>
    </article>
  );
};

export default TerritoryCard;
