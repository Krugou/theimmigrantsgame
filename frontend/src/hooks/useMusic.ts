'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AgeId } from '../models/ageConfig';
import { MusicEngine } from '../lib/musicEngine';

const STORAGE_KEY = 'immigrants_music';

/** Background music: on by default, but silent until the player first interacts with the page. */
export const useMusic = (age: AgeId) => {
  const engine = useRef<MusicEngine | null>(null);
  const [isMusicOn, setIsMusicOn] = useState(
    () => typeof window !== 'undefined' && localStorage.getItem(STORAGE_KEY) !== 'off',
  );

  useEffect(() => {
    const music = new MusicEngine();
    engine.current = music;
    return () => music.dispose();
  }, []);

  useEffect(() => {
    engine.current?.setAge(age);
  }, [age]);

  useEffect(() => {
    if (!isMusicOn) {
      return undefined;
    }
    const play = () => engine.current?.start();
    const syncWithTab = () => {
      if (document.visibilityState === 'hidden') {
        engine.current?.stop();
      } else if (navigator.userActivation?.hasBeenActive ?? false) {
        play();
      }
    };
    window.addEventListener('pointerup', play);
    window.addEventListener('keydown', play);
    document.addEventListener('visibilitychange', syncWithTab);
    return () => {
      window.removeEventListener('pointerup', play);
      window.removeEventListener('keydown', play);
      document.removeEventListener('visibilitychange', syncWithTab);
      engine.current?.stop();
    };
  }, [isMusicOn]);

  const toggleMusic = useCallback(() => {
    const next = !isMusicOn;
    localStorage.setItem(STORAGE_KEY, next ? 'on' : 'off');
    setIsMusicOn(next);
    if (next) {
      engine.current?.start();
    }
  }, [isMusicOn]);

  return { isMusicOn, toggleMusic };
};
