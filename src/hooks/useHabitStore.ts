import { useCallback, useEffect, useState } from 'react';
import { createStarterData } from '../data/seedData';
import {
  AppSettings,
  CompletionLogs,
  DEFAULT_SETTINGS,
  Habit,
  MoodLevel,
  MoodLogs,
  SELF_STEP_ID,
  SkippedLogs,
} from '../types/habit';
import { getMonthDays } from '../utils/dateUtils';
import { getHabitDayStatus } from '../utils/streakEngine';

const STORAGE_KEY = 'ct_data_v1';

interface PersistedStore {
  version: number;
  habits: Habit[];
  logs: CompletionLogs;
  skipped?: SkippedLogs;
  moodLogs?: MoodLogs;
  motivationNote?: string;
  settings?: AppSettings;
}

function loadInitialStore(): {
  habits: Habit[];
  logs: CompletionLogs;
  skipped: SkippedLogs;
  moodLogs: MoodLogs;
  motivationNote: string;
  settings: AppSettings;
} {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedStore>;
      if (Array.isArray(parsed.habits) && parsed.logs && typeof parsed.logs === 'object') {
        return {
          habits: parsed.habits,
          logs: parsed.logs,
          skipped: parsed.skipped && typeof parsed.skipped === 'object' ? parsed.skipped : {},
          moodLogs: parsed.moodLogs && typeof parsed.moodLogs === 'object' ? parsed.moodLogs : {},
          motivationNote:
            typeof parsed.motivationNote === 'string'
              ? parsed.motivationNote
              : 'Small daily actions compound into unstoppable consistency.',
          settings: {
            ...DEFAULT_SETTINGS,
            ...(parsed.settings ?? {}),
          },
        };
      }
    }
  } catch {
    // Fallback to starter data
  }
  const starter = createStarterData();
  return {
    ...starter,
    settings: DEFAULT_SETTINGS,
  };
}

