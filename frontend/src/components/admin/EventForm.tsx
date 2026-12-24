import React from 'react';
import { useTranslation } from 'react-i18next';
import Input from '../common/Input';
import Label from '../common/Label';
import { EventTemplate } from './EventTable';

import { useGame, LocalizedItem } from '../../context/GameContext';

interface Translation {
  en: string;
  fi: string;
}

interface EventFormTemplate {
  id: string;
  title: Translation | string;
  description: Translation | string;
  type: string;
  category: string;
  territoryType: string;
  populationChange: number;
  probability: number;
  threshold?: number;
}

interface Props {
  editing: EventTemplate | null;
  form: Partial<EventFormTemplate>;
  handleChange: (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) => void;
  save: () => void;
  resetForm: () => void;
}

const selectClass =
  'p-3 rounded-md bg-cinematic-surface border border-cinematic-border text-white text-sm outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary transition-all';

const EventForm: React.FC<Props> = ({ editing, form, handleChange, save, resetForm }) => {
  const { t, i18n } = useTranslation();
  const { sysConfig } = useGame();

  // typed alias for form to avoid explicit `any`
  const f = form as Partial<EventFormTemplate>;
  const meta = form as Record<string, unknown>;

  const renderOption = (entry: string | LocalizedItem) => {
    if (typeof entry === 'string') {
      return entry;
    }
    const lang = (i18n.language?.split('-')[0] as 'en' | 'fi') || 'en';
    return entry[lang] || entry.en;
  };

  return (
    <div className="cinematic-card max-w-2xl">
      <h2 className="text-2xl font-bold mb-4">
        {editing ? t('admin.editEvent') : t('admin.newEvent')}
      </h2>
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        {/* ── Row 1: ID + Title ── */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>{t('admin.id')}</Label>
            <Input name="id" value={form.id || ''} onChange={handleChange} />
          </div>
          {/* ── Title ── */}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>Title (EN)</Label>
              <Input
                name="title_en"
                value={typeof form.title === 'object' ? form.title.en : form.title || ''}
                onChange={handleChange}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Otsikko (FI)</Label>
              <Input
                name="title_fi"
                value={typeof form.title === 'object' ? form.title.fi : ''}
                onChange={handleChange}
              />
            </div>
          </div>
        </div>

        {/* ── Description ── */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Description (EN)</Label>
            <textarea
              className={`${selectClass} h-24`}
              name="description_en"
              value={
                typeof form.description === 'object' ? form.description.en : form.description || ''
              }
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Kuvaus (FI)</Label>
            <textarea
              className={`${selectClass} h-24`}
              name="description_fi"
              value={typeof form.description === 'object' ? form.description.fi : ''}
              onChange={handleChange}
            />
          </div>
        </div>

        {/* ── Row 2: Type + Category ── */}
        {/* eslint-disable-next-line @typescript-eslint/ban-ts-comment */}
        {/* @ts-ignore allow unknown children due to complex config typing */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>{t('admin.type')}</Label>
            <select
              className={selectClass}
              name="type"
              aria-label={t('admin.type')}
              value={f.type || 'immigration'}
              onChange={handleChange}
            >
              {(sysConfig.eventTypes as (string | LocalizedItem)[]).map((v) => {
                const value = typeof v === 'string' ? v : v.key;
                return (
                  <option key={value} value={value}>
                    {renderOption(v)}
                  </option>
                );
              })}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{t('admin.category')}</Label>
            <select
              className={selectClass}
              name="category"
              aria-label={t('admin.category')}
              value={f.category || 'opportunity'}
              onChange={handleChange}
            >
              {(sysConfig.categories as (string | LocalizedItem)[]).map((v) => {
                const value = typeof v === 'string' ? v : v.key;
                return (
                  <option key={value} value={value}>
                    {renderOption(v)}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* ── Row 3: Territory + Threshold ── */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>{t('admin.territory')}</Label>
            <select
              className={selectClass}
              name="territoryType"
              aria-label={t('admin.territory')}
              value={f.territoryType || 'rural'}
              onChange={handleChange}
            >
              {(sysConfig.territoryTypes as (string | LocalizedItem)[]).map((v) => {
                const value = typeof v === 'string' ? v : v.key;
                return (
                  <option key={value} value={value}>
                    {renderOption(v)}
                  </option>
                );
              })}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{t('admin.threshold')}</Label>
            <Input
              name="threshold"
              type="number"
              value={f.threshold ?? 0}
              onChange={handleChange}
              placeholder="Milestone threshold (0 = none)"
            />
          </div>
        </div>

        {/* ── Row 4: Pop Change + Probability ── */}
        <div className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>{t('admin.population')}</Label>
            <Input
              name="populationChange"
              type="number"
              step="1"
              value={f.populationChange ?? 0}
              onChange={handleChange}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{t('admin.probability')}</Label>
            <Input
              name="probability"
              type="number"
              step="0.01"
              min="0"
              max="1"
              /* eslint-disable-next-line no-magic-numbers */
              value={f.probability ?? 0.5}
              onChange={handleChange}
            />
          </div>
        </div>

        {/* ── Metadata (read-only when editing) ── */}
        {editing && Boolean(meta.createdBy) && (
          <div className="text-xs text-slate-500 border-t border-cinematic-border pt-3 mt-2 flex flex-wrap gap-x-6 gap-y-1">
            <span>
              Created by: <strong>{meta.createdBy as string}</strong>
            </span>
            {Boolean(meta.createdAt) && (
              <span>Created: {new Date(meta.createdAt as number).toLocaleString()}</span>
            )}
            {Boolean(meta.updatedAt) && (
              <span>Updated: {new Date(meta.updatedAt as number).toLocaleString()}</span>
            )}
            {Boolean(meta.source) && <span>Source: {meta.source as string}</span>}
          </div>
        )}

        <div className="flex gap-4 mt-4">
          <button className="btn btn-primary w-full" type="submit">
            {t('admin.save')}
          </button>
          <button className="btn btn-secondary w-full" type="button" onClick={resetForm}>
            {t('admin.cancel')}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EventForm;
