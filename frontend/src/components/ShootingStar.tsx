import React, { useEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const FIRST_DELAY_MS = 25_000;
const MIN_DELAY_MS = 45_000;
const EXTRA_DELAY_MS = 45_000;

interface Props {
  /** Level of the Stargazers perk: stars come more often. */
  level: number;
  onCatch: (point: { x: number; y: number }) => void;
}

/** A bonus that crosses the sky now and then, for players who keep an eye on the game. */
const ShootingStar: React.FC<Props> = ({ level, onCatch }) => {
  const { t } = useTranslation();
  const [flight, setFlight] = useState<{ id: number; top: number } | null>(null);
  const count = useRef(0);

  useEffect(() => {
    if (flight) {
      return undefined;
    }
    const wait =
      count.current === 0
        ? FIRST_DELAY_MS
        : (MIN_DELAY_MS + Math.random() * EXTRA_DELAY_MS) / (1 + level * 0.35);
    const timer = setTimeout(() => {
      count.current += 1;
      setFlight({ id: count.current, top: 14 + Math.random() * 40 });
    }, wait);
    return () => clearTimeout(timer);
  }, [flight, level]);

  if (!flight) {
    return null;
  }
  return (
    <button
      key={flight.id}
      type="button"
      className="shooting-star"
      style={{ top: `${flight.top}%` }}
      aria-label={t('ui.comet')}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) {
          setFlight(null);
        }
      }}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        onCatch({ x: box.left + box.width / 2, y: box.top });
        setFlight(null);
      }}
    >
      <Star size={30} fill="currentColor" aria-hidden="true" />
    </button>
  );
};

export default ShootingStar;
