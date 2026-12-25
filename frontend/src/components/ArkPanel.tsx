import React from 'react';
import { Rocket } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { GameState } from '../models/types';
import { LAUNCH_POPULATION, PrestigeService } from '../services/PrestigeService';
import { PopulationService } from '../services/PopulationService';

/** The panel appears a little before the first launch is possible. */
const TEASER_POPULATION = 10_000;

interface Props {
  gameState: GameState;
  population: number;
  onOpen: () => void;
}

/** Prestige at a glance: stars, and how far the next one is. */
const ArkPanel: React.FC<Props> = ({ gameState, population, onOpen }) => {
  const { t, i18n } = useTranslation();
  const { stars, launches } = gameState.prestige;
  if (launches === 0 && population < TEASER_POPULATION) {
    return null;
  }
  const format = (n: number) => PopulationService.formatCompact(n, i18n.language);
  const earned = PrestigeService.starsFor(population);
  const previous = earned === 0 ? 0 : Math.log10(PrestigeService.populationFor(earned));
  const next = PrestigeService.populationFor(earned + 1);
  const progress = (Math.log10(Math.max(1, population)) - previous) / (Math.log10(next) - previous);

  return (
    <section
      aria-labelledby="ark-title"
      className={`panel flex flex-wrap items-center gap-x-5 gap-y-3 p-4 ${earned > 0 ? 'ark-ready' : ''}`}
    >
      <Rocket size={28} aria-hidden="true" className="shrink-0 text-star" />
      <div className="min-w-48 flex-1">
        <h2 id="ark-title" className="m-0 flex flex-wrap items-center gap-x-3 text-base">
          <span className="font-semibold text-white">{t('prestige.title')}</span>
          {launches > 0 && (
            <span className="text-sm font-normal text-slate-300">
              {t('ui.world', { number: launches + 1 })}
            </span>
          )}
          {stars > 0 && (
            <span className="flex items-center gap-1 text-sm font-semibold text-star">
              {t('prestige.spend', { count: stars })}
            </span>
          )}
        </h2>
        {earned === 0 && launches === 0 ? (
          <p className="m-0 mt-1 text-sm text-slate-300">
            {t('prestige.teaser', { amount: format(LAUNCH_POPULATION) })}
          </p>
        ) : (
          <p className="m-0 mt-1 text-sm text-slate-300">
            {t('prestige.next', { amount: format(next) })}
          </p>
        )}
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-black/40" aria-hidden="true">
          <div
            className="h-full rounded-full bg-star transition-[width] duration-300"
            style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
          />
        </div>
      </div>
      {(earned > 0 || launches > 0) && (
        <button
          type="button"
          className={`btn max-sm:w-full ${earned > 0 ? 'btn-star' : 'btn-secondary'}`}
          onClick={onOpen}
        >
          {earned > 0 ? t('prestige.ready', { count: earned }) : t('prestige.perks')}
        </button>
      )}
    </section>
  );
};

export default ArkPanel;
