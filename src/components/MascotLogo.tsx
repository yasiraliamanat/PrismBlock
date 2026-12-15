import React from 'react';

export const PrismMascot: React.FC<{ size?: number; className?: string; mood?: 'happy' | 'excited' }> = ({
  size = 64,
  className = '',
  mood = 'happy',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 96 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="pip-body" x1="12" y1="14" x2="84" y2="86" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="55%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#EA580C" />
      </linearGradient>
      <linearGradient id="pip-antenna" x1="48" y1="2" x2="48" y2="18" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#5EEAD4" />
        <stop offset="100%" stopColor="#0D9488" />
      </linearGradient>
    </defs>
    {/* Antenna prism */}
    <rect x="45" y="10" width="6" height="10" rx="3" fill="#94A3B8" />
    <polygon points="48,2 56,10 48,17 40,10" fill="url(#pip-antenna)" stroke="#0F172A" strokeWidth="2" />
    {/* Main beveled cube */}
    <rect x="14" y="20" width="68" height="68" rx="18" fill="url(#pip-body)" stroke="#78350F" strokeWidth="3" />
    {/* Top glossy bevel */}
    <rect x="21" y="25" width="54" height="14" rx="7" fill="#FFFFFF" fillOpacity="0.34" />
    {/* Bottom shadow bevel */}
    <path d="M22 79 H74" stroke="#9A3412" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.45" />
    {/* Eyes */}
    {mood === 'excited' ? (
      <>
        <path d="M31 49 Q36 42 41 49" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
        <path d="M55 49 Q60 42 65 49" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx="36" cy="49" r="5.5" fill="#0F172A" />
        <circle cx="60" cy="49" r="5.5" fill="#0F172A" />
        <circle cx="38" cy="47" r="1.8" fill="#FFFFFF" />
        <circle cx="62" cy="47" r="1.8" fill="#FFFFFF" />
      </>
    )}
    {/* Cheeks */}
    <ellipse cx="27" cy="57" rx="4" ry="2.4" fill="#FB7185" fillOpacity="0.65" />
    <ellipse cx="69" cy="57" rx="4" ry="2.4" fill="#FB7185" fillOpacity="0.65" />
    {/* Smile */}
    <path
      d={mood === 'excited' ? 'M39 58 Q48 70 57 58' : 'M41 59 Q48 66 55 59'}
      stroke="#0F172A"
      strokeWidth="3.8"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

export const PrismWordmark: React.FC<{ compact?: boolean }> = ({ compact = false }) => (
  <div className="flex items-center gap-3 select-none">
    <PrismMascot size={compact ? 42 : 56} className="shrink-0 drop-shadow-[0_6px_16px_rgba(245,158,11,0.35)]" />
    <div className="flex flex-col leading-none">
      <span
        className={`font-display font-extrabold tracking-tight text-white ${
          compact ? 'text-2xl' : 'text-4xl sm:text-5xl'
        }`}
      >
        Prism<span className="text-amber-400">Block</span>
      </span>
    </div>
  </div>
);
