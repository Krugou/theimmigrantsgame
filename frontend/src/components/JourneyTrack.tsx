import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { TerritoryType } from '../models/types';
import { getConfigById } from '../models/territoryConfig';
import { territoryOrder } from '../models/ageConfig';
import { territoryVisuals } from '../lib/territoryVisuals';
import { PopulationService } from '../services/PopulationService';

interface Props {
  unlockedIds: string[];
}

/** The whole game at a glance: every territory from the village to the stars. */
const JourneyTrack = React.memo(({ unlockedIds }: Props) => {
  const { t, i18n } = useTranslation();
  const listRef = useRef<HTMLOListElement>(null);
  const reached = territoryOrder.filter((id) => unlockedIds.includes(id)).length;

  // keep the current step in view; scrolls only the list, never the page
  useEffect(() => {
    const list = listRef.current;
    const step = list?.children[reached - 1] as HTMLElement | undefined;
    if (list && step) {
      list.scrollTo?.({ left: step.offsetLeft - list.clientWidth / 2, behavior: 'smooth' });
    }
  }, [reached]);

  return (
    <section aria-label={t('ui.journey')} className="panel px-4 py-3">
      <div className="mb-2 flex justify-between text-sm">
        <h2 className="m-0 font-semibold text-white">{t('ui.journey')}</h2>
        <span className="tabular-nums text-slate-400">
          {reached} / {territoryOrder.length}
        </span>
      </div>
      {/* scrollable on narrow screens, so it must be reachable by keyboard */}
      <ol
        ref={listRef}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        aria-label={t('ui.journey')}
        className="relative flex items-center overflow-x-auto rounded py-1 [scrollbar-width:none]"
      >
        {territoryOrder.map((id, index) => {
          const config = getConfigById(id);
          const { icon: Icon, color } = territoryVisuals[config?.type ?? TerritoryType.rural];
          const isUnlocked = index < reached;
          const isNext = index === reached;
          const name = t(`territory.${id}.name`);
          const label =
            isUnlocked || !config
              ? name
              : `${name}: ${t('ui.opensAt', {
                  amount: PopulationService.formatCompact(config.threshold, i18n?.language),
                })}`;
          return (
            <li
              key={id}
              title={label}
              className={`flex items-center ${index > 0 ? 'min-w-11 flex-1' : 'shrink-0'}`}
            >
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={`h-0.5 min-w-3 flex-1 ${isUnlocked ? 'bg-accent' : 'bg-slate-700'}`}
                />
              )}
              <span
                className={`grid size-8 shrink-0 place-items-center rounded-full border ${
                  isNext ? 'border-dashed border-accent text-accent' : ''
                } ${!isUnlocked && !isNext ? 'border-slate-700 text-slate-500' : ''}`}
                style={
                  isUnlocked ? { color, borderColor: color, backgroundColor: `${color}1f` } : {}
                }
              >
                <Icon size={15} aria-hidden="true" />
                <span className="sr-only">{label}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
});

JourneyTrack.displayName = 'JourneyTrack';

export default JourneyTrack;
