import { CompletionLogs, Habit, SELF_STEP_ID, SkippedLogs } from '../types/habit';
import { getLastNDaysKeys, getMonthDays, parseDateKey, toDateKey } from './dateUtils';

export interface DayHabitStatus {
  completed: number;
  total: number;
  ratio: number;
  isComplete: boolean;
  isPartial: boolean;
  isSkipped: boolean;
  completedIds: string[];
}

export interface HabitStreakStats {
  currentStreak: number;
  bestStreak: number;
  monthFullDays: number;
  monthSkippedDays: number;
  monthElapsedDays: number;
  monthRate: number;
}

export interface DailyPoint {
  dayNum: number;
  key: string;
  rate: number;
  completedSteps: number;
  totalSteps: number;
  skippedCount: number;
  isFuture: boolean;
  isToday: boolean;
}

export interface MonthOverviewStats {
  overallRate: number;
  totalCheckins: number;
  possibleCheckins: number;
  topCurrentStreak: number;
  topHabitName: string;
  perfectDays: number;
  skippedEntries: number;
  dailySeries: DailyPoint[];
}

export function getHabitDayStatus(
  habit: Habit,
  logs: CompletionLogs,
  dateKey: string,
  skipped: SkippedLogs = {}
): DayHabitStatus {
  const isSkipped = !!skipped[dateKey]?.[habit.id];
  if (isSkipped) {
    return {
      completed: 0,
      total: habit.steps.length > 0 ? habit.steps.length : 1,
      ratio: 0,
      isComplete: false,
      isPartial: false,
      isSkipped: true,
      completedIds: [],
    };
  }

  const dayEntry = logs[dateKey]?.[habit.id] ?? [];
  if (habit.steps.length === 0) {
    const done = dayEntry.includes(SELF_STEP_ID);
    return {
      completed: done ? 1 : 0,
      total: 1,
      ratio: done ? 1 : 0,
      isComplete: done,
      isPartial: false,
      isSkipped: false,
      completedIds: done ? [SELF_STEP_ID] : [],
    };
  }

  const validStepIds = new Set(habit.steps.map((s) => s.id));
  const completedIds = dayEntry.filter((id) => validStepIds.has(id));
  const completed = completedIds.length;
  const total = habit.steps.length;
  const ratio = total > 0 ? completed / total : 0;

  return {
    completed,
    total,
    ratio,
    isComplete: total > 0 && completed === total,
    isPartial: completed > 0 && completed < total,
    isSkipped: false,
    completedIds,
  };
}

