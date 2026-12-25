import React, { useState } from 'react';
import { Activity, LucideIcon, Star, TrendingDown, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Virtuoso } from 'react-virtuoso';
import { EventType, GameEvent } from '../models/types';
import { eventText } from '../lib/eventText';
import { PopulationService } from '../services/PopulationService';

interface Props {
  events: GameEvent[];
}

type Tone = 'good' | 'bad' | 'milestone';
type Filter = 'all' | Tone;

const filters: Filter[] = ['all', 'good', 'bad', 'milestone'];
const VIRTUALIZE_ABOVE = 100;

const tones: Record<EventType, Tone> = {
  [EventType.opportunity]: 'good',
  [EventType.immigration]: 'good',
  [EventType.disaster]: 'bad',
  [EventType.emigration]: 'bad',
  [EventType.milestone]: 'milestone',
};

const styles: Record<Tone, { icon: LucideIcon; color: string }> = {
  good: { icon: TrendingUp, color: 'text-brand-success' },
  bad: { icon: TrendingDown, color: 'text-brand-danger' },
  milestone: { icon: Star, color: 'text-brand-warning' },
};

const EventRow = ({ event, language }: { event: GameEvent; language?: string }) => {
  const { icon: Icon, color } = styles[tones[event.type]] ?? {
    icon: Activity,
    color: 'text-slate-400',
  };
  const change = Math.round(event.populationChange);
  return (
    <div id={`event-row-${event.id}`} className="flex gap-3 border-b border-white/5 py-2.5">
      <Icon size={16} aria-hidden="true" className={`mt-0.5 shrink-0 ${color}`} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-medium text-white">{eventText(event.title, language)}</span>
          {change !== 0 && (
            <span className={`shrink-0 text-sm font-semibold tabular-nums ${color}`}>
              {change > 0 ? '+' : '−'}
              {PopulationService.formatCompact(Math.abs(change), language)}
            </span>
          )}
        </div>
        <p className="m-0 mt-0.5 text-xs leading-relaxed text-slate-400">
          {eventText(event.description, language)}
        </p>
        <time className="text-xs text-slate-400">
          {new Date(event.timestamp).toLocaleTimeString(language, {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </time>
      </div>
    </div>
  );
};

const EventLog = React.memo(({ events }: Props) => {
  const { t, i18n } = useTranslation();
  const [filter, setFilter] = useState<Filter>('all');
  const visible = filter === 'all' ? events : events.filter((e) => tones[e.type] === filter);

  const renderList = () => {
    if (visible.length === 0) {
      return (
        <p id="event-log-empty" className="m-0 py-8 text-center text-sm text-slate-400">
          {events.length === 0 ? t('ui.awaiting') : t('log.noMatches')}
        </p>
      );
    }
    if (visible.length > VIRTUALIZE_ABOVE) {
      return (
        <Virtuoso
          data={visible}
          itemContent={(_, event) => <EventRow event={event} language={i18n?.language} />}
          style={{ height: '420px' }}
        />
      );
    }
    return visible.map((event) => (
      <EventRow key={event.id} event={event} language={i18n?.language} />
    ));
  };

  return (
    <section className="panel p-4" aria-labelledby="log-title">
      <h2 id="log-title" className="m-0 mb-3 text-base font-semibold text-white">
        {t('ui.eventLog')}
      </h2>
      <div className="mb-1 flex flex-wrap gap-1">
        {filters.map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
            className={`min-h-8 cursor-pointer rounded-full px-3 text-xs font-medium transition-colors ${
              filter === id ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            {t(`log.${id}`)}
          </button>
        ))}
      </div>
      {/* Not a live region: every click updates it. World events are announced by the news line. */}
      <div
        role="log"
        aria-live="off"
        aria-labelledby="log-title"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="max-h-[420px] overflow-y-auto rounded pr-1"
      >
        {renderList()}
      </div>
    </section>
  );
});

EventLog.displayName = 'EventLog';

export default EventLog;
