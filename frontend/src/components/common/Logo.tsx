import React from 'react';

interface LogoProps {
  className?: string;
  withSubtitle?: boolean;
}

const Logo: React.FC<LogoProps> = ({ className = '', withSubtitle = false }) => (
  <div className={`flex flex-col items-center ${className}`}>
    <svg
      viewBox="0 0 500 80"
      className="w-full h-auto drop-shadow-[0_0_8px_rgb(var(--glow)/0.35)]"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="500" height="80" fill="transparent" />
      {/* Main Text: THE IMMIGRANTS */}
      <text
        x="50%"
        y="60"
        textAnchor="middle"
        className="font-bold"
        fill="white"
        style={{
          fontSize: '42px',
          fontFamily: 'var(--font-display)',
          letterSpacing: '0.15em',
          textTransform: 'uppercase',
        }}
      >
        The <tspan className="fill-accent">Immigrants</tspan>
      </text>

      {/* Decorative lines inspired by the cover image */}
      <path
        d="M20 15 H140 M360 15 H480"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeOpacity="0.5"
      />
      <path d="M20 15 V25 M480 15 V25" stroke="var(--accent)" strokeWidth="2" strokeOpacity="0.5" />
    </svg>

    {withSubtitle && (
      <div className="mt-2 text-brand-primary font-mono text-xs tracking-[0.3em] uppercase animate-pulse">
        Initializing Population Protocols...
      </div>
    )}
  </div>
);

export default Logo;
