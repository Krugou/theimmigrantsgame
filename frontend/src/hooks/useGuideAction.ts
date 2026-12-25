'use client';

import React, { useCallback, useEffect, useRef } from 'react';

/** Holding the button keeps guiding people, but slower than a player who keeps clicking. */
const HOLD_DELAY_MS = 450;
const HOLD_INTERVAL_MS = 350;

export type GuidePoint = { x: number; y: number } | null;

/**
 * Click, tap, hold or press Space to guide immigrants.
 * `guide` receives the pointer position, or null for keyboard and assistive technology.
 */
export const useGuideAction = (guide: (point: GuidePoint) => void) => {
  const timer = useRef<number | undefined>(undefined);
  const guideRef = useRef(guide);
  useEffect(() => {
    guideRef.current = guide;
  });

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = undefined;
  }, []);

  const start = useCallback(
    (point: GuidePoint) => {
      stop();
      guideRef.current(point);
      const repeat = () => {
        guideRef.current(point);
        timer.current = window.setTimeout(repeat, HOLD_INTERVAL_MS);
      };
      timer.current = window.setTimeout(repeat, HOLD_DELAY_MS);
    },
    [stop],
  );

  useEffect(() => {
    const isGuideTarget = (target: EventTarget | null) =>
      target === document.body ||
      (target instanceof HTMLElement && target.closest('[data-guide]') !== null);

    const onKeyDown = (e: KeyboardEvent) => {
      const isBlocked = document.querySelector('[role="dialog"]') !== null;
      if (e.code !== 'Space' || isBlocked || !isGuideTarget(e.target)) {
        return;
      }
      e.preventDefault();
      if (!e.repeat) {
        start(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space') {
        return;
      }
      if (isGuideTarget(e.target)) {
        e.preventDefault(); // Space was already handled on the way down
      }
      stop();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', stop);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', stop);
      stop();
    };
  }, [start, stop]);

  /** Spread onto every guide button. */
  return {
    'data-guide': true,
    'onPointerDown': (e: React.PointerEvent) => {
      if (e.button === 0) {
        start({ x: e.clientX, y: e.clientY });
      }
    },
    'onPointerUp': stop,
    'onPointerLeave': stop,
    'onPointerCancel': stop,
    'onContextMenu': (e: React.MouseEvent) => e.preventDefault(),
    // pointer clicks were handled on press; this is Enter or a screen reader
    'onClick': (e: React.MouseEvent) => {
      if (e.detail === 0) {
        guideRef.current(null);
      }
    },
  };
};
