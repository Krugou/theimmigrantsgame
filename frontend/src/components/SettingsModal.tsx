import React, { ReactNode, useState } from 'react';
import { Cloud, HardDrive, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Modal from './common/Modal';
import Button from './common/Button';
import { useGame, SaveLocation } from '../context/GameContext';
import { useAuth } from '../context/AuthContext';

interface Props {
  onClose: () => void;
  onSignIn: () => void;
  isMusicOn: boolean;
  toggleMusic: () => void;
  isSoundOn: boolean;
  toggleSound: () => void;
  isHighContrast: boolean;
  toggleContrast: () => void;
}

const Switch = ({
  label,
  isOn,
  onToggle,
}: {
  label: string;
  isOn: boolean;
  onToggle: () => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={isOn}
    onClick={onToggle}
    className="flex min-h-11 w-full cursor-pointer items-center justify-between rounded-lg px-1 text-left text-sm text-slate-200 hover:text-white"
  >
    {label}
    <span
      aria-hidden="true"
      className={`relative h-6 w-11 rounded-full transition-colors ${isOn ? 'bg-accent' : 'bg-slate-600'}`}
    >
      <span
        className={`absolute top-0.5 size-5 rounded-full bg-white transition-[left] ${isOn ? 'left-5.5' : 'left-0.5'}`}
      />
    </span>
  </button>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="border-t border-cinematic-border pt-4">
    <h3 className="m-0 mb-2 text-sm font-semibold text-white">{title}</h3>
    {children}
  </section>
);

const saveOptions: { id: SaveLocation; icon: typeof Cloud }[] = [
  { id: 'local', icon: HardDrive },
  { id: 'cloud', icon: Cloud },
];

type SaveStatus = 'idle' | 'saving' | 'saved' | 'failed';

const SettingsModal = (props: Props) => {
  const { t, i18n } = useTranslation();
  const { gameState, saveLocation, setSaveLocation, resetGame } = useGame();
  const { user, saveGameStateToCloud } = useAuth();
  const [isConfirmingReset, setIsConfirmingReset] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');

  const saveNow = async () => {
    setSaveStatus('saving');
    setSaveStatus((await saveGameStateToCloud(gameState)) ? 'saved' : 'failed');
  };

  const chooseLocation = (location: SaveLocation) => {
    if (location === 'cloud' && !user) {
      props.onSignIn();
      return;
    }
    setSaveLocation(location);
  };

  return (
    <Modal isOpen onClose={props.onClose} title={t('settings')}>
      <div className="flex flex-col gap-4">
        <div>
          <label className="flex min-h-11 items-center justify-between px-1 text-sm text-slate-200">
            {t('language')}
            <select
              className="min-h-11 rounded-lg border border-cinematic-border bg-cinematic-card px-3 text-white"
              value={i18n.language?.startsWith('fi') ? 'fi' : 'en'}
              onChange={(e) => i18n.changeLanguage(e.target.value)}
            >
              <option value="en">English</option>
              <option value="fi">Suomi</option>
            </select>
          </label>
          <Switch
            label={t('settingsMenu.music')}
            isOn={props.isMusicOn}
            onToggle={props.toggleMusic}
          />
          <Switch
            label={t('settingsMenu.sounds')}
            isOn={props.isSoundOn}
            onToggle={props.toggleSound}
          />
          <Switch
            label={t('settingsMenu.contrast')}
            isOn={props.isHighContrast}
            onToggle={props.toggleContrast}
          />
        </div>

        <Section title={t('settingsMenu.saveTitle')}>
          <div className="grid grid-cols-2 gap-2">
            {saveOptions.map(({ id, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={saveLocation === id}
                onClick={() => chooseLocation(id)}
                className={`flex cursor-pointer flex-col gap-1 rounded-lg border p-3 text-left transition-colors ${
                  saveLocation === id
                    ? 'border-accent bg-accent/10'
                    : 'border-cinematic-border hover:border-slate-400'
                }`}
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-white">
                  <Icon size={16} aria-hidden="true" /> {t(`settingsMenu.${id}`)}
                </span>
                <span className="text-xs text-slate-400">
                  {t(
                    id === 'cloud' && !user ? 'settingsMenu.cloudSignIn' : `settingsMenu.${id}Hint`,
                  )}
                </span>
              </button>
            ))}
          </div>
          {user && saveLocation === 'cloud' && (
            <div className="mt-3 flex items-center gap-3">
              <Button variant="secondary" onClick={saveNow} disabled={saveStatus === 'saving'}>
                {t('settingsMenu.saveNow')}
              </Button>
              <span role="status" className="text-sm text-slate-300">
                {saveStatus === 'saved' && t('gameSaved')}
                {saveStatus === 'failed' && t('saveError')}
              </span>
            </div>
          )}
        </Section>

        <Section title={t('settingsMenu.shortcuts')}>
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm text-slate-300">
            <dt className="font-mono text-white">{t('settingsMenu.spaceKey')}</dt>
            <dd className="m-0">{t('settingsMenu.spaceHint')}</dd>
            <dt className="font-mono text-white">M</dt>
            <dd className="m-0">{t('settingsMenu.musicHint')}</dd>
            <dt className="font-mono text-white">Ctrl+H</dt>
            <dd className="m-0">{t('settingsMenu.contrast')}</dd>
          </dl>
        </Section>

        <Section title={t('settingsMenu.resetTitle')}>
          {isConfirmingReset ? (
            <div role="alert">
              <p className="m-0 mb-3 text-sm text-slate-200">{t('settingsMenu.resetConfirm')}</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className="btn cursor-pointer bg-brand-danger text-black"
                  onClick={() => {
                    resetGame();
                    props.onClose();
                  }}
                >
                  {t('settingsMenu.resetYes')}
                </button>
                <Button variant="secondary" onClick={() => setIsConfirmingReset(false)}>
                  {t('settingsMenu.resetNo')}
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="secondary"
              className="text-brand-danger"
              onClick={() => setIsConfirmingReset(true)}
            >
              <Trash2 size={16} aria-hidden="true" /> {t('settingsMenu.reset')}
            </Button>
          )}
        </Section>
      </div>
    </Modal>
  );
};

export default SettingsModal;
