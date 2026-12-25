'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import { AgeId } from '../models/ageConfig';
import WorldScene from './WorldScene';

/** The ark lifts off, jumps to light speed and arrives; the world scene follows the same clock. */
const FLIGHT_MS = 7600;

export interface Launch {
  /** The world that is left behind. */
  worldNumber: number;
  population: number;
  age: AgeId;
  stars: number;
}

interface Props extends Launch {
  onFinished: () => void;
}

const LaunchOverlay: React.FC<Props> = ({ worldNumber, population, age, stars, onFinished }) => {
  const { t } = useTranslation();
  const [hasArrived, setHasArrived] = useState(
    () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
  );
  const buttonRef = useRef<HTMLButtonElement>(null);
  const finishRef = useRef(onFinished);
  useEffect(() => {
    finishRef.current = onFinished;
  });

  useEffect(() => {
    buttonRef.current?.focus();
    const timer = hasArrived ? undefined : setTimeout(() => setHasArrived(true), FLIGHT_MS);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (hasArrived) {
          finishRef.current();
        } else {
          setHasArrived(true);
        }
      }
      if (e.key === 'Tab') {
        e.preventDefault(); // the one button is all there is to focus
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [hasArrived]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="launch-title"
      className="fixed inset-0 z-60 overflow-hidden bg-black"
    >
      <div className="absolute inset-0">
        {hasArrived ? (
          <WorldScene key="new" population={1} age="dawn" isCinematic />
        ) : (
          <WorldScene key="old" population={population} age={age} isLaunch />
        )}
      </div>
      {hasArrived ? (
        <>
          <div className="launch-flash" aria-hidden="true" />
          <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(ellipse_at_center,rgba(2,8,24,0.75)_0%,rgba(2,8,24,0.3)_60%)] p-6 text-center">
            <div className="animate-slide-up">
              <h2
                id="launch-title"
                className="m-0 text-balance text-4xl font-bold text-white md:text-6xl"
              >
                {t('prestige.arrived', { number: worldNumber + 1 })}
              </h2>
              <p className="m-0 mt-6 flex items-center justify-center gap-3 font-display text-4xl font-bold text-star">
                <Star size={36} fill="currentColor" aria-hidden="true" /> +{stars}
              </p>
              <p className="m-0 mt-2 text-lg text-slate-200">
                {t('prestige.gainBonus', { percent: stars * 10 })}
              </p>
              <button
                key="begin"
                ref={buttonRef}
                type="button"
                className="btn btn-primary mt-8"
                onClick={onFinished}
              >
                {t('prestige.begin')}
              </button>
            </div>
          </div>
        </>
      ) : (
        <>
          <h2
            id="launch-title"
            className="launch-caption absolute inset-x-6 top-[12%] m-0 text-center text-3xl font-bold text-white md:text-5xl"
          >
            {t('prestige.leaving', { number: worldNumber })}
          </h2>
          <button
            key="skip"
            ref={buttonRef}
            type="button"
            className="btn btn-secondary absolute bottom-8 right-6"
            onClick={() => setHasArrived(true)}
          >
            {t('prestige.skip')}
          </button>
        </>
      )}
    </div>
  );
};

export default LaunchOverlay;
