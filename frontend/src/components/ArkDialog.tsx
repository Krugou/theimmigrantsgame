import React from 'react';
import {
  BookOpen,
  Compass,
  HandHelping,
  LucideIcon,
  Rocket,
  Sprout,
  Telescope,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from './common/Modal';
import { useGame } from '../context/GameContext';
import { PerkId } from '../models/types';
import { perkCatalog, PrestigeService } from '../services/PrestigeService';

const icons: Record<PerkId, LucideIcon> = {
  [PerkId.pioneerSpirit]: Sprout,
  [PerkId.strongGuides]: Compass,
  [PerkId.volunteers]: HandHelping,
  [PerkId.foundingFamilies]: Users,
  [PerkId.stargazers]: Telescope,
  [PerkId.archive]: BookOpen,
};

interface Props {
  population: number;
  onLaunch: () => void;
  onBuy: () => void;
  onClose: () => void;
}

/** Launch the ark, and spend the stars that earlier launches brought. */
const ArkDialog: React.FC<Props> = ({ population, onLaunch, onBuy, onClose }) => {
  const { t } = useTranslation();
  const { gameState, buyPerk } = useGame();
  const earned = PrestigeService.starsFor(population);
  const { stars, launches } = gameState.prestige;
  const keepsUpgrades = PrestigeService.level(gameState, PerkId.archive) > 0;

  const facts = [
    {
      label: t('prestige.gain'),
      values: [
        t('prestige.gainStars', { count: earned }),
        t('prestige.gainBonus', { percent: earned * 10 }),
      ],
    },
    { label: t('prestige.keep'), values: [t('prestige.keepList')] },
    {
      label: t('prestige.lose'),
      values: [t(keepsUpgrades ? 'prestige.loseListKeep' : 'prestige.loseList')],
    },
  ];

  return (
    <Modal isOpen onClose={onClose} title={t('prestige.title')} maxWidth="2xl">
      {earned > 0 && (
        <section className="mb-6 rounded-xl border border-star/50 bg-star/5 p-4">
          <p className="m-0 text-slate-200">{t('prestige.confirmText')}</p>
          <dl className="m-0 mt-3 grid gap-3 sm:grid-cols-3">
            {facts.map(({ label, values }) => (
              <div key={label}>
                <dt className="text-sm font-semibold text-white">{label}</dt>
                {values.map((value) => (
                  <dd key={value} className="m-0 mt-0.5 text-sm text-slate-300">
                    {value}
                  </dd>
                ))}
              </div>
            ))}
          </dl>
          <button type="button" className="btn btn-star mt-4 w-full" onClick={onLaunch}>
            <Rocket size={18} aria-hidden="true" /> {t('prestige.ready', { count: earned })}
          </button>
        </section>
      )}

      {(launches > 0 || stars > 0) && (
        <section aria-labelledby="perks-title">
          <div className="flex items-baseline justify-between gap-3">
            <h3 id="perks-title" className="m-0 text-base font-semibold text-white">
              {t('prestige.perks')}
            </h3>
            <span className="flex items-center gap-1 font-semibold text-star" role="status">
              {t('prestige.spend', { count: stars })}
            </span>
          </div>
          <p className="m-0 mt-1 text-sm text-slate-300">
            {t('prestige.bonus', {
              percent: Math.round((PrestigeService.starBonus(gameState) - 1) * 100),
            })}
          </p>
          <ul className="m-0 mt-3 grid list-none gap-3 p-0 sm:grid-cols-2">
            {perkCatalog.map((perk) => {
              const level = PrestigeService.level(gameState, perk.id);
              const cost = PrestigeService.nextCost(gameState, perk);
              const Icon = icons[perk.id];
              const name = t(`perks.${perk.id}.name`);
              return (
                <li
                  key={perk.id}
                  className="flex flex-col rounded-lg border border-cinematic-border p-3"
                >
                  <div className="flex items-start gap-3">
                    <Icon
                      size={22}
                      aria-hidden="true"
                      className={`shrink-0 ${level > 0 ? 'text-star' : 'text-slate-400'}`}
                    />
                    <div className="flex-1">
                      <h4 className="m-0 text-sm font-semibold text-white">{name}</h4>
                      <p className="m-0 mt-0.5 text-xs text-slate-300">
                        {t(`perks.${perk.id}.effect`)}
                      </p>
                      <p className="m-0 mt-1 text-xs text-slate-400">
                        {t('prestige.level', { level, max: perk.maxLevel })}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-secondary mt-3 w-full"
                    disabled={cost === null || cost > stars}
                    aria-label={`${name}: ${
                      cost === null ? t('prestige.maxed') : t('prestige.buy', { count: cost })
                    }`}
                    onClick={() => {
                      buyPerk(perk.id);
                      onBuy();
                    }}
                  >
                    {cost === null ? t('prestige.maxed') : t('prestige.buy', { count: cost })}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </Modal>
  );
};

export default ArkDialog;
