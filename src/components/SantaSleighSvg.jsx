import React from 'react';

/**
 * Custom animated SVG showing Santa seated INSIDE his royal sleigh/chariot
 * pulled by two forward-facing reindeer with galloping leg animations.
 */
export default function SantaSleighSvg() {
  return (
    <svg
      viewBox="0 0 260 110"
      width="290"
      height="122"
      className="santa-svg-chariot"
      role="img"
      aria-label="Santa riding his reindeer chariot"
    >
      <defs>
        <linearGradient id="sleighGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="sleighRed" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#991b1b" />
          <stop offset="100%" stopColor="#ef4444" />
        </linearGradient>
      </defs>

      {/* Reins connecting Santa to Reindeer */}
      <path d="M 92 52 Q 125 46 156 54" stroke="#fde047" strokeWidth="1.8" fill="none" strokeDasharray="3 2" />
      <path d="M 92 54 Q 150 48 205 54" stroke="#fde047" strokeWidth="1.5" fill="none" />

      {/* Gift Sack behind Santa inside chariot */}
      <ellipse cx="36" cy="56" rx="14" ry="13" fill="#b45309" stroke="#fbbf24" strokeWidth="1.5" />
      <rect x="30" y="42" width="12" height="5" rx="2" fill="#fde047" />

      {/* Santa seated INSIDE the chariot (facing right) */}
      <g transform="translate(46, 26)">
        {/* Santa Body / Coat */}
        <path d="M 8 24 C 8 14, 24 14, 26 26 L 26 38 L 6 38 Z" fill="#dc2626" />
        {/* White Fur Trim */}
        <rect x="6" y="34" width="20" height="4" rx="2" fill="#ffffff" />
        {/* Santa Head */}
        <circle cx="17" cy="12" r="7.5" fill="#fed7aa" />
        {/* Santa Beard (facing right) */}
        <path d="M 15 14 Q 24 14 23 22 Q 17 24 13 18 Z" fill="#ffffff" />
        {/* Santa Hat */}
        <path d="M 9 9 Q 17 -2 25 9 Z" fill="#dc2626" />
        <rect x="8" y="8" width="18" height="3.5" rx="1.8" fill="#ffffff" />
        <circle cx="8" cy="6" r="2.6" fill="#ffffff" />
        {/* Eye */}
        <circle cx="20.5" cy="11" r="1.1" fill="#1e293b" />
        {/* Arm holding reins */}
        <path d="M 18 22 L 29 24" stroke="#dc2626" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="30" cy="24" r="2.2" fill="#ffffff" />
      </g>

      {/* Royal Sleigh / Chariot Body (wrapping around Santa) */}
      <path
        d="M 18 52 C 18 72, 34 80, 72 80 C 86 80, 95 72, 97 58 L 86 58 C 82 66, 74 66, 68 62 L 42 62 C 34 62, 30 56, 28 50 Z"
        fill="url(#sleighRed)"
        stroke="url(#sleighGold)"
        strokeWidth="2.5"
      />
      {/* Golden Sleigh Runners */}
      <path
        d="M 14 86 L 88 86 C 98 86, 105 79, 103 73"
        stroke="url(#sleighGold)"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      <line x1="34" y1="80" x2="34" y2="86" stroke="#fbbf24" strokeWidth="2.5" />
      <line x1="74" y1="80" x2="74" y2="86" stroke="#fbbf24" strokeWidth="2.5" />

      {/* Reindeer 1 (Back Reindeer, facing RIGHT) */}
      <g transform="translate(132, 34)">
        {/* Back Leg */}
        <line x1="12" y1="30" x2="6" y2="46" stroke="#92400e" strokeWidth="3.2" strokeLinecap="round" className="reindeer-leg-back" />
        {/* Front Leg */}
        <line x1="28" y1="30" x2="36" y2="45" stroke="#92400e" strokeWidth="3.2" strokeLinecap="round" className="reindeer-leg-front" />
        {/* Body */}
        <ellipse cx="20" cy="24" rx="14" ry="7.5" fill="#b45309" />
        {/* Tail (left) */}
        <path d="M 6 22 L 2 18" stroke="#fef3c7" strokeWidth="2.5" strokeLinecap="round" />
        {/* Neck & Head (right) */}
        <path d="M 28 22 L 35 10 L 44 12 L 43 16 L 34 18 Z" fill="#b45309" />
        {/* Antlers */}
        <path d="M 35 10 L 32 1 M 34 6 L 38 3 M 36 10 L 40 2" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        {/* Red Nose */}
        <circle cx="44" cy="13.5" r="2" fill="#ef4444" />
        {/* Golden Harness */}
        <rect x="23" y="17" width="3" height="14" rx="1" fill="#fbbf24" />
      </g>

      {/* Reindeer 2 (Lead Reindeer, facing RIGHT) */}
      <g transform="translate(188, 30)">
        {/* Back Leg */}
        <line x1="12" y1="30" x2="5" y2="46" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" className="reindeer-leg-back-alt" />
        {/* Front Leg */}
        <line x1="28" y1="30" x2="37" y2="45" stroke="#78350f" strokeWidth="3.2" strokeLinecap="round" className="reindeer-leg-front-alt" />
        {/* Body */}
        <ellipse cx="20" cy="24" rx="14" ry="7.5" fill="#92400e" />
        {/* Tail */}
        <path d="M 6 22 L 2 18" stroke="#fef3c7" strokeWidth="2.5" strokeLinecap="round" />
        {/* Neck & Head (facing right) */}
        <path d="M 28 22 L 35 10 L 45 12 L 44 16 L 34 18 Z" fill="#92400e" />
        {/* Antlers */}
        <path d="M 35 10 L 32 1 M 34 6 L 38 3 M 36 10 L 40 2" stroke="#fde047" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        {/* Glowing Rudolph Red Nose */}
        <circle cx="45" cy="13.5" r="2.4" fill="#ef4444" />
        {/* Golden Harness */}
        <rect x="23" y="17" width="3" height="14" rx="1" fill="#fbbf24" />
      </g>
    </svg>
  );
}
