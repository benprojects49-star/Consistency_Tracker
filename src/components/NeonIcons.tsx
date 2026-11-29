import React from 'react';
import { HabitIconId } from '../types/habit';

export const HABIT_ICON_OPTIONS: Array<{ id: HabitIconId; label: string }> = [
  { id: '🌅', label: 'Awake Early' },
  { id: '📖', label: 'Study' },
  { id: '🚶', label: 'Walk' },
  { id: '💧', label: 'Hydrate' },
  { id: '🧠', label: 'Deep Focus' },
  { id: '🏋️', label: 'Fitness' },
  { id: '🌙', label: 'Wind Down' },
  { id: '💻', label: 'Skill Build' },
  { id: '🎯', label: 'Goal' },
  { id: '❤️', label: 'Health' },
  { id: '🔥', label: 'Streak' },
  { id: '✅', label: 'Routine' },
  { id: '🧘', label: 'Meditate' },
  { id: '🥗', label: 'Nutrition' },
  { id: '📝', label: 'Journal' },
  { id: '⏰', label: 'Schedule' },
];

const LEGACY_ICON_TO_EMOJI: Record<string, string> = {
  sunrise: '🌅',
  book: '📖',
  walk: '🚶',
  droplet: '💧',
  brain: '🧠',
  dumbbell: '🏋️',
  moon: '🌙',
  code: '💻',
  target: '🎯',
  heart: '❤️',
  flame: '🔥',
  check: '✅',
};

export function resolveHabitEmoji(icon: HabitIconId): string {
  if (!icon) return '✅';
  return LEGACY_ICON_TO_EMOJI[icon] ?? icon;
}

interface NeonHabitIconProps {
  icon: HabitIconId;
  className?: string;
  glow?: boolean;
}

export const NeonHabitIcon: React.FC<NeonHabitIconProps> = ({
  icon,
  className = 'text-base',
}) => {
  const emoji = resolveHabitEmoji(icon);
  return (
    <span
      role="img"
      aria-hidden="true"
      className={`inline-flex items-center justify-center leading-none select-none ${className}`}
    >
      {emoji}
    </span>
  );
};

/**
 * Precision Blue-Neon Crest mark for the header
 */
export const BrandNeonMark: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg className={`${className} neon-icon-drop shrink-0`} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="ctBrandGrad" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#38BDF8" />
        <stop offset="55%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#2563EB" />
      </linearGradient>
    </defs>
    <rect
      x="2"
      y="2"
      width="32"
      height="32"
      rx="9"
      className="fill-sky-500/12 dark:fill-sky-400/12 stroke-sky-500/45 dark:stroke-sky-400/45"
      strokeWidth="1.5"
    />
    <path
      d="M26.5 12.5A10 10 0 1 0 27.5 21"
      stroke="url(#ctBrandGrad)"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M12.5 18.2l3.8 3.8 8.7-9.2"
      className="stroke-sky-600 dark:stroke-sky-300"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="27.5" cy="10.2" r="2" className="fill-sky-500 dark:fill-sky-300" />
  </svg>
);

/**
 * Crisp Screen-Rotation / Tilt Icon (diagonal device + dual rotation arrows)
 */
export const TiltScreenIcon: React.FC<{ tilted?: boolean; className?: string }> = ({
  tilted = false,
  className = 'w-5 h-5',
}) => (
  <svg
    className={`${className} shrink-0 transition-transform duration-200 ${tilted ? 'rotate-90' : ''}`}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    {/* Top-right clockwise rotation arc + arrowhead */}
    <path
      d="M15.2 3.6A8.8 8.8 0 0 1 20.6 9.5"
      className="stroke-sky-400"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M21.4 6.7l-.8 3-2.9-.9"
      className="stroke-sky-400"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Bottom-left clockwise rotation arc + arrowhead */}
    <path
      d="M8.8 20.4A8.8 8.8 0 0 1 3.4 14.5"
      className="stroke-sky-400"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M2.6 17.3l.8-3 2.9.9"
      className="stroke-sky-400"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Tilted device frame */}
    <g transform="rotate(-42 12 12)">
      <rect
        x="8.2"
        y="5.2"
        width="7.6"
        height="13.6"
        rx="1.8"
        stroke="currentColor"
        strokeWidth="1.8"
        className="fill-sky-400/10"
      />
      <circle cx="12" cy="16.4" r="0.85" className="fill-sky-400" />
    </g>
  </svg>
);

