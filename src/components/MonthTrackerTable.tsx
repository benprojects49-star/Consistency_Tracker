import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CompletionLogs,
  HABIT_CATEGORIES,
  Habit,
  HabitCategory,
  MoodLevel,
  MoodLogs,
  SELF_STEP_ID,
  SkippedLogs,
} from '../types/habit';
import {
  addMonths,
  formatReadableDate,
  getMonthDays,
  getMonthLabel,
  getTodayKey,
} from '../utils/dateUtils';
import {
  calculateHabitStreaks,
  calculateMonthOverview,
  getHabitDayStatus,
} from '../utils/streakEngine';
import { NeonHabitIcon } from './NeonIcons';
import { TrackerSidebar } from './TrackerSidebar';

interface MonthTrackerTableProps {
  habits: Habit[];
  logs: CompletionLogs;
  skipped: SkippedLogs;
  moodLogs: MoodLogs;
  motivationNote: string;
  year: number;
  monthIndex: number;
  tableScale: TableScaleKey;
  isTilted?: boolean;
  streakSkipBridge: boolean;
  showSidebar: boolean;
  onChangeMonth: (year: number, monthIndex: number) => void;
  onToggleStep: (dateKey: string, habitId: string, stepId?: string) => void;
  onToggleAllStepsForDay: (dateKey: string, habit: Habit) => void;
  onToggleSkipDay: (dateKey: string, habitId: string) => void;
  onSetMood: (dateKey: string, mood: MoodLevel, note?: string) => void;
  onSetMotivationNote: (note: string) => void;
  onOpenTasks: () => void;
}

interface DayInspectorState {
  habitId: string;
  dateKey: string;
}

export type TableScaleKey = '1' | '2' | '3' | '4' | '5' | 'full';

interface ScalePreset {
  key: TableScaleKey;
  label: string;
  colMinW: number;
  cellClass: string;
  checkClass: string;
  partialTextClass: string;
  rowPadClass: string;
  iconBoxClass: string;
  iconTextClass: string;
  titleClass: string;
  metaClass: string;
  headerDayClass: string;
  headerWeekClass: string;
  circleSize: number;
  footerTextClass: string;
  summaryColMinW: number;
}

