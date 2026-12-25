'use client';

import React, { useEffect, useRef, useState } from 'react';
import type { World3D, WorldView } from '../lib/world3d';
import { AgeId } from '../models/ageConfig';

interface WorldSceneProps {
  population: number;
  age: AgeId;
  /** Goes up by one each time the player guides people in; each step sends a walker. */
  arrivals?: number;
  /** Full-screen age change: the camera flies in. */
  isCinematic?: boolean;
  /** The ark lifts off and leaves this world. */
  isLaunch?: boolean;
  /** An ark stands ready beside the settlement. */
  hasArk?: boolean;
  /** Stops drawing, for example while another scene covers this one. */
  isPaused?: boolean;
  /** Leave out when the scene is only decoration. */
  label?: string;
}

const MAX_BUILDINGS = 64;

const createView = (population: number, age: AgeId): Omit<WorldView, 'hasArk'> => {
  const magnitude = Math.log10(Math.max(1, population));
  return {
    age,
    buildings: Math.min(MAX_BUILDINGS, 2 + Math.floor(magnitude * 8)),
    tallness: Math.round(Math.min(1, Math.max(0, (magnitude - 2.4) / 4)) * 20) / 20,
    crowd: Math.min(14, 3 + Math.floor(magnitude * 2)),
  };
};

/** The settlement in 3D. The camera follows the mouse, the scroll position and phone tilt. */
const WorldScene: React.FC<WorldSceneProps> = ({
  population,
  age,
  arrivals = 0,
  isCinematic = false,
  isLaunch = false,
  hasArk = false,
  isPaused = false,
  label,
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<World3D | null>(null);
  const seenArrivals = useRef(arrivals);
  const pausedRef = useRef(isPaused);
  const [isReady, setIsReady] = useState(false);
  const { buildings, tallness, crowd } = createView(population, age);

  useEffect(() => {
    pausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) {
      return undefined;
    }
    let isCancelled = false;
    let cleanUp = () => {};

    const start = async () => {
      // three.js is large, so it loads after the game itself is on screen
      const { World3D } = await import('../lib/world3d');
      if (isCancelled) {
        return;
      }
      const isStill = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const canvas = document.createElement('canvas');
      canvas.className = 'absolute inset-0 h-full w-full';
      let world: World3D;
      try {
        world = new World3D(canvas, { isStill, isCinematic, isLaunch });
      } catch {
        return; // no WebGL: the blue gradient behind the canvas stays
      }
      host.appendChild(canvas);

      let isOnScreen = true;
      let frame = 0;
      let last = performance.now();
      const animate = (now: number) => {
        frame = requestAnimationFrame(animate);
        const seconds = Math.min(0.1, (now - last) / 1000);
        last = now;
        if (isOnScreen && !pausedRef.current) {
          world.render(seconds);
        }
      };

      const mouse = { x: 0, y: 0 };
      const aim = () => {
        const { top, height } = host.getBoundingClientRect();
        const scroll = (top + height / 2) / window.innerHeight - 0.5;
        world.lookAt(mouse.x, mouse.y - (isCinematic ? 0 : scroll * 0.6));
      };
      const onPointerMove = (e: PointerEvent) => {
        mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
        mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
        aim();
      };
      const onTilt = (e: DeviceOrientationEvent) => {
        if (e.gamma !== null && e.beta !== null) {
          mouse.x = e.gamma / 30;
          mouse.y = (e.beta - 45) / 40; // phones are usually held at about 45 degrees
          aim();
        }
      };

      const resizeObserver = new ResizeObserver(() => {
        if (host.clientWidth && host.clientHeight) {
          world.resize(host.clientWidth, host.clientHeight);
        }
      });
      resizeObserver.observe(host);
      const screenObserver = new IntersectionObserver(([entry]) => {
        isOnScreen = entry.isIntersecting;
      });
      screenObserver.observe(host);
      if (!isStill) {
        window.addEventListener('pointermove', onPointerMove, { passive: true });
        window.addEventListener('scroll', aim, { passive: true });
        window.addEventListener('deviceorientation', onTilt);
        frame = requestAnimationFrame(animate);
      }
      worldRef.current = world;
      setIsReady(true);

      cleanUp = () => {
        cancelAnimationFrame(frame);
        resizeObserver.disconnect();
        screenObserver.disconnect();
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('scroll', aim);
        window.removeEventListener('deviceorientation', onTilt);
        world.dispose();
        canvas.remove();
        worldRef.current = null;
        setIsReady(false);
      };
    };
    start();

    return () => {
      isCancelled = true;
      cleanUp();
    };
  }, [isCinematic, isLaunch]);

  useEffect(() => {
    if (isReady) {
      worldRef.current?.setView({ age, buildings, tallness, crowd, hasArk: hasArk || isLaunch });
    }
  }, [isReady, age, buildings, tallness, crowd, hasArk, isLaunch]);

  useEffect(() => {
    if (arrivals > seenArrivals.current) {
      worldRef.current?.addArrival();
    }
    seenArrivals.current = arrivals;
  }, [arrivals]);

  return (
    <div
      ref={hostRef}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className="world-sky relative h-full w-full overflow-hidden"
    />
  );
};

export default WorldScene;
