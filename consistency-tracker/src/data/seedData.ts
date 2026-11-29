import {
  CompletionLogs,
  Habit,
  MoodLogs,
  SELF_STEP_ID,
  SkippedLogs,
} from '../types/habit';
import { toDateKey } from '../utils/dateUtils';

export function createStarterData(): {
  habits: Habit[];
  logs: CompletionLogs;
  skipped: SkippedLogs;
  moodLogs: MoodLogs;
  motivationNote: string;
} {
  const nowIso = new Date().toISOString();

  const habits: Habit[] = [
    {
      id: 'hab-morning-discipline',
      name: 'Morning Discipline',
      category: 'Morning',
      icon: '🌅',
      steps: [
        { id: 'step-awake-early', title: 'Awake Early (06:00)' },
        { id: 'step-study-page', title: 'Study 1 page' },
        { id: 'step-walk-10', title: 'Walk for 10 mins' },
      ],
      createdAt: nowIso,
    },
    {
      id: 'hab-deep-learning',
      name: 'Deep Skill Study',
      category: 'Learning',
      icon: '📖',
      steps: [
        { id: 'step-read-notes', title: 'Review active notes' },
        { id: 'step-practice-25', title: '25m focused practice' },
      ],
      createdAt: nowIso,
    },
    {
      id: 'hab-active-movement',
      name: 'Daily Movement',
      category: 'Fitness',
      icon: '🏋️',
      steps: [
        { id: 'step-mobility', title: '10m mobility warmup' },
        { id: 'step-workout', title: 'Strength or cardio session' },
      ],
      createdAt: nowIso,
    },
    {
      id: 'hab-hydration',
      name: 'Hydration & Clean Fuel',
      category: 'Health',
      icon: '💧',
      steps: [
        { id: 'step-water-morning', title: '500ml morning water' },
        { id: 'step-water-total', title: '2.5L total hydration' },
        { id: 'step-no-late-sugar', title: 'No sugar after 8pm' },
      ],
      createdAt: nowIso,
    },
    {
      id: 'hab-evening-reset',
      name: 'Screen-Free Wind Down',
      category: 'Mindset',
      icon: '🌙',
      steps: [],
      createdAt: nowIso,
    },
  ];

  const logs: CompletionLogs = {};
  const skipped: SkippedLogs = {};
  const moodLogs: MoodLogs = {};
  const today = new Date();
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const deterministicRoll = (dayOffset: number, salt: number) => {
    const val = Math.sin((dayOffset + 1) * 12.9898 + salt * 78.233) * 43758.5453;
    return val - Math.floor(val);
  };

  for (let offset = 45; offset >= 1; offset--) {
    const d = new Date(base);
    d.setDate(base.getDate() - offset);
    const key = toDateKey(d);
    const dayLogs: Record<string, string[]> = {};
    const daySkips: Record<string, boolean> = {};

    const isRecentStreak = offset <= 7;

    habits.forEach((habit, hIdx) => {
      // Seed an intentional rest/skip day for Daily Movement on offset 4 & 11
      if (habit.id === 'hab-active-movement' && (offset === 4 || offset === 11)) {
        daySkips[habit.id] = true;
        return;
      }

      if (habit.steps.length === 0) {
        const threshold = offset <= 5 ? 0.15 : 0.32;
        if (deterministicRoll(offset, hIdx * 11 + 3) > threshold) {
          dayLogs[habit.id] = [SELF_STEP_ID];
        }
      } else {
        const doneSteps: string[] = [];
        habit.steps.forEach((step, sIdx) => {
          const forceStreak = isRecentStreak && (hIdx === 0 || hIdx === 3);
          const threshold = offset <= 10 ? 0.18 : 0.28;
          if (forceStreak || deterministicRoll(offset, hIdx * 17 + sIdx * 5 + 1) > threshold) {
            doneSteps.push(step.id);
          }
        });
        if (doneSteps.length > 0) {
          dayLogs[habit.id] = doneSteps;
        }
      }
    });

    if (Object.keys(dayLogs).length > 0) logs[key] = dayLogs;
    if (Object.keys(daySkips).length > 0) skipped[key] = daySkips;
  }

  const todayKey = toDateKey(base);
  logs[todayKey] = {
    'hab-morning-discipline': ['step-awake-early', 'step-study-page'],
    'hab-hydration': ['step-water-morning'],
  };

  moodLogs[todayKey] = {
    mood: 4,
    note: 'Focused morning momentum.',
  };

  return {
    habits,
    logs,
    skipped,
    moodLogs,
    motivationNote: 'Small daily actions compound into unstoppable consistency.',
  };
}
