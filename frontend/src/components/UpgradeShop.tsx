import React from 'react';
import {
  Atom,
  Bus,
  Check,
  HandHeart,
  HeartPulse,
  Lock,
  Network,
  Zap,
  LucideIcon,
  Plane,
  Rocket,
  Tractor,
  Wheat,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useGame } from '../context/GameContext';
import { GameState, TechId, TechNode } from '../models/types';
import { techCatalog } from '../services/TechService';
import { PopulationService } from '../services/PopulationService';

const icons: Record<TechId, LucideIcon> = {
  [TechId.welcomeCommittee]: HandHeart,
  [TechId.advancedAgriculture]: Wheat,
  [TechId.settlerCaravans]: Tractor,
  [TechId.efficientTransport]: Bus,
  [TechId.universalHealthcare]: HeartPulse,
  [TechId.charterFlights]: Plane,
  [TechId.spaceport]: Rocket,
  [TechId.warpCouriers]: Zap,
  [TechId.galacticNetwork]: Network,
  [TechId.quantumWelcome]: Atom,
};

const upgrades: TechNode[] = Object.values(techCatalog).sort(
  (a, b) => a.requiredPopulation - b.requiredPopulation,
);

/** Upgrades the player has the population for but has not taken yet. */
export const availableUpgrades = (state: GameState, population: number): TechNode[] =>
  upgrades.filter((u) => !state.techs.includes(u.id) && population >= u.requiredPopulation);

interface Props {
  population: number;
  onUpgrade?: () => void;
}

const UpgradeShop: React.FC<Props> = ({ population, onUpgrade }) => {
  const { t, i18n } = useTranslation();
  const { gameState, toggleTech } = useGame();
  const owned = upgrades.filter((u) => gameState.techs.includes(u.id));
  const open = upgrades.filter((u) => !gameState.techs.includes(u.id));

  return (
    <section className="panel p-4" aria-labelledby="upgrades-title">
      <h2 id="upgrades-title" className="m-0 mb-3 text-base font-semibold text-white">
        {t('upgrades.title')}
      </h2>
      {/* the next few goals are enough; the rest would only be noise */}
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {open.slice(0, 4).map((upgrade) => {
          const canTake = population >= upgrade.requiredPopulation;
          const Icon = canTake ? icons[upgrade.id] : Lock;
          return (
            <li key={upgrade.id}>
              <button
                type="button"
                disabled={!canTake}
                onClick={() => {
                  toggleTech(upgrade.id);
                  onUpgrade?.();
                }}
                className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                  canTake
                    ? 'cursor-pointer border-accent bg-accent/10 hover:bg-accent/20'
                    : 'border-cinematic-border'
                }`}
              >
                <Icon
                  size={20}
                  aria-hidden="true"
                  className={`shrink-0 ${canTake ? 'text-accent' : 'text-slate-400'}`}
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={`block text-sm font-semibold ${canTake ? 'text-white' : 'text-slate-300'}`}
                  >
                    {t(`upgrades.${upgrade.id}.name`)}
                  </span>
                  <span className="block text-xs text-slate-400">
                    {t(`upgrades.${upgrade.id}.effect`)}
                  </span>
                </span>
                <span
                  className={`shrink-0 text-xs font-semibold ${canTake ? 'text-accent' : 'text-slate-400'}`}
                >
                  {canTake
                    ? t('upgrades.take')
                    : PopulationService.formatCompact(upgrade.requiredPopulation, i18n?.language)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {owned.length > 0 && (
        <ul
          className={`m-0 flex list-none flex-wrap gap-2 p-0 ${open.length > 0 ? 'mt-3' : ''}`}
          aria-label={t('upgrades.owned')}
        >
          {owned.map((upgrade) => (
            <li
              key={upgrade.id}
              title={t(`upgrades.${upgrade.id}.effect`)}
              className="flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 text-xs text-slate-300"
            >
              <Check size={12} aria-hidden="true" className="text-brand-success" />
              {t(`upgrades.${upgrade.id}.name`)}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default UpgradeShop;