export function useHabitStore() {
  const [initial] = useState(() => loadInitialStore());
  const [habits, setHabits] = useState<Habit[]>(initial.habits);
  const [logs, setLogs] = useState<CompletionLogs>(initial.logs);
  const [skipped, setSkipped] = useState<SkippedLogs>(initial.skipped);
  const [moodLogs, setMoodLogs] = useState<MoodLogs>(initial.moodLogs);
  const [motivationNote, setMotivationNote] = useState<string>(initial.motivationNote);
  const [settings, setSettings] = useState<AppSettings>(initial.settings);

  useEffect(() => {
    try {
      const payload: PersistedStore = {
        version: 2,
        habits,
        logs,
        skipped,
        moodLogs,
        motivationNote,
        settings,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors cleanly
    }
  }, [habits, logs, skipped, moodLogs, motivationNote, settings]);

  const clearSkipForCell = useCallback((dateKey: string, habitId: string) => {
    setSkipped((prev) => {
      if (!prev[dateKey]?.[habitId]) return prev;
      const dayCopy = { ...prev[dateKey] };
      delete dayCopy[habitId];
      const next = { ...prev };
      if (Object.keys(dayCopy).length === 0) {
        delete next[dateKey];
      } else {
        next[dateKey] = dayCopy;
      }
      return next;
    });
  }, []);

  const toggleSkipDay = useCallback((dateKey: string, habitId: string) => {
    setSkipped((prev) => {
      const currentlySkipped = !!prev[dateKey]?.[habitId];
      const next = { ...prev };
      const dayCopy = { ...(next[dateKey] ?? {}) };

      if (currentlySkipped) {
        delete dayCopy[habitId];
      } else {
        dayCopy[habitId] = true;
      }

      if (Object.keys(dayCopy).length === 0) {
        delete next[dateKey];
      } else {
        next[dateKey] = dayCopy;
      }
      return next;
    });

    // Clear completion log for that day when marking skipped so state is unambiguous
    setLogs((prev) => {
      if (!prev[dateKey]?.[habitId]) return prev;
      const dayRecord = { ...prev[dateKey] };
      delete dayRecord[habitId];
      const nextLogs = { ...prev };
      if (Object.keys(dayRecord).length === 0) {
        delete nextLogs[dateKey];
      } else {
        nextLogs[dateKey] = dayRecord;
      }
      return nextLogs;
    });
  }, []);

  const toggleStepCompletion = useCallback(
    (dateKey: string, habitId: string, stepId: string = SELF_STEP_ID) => {
      clearSkipForCell(dateKey, habitId);
      setLogs((prev) => {
        const dayRecord = prev[dateKey] ? { ...prev[dateKey] } : {};
        const currentSteps = dayRecord[habitId] ? [...dayRecord[habitId]] : [];
        const exists = currentSteps.includes(stepId);

        const nextSteps = exists
          ? currentSteps.filter((id) => id !== stepId)
          : [...currentSteps, stepId];

        if (nextSteps.length === 0) {
          delete dayRecord[habitId];
        } else {
          dayRecord[habitId] = nextSteps;
        }

        const nextLogs = { ...prev };
        if (Object.keys(dayRecord).length === 0) {
          delete nextLogs[dateKey];
        } else {
          nextLogs[dateKey] = dayRecord;
        }
        return nextLogs;
      });
    },
    [clearSkipForCell]
  );

  const toggleAllStepsForDay = useCallback(
    (dateKey: string, habit: Habit) => {
      clearSkipForCell(dateKey, habit.id);
      setLogs((prev) => {
        const dayRecord = prev[dateKey] ? { ...prev[dateKey] } : {};
        const currentSteps = dayRecord[habit.id] ?? [];

        if (habit.steps.length === 0) {
          const isDone = currentSteps.includes(SELF_STEP_ID);
          if (isDone) {
            delete dayRecord[habit.id];
          } else {
            dayRecord[habit.id] = [SELF_STEP_ID];
          }
        } else {
          const allIds = habit.steps.map((s) => s.id);
          const allDone = allIds.every((id) => currentSteps.includes(id));
          if (allDone) {
            delete dayRecord[habit.id];
          } else {
            dayRecord[habit.id] = allIds;
          }
        }

        const nextLogs = { ...prev };
        if (Object.keys(dayRecord).length === 0) {
          delete nextLogs[dateKey];
        } else {
          nextLogs[dateKey] = dayRecord;
        }
        return nextLogs;
      });
    },
    [clearSkipForCell]
  );

  const saveHabit = useCallback((habitData: Omit<Habit, 'id' | 'createdAt'>, existingId?: string) => {
    if (existingId) {
      setHabits((prev) =>
        prev.map((h) => (h.id === existingId ? { ...h, ...habitData } : h))
      );
      return existingId;
    }

    const newId = `hab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const newHabit: Habit = {
      ...habitData,
      id: newId,
      createdAt: new Date().toISOString(),
    };
    setHabits((prev) => [...prev, newHabit]);
    return newId;
  }, []);

  const deleteHabit = useCallback((habitId: string) => {
    setHabits((prev) => prev.filter((h) => h.id !== habitId));
    setLogs((prev) => {
      const next: CompletionLogs = {};
      for (const [dateKey, dayMap] of Object.entries(prev)) {
        const copy = { ...dayMap };
        delete copy[habitId];
        if (Object.keys(copy).length > 0) {
          next[dateKey] = copy;
        }
      }
      return next;
    });
    setSkipped((prev) => {
      const next: SkippedLogs = {};
      for (const [dateKey, dayMap] of Object.entries(prev)) {
        const copy = { ...dayMap };
        delete copy[habitId];
        if (Object.keys(copy).length > 0) {
          next[dateKey] = copy;
        }
      }
      return next;
    });
  }, []);

  const addStepToHabit = useCallback((habitId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const stepId = `step-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    setHabits((prev) =>
      prev.map((h) =>
        h.id === habitId
          ? { ...h, steps: [...h.steps, { id: stepId, title: trimmed }] }
          : h
      )
    );
  }, []);

  const updateStepInHabit = useCallback((habitId: string, stepId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setHabits((prev) =>
      prev.map((h) =>
        h.id === habitId
          ? {
              ...h,
              steps: h.steps.map((s) => (s.id === stepId ? { ...s, title: trimmed } : s)),
            }
          : h
      )
    );
  }, []);

  const removeStepFromHabit = useCallback((habitId: string, stepId: string) => {
    setHabits((prev) =>
      prev.map((h) =>
        h.id === habitId
          ? { ...h, steps: h.steps.filter((s) => s.id !== stepId) }
          : h
      )
    );
  }, []);

  const moveStepInHabit = useCallback((habitId: string, stepIdx: number, dir: -1 | 1) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h;
        const target = stepIdx + dir;
        if (target < 0 || target >= h.steps.length) return h;
        const copy = [...h.steps];
        const [item] = copy.splice(stepIdx, 1);
        copy.splice(target, 0, item);
        return { ...h, steps: copy };
      })
    );
  }, []);

  const setMoodForDate = useCallback((dateKey: string, mood: MoodLevel, note?: string) => {
    setMoodLogs((prev) => ({
      ...prev,
      [dateKey]: {
        mood,
        note: note !== undefined ? note : prev[dateKey]?.note ?? '',
      },
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const exportBackup = useCallback(() => {
    const payload: PersistedStore & { exportedAt: string } = {
      version: 2,
      exportedAt: new Date().toISOString(),
      habits,
      logs,
      skipped,
      moodLogs,
      motivationNote,
      settings,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `consistency-tracker-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [habits, logs, skipped, moodLogs, motivationNote, settings]);

  const exportCSV = useCallback(
    (year: number, monthIndex: number) => {
      const days = getMonthDays(year, monthIndex);
      const header = ['Habit', 'Category', ...days.map((d) => d.key)].join(',');
      const rows = habits.map((h) => {
        const cols = days.map((d) => {
          const st = getHabitDayStatus(h, logs, d.key, skipped);
          if (st.isSkipped) return 'SKIP';
          if (st.isComplete) return `${st.completed}/${st.total}`;
          if (st.isPartial) return `${st.completed}/${st.total}`;
          return '0';
        });
        const safeName = `"${h.name.replace(/"/g, '""')}"`;
        return [safeName, h.category, ...cols].join(',');
      });
      const csv = [header, ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `consistency-${year}-${String(monthIndex + 1).padStart(2, '0')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    },
    [habits, logs, skipped]
  );

  const importBackup = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<PersistedStore>;
      if (!Array.isArray(parsed.habits) || !parsed.logs || typeof parsed.logs !== 'object') {
        return { ok: false, error: 'Invalid backup structure. Expected habits array and logs object.' };
      }
      for (const h of parsed.habits) {
        if (!h.id || !h.name || !Array.isArray(h.steps)) {
          return { ok: false, error: 'One or more habit entries in the backup file are malformed.' };
        }
      }
      setHabits(parsed.habits);
      setLogs(parsed.logs);
      setSkipped(parsed.skipped && typeof parsed.skipped === 'object' ? parsed.skipped : {});
      setMoodLogs(parsed.moodLogs && typeof parsed.moodLogs === 'object' ? parsed.moodLogs : {});
      if (typeof parsed.motivationNote === 'string') {
        setMotivationNote(parsed.motivationNote);
      }
      if (parsed.settings && typeof parsed.settings === 'object') {
        setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
      }
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON file.' };
    }
  }, []);

  const restoreStarterData = useCallback(() => {
    const starter = createStarterData();
    setHabits(starter.habits);
    setLogs(starter.logs);
    setSkipped(starter.skipped);
    setMoodLogs(starter.moodLogs);
    setMotivationNote(starter.motivationNote);
  }, []);

  const clearAllData = useCallback(() => {
    setHabits([]);
    setLogs({});
    setSkipped({});
    setMoodLogs({});
  }, []);

  return {
    habits,
    logs,
    skipped,
    moodLogs,
    motivationNote,
    settings,
    toggleSkipDay,
    toggleStepCompletion,
    toggleAllStepsForDay,
    saveHabit,
    deleteHabit,
    addStepToHabit,
    updateStepInHabit,
    removeStepFromHabit,
    moveStepInHabit,
    setMoodForDate,
    setMotivationNote,
    updateSettings,
    exportBackup,
    exportCSV,
    importBackup,
    restoreStarterData,
    clearAllData,
  };
}
