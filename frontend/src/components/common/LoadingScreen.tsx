'use client';

import React, { useEffect, useRef, useState } from 'react';
import Logo from './Logo';

interface LoadingScreenProps {
  /** The game behind the title screen is ready to be shown. */
  isReady: boolean;
  onFinished?: () => void;
}

const SHOW_MS = 700;
const FADE_MS = 400;

/** Short title screen. It only covers the first render, so it never makes the player wait. */
const LoadingScreen: React.FC<LoadingScreenProps> = ({ isReady, onFinished }) => {
  const [isLeaving, setIsLeaving] = useState(false);
  const finishRef = useRef(onFinished);
  useEffect(() => {
    finishRef.current = onFinished;
  });

  useEffect(() => {
    if (!isReady) {
      return undefined;
    }
    const leave = setTimeout(() => setIsLeaving(true), SHOW_MS);
    const finish = setTimeout(() => finishRef.current?.(), SHOW_MS + FADE_MS);
    return () => {
      clearTimeout(leave);
      clearTimeout(finish);
    };
  }, [isReady]);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[70] flex items-center justify-center bg-cinematic-bg transition-opacity duration-[400ms] ${
        isLeaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="world-sky absolute inset-0 opacity-70" />
      <Logo className="relative w-full max-w-xl px-8" />
    </div>
  );
};

export default LoadingScreen;
