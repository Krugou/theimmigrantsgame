import React from 'react';
import { useTranslation } from 'react-i18next';
import { useGame } from '../context/GameContext';
import { policyCatalog } from '../services/PolicyService';
import { Shield, ShieldAlert, ShieldCheck } from 'lucide-react';

const asPercent = (multiplier: number): string => {
  const percent = Math.round((multiplier - 1) * 100);
  return `${percent > 0 ? '+' : ''}${percent}%`;
};

const PolicyManager: React.FC = () => {
  const { t } = useTranslation();
  const { gameState, togglePolicy } = useGame();

  return (
    <div className="cinematic-card flex flex-col max-h-[400px]">
      <div className="flex items-center gap-2 mb-4 border-b border-cinematic-border pb-3">
        <Shield className="text-brand-warning" size={20} />
        <h3 className="text-xl font-bold">{t('ui.statePolicies')}</h3>
      </div>

      <div className="flex flex-col gap-3 overflow-y-auto pr-2 pb-2">
        {Object.values(policyCatalog).map((policy) => {
          const isActive = gameState.policies.includes(policy.id);

          return (
            <button
              type="button"
              aria-pressed={isActive}
              key={policy.id}
              className={`p-3 rounded-md border text-sm text-left transition-all cursor-pointer flex flex-col gap-1 ${
                isActive
                  ? 'bg-brand-primary/20 border-brand-primary/50 hover:bg-brand-primary/30'
                  : 'bg-slate-800/50 border-slate-700 hover:bg-slate-700/50'
              }`}
              onClick={() => togglePolicy(policy.id)}
            >
              <div className="flex flex-wrap items-center justify-between gap-1">
                <div className="font-bold text-slate-200 flex items-center gap-2">
                  {isActive ? (
                    <ShieldCheck size={16} className="text-brand-primary" />
                  ) : (
                    <ShieldAlert size={16} className="text-slate-500" />
                  )}
                  {t(`policies.${policy.id}`)}
                </div>
                <div className="text-[10px] font-mono px-2 py-0.5 rounded bg-black/40 text-slate-300 uppercase tracking-widest">
                  {isActive ? t('ui.active') : t('ui.inactive')}
                </div>
              </div>
              <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                {t(`policies.description.${policy.id}`)}
              </p>
              <div className="mt-2 text-xs font-mono font-bold flex flex-wrap gap-x-4">
                <span
                  className={
                    policy.immigrationMultiplier > 1 ? 'text-brand-success' : 'text-brand-danger'
                  }
                >
                  {t('ui.immigrationEffect', { amount: asPercent(policy.immigrationMultiplier) })}
                </span>
                <span
                  className={
                    policy.emigrationMultiplier < 1 ? 'text-brand-success' : 'text-brand-danger'
                  }
                >
                  {t('ui.departuresEffect', { amount: asPercent(policy.emigrationMultiplier) })}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default PolicyManager;