export const TABLE_SCALE_PRESETS: ScalePreset[] = [
  {
    key: '1',
    label: '1',
    colMinW: 22,
    cellClass: 'w-[18px] h-[18px] rounded-[4px]',
    checkClass: 'w-2.5 h-2.5 stroke-[2.8]',
    partialTextClass: 'text-[7px]',
    rowPadClass: 'px-2 py-1',
    iconBoxClass: 'w-5 h-5 rounded',
    iconTextClass: 'text-xs',
    titleClass: 'text-[11px]',
    metaClass: 'text-[9px]',
    headerDayClass: 'text-[9px]',
    headerWeekClass: 'text-[8px]',
    circleSize: 18,
    footerTextClass: 'text-[8px]',
    summaryColMinW: 66,
  },
  {
    key: '2',
    label: '2',
    colMinW: 26,
    cellClass: 'w-[21px] h-[21px] rounded-[5px]',
    checkClass: 'w-3 h-3 stroke-[2.7]',
    partialTextClass: 'text-[8px]',
    rowPadClass: 'px-2 py-1',
    iconBoxClass: 'w-5 h-5 rounded-md',
    iconTextClass: 'text-xs',
    titleClass: 'text-[11px]',
    metaClass: 'text-[9px]',
    headerDayClass: 'text-[10px]',
    headerWeekClass: 'text-[8px]',
    circleSize: 20,
    footerTextClass: 'text-[8px]',
    summaryColMinW: 72,
  },
  {
    key: '3',
    label: '3',
    colMinW: 30,
    cellClass: 'w-6 h-6 rounded-md',
    checkClass: 'w-3 h-3 stroke-[2.6]',
    partialTextClass: 'text-[8px]',
    rowPadClass: 'px-2.5 py-1.5',
    iconBoxClass: 'w-6 h-6 rounded-md',
    iconTextClass: 'text-sm',
    titleClass: 'text-xs',
    metaClass: 'text-[10px]',
    headerDayClass: 'text-[10px]',
    headerWeekClass: 'text-[9px]',
    circleSize: 22,
    footerTextClass: 'text-[9px]',
    summaryColMinW: 80,
  },
  {
    key: '4',
    label: '4',
    colMinW: 35,
    cellClass: 'w-7 h-7 rounded-md',
    checkClass: 'w-3.5 h-3.5 stroke-[2.6]',
    partialTextClass: 'text-[9px]',
    rowPadClass: 'px-2.5 sm:px-3 py-1.5',
    iconBoxClass: 'w-6 h-6 sm:w-7 sm:h-7 rounded-lg',
    iconTextClass: 'text-sm',
    titleClass: 'text-xs sm:text-[13px]',
    metaClass: 'text-[10px]',
    headerDayClass: 'text-[11px]',
    headerWeekClass: 'text-[9px]',
    circleSize: 24,
    footerTextClass: 'text-[9px]',
    summaryColMinW: 86,
  },
  {
    key: '5',
    label: '5',
    colMinW: 39,
    cellClass: 'w-8 h-8 rounded-lg',
    checkClass: 'w-3.5 h-3.5 stroke-[2.6]',
    partialTextClass: 'text-[9px]',
    rowPadClass: 'px-3 py-2',
    iconBoxClass: 'w-7 h-7 rounded-lg',
    iconTextClass: 'text-base',
    titleClass: 'text-[13px]',
    metaClass: 'text-[10px]',
    headerDayClass: 'text-xs',
    headerWeekClass: 'text-[10px]',
    circleSize: 26,
    footerTextClass: 'text-[9px]',
    summaryColMinW: 92,
  },
  {
    key: 'full',
    label: 'Full',
    colMinW: 44,
    cellClass: 'w-9 h-9 rounded-lg',
    checkClass: 'w-4 h-4 stroke-[2.6]',
    partialTextClass: 'text-[10px]',
    rowPadClass: 'px-3 sm:px-3.5 py-2.5',
    iconBoxClass: 'w-8 h-8 rounded-lg',
    iconTextClass: 'text-base',
    titleClass: 'text-sm',
    metaClass: 'text-[11px]',
    headerDayClass: 'text-xs',
    headerWeekClass: 'text-[10px]',
    circleSize: 28,
    footerTextClass: 'text-[10px]',
    summaryColMinW: 98,
  },
];

const COL_WIDTH_KEY = 'ct_habit_col_width_v1';

