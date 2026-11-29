import React, { useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  CompletionLogs,
  Habit,
  MoodLevel,
  MoodLogs,
  SkippedLogs,
} from '../types/habit';
import { getMonthLabel, getTodayKey } from '../utils/dateUtils';
import {
  calculateHabitStreaks,
  calculateMonthOverview,
} from '../utils/streakEngine';
import { NeonHabitIcon } from './NeonIcons';

interface TrackerSidebarProps {
  habits: Habit[];
  logs: CompletionLogs;
  skipped: SkippedLogs;
  moodLogs: MoodLogs;
  motivationNote: string;
  year: number;
  monthIndex: number;
  streakSkipBridge: boolean;
  onSetMood: (dateKey: string, mood: MoodLevel, note?: string) => void;
  onSetMotivationNote: (note: string) => void;
}

const MOOD_OPTIONS: Array<{ level: MoodLevel; emoji: string; label: string }> = [
  { level: 5, emoji: '😄', label: 'Great' },
  { level: 4, emoji: '🙂', label: 'Good' },
  { level: 3, emoji: '😐', label: 'Okay' },
  { level: 2, emoji: '😔', label: 'Low' },
  { level: 1, emoji: '😤', label: 'Tired' },
];

const CONSISTENCY_PROMPTS = [
  'Never miss twice. One skipped day is rest; two starts a new habit.',
  'Shrink the task until it feels effortless, then show up every single day.',
  'Consistency beats intensity. A 10-minute walk done daily outperforms a rare sprint.',
  'Track the process, not perfection. Every checkmark builds your future identity.',
  'Focus on today’s row. Long streaks are just single days stacked side by side.',
];