export function calculateHabitStreaks(
  habit: Habit,
  logs: CompletionLogs,
  year: number,
  monthIndex: number,
  skipped: SkippedLogs = {},
  streakSkipBridge: boolean = true
): HabitStreakStats {
  const today = new Date();
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayKey = toDateKey(todayMid);

  // Current streak: start from today if completed or skipped-today, otherwise start checking from yesterday
  let currentStreak = 0;
  const todayStatus = getHabitDayStatus(habit, logs, todayKey, skipped);
  const cursor = new Date(todayMid);
  if (!todayStatus.isComplete && !(streakSkipBridge && todayStatus.isSkipped)) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (let i = 0; i < 730; i++) {
    const key = toDateKey(cursor);
    const st = getHabitDayStatus(habit, logs, key, skipped);
    if (st.isComplete) {
      currentStreak++;
      cursor.setDate(cursor.getDate() - 1);
    } else if (streakSkipBridge && st.isSkipped) {
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  // Best streak across all logged/skipped dates
  const allDateKeys = Array.from(
    new Set([...Object.keys(logs), ...Object.keys(skipped)])
  ).sort();
  let bestStreak = currentStreak;
  if (allDateKeys.length > 0) {
    const start = parseDateKey(allDateKeys[0]);
    const end = todayMid;
    let running = 0;
    const scan = new Date(start);
    while (scan.getTime() <= end.getTime()) {
      const k = toDateKey(scan);
      const st = getHabitDayStatus(habit, logs, k, skipped);
      if (st.isComplete) {
        running++;
        if (running > bestStreak) bestStreak = running;
      } else if (streakSkipBridge && st.isSkipped) {
        // Skipped days bridge the streak without resetting
      } else {
        running = 0;
      }
      scan.setDate(scan.getDate() + 1);
    }
  }

  // Month stats (skipped days are excluded from denominator so rest/skip days don't penalize rate)
  const monthDays = getMonthDays(year, monthIndex);
  const elapsedDays = monthDays.filter((d) => !d.isFuture);
  const targetDays = elapsedDays.length > 0 ? elapsedDays : monthDays;

  let monthFullDays = 0;
  let monthSkippedDays = 0;
  let ratioSum = 0;
  let activeCount = 0;

  for (const d of targetDays) {
    const st = getHabitDayStatus(habit, logs, d.key, skipped);
    if (st.isSkipped) {
      monthSkippedDays++;
      continue;
    }
    activeCount++;
    if (st.isComplete) monthFullDays++;
    ratioSum += st.ratio;
  }

  const monthRate = activeCount > 0 ? Math.round((ratioSum / activeCount) * 100) : 0;

  return {
    currentStreak,
    bestStreak,
    monthFullDays,
    monthSkippedDays,
    monthElapsedDays: targetDays.length,
    monthRate,
  };
}

export function calculateDailySummary(
  habits: Habit[],
  logs: CompletionLogs,
  dateKey: string,
  skipped: SkippedLogs = {}
): {
  completedSteps: number;
  totalSteps: number;
  fullHabits: number;
  totalHabits: number;
  skippedCount: number;
  rate: number;
} {
  let completedSteps = 0;
  let totalSteps = 0;
  let fullHabits = 0;
  let skippedCount = 0;

  for (const h of habits) {
    const st = getHabitDayStatus(h, logs, dateKey, skipped);
    if (st.isSkipped) {
      skippedCount++;
      continue;
    }
    completedSteps += st.completed;
    totalSteps += st.total;
    if (st.isComplete) fullHabits++;
  }

  const activeHabits = habits.length - skippedCount;
  const rate =
    totalSteps > 0
      ? Math.round((completedSteps / totalSteps) * 100)
      : activeHabits === 0 && skippedCount > 0
      ? 100
      : 0;

  return {
    completedSteps,
    totalSteps,
    fullHabits,
    totalHabits: habits.length,
    skippedCount,
    rate,
  };
}

export function calculateMonthOverview(
  habits: Habit[],
  logs: CompletionLogs,
  year: number,
  monthIndex: number,
  skipped: SkippedLogs = {},
  streakSkipBridge: boolean = true
): MonthOverviewStats {
  const monthDays = getMonthDays(year, monthIndex);
  let totalCheckins = 0;
  let possibleCheckins = 0;
  let perfectDays = 0;
  let skippedEntries = 0;

  const dailySeries: DailyPoint[] = monthDays.map((d) => {
    const summary = calculateDailySummary(habits, logs, d.key, skipped);
    if (!d.isFuture) {
      totalCheckins += summary.completedSteps;
      possibleCheckins += summary.totalSteps;
      skippedEntries += summary.skippedCount;
      if (habits.length > 0 && summary.totalSteps > 0 && summary.rate === 100) {
        perfectDays++;
      }
    }
    return {
      dayNum: d.dayNum,
      key: d.key,
      rate: summary.rate,
      completedSteps: summary.completedSteps,
      totalSteps: summary.totalSteps,
      skippedCount: summary.skippedCount,
      isFuture: d.isFuture,
      isToday: d.isToday,
    };
  });

  const overallRate =
    possibleCheckins > 0 ? Math.round((totalCheckins / possibleCheckins) * 100) : 0;

  let topCurrentStreak = 0;
  let topHabitName = '—';
  for (const h of habits) {
    const st = calculateHabitStreaks(h, logs, year, monthIndex, skipped, streakSkipBridge);
    if (st.currentStreak > topCurrentStreak) {
      topCurrentStreak = st.currentStreak;
      topHabitName = h.name;
    }
  }

  return {
    overallRate,
    totalCheckins,
    possibleCheckins,
    topCurrentStreak,
    topHabitName,
    perfectDays,
    skippedEntries,
    dailySeries,
  };
}

export function calculateWeekdayBreakdown(
  habits: Habit[],
  logs: CompletionLogs,
  year: number,
  monthIndex: number,
  skipped: SkippedLogs = {},
  weekStartsOn: 'mon' | 'sun' = 'mon'
): Array<{ label: string; rate: number; daysCount: number }> {
  const labels =
    weekStartsOn === 'sun'
      ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const buckets = Array.from({ length: 7 }, () => ({ sum: 0, count: 0 }));
  const monthDays = getMonthDays(year, monthIndex).filter((d) => !d.isFuture);

  for (const d of monthDays) {
    const summary = calculateDailySummary(habits, logs, d.key, skipped);
    const jsDow = d.date.getDay(); // 0=Sun..6=Sat
    const idx = weekStartsOn === 'sun' ? jsDow : jsDow === 0 ? 6 : jsDow - 1;
    buckets[idx].sum += summary.rate;
    buckets[idx].count += 1;
  }

  return labels.map((label, idx) => ({
    label,
    rate: buckets[idx].count > 0 ? Math.round(buckets[idx].sum / buckets[idx].count) : 0,
    daysCount: buckets[idx].count,
  }));
}

export function calculateHeatmapGrid(
  habits: Habit[],
  logs: CompletionLogs,
  weeks: number = 16,
  skipped: SkippedLogs = {}
): Array<{ key: string; rate: number; completedSteps: number; totalSteps: number; isFuture: boolean }> {
  const today = new Date();
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const dow = todayMid.getDay();
  const daysToEndOfWeek = 6 - dow;
  const endDate = new Date(todayMid);
  endDate.setDate(todayMid.getDate() + daysToEndOfWeek);

  const totalDays = weeks * 7;
  const keys = getLastNDaysKeys(totalDays, endDate);
  const todayKey = toDateKey(todayMid);

  return keys.map((key) => {
    const isFuture = key > todayKey;
    if (isFuture) {
      return { key, rate: 0, completedSteps: 0, totalSteps: 0, isFuture: true };
    }
    const summary = calculateDailySummary(habits, logs, key, skipped);
    return {
      key,
      rate: summary.rate,
      completedSteps: summary.completedSteps,
      totalSteps: summary.totalSteps,
      isFuture: false,
    };
  });
}

export interface YearMonthPoint {
  monthIndex: number;
  label: string;
  rate: number;
  completedSteps: number;
  possibleSteps: number;
  perfectDays: number;
  isFutureMonth: boolean;
  isCurrentMonth: boolean;
}

const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function calculateYearOverview(
  habits: Habit[],
  logs: CompletionLogs,
  year: number,
  skipped: SkippedLogs = {},
  streakSkipBridge: boolean = true
): YearMonthPoint[] {
  const now = new Date();
  const curYear = now.getFullYear();
  const curMonth = now.getMonth();

  return SHORT_MONTHS.map((label, mIdx) => {
    const isFutureMonth = year > curYear || (year === curYear && mIdx > curMonth);
    const isCurrentMonth = year === curYear && mIdx === curMonth;

    if (isFutureMonth) {
      return {
        monthIndex: mIdx,
        label,
        rate: 0,
        completedSteps: 0,
        possibleSteps: 0,
        perfectDays: 0,
        isFutureMonth: true,
        isCurrentMonth: false,
      };
    }

    const overview = calculateMonthOverview(habits, logs, year, mIdx, skipped, streakSkipBridge);
    return {
      monthIndex: mIdx,
      label,
      rate: overview.overallRate,
      completedSteps: overview.totalCheckins,
      possibleSteps: overview.possibleCheckins,
      perfectDays: overview.perfectDays,
      isFutureMonth: false,
      isCurrentMonth,
    };
  });
}
