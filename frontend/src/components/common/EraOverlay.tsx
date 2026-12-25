'use client';

import React, { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { AgeId } from '../../models/ageConfig';
import WorldScene from '../WorldScene';
import { motion, AnimatePresence, type Easing } from 'framer-motion';

const easeOut: Easing = [0.0, 0.0, 0.2, 1.0];

interface EraOverlayProps {
  eraName: string;
  quote: string;
  population: number;
  age: AgeId;
  onFinished: () => void;
}

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 1, staggerChildren: 0.3 } },
  exit: { opacity: 0, transition: { duration: 1 } },
};

const childVariants = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: easeOut } },
};

const dividerVariants = {
  hidden: { scaleX: 0 },
  visible: { scaleX: 1, transition: { duration: 0.6, ease: easeOut } },
};

const EraOverlay: React.FC<EraOverlayProps> = ({ eraName, quote, population, age, onFinished }) => {
  const { t } = useTranslation();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const finishRef = useRef(onFinished);
  useEffect(() => {
    finishRef.current = onFinished;
  });

  // The game re-renders every second, so the timer must not depend on `onFinished`
  useEffect(() => {
    const finish = () => finishRef.current();
    const timer = setTimeout(finish, 7000); // Auto-dismiss after 7s
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finish();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    buttonRef.current?.focus();
    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <AnimatePresence>
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-labelledby="era-title"
        className="fixed inset-0 z-60 flex flex-col items-center justify-center bg-black"
        variants={overlayVariants}
        initial="hidden"
        animate="visible"
        exit="exit"
      >
        {/* The 3D world of the new age; the camera flies in */}
        <div className="absolute inset-0 z-0">
          <WorldScene population={population} age={age} isCinematic />
        </div>

        {/* Vignette */}
        <div className="absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_center,rgba(2,8,24,0.72)_0%,rgba(2,8,24,0.3)_55%,rgba(2,8,24,0.65)_100%)]" />

        {/* Content */}
        <motion.div
          className="relative z-20 flex flex-col items-center text-center px-6 max-w-4xl"
          variants={overlayVariants}
        >
          <motion.div className="mb-4" variants={childVariants}>
            <span className="text-accent text-base font-medium">{t('eras.newAge')}</span>
            <h2
              id="era-title"
              className="text-4xl md:text-7xl font-bold text-white mt-2 text-balance"
            >
              {eraName}
            </h2>
          </motion.div>

          <motion.div
            className="w-24 h-px bg-accent mb-8 origin-center"
            variants={dividerVariants}
          />

          <motion.p
            className="text-xl md:text-2xl text-slate-200 leading-relaxed"
            variants={childVariants}
          >
            &ldquo;{quote}&rdquo;
          </motion.p>

          <motion.button
            onClick={onFinished}
            ref={buttonRef}
            className="btn btn-primary mt-10"
            variants={childVariants}
            whileHover={{ scale: 1.05 }}
          >
            {t('eras.continue')}
          </motion.button>
        </motion.div>

        {/* Decorative corners */}
        <div className="absolute top-12 left-12 w-12 h-12 border-t border-l border-accent/40" />
        <div className="absolute top-12 right-12 w-12 h-12 border-t border-r border-accent/40" />
        <div className="absolute bottom-12 left-12 w-12 h-12 border-b border-l border-accent/40" />
        <div className="absolute bottom-12 right-12 w-12 h-12 border-b border-r border-accent/40" />
      </motion.div>
    </AnimatePresence>
  );
};

export default EraOverlay;