export const MonthTrackerTable: React.FC<MonthTrackerTableProps> = ({
  habits,
  logs,
  skipped,
  moodLogs,
  motivationNote,
  year,
  monthIndex,
  tableScale,
  isTilted = false,
  streakSkipBridge,
  showSidebar,
  onChangeMonth,
  onToggleStep,
  onToggleAllStepsForDay,
  onToggleSkipDay,
  onSetMood,
  onSetMotivationNote,
  onOpenTasks,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<HabitCategory | 'All'>('All');
  const [inspector, setInspector] = useState<DayInspectorState | null>(null);

  const [habitColWidth, setHabitColWidth] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(COL_WIDTH_KEY));
      if (!Number.isNaN(saved) && saved >= 104 && saved <= 440) return saved;
    } catch {
      // ignore
    }
    return typeof window !== 'undefined' && window.innerWidth < 640 ? 138 : 220;
  });

  const [isResizingCol, setIsResizingCol] = useState(false);
  const dragStartRef = useRef<{ startX: number; startY: number; startW: number } | null>(null);

  // Tap-and-hold (long press) refs for Skip Day (-)
  const holdTimerRef = useRef<number | null>(null);
  const holdOriginRef = useRef<{ x: number; y: number } | null>(null);
  const longPressFiredRef = useRef(false);

  useEffect(() => {
    try {
      localStorage.setItem(COL_WIDTH_KEY, String(habitColWidth));
    } catch {
      // ignore
    }
  }, [habitColWidth]);

  useEffect(() => {
    if (!isResizingCol) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragStartRef.current) return;
      const delta = isTilted
        ? e.clientY - dragStartRef.current.startY
        : e.clientX - dragStartRef.current.startX;
      const viewportLimit =
        typeof window !== 'undefined'
          ? isTilted
            ? window.innerHeight
            : window.innerWidth
          : 550;
      const maxW = Math.min(440, Math.max(180, viewportLimit - 110));
      const nextW = Math.max(104, Math.min(maxW, Math.round(dragStartRef.current.startW + delta)));
      setHabitColWidth(nextW);
    };

    const handlePointerUp = () => {
      setIsResizingCol(false);
      dragStartRef.current = null;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [isResizingCol, isTilted]);

  const startResizeColumn = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragStartRef.current = { startX: e.clientX, startY: e.clientY, startW: habitColWidth };
    setIsResizingCol(true);
  };

  const clearHoldTimer = () => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdOriginRef.current = null;
  };

  const handleCellPointerDown = (
    e: React.PointerEvent,
    dateKey: string,
    habitId: string
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    clearHoldTimer();
    longPressFiredRef.current = false;
    holdOriginRef.current = { x: e.clientX, y: e.clientY };
    holdTimerRef.current = window.setTimeout(() => {
      longPressFiredRef.current = true;
      onToggleSkipDay(dateKey, habitId);
      holdTimerRef.current = null;
      holdOriginRef.current = null;
    }, 450);
  };

  const handleCellPointerMove = (e: React.PointerEvent) => {
    if (!holdOriginRef.current || holdTimerRef.current === null) return;
    const dx = Math.abs(e.clientX - holdOriginRef.current.x);
    const dy = Math.abs(e.clientY - holdOriginRef.current.y);
    if (dx > 8 || dy > 8) {
      clearHoldTimer();
    }
  };

  const scaleIndex = Math.max(
    0,
    TABLE_SCALE_PRESETS.findIndex((p) => p.key === tableScale)
  );
  const preset = TABLE_SCALE_PRESETS[scaleIndex] ?? TABLE_SCALE_PRESETS[3];

  const monthDays = useMemo(() => getMonthDays(year, monthIndex), [year, monthIndex]);
  const monthLabel = useMemo(() => getMonthLabel(year, monthIndex), [year, monthIndex]);

  const filteredHabits = useMemo(() => {
    return habits.filter((h) => categoryFilter === 'All' || h.category === categoryFilter);
  }, [habits, categoryFilter]);

  const overview = useMemo(
    () => calculateMonthOverview(habits, logs, year, monthIndex, skipped, streakSkipBridge),
    [habits, logs, year, monthIndex, skipped, streakSkipBridge]
  );

  const now = new Date();
  const isCurrentMonth =
    year === now.getFullYear() && monthIndex === now.getMonth();

  const inspectedHabit = useMemo(
    () => (inspector ? habits.find((h) => h.id === inspector.habitId) ?? null : null),
    [inspector, habits]
  );

  const ringRadius = 15;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (overview.overallRate / 100) * ringCirc;

  return (
    <section aria-label="Monthly Consistency Tracker" className="space-y-3">
      {/* Main Responsive Split: On large PC screens (xl:), Table + Stats fill 9 cols and Insights/Mood/Motivation fills 3 cols */}
      <div className={showSidebar ? 'grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start' : 'space-y-3'}>
        <div className={showSidebar ? 'xl:col-span-9 space-y-3 min-w-0' : 'space-y-3 min-w-0'}>
          {/* 4-Column Momentum & Streak Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
            <div className="flex items-center justify-between gap-2 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] px-3 py-2 sm:px-3.5 sm:py-2.5">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                  Monthly Rate
                </p>
                <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                  {overview.overallRate}%
                </p>
              </div>
              <svg className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 -rotate-90" viewBox="0 0 38 38" aria-hidden="true">
                <circle
                  cx="19"
                  cy="19"
                  r={ringRadius}
                  fill="none"
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeWidth="3.5"
                />
                <circle
                  cx="19"
                  cy="19"
                  r={ringRadius}
                  fill="none"
                  className="stroke-sky-500 dark:stroke-sky-400 transition-all duration-300"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                />
              </svg>
            </div>

            <div className="rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] px-3 py-2 sm:px-3.5 sm:py-2.5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Top Live Streak
              </p>
              <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold tracking-tight text-sky-600 dark:text-sky-400 tabular-nums">
                {overview.topCurrentStreak}{' '}
                <span className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400">
                  {overview.topCurrentStreak === 1 ? 'day' : 'days'}
                </span>
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {overview.topCurrentStreak > 0 ? overview.topHabitName : 'Log a full day'}
              </p>
            </div>

            <div className="rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] px-3 py-2 sm:px-3.5 sm:py-2.5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Steps Completed
              </p>
              <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                {overview.totalCheckins}
                <span className="text-xs font-normal text-slate-400 dark:text-slate-500">
                  /{overview.possibleCheckins}
                </span>
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {habits.length} {habits.length === 1 ? 'habit' : 'habits'}
              </p>
            </div>

            <div className="rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] px-3 py-2 sm:px-3.5 sm:py-2.5">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                Perfect Days
              </p>
              <p className="mt-0.5 font-mono text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white tabular-nums">
                {overview.perfectDays}{' '}
                <span className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400">
                  {overview.perfectDays === 1 ? 'day' : 'days'}
                </span>
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {overview.skippedEntries > 0 ? `${overview.skippedEntries} skipped (-)` : '100% cleared'}
              </p>
            </div>
          </div>

          {/* Month Control Card: Centered "< November 2026 >" */}
          <div className="flex flex-col gap-2.5 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] p-2.5 sm:p-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2">
              {/* Left Slot: Today jump when viewing another month */}
              <div className="flex items-center justify-center sm:justify-start order-2 sm:order-1">
                {!isCurrentMonth ? (
                  <button
                    type="button"
                    onClick={() => {
                      const t = new Date();
                      onChangeMonth(t.getFullYear(), t.getMonth());
                    }}
                    className="min-h-[30px] rounded-lg border border-sky-500/35 bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Jump to Current Month
                  </button>
                ) : (
                  <span className="hidden sm:inline text-[11px] text-slate-400 dark:text-slate-500">
                    Tap cell to check off
                  </span>
                )}
              </div>

              {/* Center Slot: Centered "< November 2026 >" */}
              <div className="flex items-center justify-center gap-1.5 order-1 sm:order-2">
                <button
                  type="button"
                  onClick={() => {
                    const prev = addMonths(year, monthIndex, -1);
                    onChangeMonth(prev.year, prev.monthIndex);
                  }}
                  aria-label="Previous month"
                  className="min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-lg sm:rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-sky-400/60 hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>

                <h2 className="min-w-[136px] sm:min-w-[156px] text-center font-display text-sm sm:text-base font-bold tracking-tight text-slate-900 dark:text-white px-1">
                  {monthLabel}
                </h2>

                <button
                  type="button"
                  onClick={() => {
                    const next = addMonths(year, monthIndex, 1);
                    onChangeMonth(next.year, next.monthIndex);
                  }}
                  aria-label="Next month"
                  className="min-h-[32px] min-w-[32px] sm:min-h-[36px] sm:min-w-[36px] flex items-center justify-center rounded-lg sm:rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 hover:border-sky-400/60 hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Right Slot: Hold hint for visual symmetry */}
              <div className="hidden sm:flex items-center justify-end order-3 text-[11px] text-slate-400 dark:text-slate-500">
                Hold cell to skip (-)
              </div>
            </div>

            {/* Category Filter Segmented Bar */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 matrix-scroll">
              {(['All', ...HABIT_CATEGORIES] as const).map((cat) => {
                const active = categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-sky-600 text-white dark:bg-sky-500 dark:text-slate-950 font-semibold neon-cta-glow'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 dark:bg-slate-900/70 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Month Table Matrix */}
          {habits.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl sm:rounded-2xl border border-dashed border-slate-300 dark:border-sky-500/30 bg-white dark:bg-[#0D1526] px-4 py-10 text-center">
              <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/25 flex items-center justify-center mb-3 text-lg">
                🎯
              </div>
              <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                No habits in your tracker yet
              </h3>
              <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                Add your habits and daily tasks in the Tasks List tab, then check them off here across the month.
              </p>
              <button
                type="button"
                onClick={onOpenTasks}
                className="mt-4 inline-flex items-center gap-1.5 min-h-[38px] rounded-xl bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 px-4 py-2 text-xs font-semibold text-white neon-cta-glow transition-colors cursor-pointer"
              >
                Go to Tasks List
              </button>
            </div>
          ) : filteredHabits.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] px-4 py-8 text-center">
              <p className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
                No habits in this category.
              </p>
              <button
                type="button"
                onClick={() => setCategoryFilter('All')}
                className="mt-2.5 min-h-[34px] rounded-lg border border-sky-500/35 px-3 py-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 transition-colors cursor-pointer"
              >
                Show All
              </button>
            </div>
          ) : (
            <div className="rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/25 bg-white dark:bg-[#0D1526] overflow-hidden">
              <div className="overflow-x-auto matrix-scroll">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800/90 bg-slate-50/90 dark:bg-[#091020]">
                      <th
                        scope="col"
                        style={{
                          width: `${habitColWidth}px`,
                          minWidth: `${habitColWidth}px`,
                          maxWidth: `${habitColWidth}px`,
                        }}
                        className="sticky left-0 z-20 relative bg-slate-50 dark:bg-[#091020] px-2.5 sm:px-3.5 py-2 text-[11px] sm:text-xs font-semibold text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800/90 select-none"
                      >
                        <div className="flex items-center justify-between gap-1.5 pr-2">
                          <span className="truncate">Habit</span>
                          <span className="font-mono text-[10px] font-normal text-slate-400 dark:text-slate-500 shrink-0">
                            {filteredHabits.length}
                          </span>
                        </div>

                        {/* Draggable Resize Handle (Mouse & Touch across all screens) */}
                        <div
                          role="separator"
                          aria-orientation="vertical"
                          aria-label="Drag to resize habit column width"
                          onPointerDown={startResizeColumn}
                          title="Drag to resize habit column"
                          className={`absolute top-0 right-0 bottom-0 w-3.5 -mr-1.5 z-30 flex items-center justify-center cursor-col-resize touch-none group/resizer ${
                            isResizingCol ? 'bg-sky-500/20' : ''
                          }`}
                        >
                          <div
                            className={`w-[3px] h-6 rounded-full transition-colors flex items-center justify-center ${
                              isResizingCol
                                ? 'bg-sky-500 dark:bg-sky-400 shadow-[0_0_8px_rgba(14,165,233,0.8)]'
                                : 'bg-slate-300 dark:bg-slate-700 group-hover/resizer:bg-sky-500 dark:group-hover/resizer:bg-sky-400'
                            }`}
                          />
                          <GripVertical className="w-3 h-3 text-sky-500 opacity-0 group-hover/resizer:opacity-100 absolute pointer-events-none" />
                        </div>
                      </th>

                      {monthDays.map((day) => (
                        <th
                          key={day.key}
                          scope="col"
                          style={{ minWidth: `${preset.colMinW}px` }}
                          className={`px-0.5 py-1.5 text-center select-none ${
                            day.isToday
                              ? 'bg-sky-500/12 dark:bg-sky-400/12 border-b-2 border-b-sky-500 dark:border-b-sky-400'
                              : day.isWeekend
                              ? 'bg-slate-100/60 dark:bg-slate-900/40'
                              : ''
                          }`}
                        >
                          <div className="flex flex-col items-center leading-tight">
                            <span
                              className={`font-medium ${preset.headerWeekClass} ${
                                day.isToday
                                  ? 'text-sky-600 dark:text-sky-300 font-semibold'
                                  : 'text-slate-400 dark:text-slate-500'
                              }`}
                            >
                              {day.weekdayNarrow}
                            </span>
                            <span
                              className={`mt-0.5 font-mono tabular-nums ${preset.headerDayClass} ${
                                day.isToday
                                  ? 'font-bold text-sky-600 dark:text-sky-300'
                                  : 'font-medium text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {day.dayNum < 10 ? `0${day.dayNum}` : day.dayNum}
                            </span>
                          </div>
                        </th>
                      ))}

                      <th
                        scope="col"
                        style={{ minWidth: `${preset.summaryColMinW}px` }}
                        className="md:sticky md:right-0 z-20 bg-slate-50 dark:bg-[#091020] px-2 sm:px-3 py-2 text-right text-[11px] font-semibold text-slate-600 dark:text-slate-300 border-l border-slate-200 dark:border-slate-800/90"
                      >
                        Streak
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {filteredHabits.map((habit) => {
                      const hasSteps = habit.steps.length > 0;
                      const stats = calculateHabitStreaks(
                        habit,
                        logs,
                        year,
                        monthIndex,
                        skipped,
                        streakSkipBridge
                      );

                      return (
                        <tr
                          key={habit.id}
                          className="group hover:bg-sky-500/[0.03] dark:hover:bg-sky-400/[0.03] transition-colors"
                        >
                          <th
                            scope="row"
                            style={{
                              width: `${habitColWidth}px`,
                              minWidth: `${habitColWidth}px`,
                              maxWidth: `${habitColWidth}px`,
                            }}
                            className={`sticky left-0 z-10 bg-white dark:bg-[#0D1526] group-hover:bg-slate-50/90 dark:group-hover:bg-[#101A30] ${preset.rowPadClass} border-r border-slate-200 dark:border-slate-800/90 transition-colors`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div
                                className={`${preset.iconBoxClass} border border-sky-500/20 bg-sky-500/10 flex items-center justify-center shrink-0`}
                              >
                                <NeonHabitIcon icon={habit.icon} className={preset.iconTextClass} />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div
                                  className={`font-semibold text-slate-900 dark:text-slate-100 truncate ${preset.titleClass}`}
                                >
                                  {habit.name}
                                </div>
                                <div
                                  className={`flex items-center gap-1 text-slate-500 dark:text-slate-400 truncate ${preset.metaClass}`}
                                >
                                  <span className="truncate">{habit.category}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="shrink-0">
                                    {hasSteps ? `${habit.steps.length} tasks` : 'Daily'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </th>

                          {monthDays.map((day) => {
                            const status = getHabitDayStatus(habit, logs, day.key, skipped);
                            return (
                              <td
                                key={day.key}
                                className={`p-0.5 text-center ${
                                  day.isToday
                                    ? 'bg-sky-500/[0.06] dark:bg-sky-400/[0.06]'
                                    : day.isWeekend
                                    ? 'bg-slate-50/70 dark:bg-slate-900/25'
                                    : ''
                                }`}
                              >
                                <button
                                  type="button"
                                  onPointerDown={(e) => handleCellPointerDown(e, day.key, habit.id)}
                                  onPointerMove={handleCellPointerMove}
                                  onPointerUp={clearHoldTimer}
                                  onPointerCancel={clearHoldTimer}
                                  onContextMenu={(e) => {
                                    e.preventDefault();
                                    clearHoldTimer();
                                    onToggleSkipDay(day.key, habit.id);
                                  }}
                                  onClick={() => {
                                    if (longPressFiredRef.current) {
                                      longPressFiredRef.current = false;
                                      return;
                                    }
                                    if (hasSteps) {
                                      setInspector({ habitId: habit.id, dateKey: day.key });
                                    } else {
                                      onToggleStep(day.key, habit.id, SELF_STEP_ID);
                                    }
                                  }}
                                  title={`${habit.name} · ${formatReadableDate(day.key)} (${
                                    status.isSkipped
                                      ? 'Skipped'
                                      : `${status.completed}/${status.total}`
                                  }) · Hold or right-click to skip`}
                                  aria-label={`${habit.name} on ${day.key}: ${
                                    status.isSkipped
                                      ? 'Skipped'
                                      : `${status.completed} of ${status.total} completed`
                                  }`}
                                  className={`mx-auto ${preset.cellClass} flex items-center justify-center select-none transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                                    status.isSkipped
                                      ? 'border border-amber-500/80 dark:border-amber-400/80 bg-amber-500/15 dark:bg-amber-400/15 text-amber-600 dark:text-amber-300 shadow-[0_0_8px_rgba(245,158,11,0.28)]'
                                      : status.isComplete
                                      ? 'bg-sky-500 dark:bg-sky-400 text-white dark:text-slate-950 neon-cell-glow hover:bg-sky-400 dark:hover:bg-sky-300'
                                      : status.isPartial
                                      ? 'border border-sky-500/70 dark:border-sky-400/70 bg-sky-500/15 dark:bg-sky-400/15 text-sky-700 dark:text-sky-300 hover:bg-sky-500/25'
                                      : day.isFuture
                                      ? 'border border-dashed border-slate-200/80 dark:border-slate-800/80 bg-transparent text-slate-300 dark:text-slate-700 hover:border-sky-400/40'
                                      : 'border border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/70 hover:border-sky-400/60 dark:hover:border-sky-400/60'
                                  }`}
                                >
                                  {status.isSkipped ? (
                                    <span className="font-mono text-sm font-extrabold leading-none">
                                      -
                                    </span>
                                  ) : status.isComplete ? (
                                    <Check className={preset.checkClass} />
                                  ) : status.isPartial ? (
                                    <span
                                      className={`font-mono font-bold tabular-nums leading-none ${preset.partialTextClass}`}
                                    >
                                      {status.completed}/{status.total}
                                    </span>
                                  ) : null}
                                </button>
                              </td>
                            );
                          })}

                          <td className="md:sticky md:right-0 z-10 bg-white dark:bg-[#0D1526] group-hover:bg-slate-50/90 dark:group-hover:bg-[#101A30] px-2 sm:px-3 py-1.5 text-right border-l border-slate-200 dark:border-slate-800/90 transition-colors">
                            <div className="flex flex-col items-end leading-tight">
                              <span className="font-mono text-[11px] sm:text-xs font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                                {stats.currentStreak}d
                              </span>
                              <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                                {stats.monthRate}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>

                  {/* Daily Score Footer Row with Small Circled Progress Rings */}
                  <tfoot>
                    <tr className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#091020]">
                      <th
                        scope="row"
                        style={{
                          width: `${habitColWidth}px`,
                          minWidth: `${habitColWidth}px`,
                          maxWidth: `${habitColWidth}px`,
                        }}
                        className="sticky left-0 z-20 bg-slate-50 dark:bg-[#091020] px-2.5 sm:px-3.5 py-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 border-r border-slate-200 dark:border-slate-800/90 truncate"
                      >
                        Daily Score
                      </th>
                      {overview.dailySeries.map((pt) => {
                        const r = 8;
                        const c = 2 * Math.PI * r;
                        const val = pt.isFuture ? 0 : pt.rate;
                        const dashOffset = c - (val / 100) * c;

                        return (
                          <td
                            key={pt.key}
                            className={`px-0.5 py-2 text-center align-middle ${
                              pt.isToday ? 'bg-sky-500/[0.08] dark:bg-sky-400/[0.08]' : ''
                            }`}
                            title={`${formatReadableDate(pt.key)}: ${pt.rate}% (${pt.completedSteps}/${pt.totalSteps})`}
                          >
                            <div className="mx-auto flex flex-col items-center justify-center gap-0.5">
                              <svg
                                width={preset.circleSize}
                                height={preset.circleSize}
                                viewBox="0 0 22 22"
                                className="-rotate-90"
                                aria-hidden="true"
                              >
                                <circle
                                  cx="11"
                                  cy="11"
                                  r={r}
                                  fill="none"
                                  className="stroke-slate-200 dark:stroke-slate-800"
                                  strokeWidth="2.6"
                                />
                                {!pt.isFuture && val > 0 && (
                                  <circle
                                    cx="11"
                                    cy="11"
                                    r={r}
                                    fill="none"
                                    className={
                                      val === 100
                                        ? 'stroke-sky-500 dark:stroke-sky-300'
                                        : 'stroke-sky-500/80 dark:stroke-sky-400/80'
                                    }
                                    strokeWidth="2.6"
                                    strokeLinecap="round"
                                    strokeDasharray={c}
                                    strokeDashoffset={dashOffset}
                                  />
                                )}
                              </svg>
                              <span
                                className={`font-mono text-slate-500 dark:text-slate-400 tabular-nums leading-none ${preset.footerTextClass}`}
                              >
                                {pt.isFuture ? '·' : `${pt.rate}`}
                              </span>
                            </div>
                          </td>
                        );
                      })}
                      <td className="md:sticky md:right-0 z-20 bg-slate-50 dark:bg-[#091020] px-2 sm:px-3 py-2 text-right border-l border-slate-200 dark:border-slate-800/90">
                        <span className="font-mono text-[11px] font-bold text-slate-900 dark:text-white tabular-nums">
                          {overview.overallRate}%
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* Legend Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-sky-500 dark:bg-sky-400 inline-flex items-center justify-center text-white dark:text-slate-950">
                  <Check className="w-2.5 h-2.5 stroke-[2.8]" />
                </span>
                <span>Complete</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded border border-sky-500/70 bg-sky-500/15 inline-flex items-center justify-center font-mono text-[7px] font-bold text-sky-600 dark:text-sky-300">
                  1/2
                </span>
                <span>Partial</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded border border-amber-500/80 bg-amber-500/15 inline-flex items-center justify-center font-mono text-[10px] font-bold text-amber-600 dark:text-amber-300">
                  -
                </span>
                <span>Skipped (Hold cell)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 inline-block" />
                <span>Pending</span>
              </span>
            </div>
            <span>Drag column edge to resize</span>
          </div>
        </div>

        {/* Right Side Analytics, Mood & Motivation Panel (fills large PC screens cleanly) */}
        {showSidebar && (
          <div className="xl:col-span-3">
            <TrackerSidebar
              habits={habits}
              logs={logs}
              skipped={skipped}
              moodLogs={moodLogs}
              motivationNote={motivationNote}
              year={year}
              monthIndex={monthIndex}
              streakSkipBridge={streakSkipBridge}
              onSetMood={onSetMood}
              onSetMotivationNote={onSetMotivationNote}
            />
          </div>
        )}
      </div>

      {/* Multi-Step Day Inspector Modal / Bottom Sheet */}
      {inspector && inspectedHabit && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-sm p-0 sm:p-4"
          onClick={() => setInspector(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="day-inspector-title"
            className="w-full sm:max-w-md max-h-[90%] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/30 bg-white dark:bg-[#0D1526] p-4 sm:p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl border border-sky-500/25 bg-sky-500/10 flex items-center justify-center shrink-0">
                  <NeonHabitIcon icon={inspectedHabit.icon} className="text-lg" />
                </div>
                <div className="min-w-0">
                  <h3
                    id="day-inspector-title"
                    className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate"
                  >
                    {inspectedHabit.name}
                  </h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                    {formatReadableDate(inspector.dateKey)}
                    {inspector.dateKey === getTodayKey() ? ' · Today' : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspector(null)}
                aria-label="Close day checklist"
                className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3.5 space-y-1.5">
              {inspectedHabit.steps.map((step) => {
                const done =
                  logs[inspector.dateKey]?.[inspectedHabit.id]?.includes(step.id) ?? false;
                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => onToggleStep(inspector.dateKey, inspectedHabit.id, step.id)}
                    className={`w-full min-h-[42px] flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                      done
                        ? 'border-sky-500/60 bg-sky-500/10 text-slate-900 dark:text-white'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:border-sky-400/50'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-all ${
                        done
                          ? 'bg-sky-500 dark:bg-sky-400 text-white dark:text-slate-950 neon-cell-glow'
                          : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950'
                      }`}
                    >
                      {done && <Check className="w-3.5 h-3.5 stroke-[2.8]" />}
                    </span>
                    <span className={`text-xs sm:text-sm font-medium ${done ? 'line-through opacity-75' : ''}`}>
                      {step.title}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onToggleAllStepsForDay(inspector.dateKey, inspectedHabit)}
                className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white neon-cta-glow transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {getHabitDayStatus(inspectedHabit, logs, inspector.dateKey, skipped).isComplete
                    ? 'Clear All'
                    : 'Complete All'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleSkipDay(inspector.dateKey, inspectedHabit.id);
                  setInspector(null);
                }}
                className="min-h-[40px] rounded-xl border border-amber-500/60 bg-amber-500/10 px-3.5 py-2 text-xs sm:text-sm font-semibold text-amber-600 dark:text-amber-300 hover:bg-amber-500/20 transition-colors cursor-pointer"
              >
                {skipped[inspector.dateKey]?.[inspectedHabit.id] ? 'Unskip' : 'Skip (-)'}
              </button>
              <button
                type="button"
                onClick={() => setInspector(null)}
                className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
