'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Clock, Rocket, Earth, LucideIcon, Map, Star, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useGame } from '../../context/GameContext';
import { useAuth } from '../../context/AuthContext';
import { useIsClient } from '../../hooks/useIsClient';
import { territoryOrder } from '../../models/ageConfig';
import { PopulationService } from '../../services/PopulationService';
import { getMilestoneTitle } from '../../services/eventSystem';
import { eventText } from '../../lib/eventText';

const Stat = ({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) => (
  <div className="panel p-5">
    <dt className="flex items-center gap-2 text-sm text-slate-400">
      <Icon size={18} aria-hidden="true" className="shrink-0 text-accent" /> {label}
    </dt>
    <dd className="m-0 mt-1 font-display text-2xl font-semibold text-white">{value}</dd>
  </div>
);

const Profile = () => {
  const { t, i18n } = useTranslation();
  const { gameState } = useGame();
  const { user } = useAuth();
  const isClient = useIsClient();
  const language = i18n.language;

  // language and save data exist only in the browser
  if (!isClient) {
    return null;
  }

  const minutes = Math.floor(gameState.playTime / 60);
  const playTime =
    minutes < 60
      ? t('ui.minutes', { count: minutes })
      : `${t('ui.hours', { count: Math.floor(minutes / 60) })} ${t('ui.minutes', { count: minutes % 60 })}`;

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 animate-fade-in">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-2 text-slate-300 hover:text-white"
      >
        <ArrowLeft size={16} aria-hidden="true" /> {t('profilePage.back')}
      </Link>
      <h1 className="m-0 mt-2 text-3xl font-semibold text-white">{t('profilePage.title')}</h1>
      {user && <p className="m-0 mt-1 text-slate-400">{user.displayName || user.email}</p>}

      <dl className="mt-6 mb-10 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Stat
          icon={Users}
          label={t('profilePage.population')}
          value={PopulationService.formatCompact(
            PopulationService.totalPopulation(gameState.territories),
            language,
          )}
        />
        <Stat
          icon={Earth}
          label={t('ui.totalImmigrants')}
          value={PopulationService.formatCompact(gameState.totalImmigrants, language)}
        />
        <Stat
          icon={Map}
          label={t('profilePage.territories')}
          value={`${gameState.territories.length} / ${territoryOrder.length}`}
        />
        <Stat
          icon={Rocket}
          label={t('profilePage.launches')}
          value={PopulationService.formatCompact(gameState.prestige.launches, language)}
        />
        <Stat icon={Clock} label={t('profilePage.playTime')} value={playTime} />
      </dl>

      <h2 className="m-0 mb-4 text-xl font-semibold text-white">{t('profilePage.milestones')}</h2>
      {gameState.achievedMilestones.length === 0 ? (
        <p className="text-slate-400">{t('profilePage.noMilestones')}</p>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {gameState.achievedMilestones.map((id) => (
            <li key={id} className="panel flex items-center gap-3 p-4 text-sm font-medium">
              <Star size={18} aria-hidden="true" className="shrink-0 text-brand-warning" />
              {eventText(getMilestoneTitle(id), language)}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
};

export default Profile;
