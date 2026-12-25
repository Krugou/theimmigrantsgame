import React from 'react';
import { useTranslation } from 'react-i18next';
import { useGame } from '../context/GameContext';
import { PolicyId } from '../models/types';
import { policyCatalog } from '../services/PolicyService';

const asPercent = (multiplier: number): string => {
  const percent = Math.round((multiplier - 1) * 100);
  return `${percent > 0 ? '+' : ''}${percent}%`;
};

const effectColor = (isGood: boolean): string =>
  isGood ? 'text-brand-success' : 'text-brand-danger';

/** Only one border policy can be active, so it is a single three-way choice. */
const choices: (PolicyId | null)[] = [PolicyId.openBorders, null, PolicyId.closedBorders];

const PolicyManager: React.FC = () => {
  const { t } = useTranslation();
  const { gameState, togglePolicy } = useGame();
  const activeId = gameState.policies[0] ?? null;
  const active = activeId ? policyCatalog[activeId] : null;

  const select = (id: PolicyId | null) => {
    const changed = id ?? activeId;
    if (id !== activeId && changed) {
      togglePolicy(changed); // toggling the active policy turns it off
    }
  };

  return (
    <section className="panel p-4" aria-labelledby="policy-title">
      <h2 id="policy-title" className="m-0 mb-3 text-base font-semibold text-white">
        {t('ui.statePolicies')}
      </h2>
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-black/30 p-1">
        {choices.map((id) => (
          <button
            key={id ?? 'none'}
            type="button"
            aria-pressed={id === activeId}
            onClick={() => select(id)}
            className={`min-h-11 cursor-pointer rounded-md px-2 text-sm font-medium transition-colors ${
              id === activeId
                ? 'bg-accent text-accent-ink'
                : 'text-slate-300 hover:bg-white/5 hover:text-white'
            }`}
          >
            {t(`policies.short.${id ?? 'none'}`)}
          </button>
        ))}
      </div>
      <p className="m-0 mt-3 text-sm text-slate-300">
        {t(`policies.description.${activeId ?? 'none'}`)}
      </p>
      {active && (
        <p className="m-0 mt-1 flex flex-wrap gap-x-4 text-sm font-medium">
          <span className={effectColor(active.immigrationMultiplier > 1)}>
            {t('ui.immigrationEffect', { amount: asPercent(active.immigrationMultiplier) })}
          </span>
          <span className={effectColor(active.emigrationMultiplier < 1)}>
            {t('ui.departuresEffect', { amount: asPercent(active.emigrationMultiplier) })}
          </span>
        </p>
      )}
    </section>
  );
};

export default PolicyManager;
