export type HabitIconId = string;

export type HabitCategory =
  | 'Morning'
  | 'Learning'
  | 'Fitness'
  | 'Health'
  | 'Focus'
  | 'Mindset';

export interface HabitStep {
  id: string;
  title: string;
}

export interface Habit {
  id: string;
  name: string;
  category: HabitCategory;
  icon: HabitIconId;
  steps: HabitStep[];
  createdAt: string;
}

/**
 * Keyed by dateKey ("YYYY-MM-DD") -> habitId -> array of completed stepIds
 * For habits without sub-steps, uses ["__self__"] as the completion marker.
 */
export type CompletionLogs = Record<string, Record<string, string[]>>;

/**
 * Keyed by dateKey ("YYYY-MM-DD") -> habitId -> true when explicitly skipped via tap-and-hold
 */
export type SkippedLogs = Record<string, Record<string, boolean>>;

export type MoodLevel = 1 | 2 | 3 | 4 | 5;

export interface DailyMoodEntry {
  mood: MoodLevel;
  note?: string;
}

export type MoodLogs = Record<string, DailyMoodEntry>;

export interface AppSettings {
  streakSkipBridge: boolean;
  showTrackerSidebar: boolean;
  weekStartsOn: 'mon' | 'sun';
}

export type AppView = 'tracker' | 'tasks' | 'analytics';

export type ThemeMode = 'dark' | 'light';

export const SELF_STEP_ID = '__self__';

export const HABIT_CATEGORIES: HabitCategory[] = [
  'Morning',
  'Learning',
  'Fitness',
  'Health',
  'Focus',
  'Mindset',
];

export const DEFAULT_SETTINGS: AppSettings = {
  streakSkipBridge: true,
  showTrackerSidebar: true,
  weekStartsOn: 'mon',
};