export const TrackerSidebar: React.FC<TrackerSidebarProps> = ({
  habits,
  logs,
  skipped,
  moodLogs,
  motivationNote,
  year,
  monthIndex,
  streakSkipBridge,
  onSetMood,
  onSetMotivationNote,
}) => {
  const todayKey = getTodayKey();
  const currentMood = moodLogs[todayKey];
  const [promptIdx, setPromptIdx] = useState(0);
  const [editingMotto, setEditingMotto] = useState(false);
  const [mottoDraft, setMottoDraft] = useState(motivationNote);

  const overview = useMemo(
    () => calculateMonthOverview(habits, logs, year, monthIndex, skipped, streakSkipBridge),
    [habits, logs, year, monthIndex, skipped, streakSkipBridge]
  );

  const topHabits = useMemo(() => {
    return habits
      .map((h) => ({
        habit: h,
        stats: calculateHabitStreaks(h, logs, year, monthIndex, skipped, streakSkipBridge),
      }))
      .sort((a, b) => b.stats.monthRate - a.stats.monthRate)
      .slice(0, 4);
  }, [habits, logs, year, monthIndex, skipped, streakSkipBridge]);

  const activeDays = useMemo(
    () => overview.dailySeries.filter((d) => !d.isFuture),
    [overview.dailySeries]
  );

  // Mini sparkline SVG path
  const sparkW = 240;
  const sparkH = 58;
  const sparkPath = useMemo(() => {
    if (activeDays.length === 0) return '';
    if (activeDays.length === 1) {
      const y = sparkH - 6 - (activeDays[0].rate / 100) * (sparkH - 12);
      return `M 4 ${y} L ${sparkW - 4} ${y}`;
    }
    const pts = activeDays.map((pt, i) => ({
      x: 4 + (i / (activeDays.length - 1)) * (sparkW - 8),
      y: sparkH - 6 - (pt.rate / 100) * (sparkH - 12),
    }));
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      d += ` C ${mx} ${pts[i].y}, ${mx} ${pts[i + 1].y}, ${pts[i + 1].x} ${pts[i + 1].y}`;
    }
    return d;
  }, [activeDays]);

  const sparkArea = useMemo(() => {
    if (!sparkPath || activeDays.length === 0) return '';
    return `${sparkPath} L ${sparkW - 4} ${sparkH} L 4 ${sparkH} Z`;
  }, [sparkPath, activeDays.length]);

  const saveMotto = () => {
    const trimmed = mottoDraft.trim();
    if (trimmed) onSetMotivationNote(trimmed);
    setEditingMotto(false);
  };

  return (
    <aside
      aria-label="Tracker Insights, Mood & Motivation"
      className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-1 gap-3"
    >
      {/* Card 1: Month Pulse Analytics */}
      <div className="rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] p-3.5 sm:p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
              Month Pulse
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {getMonthLabel(year, monthIndex)}
            </p>
          </div>
          <span className="font-mono text-sm font-bold text-sky-600 dark:text-sky-400 tabular-nums">
            {overview.overallRate}%
          </span>
        </div>

        <svg
          viewBox={`0 0 ${sparkW} ${sparkH}`}
          className="w-full h-14 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="ctSideSpark" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          {sparkArea && <path d={sparkArea} fill="url(#ctSideSpark)" />}
          {sparkPath && (
            <path
              d={sparkPath}
              fill="none"
              className="stroke-sky-600 dark:stroke-sky-400"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
        </svg>

        {topHabits.length > 0 && (
          <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800/80">
            {topHabits.map(({ habit, stats }) => (
              <div key={habit.id} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200 truncate">
                    <NeonHabitIcon icon={habit.icon} className="text-xs" />
                    <span className="truncate">{habit.name}</span>
                  </span>
                  <span className="font-mono font-semibold text-sky-600 dark:text-sky-400 tabular-nums shrink-0">
                    {stats.monthRate}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-900 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-500 dark:bg-sky-400 transition-all duration-300"
                    style={{ width: `${stats.monthRate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Card 2: Daily Mood Check-in */}
      <div className="rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] p-3.5 sm:p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
            Today’s Mood
          </h3>
          {currentMood && (
            <span className="text-[11px] font-medium text-sky-600 dark:text-sky-400">
              {MOOD_OPTIONS.find((m) => m.level === currentMood.mood)?.label}
            </span>
          )}
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {MOOD_OPTIONS.map((m) => {
            const active = currentMood?.mood === m.level;
            return (
              <button
                key={m.level}
                type="button"
                onClick={() => onSetMood(todayKey, m.level)}
                title={m.label}
                aria-label={`Set today's mood to ${m.label}`}
                className={`min-h-[38px] rounded-xl flex flex-col items-center justify-center transition-all cursor-pointer ${
                  active
                    ? 'border-2 border-sky-500 dark:border-sky-400 bg-sky-500/15 neon-cell-glow scale-[1.03]'
                    : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:border-sky-400/50'
                }`}
              >
                <span className="text-base leading-none">{m.emoji}</span>
              </button>
            );
          })}
        </div>

        <input
          type="text"
          value={currentMood?.note ?? ''}
          onChange={(e) => onSetMood(todayKey, currentMood?.mood ?? 4, e.target.value)}
          placeholder="Quick daily reflection..."
          aria-label="Daily mood reflection"
          className="w-full min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-2.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
        />
      </div>

      {/* Card 3: Focus & Motivation */}
      <div className="rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] p-3.5 sm:p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
            Focus & Motivation
          </h3>
          <button
            type="button"
            onClick={() => setPromptIdx((prev) => (prev + 1) % CONSISTENCY_PROMPTS.length)}
            aria-label="Next motivation tip"
            title="Next consistency tip"
            className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-lg text-slate-400 hover:text-sky-500 hover:bg-sky-500/10 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          “{CONSISTENCY_PROMPTS[promptIdx]}”
        </p>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400">
              Personal Motto
            </span>
            {!editingMotto && (
              <button
                type="button"
                onClick={() => {
                  setMottoDraft(motivationNote);
                  setEditingMotto(true);
                }}
                className="text-[11px] font-medium text-slate-400 hover:text-sky-500 cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>

          {editingMotto ? (
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                value={mottoDraft}
                onChange={(e) => setMottoDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveMotto();
                  if (e.key === 'Escape') setEditingMotto(false);
                }}
                className="flex-1 min-w-0 min-h-[32px] rounded-lg border border-sky-500 bg-slate-50 dark:bg-slate-900 px-2 text-xs text-slate-900 dark:text-white focus:outline-none"
              />
              <button
                type="button"
                onClick={saveMotto}
                className="min-h-[32px] rounded-lg bg-sky-600 text-white px-2.5 text-[11px] font-semibold cursor-pointer"
              >
                Save
              </button>
            </div>
          ) : (
            <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
              {motivationNote}
            </p>
          )}
        </div>
      </div>
    </aside>
  );
};
