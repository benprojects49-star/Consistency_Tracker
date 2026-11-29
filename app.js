// Consistency Tracker — Pure Static HTML/JS/CSS Offline-First Application

const STORAGE_KEY = 'ct_data_v1';
const COL_WIDTH_KEY = 'ct_habit_col_width_v1';
const TABLE_SCALE_KEY = 'ct_table_scale_v1';
const SELF_STEP_ID = '__self__';

const HABIT_CATEGORIES = [
  'Morning',
  'Learning',
  'Fitness',
  'Health',
  'Focus',
  'Mindset',
];

const DEFAULT_SETTINGS = {
  streakSkipBridge: true,
  showTrackerSidebar: true,
  weekStartsOn: 'mon',
};

const HABIT_ICON_OPTIONS = [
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

const LEGACY_ICON_TO_EMOJI = {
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

const TABLE_SCALE_PRESETS = [
  { key: '1', label: '1', colMinW: 22, circleSize: 18, summaryColMinW: 66 },
  { key: '2', label: '2', colMinW: 26, circleSize: 20, summaryColMinW: 72 },
  { key: '3', label: '3', colMinW: 30, circleSize: 22, summaryColMinW: 80 },
  { key: '4', label: '4', colMinW: 35, circleSize: 24, summaryColMinW: 86 },
  { key: '5', label: '5', colMinW: 39, circleSize: 26, summaryColMinW: 92 },
  { key: 'full', label: 'Full', colMinW: 44, circleSize: 28, summaryColMinW: 98 },
];

const MOOD_OPTIONS = [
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

const STEP_SUGGESTIONS = [
  'Awake Early (06:00)',
  'Study 1 page',
  'Walk for 10 mins',
  'Drink 500ml water',
  '15m deep focus',
];

const NAV_ITEMS = [
  {
    id: 'tracker',
    label: 'Tracker',
    title: 'Monthly Habit Matrix',
    subtitle: 'Tap to check off steps across the month. Tap and hold any cell to mark skipped (-).',
  },
  {
    id: 'tasks',
    label: 'Tasks List',
    title: 'Tasks List',
    subtitle: 'Add, rename, reorder, and organize habits and their nested daily tasks.',
  },
  {
    id: 'analytics',
    label: 'Analytics',
    title: 'Streak & Consistency Charts',
    subtitle: 'Yearly trends, monthly curves, habit streaks, weekday rhythm, and 16-week density.',
  },
];

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAY_NARROW = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const SHORT_MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

// ---------- Helpers ----------

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveHabitEmoji(icon) {
  if (!icon) return '✅';
  return LEGACY_ICON_TO_EMOJI[icon] || icon;
}

function pad2(n) {
  return n < 10 ? `0${n}` : String(n);
}

function toDateKey(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

function parseDateKey(key) {
  const parts = String(key).split('-').map(Number);
  return new Date(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1);
}

function getTodayKey() {
  return toDateKey(new Date());
}

function getMonthLabel(year, monthIndex) {
  return `${MONTH_NAMES[monthIndex]} ${year}`;
}

function addMonths(year, monthIndex, delta) {
  const d = new Date(year, monthIndex + delta, 1);
  return { year: d.getFullYear(), monthIndex: d.getMonth() };
}

function getMonthDays(year, monthIndex) {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const today = new Date();
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  const todayKey = toDateKey(today);

  const result = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const date = new Date(year, monthIndex, day);
    const dow = date.getDay();
    const key = toDateKey(date);
    result.push({
      date,
      key,
      dayNum: day,
      weekdayShort: WEEKDAY_SHORT[dow],
      weekdayNarrow: WEEKDAY_NARROW[dow],
      isWeekend: dow === 0 || dow === 6,
      isToday: key === todayKey,
      isFuture: date.getTime() > todayMidnight,
    });
  }
  return result;
}

function getLastNDaysKeys(count, endDate = new Date()) {
  const keys = [];
  const base = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    keys.push(toDateKey(d));
  }
  return keys;
}

function formatReadableDate(dateKey) {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

// ---------- Streak & Overview Engine ----------

function getHabitDayStatus(habit, logs, dateKey, skipped = {}) {
  const steps = Array.isArray(habit && habit.steps) ? habit.steps : [];
  const isSkipped = !!(skipped && skipped[dateKey] && skipped[dateKey][habit.id]);
  if (isSkipped) {
    return {
      completed: 0,
      total: steps.length > 0 ? steps.length : 1,
      ratio: 0,
      isComplete: false,
      isPartial: false,
      isSkipped: true,
      completedIds: [],
    };
  }

  const rawEntry = logs && logs[dateKey] ? logs[dateKey][habit.id] : null;
  const dayEntry = Array.isArray(rawEntry) ? rawEntry : [];
  if (steps.length === 0) {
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

  const validStepIds = new Set(steps.map((s) => s.id));
  const completedIds = dayEntry.filter((id) => validStepIds.has(id));
  const completed = completedIds.length;
  const total = steps.length;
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

function calculateHabitStreaks(
  habit,
  logs,
  year,
  monthIndex,
  skipped = {},
  streakSkipBridge = true
) {
  const today = new Date();
  const todayMid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const todayKey = toDateKey(todayMid);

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
        // Bridge skipped day
      } else {
        running = 0;
      }
      scan.setDate(scan.getDate() + 1);
    }
  }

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

function calculateDailySummary(habits, logs, dateKey, skipped = {}) {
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

function calculateMonthOverview(
  habits,
  logs,
  year,
  monthIndex,
  skipped = {},
  streakSkipBridge = true
) {
  const monthDays = getMonthDays(year, monthIndex);
  let totalCheckins = 0;
  let possibleCheckins = 0;
  let perfectDays = 0;
  let skippedEntries = 0;

  const dailySeries = monthDays.map((d) => {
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

function calculateWeekdayBreakdown(
  habits,
  logs,
  year,
  monthIndex,
  skipped = {},
  weekStartsOn = 'mon'
) {
  const labels =
    weekStartsOn === 'sun'
      ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const buckets = Array.from({ length: 7 }, () => ({ sum: 0, count: 0 }));
  const monthDays = getMonthDays(year, monthIndex).filter((d) => !d.isFuture);

  for (const d of monthDays) {
    const summary = calculateDailySummary(habits, logs, d.key, skipped);
    const jsDow = d.date.getDay();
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

function calculateHeatmapGrid(habits, logs, weeks = 16, skipped = {}) {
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

function calculateYearOverview(
  habits,
  logs,
  year,
  skipped = {},
  streakSkipBridge = true
) {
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

// ---------- Starter Seed Data ----------

function createStarterData() {
  const nowIso = new Date().toISOString();

  const habits = [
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

  const logs = {};
  const skipped = {};
  const moodLogs = {};
  const today = new Date();
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const deterministicRoll = (dayOffset, salt) => {
    const val = Math.sin((dayOffset + 1) * 12.9898 + salt * 78.233) * 43758.5453;
    return val - Math.floor(val);
  };

  for (let offset = 45; offset >= 1; offset--) {
    const d = new Date(base);
    d.setDate(base.getDate() - offset);
    const key = toDateKey(d);
    const dayLogs = {};
    const daySkips = {};

    const isRecentStreak = offset <= 7;

    habits.forEach((habit, hIdx) => {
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
        const doneSteps = [];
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

// ---------- Persistence ----------

function sanitizeHabitsList(rawHabits) {
  return rawHabits
    .filter((h) => h && typeof h === 'object' && h.id && h.name)
    .map((h) => ({
      id: String(h.id),
      name: String(h.name),
      category: HABIT_CATEGORIES.includes(h.category) ? h.category : 'Morning',
      icon: resolveHabitEmoji(typeof h.icon === 'string' ? h.icon : '✅'),
      steps: Array.isArray(h.steps)
        ? h.steps
            .filter((s) => s && typeof s === 'object' && s.id && s.title)
            .map((s) => ({ id: String(s.id), title: String(s.title) }))
        : [],
      createdAt: typeof h.createdAt === 'string' ? h.createdAt : new Date().toISOString(),
    }));
}

function loadInitialStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed.habits) && parsed.logs && typeof parsed.logs === 'object') {
        return {
          habits: sanitizeHabitsList(parsed.habits),
          logs: parsed.logs,
          skipped: parsed.skipped && typeof parsed.skipped === 'object' ? parsed.skipped : {},
          moodLogs: parsed.moodLogs && typeof parsed.moodLogs === 'object' ? parsed.moodLogs : {},
          motivationNote:
            typeof parsed.motivationNote === 'string'
              ? parsed.motivationNote
              : 'Small daily actions compound into unstoppable consistency.',
          settings: {
            ...DEFAULT_SETTINGS,
            ...(parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {}),
          },
        };
      }
    }
  } catch {
    // Fallback cleanly to starter data
  }
  const starter = createStarterData();
  return {
    ...starter,
    settings: { ...DEFAULT_SETTINGS },
  };
}

function loadTableScale() {
  try {
    const saved = localStorage.getItem(TABLE_SCALE_KEY);
    if (saved && TABLE_SCALE_PRESETS.some((p) => p.key === saved)) return saved;
  } catch {
    // ignore
  }
  return window.innerWidth < 640 ? '3' : '4';
}

function loadHabitColWidth() {
  try {
    const saved = Number(localStorage.getItem(COL_WIDTH_KEY));
    if (!Number.isNaN(saved) && saved >= 104 && saved <= 440) return saved;
  } catch {
    // ignore
  }
  return window.innerWidth < 640 ? 138 : 220;
}

// ---------- Application State ----------

const initialData = loadInitialStore();

const state = {
  habits: initialData.habits,
  logs: initialData.logs,
  skipped: initialData.skipped,
  moodLogs: initialData.moodLogs,
  motivationNote: initialData.motivationNote,
  settings: initialData.settings,

  activeView: 'tracker',
  viewYear: new Date().getFullYear(),
  viewMonth: new Date().getMonth(),
  tableScale: loadTableScale(),
  habitColWidth: loadHabitColWidth(),
  isTilted: false,
  categoryFilter: 'All',

  // Sidebar local UI
  promptIdx: 0,
  editingMotto: false,
  mottoDraft: initialData.motivationNote,

  // Tasks List local UI
  draftSteps: {},
  editingStep: null, // { habitId, stepId, title }
  confirmDeleteHabitId: null,

  // Analytics local UI
  yearChartType: 'bar', // 'bar' | 'curve'
  monthChartType: 'curve', // 'curve' | 'bar' | 'step'
  openTypeMenu: null, // 'year' | 'month' | null
  hoveredYearMonthIdx: null,
  hoveredDayIdx: null,
  hoveredHeatIdx: null,

  // Modals
  inspector: null, // { habitId, dateKey }
  habitModal: null, // { editingHabitId, name, category, icon, steps, newStepTitle, confirmDelete, error }
  settingsOpen: false,
  settingsFeedback: null, // { type: 'ok' | 'err', msg }
  settingsConfirmClear: false,
  showIOSGuide: false,

  // PWA & Connectivity
  deferredInstallPrompt: null,
  isInstalled:
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true,
  isIOS: /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase()),
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
};

function persistStore() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: 2,
        habits: state.habits,
        logs: state.logs,
        skipped: state.skipped,
        moodLogs: state.moodLogs,
        motivationNote: state.motivationNote,
        settings: state.settings,
      })
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
}

function persistTableScale() {
  try {
    localStorage.setItem(TABLE_SCALE_KEY, state.tableScale);
  } catch {
    // ignore
  }
}

function persistHabitColWidth() {
  try {
    localStorage.setItem(COL_WIDTH_KEY, String(state.habitColWidth));
  } catch {
    // ignore
  }
}

// ---------- Store Mutations ----------

function clearSkipForCell(dateKey, habitId) {
  if (!state.skipped[dateKey] || !state.skipped[dateKey][habitId]) return;
  delete state.skipped[dateKey][habitId];
  if (Object.keys(state.skipped[dateKey]).length === 0) {
    delete state.skipped[dateKey];
  }
}

function toggleSkipDay(dateKey, habitId) {
  const currentlySkipped = !!(state.skipped[dateKey] && state.skipped[dateKey][habitId]);
  if (currentlySkipped) {
    delete state.skipped[dateKey][habitId];
    if (Object.keys(state.skipped[dateKey]).length === 0) {
      delete state.skipped[dateKey];
    }
  } else {
    if (!state.skipped[dateKey]) state.skipped[dateKey] = {};
    state.skipped[dateKey][habitId] = true;
  }

  if (state.logs[dateKey] && state.logs[dateKey][habitId]) {
    delete state.logs[dateKey][habitId];
    if (Object.keys(state.logs[dateKey]).length === 0) {
      delete state.logs[dateKey];
    }
  }
  persistStore();
}

function toggleStepCompletion(dateKey, habitId, stepId = SELF_STEP_ID) {
  clearSkipForCell(dateKey, habitId);
  if (!state.logs[dateKey]) state.logs[dateKey] = {};
  const currentSteps = state.logs[dateKey][habitId] ? [...state.logs[dateKey][habitId]] : [];
  const idx = currentSteps.indexOf(stepId);
  if (idx >= 0) {
    currentSteps.splice(idx, 1);
  } else {
    currentSteps.push(stepId);
  }

  if (currentSteps.length === 0) {
    delete state.logs[dateKey][habitId];
  } else {
    state.logs[dateKey][habitId] = currentSteps;
  }
  if (Object.keys(state.logs[dateKey]).length === 0) {
    delete state.logs[dateKey];
  }
  persistStore();
}

function toggleAllStepsForDay(dateKey, habit) {
  clearSkipForCell(dateKey, habit.id);
  if (!state.logs[dateKey]) state.logs[dateKey] = {};
  const currentSteps = state.logs[dateKey][habit.id] || [];

  if (habit.steps.length === 0) {
    if (currentSteps.includes(SELF_STEP_ID)) {
      delete state.logs[dateKey][habit.id];
    } else {
      state.logs[dateKey][habit.id] = [SELF_STEP_ID];
    }
  } else {
    const allIds = habit.steps.map((s) => s.id);
    const allDone = allIds.every((id) => currentSteps.includes(id));
    if (allDone) {
      delete state.logs[dateKey][habit.id];
    } else {
      state.logs[dateKey][habit.id] = allIds;
    }
  }
  if (Object.keys(state.logs[dateKey]).length === 0) {
    delete state.logs[dateKey];
  }
  persistStore();
}

function saveHabitData(habitData, existingId) {
  if (existingId) {
    state.habits = state.habits.map((h) =>
      h.id === existingId ? { ...h, ...habitData } : h
    );
  } else {
    const newId = `hab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    state.habits = [
      ...state.habits,
      {
        ...habitData,
        id: newId,
        createdAt: new Date().toISOString(),
      },
    ];
  }
  persistStore();
}

function deleteHabitById(habitId) {
  state.habits = state.habits.filter((h) => h.id !== habitId);
  for (const dateKey of Object.keys(state.logs)) {
    delete state.logs[dateKey][habitId];
    if (Object.keys(state.logs[dateKey]).length === 0) delete state.logs[dateKey];
  }
  for (const dateKey of Object.keys(state.skipped)) {
    delete state.skipped[dateKey][habitId];
    if (Object.keys(state.skipped[dateKey]).length === 0) delete state.skipped[dateKey];
  }
  persistStore();
}

function addStepToHabit(habitId, title) {
  const trimmed = title.trim();
  if (!trimmed) return;
  const stepId = `step-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  state.habits = state.habits.map((h) =>
    h.id === habitId
      ? { ...h, steps: [...h.steps, { id: stepId, title: trimmed }] }
      : h
  );
  persistStore();
}

function updateStepInHabit(habitId, stepId, title) {
  const trimmed = title.trim();
  if (!trimmed) return;
  state.habits = state.habits.map((h) =>
    h.id === habitId
      ? {
          ...h,
          steps: h.steps.map((s) => (s.id === stepId ? { ...s, title: trimmed } : s)),
        }
      : h
  );
  persistStore();
}

function removeStepFromHabit(habitId, stepId) {
  state.habits = state.habits.map((h) =>
    h.id === habitId
      ? { ...h, steps: h.steps.filter((s) => s.id !== stepId) }
      : h
  );
  persistStore();
}

function moveStepInHabit(habitId, stepIdx, dir) {
  state.habits = state.habits.map((h) => {
    if (h.id !== habitId) return h;
    const target = stepIdx + dir;
    if (target < 0 || target >= h.steps.length) return h;
    const copy = [...h.steps];
    const [item] = copy.splice(stepIdx, 1);
    copy.splice(target, 0, item);
    return { ...h, steps: copy };
  });
  persistStore();
}

function setMoodForDate(dateKey, mood, note, shouldPersist = true) {
  const prevNote = state.moodLogs[dateKey]?.note ?? '';
  state.moodLogs[dateKey] = {
    mood,
    note: note !== undefined ? note : prevNote,
  };
  if (shouldPersist) persistStore();
}

function exportBackupJSON() {
  const payload = {
    version: 2,
    exportedAt: new Date().toISOString(),
    habits: state.habits,
    logs: state.logs,
    skipped: state.skipped,
    moodLogs: state.moodLogs,
    motivationNote: state.motivationNote,
    settings: state.settings,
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
}

function exportMonthCSV(year, monthIndex) {
  const days = getMonthDays(year, monthIndex);
  const header = ['Habit', 'Category', ...days.map((d) => d.key)].join(',');
  const rows = state.habits.map((h) => {
    const cols = days.map((d) => {
      const st = getHabitDayStatus(h, state.logs, d.key, state.skipped);
      if (st.isSkipped) return 'SKIP';
      if (st.isComplete || st.isPartial) return `${st.completed}/${st.total}`;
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
  a.download = `consistency-${year}-${pad2(monthIndex + 1)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function importBackupJSON(jsonText) {
  try {
    const parsed = JSON.parse(jsonText);
    if (!Array.isArray(parsed.habits) || !parsed.logs || typeof parsed.logs !== 'object') {
      return { ok: false, error: 'Invalid backup structure. Expected habits array and logs object.' };
    }
    for (const h of parsed.habits) {
      if (!h.id || !h.name || !Array.isArray(h.steps)) {
        return { ok: false, error: 'One or more habit entries in the backup file are malformed.' };
      }
    }
    state.habits = parsed.habits;
    state.logs = parsed.logs;
    state.skipped = parsed.skipped && typeof parsed.skipped === 'object' ? parsed.skipped : {};
    state.moodLogs = parsed.moodLogs && typeof parsed.moodLogs === 'object' ? parsed.moodLogs : {};
    if (typeof parsed.motivationNote === 'string') {
      state.motivationNote = parsed.motivationNote;
      state.mottoDraft = parsed.motivationNote;
    }
    if (parsed.settings && typeof parsed.settings === 'object') {
      state.settings = { ...DEFAULT_SETTINGS, ...parsed.settings };
    }
    persistStore();
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not parse JSON file.' };
  }
}

// ---------- Inline SVG Icons ----------

function svgBrandMark(cls = 'brand-mark') {
  return `<svg class="${cls} neon-icon-drop" viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="ctBgGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#070D1A" />
        <stop offset="100%" stop-color="#0B162C" />
      </linearGradient>
      <linearGradient id="ctBrandGrad" x1="8" y1="10" x2="28" y2="29" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#38BDF8" />
        <stop offset="55%" stop-color="#0EA5E9" />
        <stop offset="100%" stop-color="#2563EB" />
      </linearGradient>
    </defs>
    <rect width="36" height="36" rx="10" fill="url(#ctBgGrad)" />
    <rect x="2" y="2" width="32" height="32" rx="9" fill="#38BDF8" fill-opacity="0.12" stroke="#38BDF8" stroke-opacity="0.48" stroke-width="1.5" />
    <rect x="8.2" y="20.5" width="4.4" height="8" rx="2.2" fill="#0EA5E9" fill-opacity="0.48" />
    <rect x="15.8" y="16" width="4.4" height="12.5" rx="2.2" fill="#38BDF8" fill-opacity="0.78" />
    <rect x="23.4" y="11" width="4.4" height="17.5" rx="2.2" fill="url(#ctBrandGrad)" />
    <path d="M8.5 16.5L14.2 12.2L18.2 13.8L26.8 7.6" stroke="#BAE6FD" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" />
    <circle cx="26.8" cy="7.6" r="2.1" fill="#E0F2FE" />
  </svg>`;
}

function svgTiltScreen(tilted) {
  return `<svg class="tilt-icon-svg ${tilted ? 'is-rotated' : ''}" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M15.2 3.6A8.8 8.8 0 0 1 20.6 9.5" stroke="#38BDF8" stroke-width="1.9" stroke-linecap="round" />
    <path d="M21.4 6.7l-.8 3-2.9-.9" stroke="#38BDF8" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
    <path d="M8.8 20.4A8.8 8.8 0 0 1 3.4 14.5" stroke="#38BDF8" stroke-width="1.9" stroke-linecap="round" />
    <path d="M2.6 17.3l.8-3 2.9.9" stroke="#38BDF8" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
    <g transform="rotate(-42 12 12)">
      <rect x="8.2" y="5.2" width="7.6" height="13.6" rx="1.8" stroke="currentColor" stroke-width="1.8" fill="rgba(56,189,248,0.1)" />
      <circle cx="12" cy="16.4" r="0.85" fill="#38BDF8" />
    </g>
  </svg>`;
}

function iconSvg(name, cls = 'w-4 h-4', style = '') {
  const attrs = `class="${cls}" ${style ? `style="${style}"` : ''} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
  switch (name) {
    case 'settings':
      return `<svg ${attrs}><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>`;
    case 'calendar':
      return `<svg ${attrs}><path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/><path d="M8 14h.01"/><path d="M12 14h.01"/><path d="M16 14h.01"/><path d="M8 18h.01"/><path d="M12 18h.01"/><path d="M16 18h.01"/></svg>`;
    case 'list':
      return `<svg ${attrs}><rect x="3" y="5" width="6" height="6" rx="1"/><path d="m3 17 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/></svg>`;
    case 'chart':
      return `<svg ${attrs}><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></svg>`;
    case 'minus':
      return `<svg ${attrs}><path d="M5 12h14"/></svg>`;
    case 'plus':
      return `<svg ${attrs}><path d="M5 12h14"/><path d="M12 5v14"/></svg>`;
    case 'chevron-left':
      return `<svg ${attrs}><path d="m15 18-6-6 6-6"/></svg>`;
    case 'chevron-right':
      return `<svg ${attrs}><path d="m9 18 6-6-6-6"/></svg>`;
    case 'chevron-down':
      return `<svg ${attrs}><path d="m6 9 6 6 6-6"/></svg>`;
    case 'check':
      return `<svg ${attrs}><path d="M20 6 9 17l-5-5"/></svg>`;
    case 'x':
      return `<svg ${attrs}><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>`;
    case 'sparkles':
      return `<svg ${attrs}><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/></svg>`;
    case 'grip':
      return `<svg ${attrs}><circle cx="9" cy="12" r="1"/><circle cx="9" cy="5" r="1"/><circle cx="9" cy="19" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="15" cy="5" r="1"/><circle cx="15" cy="19" r="1"/></svg>`;
    case 'refresh':
      return `<svg ${attrs}><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/></svg>`;
    case 'pencil':
      return `<svg ${attrs}><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"/></svg>`;
    case 'trash':
      return `<svg ${attrs}><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>`;
    case 'arrow-up':
      return `<svg ${attrs}><path d="m5 12 7-7 7 7"/><path d="M12 19V5"/></svg>`;
    case 'arrow-down':
      return `<svg ${attrs}><path d="M12 5v14"/><path d="m19 12-7 7-7-7"/></svg>`;
    case 'download':
      return `<svg ${attrs}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>`;
    case 'upload':
      return `<svg ${attrs}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" x2="12" y1="3" y2="15"/></svg>`;
    case 'spreadsheet':
      return `<svg ${attrs}><path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M8 13h2"/><path d="M14 13h2"/><path d="M8 17h2"/><path d="M14 17h2"/></svg>`;
    case 'rotate-ccw':
      return `<svg ${attrs}><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg>`;
    case 'shield-check':
      return `<svg ${attrs}><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/></svg>`;
    case 'share':
      return `<svg ${attrs}><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" x2="12" y1="2" y2="15"/></svg>`;
    case 'wifi-off':
      return `<svg ${attrs}><path d="M12 20h.01"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/><path d="M5 12.859a10 10 0 0 1 5.17-2.69"/><path d="M19 12.859a10 10 0 0 0-2.007-1.523"/><path d="M2 8.82a15 15 0 0 1 4.177-2.643"/><path d="M22 8.82a15 15 0 0 0-11.288-3.764"/><path d="m2 2 20 20"/></svg>`;
    default:
      return '';
  }
}

// ---------- UI Component Builders ----------

function renderPWAButtonHTML(compact = false) {
  if (state.isInstalled) return '';
  if (state.deferredInstallPrompt) {
    return `<button type="button" data-action="pwa-install" class="btn-outline-sky" style="min-height:40px;padding:8px 14px;font-size:12px;gap:8px;border-radius:8px;">
      ${iconSvg('download', '', 'width:16px;height:16px;flex-shrink:0;')}
      <span>${compact ? 'Install' : 'Install App'}</span>
    </button>`;
  }
  if (state.isIOS) {
    return `<button type="button" data-action="open-ios-guide" class="btn-outline-sky" style="min-height:40px;padding:8px 14px;font-size:12px;gap:8px;border-radius:8px;">
      ${iconSvg('share', '', 'width:16px;height:16px;flex-shrink:0;')}
      <span>Install on iOS</span>
    </button>`;
  }
  return '';
}

function renderTrackerSidebarHTML() {
  const todayKey = getTodayKey();
  const currentMood = state.moodLogs[todayKey];
  const overview = calculateMonthOverview(
    state.habits,
    state.logs,
    state.viewYear,
    state.viewMonth,
    state.skipped,
    state.settings.streakSkipBridge
  );

  const topHabits = state.habits
    .map((h) => ({
      habit: h,
      stats: calculateHabitStreaks(
        h,
        state.logs,
        state.viewYear,
        state.viewMonth,
        state.skipped,
        state.settings.streakSkipBridge
      ),
    }))
    .sort((a, b) => b.stats.monthRate - a.stats.monthRate)
    .slice(0, 4);

  const activeDays = overview.dailySeries.filter((d) => !d.isFuture);
  const sparkW = 240;
  const sparkH = 58;
  let sparkPath = '';
  if (activeDays.length === 1) {
    const y = sparkH - 6 - (activeDays[0].rate / 100) * (sparkH - 12);
    sparkPath = `M 4 ${y} L ${sparkW - 4} ${y}`;
  } else if (activeDays.length > 1) {
    const pts = activeDays.map((pt, i) => ({
      x: 4 + (i / (activeDays.length - 1)) * (sparkW - 8),
      y: sparkH - 6 - (pt.rate / 100) * (sparkH - 12),
    }));
    sparkPath = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      sparkPath += ` C ${mx} ${pts[i].y}, ${mx} ${pts[i + 1].y}, ${pts[i + 1].x} ${pts[i + 1].y}`;
    }
  }
  const sparkArea =
    sparkPath && activeDays.length > 0
      ? `${sparkPath} L ${sparkW - 4} ${sparkH} L 4 ${sparkH} Z`
      : '';

  const currentMoodLabel = currentMood
    ? MOOD_OPTIONS.find((m) => m.level === currentMood.mood)?.label || ''
    : '';

  return `<aside aria-label="Tracker Insights, Mood & Motivation" class="sidebar-grid">
    <div class="neon-card sidebar-card">
      <div class="card-head-row">
        <div>
          <h3 class="card-title-sm">Month Pulse</h3>
          <p class="card-sub-sm">${escapeHtml(getMonthLabel(state.viewYear, state.viewMonth))}</p>
        </div>
        <span class="font-mono tabular-nums" style="font-size:14px;font-weight:700;color:var(--sky-400);">
          ${overview.overallRate}%
        </span>
      </div>

      <svg viewBox="0 0 ${sparkW} ${sparkH}" class="spark-svg" aria-hidden="true">
        <defs>
          <linearGradient id="ctSideSpark" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0EA5E9" stop-opacity="0.35" />
            <stop offset="100%" stop-color="#0EA5E9" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${sparkArea ? `<path d="${sparkArea}" fill="url(#ctSideSpark)" />` : ''}
        ${
          sparkPath
            ? `<path d="${sparkPath}" fill="none" stroke="#38BDF8" stroke-width="2" stroke-linecap="round" />`
            : ''
        }
      </svg>

      ${
        topHabits.length > 0
          ? `<div class="sidebar-bars-list">
              ${topHabits
                .map(
                  ({ habit, stats }) => `<div style="display:flex;flex-direction:column;gap:4px;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;">
                      <span style="display:inline-flex;align-items:center;gap:6px;font-weight:500;color:#e2e8f0;min-width:0;">
                        <span aria-hidden="true" class="habit-emoji" style="font-size:12px;">${escapeHtml(resolveHabitEmoji(habit.icon))}</span>
                        <span class="truncate">${escapeHtml(habit.name)}</span>
                      </span>
                      <span class="font-mono tabular-nums" style="font-weight:600;color:var(--sky-400);flex-shrink:0;">
                        ${stats.monthRate}%
                      </span>
                    </div>
                    <div class="progress-track">
                      <div class="progress-fill" style="width:${stats.monthRate}%"></div>
                    </div>
                  </div>`
                )
                .join('')}
            </div>`
          : ''
      }
    </div>

    <div class="neon-card sidebar-card sidebar-card--tight">
      <div class="card-head-row">
        <h3 class="card-title-sm">Today’s Mood</h3>
        ${
          currentMoodLabel
            ? `<span style="font-size:11px;font-weight:500;color:var(--sky-400);">${escapeHtml(currentMoodLabel)}</span>`
            : ''
        }
      </div>

      <div class="mood-grid">
        ${MOOD_OPTIONS.map((m) => {
          const active = currentMood && currentMood.mood === m.level;
          return `<button type="button" data-action="set-mood" data-mood="${m.level}" title="${escapeHtml(m.label)}" aria-label="Set today's mood to ${escapeHtml(m.label)}" class="mood-btn ${active ? 'is-active neon-cell-glow' : ''}">
            <span style="font-size:16px;line-height:1;">${m.emoji}</span>
          </button>`;
        }).join('')}
      </div>

      <input type="text" data-input="mood-note" value="${escapeHtml(currentMood?.note ?? '')}" placeholder="Quick daily reflection..." aria-label="Daily mood reflection" class="text-input-sm" />
    </div>

    <div class="neon-card sidebar-card sidebar-card--tight">
      <div class="card-head-row">
        <h3 class="card-title-sm">Focus & Motivation</h3>
        <button type="button" data-action="next-prompt" aria-label="Next motivation tip" title="Next consistency tip" class="btn-icon-muted" style="min-width:28px;min-height:28px;">
          ${iconSvg('refresh', '', 'width:14px;height:14px;')}
        </button>
      </div>

      <p style="font-size:12px;line-height:1.6;color:#cbd5e1;">
        “${escapeHtml(CONSISTENCY_PROMPTS[state.promptIdx % CONSISTENCY_PROMPTS.length])}”
      </p>

      <div class="motto-divider">
        <div class="card-head-row" style="margin-bottom:4px;">
          <span style="font-size:11px;font-weight:600;color:var(--sky-400);">Personal Motto</span>
          ${
            !state.editingMotto
              ? `<button type="button" data-action="edit-motto" style="font-size:11px;font-weight:500;color:var(--text-secondary);">Edit</button>`
              : ''
          }
        </div>
        ${
          state.editingMotto
            ? `<div style="display:flex;align-items:center;gap:6px;">
                <input type="text" data-input="motto-draft" value="${escapeHtml(state.mottoDraft)}" class="text-input-sm" style="flex:1;min-height:32px;border-color:var(--sky-500);background:#0f172a;color:#fff;" />
                <button type="button" data-action="save-motto" style="min-height:32px;border-radius:8px;background:var(--sky-600);color:#fff;padding:0 10px;font-size:11px;font-weight:600;">Save</button>
              </div>`
            : `<p style="font-size:12px;font-weight:500;color:#e2e8f0;">${escapeHtml(state.motivationNote)}</p>`
        }
      </div>
    </div>
  </aside>`;
}

function renderTrackerViewHTML() {
  const scaleIdx = Math.max(
    0,
    TABLE_SCALE_PRESETS.findIndex((p) => p.key === state.tableScale)
  );
  const preset = TABLE_SCALE_PRESETS[scaleIdx] || TABLE_SCALE_PRESETS[3];
  const monthDays = getMonthDays(state.viewYear, state.viewMonth);
  const monthLabel = getMonthLabel(state.viewYear, state.viewMonth);

  const filteredHabits = state.habits.filter(
    (h) => state.categoryFilter === 'All' || h.category === state.categoryFilter
  );

  const overview = calculateMonthOverview(
    state.habits,
    state.logs,
    state.viewYear,
    state.viewMonth,
    state.skipped,
    state.settings.streakSkipBridge
  );

  const now = new Date();
  const isCurrentMonth =
    state.viewYear === now.getFullYear() && state.viewMonth === now.getMonth();

  const ringRadius = 15;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (overview.overallRate / 100) * ringCirc;
  const showSidebar = state.settings.showTrackerSidebar;

  const colStyle = `width:${state.habitColWidth}px;min-width:${state.habitColWidth}px;max-width:${state.habitColWidth}px;`;

  let tableBodyHTML = '';
  if (state.habits.length === 0) {
    tableBodyHTML = `<div class="dashed-card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 16px;text-align:center;">
      <div style="width:40px;height:40px;border-radius:12px;background:rgba(14,165,233,0.1);border:1px solid rgba(14,165,233,0.25);display:flex;align-items:center;justify-content:center;margin-bottom:12px;font-size:18px;">🎯</div>
      <h3 style="font-size:15px;font-weight:700;color:#ffffff;">No habits in your tracker yet</h3>
      <p style="margin-top:4px;max-width:420px;font-size:12px;color:var(--text-secondary);">
        Add your habits and daily tasks in the Tasks List tab, then check them off here across the month.
      </p>
      <button type="button" data-action="go-tasks" class="btn-primary-sky neon-cta-glow" style="margin-top:16px;min-height:38px;padding:8px 16px;font-size:12px;">
        Go to Tasks List
      </button>
    </div>`;
  } else if (filteredHabits.length === 0) {
    tableBodyHTML = `<div class="neon-card" style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px 16px;text-align:center;">
      <p style="font-size:13px;font-weight:500;color:#cbd5e1;">No habits in this category.</p>
      <button type="button" data-action="set-category" data-category="All" class="btn-outline-sky" style="margin-top:10px;min-height:34px;padding:6px 12px;font-size:12px;">
        Show All
      </button>
    </div>`;
  } else {
    const dayHeaderCols = monthDays
      .map(
        (day) => `<th scope="col" style="min-width:${preset.colMinW}px;" class="matrix-th-day ${
          day.isToday ? 'is-today' : day.isWeekend ? 'is-weekend' : ''
        }">
          <div class="day-head-stack">
            <span class="day-head-week ${day.isToday ? 'is-today' : ''}">${day.weekdayNarrow}</span>
            <span class="day-head-num tabular-nums ${day.isToday ? 'is-today' : ''}">${
          day.dayNum < 10 ? `0${day.dayNum}` : day.dayNum
        }</span>
          </div>
        </th>`
      )
      .join('');

    const habitRows = filteredHabits
      .map((habit) => {
        const hasSteps = habit.steps.length > 0;
        const stats = calculateHabitStreaks(
          habit,
          state.logs,
          state.viewYear,
          state.viewMonth,
          state.skipped,
          state.settings.streakSkipBridge
        );

        const cellsHTML = monthDays
          .map((day) => {
            const st = getHabitDayStatus(habit, state.logs, day.key, state.skipped);
            const stateClass = st.isSkipped
              ? 'cell-btn--skipped'
              : st.isComplete
              ? 'cell-btn--complete neon-cell-glow'
              : st.isPartial
              ? 'cell-btn--partial'
              : day.isFuture
              ? 'cell-btn--future'
              : 'cell-btn--pending';

            const inner = st.isSkipped
              ? `<span class="skip-dash">-</span>`
              : st.isComplete
              ? iconSvg('check', 'cell-check', 'stroke-width:2.6;')
              : st.isPartial
              ? `<span class="font-mono tabular-nums cell-partial-txt" style="font-weight:700;line-height:1;">${st.completed}/${st.total}</span>`
              : '';

            const titleText = `${habit.name} · ${formatReadableDate(day.key)} (${
              st.isSkipped ? 'Skipped' : `${st.completed}/${st.total}`
            }) · Hold or right-click to skip`;

            return `<td class="matrix-td-cell ${
              day.isToday ? 'is-today' : day.isWeekend ? 'is-weekend' : ''
            }">
              <button type="button" data-cell-habit="${escapeHtml(habit.id)}" data-cell-date="${escapeHtml(day.key)}" data-has-steps="${hasSteps ? '1' : '0'}" title="${escapeHtml(titleText)}" aria-label="${escapeHtml(`${habit.name} on ${day.key}: ${st.isSkipped ? 'Skipped' : `${st.completed} of ${st.total} completed`}`)}" class="cell-btn ${stateClass}">${inner}</button>
            </td>`;
          })
          .join('');

        return `<tr>
          <th scope="row" data-col-width-target="1" style="${colStyle}" class="matrix-td-habit">
            <div class="habit-row-flex">
              <div class="habit-icon-box">
                <span role="img" aria-hidden="true" class="habit-emoji">${escapeHtml(resolveHabitEmoji(habit.icon))}</span>
              </div>
              <div class="habit-text-wrap">
                <div class="habit-row-title truncate">${escapeHtml(habit.name)}</div>
                <div class="habit-row-meta truncate">
                  <span class="truncate">${escapeHtml(habit.category)}</span>
                  <span aria-hidden="true">·</span>
                  <span style="flex-shrink:0;">${hasSteps ? `${habit.steps.length} tasks` : 'Daily'}</span>
                </div>
              </div>
            </div>
          </th>
          ${cellsHTML}
          <td class="matrix-td-streak">
            <div class="streak-stack">
              <span class="streak-days tabular-nums">${stats.currentStreak}d</span>
              <span class="streak-rate tabular-nums">${stats.monthRate}%</span>
            </div>
          </td>
        </tr>`;
      })
      .join('');

    const footerCells = overview.dailySeries
      .map((pt) => {
        const r = 8;
        const c = 2 * Math.PI * r;
        const val = pt.isFuture ? 0 : pt.rate;
        const dashOffset = c - (val / 100) * c;
        const strokeCol = val === 100 ? '#7DD3FC' : 'rgba(56,189,248,0.8)';

        return `<td class="matrix-tf-day ${pt.isToday ? 'is-today' : ''}" title="${escapeHtml(
          `${formatReadableDate(pt.key)}: ${pt.rate}% (${pt.completedSteps}/${pt.totalSteps})`
        )}">
          <div class="daily-score-stack">
            <svg width="${preset.circleSize}" height="${preset.circleSize}" viewBox="0 0 22 22" class="daily-score-svg" aria-hidden="true">
              <circle cx="11" cy="11" r="${r}" fill="none" stroke="#1e293b" stroke-width="2.6" />
              ${
                !pt.isFuture && val > 0
                  ? `<circle cx="11" cy="11" r="${r}" fill="none" stroke="${strokeCol}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${dashOffset}" />`
                  : ''
              }
            </svg>
            <span class="daily-score-num tabular-nums">${pt.isFuture ? '·' : `${pt.rate}`}</span>
          </div>
        </td>`;
      })
      .join('');

    tableBodyHTML = `<div class="matrix-card scale-${preset.key}">
      <div class="matrix-scroll-x matrix-scroll">
        <table class="matrix-table">
          <thead>
            <tr class="matrix-thead-row">
              <th scope="col" data-col-width-target="1" style="${colStyle}" class="matrix-th-habit">
                <div class="matrix-th-habit-inner">
                  <span class="truncate">Habit</span>
                  <span class="font-mono" style="font-size:10px;font-weight:400;color:var(--text-muted);flex-shrink:0;">${filteredHabits.length}</span>
                </div>
                <div id="habit-col-resizer" role="separator" aria-orientation="vertical" aria-label="Drag to resize habit column width" title="Drag to resize habit column" class="col-resizer">
                  <div class="col-resizer-bar"></div>
                  ${iconSvg('grip', 'col-resizer-grip', '')}
                </div>
              </th>
              ${dayHeaderCols}
              <th scope="col" style="min-width:${preset.summaryColMinW}px;" class="matrix-th-streak">Streak</th>
            </tr>
          </thead>
          <tbody class="matrix-tbody">${habitRows}</tbody>
          <tfoot>
            <tr class="matrix-tfoot-row">
              <th scope="row" data-col-width-target="1" style="${colStyle}" class="matrix-tf-label truncate">Daily Score</th>
              ${footerCells}
              <td class="matrix-tf-total">
                <span class="font-mono tabular-nums" style="font-size:11px;font-weight:700;color:#ffffff;">${overview.overallRate}%</span>
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>`;
  }

  return `<section aria-label="Monthly Consistency Tracker">
    <div class="${showSidebar ? 'tracker-layout-split' : 'tracker-main-col'}">
      <div class="tracker-main-col">
        <div class="kpi-grid">
          <div class="neon-card kpi-card kpi-card--ring">
            <div style="min-width:0;">
              <p class="kpi-label truncate">Monthly Rate</p>
              <p class="kpi-value tabular-nums">${overview.overallRate}%</p>
            </div>
            <svg class="kpi-ring-svg" viewBox="0 0 38 38" aria-hidden="true">
              <circle cx="19" cy="19" r="${ringRadius}" fill="none" stroke="#1e293b" stroke-width="3.5" />
              <circle cx="19" cy="19" r="${ringRadius}" fill="none" stroke="#38BDF8" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="${ringCirc}" stroke-dashoffset="${ringOffset}" />
            </svg>
          </div>

          <div class="neon-card kpi-card">
            <p class="kpi-label truncate">Top Live Streak</p>
            <p class="kpi-value kpi-value--sky tabular-nums">
              ${overview.topCurrentStreak} <span class="kpi-unit">${overview.topCurrentStreak === 1 ? 'day' : 'days'}</span>
            </p>
            <p class="kpi-sub truncate">${
              overview.topCurrentStreak > 0 ? escapeHtml(overview.topHabitName) : 'Log a full day'
            }</p>
          </div>

          <div class="neon-card kpi-card">
            <p class="kpi-label truncate">Steps Completed</p>
            <p class="kpi-value tabular-nums">
              ${overview.totalCheckins}<span style="font-size:12px;font-weight:400;color:var(--text-muted);">/${overview.possibleCheckins}</span>
            </p>
            <p class="kpi-sub truncate">${state.habits.length} ${state.habits.length === 1 ? 'habit' : 'habits'}</p>
          </div>

          <div class="neon-card kpi-card">
            <p class="kpi-label truncate">Perfect Days</p>
            <p class="kpi-value tabular-nums">
              ${overview.perfectDays} <span class="kpi-unit">${overview.perfectDays === 1 ? 'day' : 'days'}</span>
            </p>
            <p class="kpi-sub truncate">${
              overview.skippedEntries > 0 ? `${overview.skippedEntries} skipped (-)` : '100% cleared'
            }</p>
          </div>
        </div>

        <div class="neon-card month-control-card">
          <div class="month-nav-grid">
            <div class="month-left-slot">
              ${
                !isCurrentMonth
                  ? `<button type="button" data-action="jump-current-month" class="jump-month-btn">Jump to Current Month</button>`
                  : `<span class="hint-desktop-only">Tap cell to check off</span>`
              }
            </div>

            <div class="month-center-slot">
              <button type="button" data-action="prev-month" aria-label="Previous month" class="month-nav-btn">
                ${iconSvg('chevron-left', '', 'width:16px;height:16px;')}
              </button>
              <h2 class="month-title">${escapeHtml(monthLabel)}</h2>
              <button type="button" data-action="next-month" aria-label="Next month" class="month-nav-btn">
                ${iconSvg('chevron-right', '', 'width:16px;height:16px;')}
              </button>
            </div>

            <div class="month-right-slot">Hold cell to skip (-)</div>
          </div>

          <div class="category-bar matrix-scroll">
            ${['All', ...HABIT_CATEGORIES]
              .map((cat) => {
                const active = state.categoryFilter === cat;
                return `<button type="button" data-action="set-category" data-category="${escapeHtml(cat)}" class="cat-btn ${
                  active ? 'is-active neon-cta-glow' : ''
                }">${escapeHtml(cat)}</button>`;
              })
              .join('')}
          </div>
        </div>

        ${tableBodyHTML}

        <div class="legend-bar">
          <div class="legend-items">
            <span class="legend-item">
              <span class="legend-swatch" style="background:var(--sky-400);color:#020617;">
                ${iconSvg('check', '', 'width:10px;height:10px;stroke-width:2.8;')}
              </span>
              <span>Complete</span>
            </span>
            <span class="legend-item">
              <span class="legend-swatch font-mono" style="border:1px solid rgba(56,189,248,0.7);background:rgba(56,189,248,0.15);font-size:7px;font-weight:700;color:var(--sky-300);">1/2</span>
              <span>Partial</span>
            </span>
            <span class="legend-item">
              <span class="legend-swatch font-mono" style="border:1px solid rgba(251,191,36,0.8);background:rgba(251,191,36,0.15);font-size:10px;font-weight:700;color:var(--amber-300);">-</span>
              <span>Skipped (Hold cell)</span>
            </span>
            <span class="legend-item">
              <span class="legend-swatch" style="border:1px solid #334155;background:#0f172a;"></span>
              <span>Pending</span>
            </span>
          </div>
          <span>Drag column edge to resize</span>
        </div>
      </div>

      ${showSidebar ? `<div class="tracker-sidebar-col">${renderTrackerSidebarHTML()}</div>` : ''}
    </div>
  </section>`;
}

function renderTasksViewHTML() {
  const totalTasks = state.habits.reduce((sum, h) => sum + h.steps.length, 0);

  let bodyHTML = '';
  if (state.habits.length === 0) {
    bodyHTML = `<div class="dashed-card" style="padding:48px 16px;text-align:center;">
      <p style="font-size:13px;color:var(--text-secondary);">
        No habits yet. Create a habit and break it into daily steps or tasks.
      </p>
      <button type="button" data-action="new-habit" class="btn-primary-sky" style="margin-top:14px;min-height:38px;padding:8px 16px;font-size:12px;">
        ${iconSvg('plus', '', 'width:16px;height:16px;')}
        <span>Add First Habit</span>
      </button>
    </div>`;
  } else {
    bodyHTML = `<div class="tasks-grid">
      ${state.habits
        .map((habit) => {
          const draft = state.draftSteps[habit.id] ?? '';
          const isDeleting = state.confirmDeleteHabitId === habit.id;

          const stepsHTML =
            habit.steps.length === 0
              ? `<p style="border-radius:8px;border:1px dashed #1e293b;padding:8px 12px;font-size:11px;color:var(--text-secondary);">
                  No sub-tasks added. Tracked as a single cell in the month table, or add tasks below.
                </p>`
              : habit.steps
                  .map((step, idx) => {
                    const isEditing =
                      state.editingStep &&
                      state.editingStep.habitId === habit.id &&
                      state.editingStep.stepId === step.id;

                    if (isEditing) {
                      return `<div class="step-row">
                        <span class="font-mono tabular-nums" style="font-size:11px;font-weight:600;color:var(--sky-400);width:16px;text-align:center;flex-shrink:0;">${idx + 1}.</span>
                        <div style="flex:1;display:flex;align-items:center;gap:4px;min-width:0;">
                          <input type="text" data-input="edit-step" value="${escapeHtml(state.editingStep.title)}" style="flex:1;min-width:0;background:#020617;border:1px solid var(--sky-500);border-radius:4px;padding:2px 8px;font-size:12px;color:#fff;" />
                          <button type="button" data-action="commit-edit-step" aria-label="Save task name" style="min-width:28px;min-height:28px;display:flex;align-items:center;justify-content:center;border-radius:4px;background:var(--sky-600);color:#fff;">
                            ${iconSvg('check', '', 'width:14px;height:14px;')}
                          </button>
                          <button type="button" data-action="cancel-edit-step" aria-label="Cancel task edit" class="btn-icon-muted" style="min-width:28px;min-height:28px;">
                            ${iconSvg('x', '', 'width:14px;height:14px;')}
                          </button>
                        </div>
                      </div>`;
                    }

                    return `<div class="step-row">
                      <span class="font-mono tabular-nums" style="font-size:11px;font-weight:600;color:var(--sky-400);width:16px;text-align:center;flex-shrink:0;">${idx + 1}.</span>
                      <button type="button" data-action="start-edit-step" data-habit-id="${escapeHtml(habit.id)}" data-step-id="${escapeHtml(step.id)}" title="Click to rename task" class="step-title-btn truncate">
                        ${escapeHtml(step.title)}
                      </button>
                      <div style="display:flex;align-items:center;gap:2px;flex-shrink:0;">
                        <button type="button" data-action="start-edit-step" data-habit-id="${escapeHtml(habit.id)}" data-step-id="${escapeHtml(step.id)}" aria-label="Rename ${escapeHtml(step.title)}" class="btn-icon-muted" style="min-width:26px;min-height:26px;">
                          ${iconSvg('pencil', '', 'width:12px;height:12px;')}
                        </button>
                        <button type="button" data-action="move-step" data-habit-id="${escapeHtml(habit.id)}" data-step-idx="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} aria-label="Move task up" class="btn-icon-muted" style="min-width:26px;min-height:26px;">
                          ${iconSvg('arrow-up', '', 'width:12px;height:12px;')}
                        </button>
                        <button type="button" data-action="move-step" data-habit-id="${escapeHtml(habit.id)}" data-step-idx="${idx}" data-dir="1" ${idx === habit.steps.length - 1 ? 'disabled' : ''} aria-label="Move task down" class="btn-icon-muted" style="min-width:26px;min-height:26px;">
                          ${iconSvg('arrow-down', '', 'width:12px;height:12px;')}
                        </button>
                        <button type="button" data-action="remove-step" data-habit-id="${escapeHtml(habit.id)}" data-step-id="${escapeHtml(step.id)}" aria-label="Remove ${escapeHtml(step.title)}" class="btn-icon-muted is-danger" style="min-width:26px;min-height:26px;">
                          ${iconSvg('trash', '', 'width:12px;height:12px;')}
                        </button>
                      </div>
                    </div>`;
                  })
                  .join('');

          return `<div class="neon-card habit-card">
            <div>
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;">
                  <div class="habit-card-icon">
                    <span role="img" aria-hidden="true" class="habit-emoji">${escapeHtml(resolveHabitEmoji(habit.icon))}</span>
                  </div>
                  <div style="min-width:0;">
                    <h3 class="truncate" style="font-size:15px;font-weight:700;color:#ffffff;">${escapeHtml(habit.name)}</h3>
                    <p style="font-size:11px;color:var(--text-secondary);">
                      ${escapeHtml(habit.category)} · ${
                        habit.steps.length === 0
                          ? 'Single daily habit'
                          : `${habit.steps.length} ${habit.steps.length === 1 ? 'task' : 'tasks'}`
                      }
                    </p>
                  </div>
                </div>

                <div style="display:flex;align-items:center;gap:4px;flex-shrink:0;">
                  <button type="button" data-action="edit-habit" data-habit-id="${escapeHtml(habit.id)}" aria-label="Edit ${escapeHtml(habit.name)}" style="min-width:32px;min-height:32px;padding:0 8px;display:flex;align-items:center;gap:4px;border-radius:8px;border:1px solid #1e293b;font-size:11px;font-weight:500;color:#cbd5e1;">
                    ${iconSvg('pencil', '', 'width:12px;height:12px;')}
                    <span>Edit</span>
                  </button>
                  ${
                    isDeleting
                      ? `<div style="display:flex;align-items:center;gap:4px;">
                          <button type="button" data-action="confirm-delete-habit" data-habit-id="${escapeHtml(habit.id)}" class="btn-danger" style="min-height:32px;padding:0 8px;font-size:11px;">Delete</button>
                          <button type="button" data-action="cancel-delete-habit" aria-label="Cancel delete" style="min-width:28px;min-height:32px;display:flex;align-items:center;justify-content:center;border-radius:8px;border:1px solid #334155;color:var(--text-secondary);">
                            ${iconSvg('x', '', 'width:14px;height:14px;')}
                          </button>
                        </div>`
                      : `<button type="button" data-action="ask-delete-habit" data-habit-id="${escapeHtml(habit.id)}" aria-label="Delete ${escapeHtml(habit.name)}" class="btn-icon-muted is-danger" style="min-width:32px;min-height:32px;">
                          ${iconSvg('trash', '', 'width:14px;height:14px;')}
                        </button>`
                  }
                </div>
              </div>

              <div style="margin-top:12px;display:flex;flex-direction:column;gap:6px;">
                ${stepsHTML}
              </div>
            </div>

            <form data-form="add-step" data-habit-id="${escapeHtml(habit.id)}" style="display:flex;align-items:center;gap:6px;padding-top:4px;">
              <input type="text" data-input="draft-step" data-habit-id="${escapeHtml(habit.id)}" value="${escapeHtml(draft)}" placeholder="Add task under this habit..." aria-label="Add task under ${escapeHtml(habit.name)}" class="text-input-sm" style="flex:1;min-width:0;" />
              <button type="submit" data-btn-add-step="${escapeHtml(habit.id)}" ${!draft.trim() ? 'disabled' : ''} class="btn-outline-sky" style="min-height:34px;padding:0 10px;font-size:11px;">
                ${iconSvg('plus', '', 'width:14px;height:14px;')}
                <span>Add Task</span>
              </button>
            </form>
          </div>`;
        })
        .join('')}
    </div>`;
  }

  return `<section aria-label="Tasks List Editor" class="tasks-section">
    <div class="neon-card tasks-summary-bar">
      <div style="min-width:0;">
        <h2 style="font-size:15px;font-weight:700;color:#ffffff;">Habits & Nested Tasks</h2>
        <p class="tabular-nums" style="font-size:11px;color:var(--text-secondary);">
          ${state.habits.length} ${state.habits.length === 1 ? 'habit' : 'habits'} · ${totalTasks} ${
            totalTasks === 1 ? 'task' : 'tasks'
          } · Daily checking is managed in Tracker
        </p>
      </div>
      <button type="button" data-action="new-habit" class="btn-primary-sky neon-cta-glow" style="min-height:38px;padding:6px 14px;font-size:12px;">
        ${iconSvg('plus', '', 'width:14px;height:14px;stroke-width:2.5;')}
        <span>Add Habit</span>
      </button>
    </div>
    ${bodyHTML}
  </section>`;
}

function buildYearChartSVGAndReadout(yearSeries, overview) {
  const chartW = 620;
  const chartH = 208;
  const padL = 32;
  const padR = 12;
  const padT = 8;
  const padB = 18;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const activeYearMonths = yearSeries.filter((m) => !m.isFutureMonth);
  const slotW = innerW / 12;
  const yearCoords = yearSeries.map((m, idx) => ({
    ...m,
    x: padL + slotW * idx + slotW / 2,
    y: padT + innerH - (m.rate / 100) * innerH,
    slotW,
  }));

  const pts = yearCoords.filter((m) => !m.isFutureMonth);
  let yearLinePath = '';
  if (pts.length === 1) {
    yearLinePath = `M ${pts[0].x} ${pts[0].y}`;
  } else if (pts.length > 1) {
    yearLinePath = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      yearLinePath += ` C ${mx} ${pts[i].y}, ${mx} ${pts[i + 1].y}, ${pts[i + 1].x} ${pts[i + 1].y}`;
    }
  }
  const yearAreaPath =
    pts.length > 0
      ? `${yearLinePath} L ${pts[pts.length - 1].x} ${padT + innerH} L ${pts[0].x} ${padT + innerH} Z`
      : '';

  const inspectedYearMonth =
    state.hoveredYearMonthIdx !== null
      ? yearSeries[state.hoveredYearMonthIdx]
      : yearSeries[state.viewMonth] || activeYearMonths[activeYearMonths.length - 1] || null;

  const readoutHTML = inspectedYearMonth
    ? `<span id="year-readout" class="font-mono tabular-nums" style="font-size:11px;color:var(--text-secondary);white-space:nowrap;flex-shrink:0;">
        ${escapeHtml(inspectedYearMonth.label)}: <span style="font-weight:700;color:var(--sky-400);">${
        inspectedYearMonth.isFutureMonth ? '—' : `${inspectedYearMonth.rate}%`
      }</span>${
        !inspectedYearMonth.isFutureMonth
          ? ` (${inspectedYearMonth.completedSteps}/${inspectedYearMonth.possibleSteps})`
          : ''
      }
      </span>`
    : `<span id="year-readout"></span>`;

  const gridLines = [0, 25, 50, 75, 100]
    .map((val) => {
      const y = padT + innerH - (val / 100) * innerH;
      return `<g>
        <line x1="${padL}" x2="${chartW - padR}" y1="${y}" y2="${y}" stroke="#1e293b" stroke-width="1" />
        <text x="${padL - 5}" y="${y + 3}" text-anchor="end" fill="#64748b" class="font-mono" font-size="9">${val}%</text>
      </g>`;
    })
    .join('');

  let dataLayer = '';
  if (state.yearChartType === 'bar') {
    dataLayer = yearCoords
      .map((m, idx) => {
        const barW = Math.min(26, m.slotW * 0.56);
        const barX = m.x - barW / 2;
        const barH = m.isFutureMonth ? 0 : Math.max(m.rate > 0 ? 4 : 0, (m.rate / 100) * innerH);
        const barY = padT + innerH - barH;
        const isSelected = m.monthIndex === state.viewMonth;
        return `<g data-hover-year="${idx}" data-click-year-month="${m.monthIndex}" style="cursor:pointer;">
          <rect x="${barX}" y="${padT}" width="${barW}" height="${innerH}" rx="4" fill="rgba(15,23,42,0.6)" />
          ${
            !m.isFutureMonth && barH > 0
              ? `<rect x="${barX}" y="${barY}" width="${barW}" height="${barH}" rx="4" fill="${
                  isSelected ? '#7DD3FC' : 'rgba(56,189,248,0.75)'
                }" />`
              : ''
          }
          <text x="${m.x}" y="${chartH - 5}" text-anchor="middle" fill="${
          isSelected ? '#7DD3FC' : '#64748b'
        }" font-weight="${isSelected ? '700' : '400'}" class="font-mono" font-size="9">${escapeHtml(m.label)}</text>
        </g>`;
      })
      .join('');
  } else {
    dataLayer = `${yearAreaPath ? `<path d="${yearAreaPath}" fill="url(#ctYearAreaGrad)" />` : ''}
      ${
        yearLinePath
          ? `<path d="${yearLinePath}" fill="none" stroke="#38BDF8" stroke-width="2.4" stroke-linecap="round" />`
          : ''
      }
      ${yearCoords
        .map((m, idx) => {
          const isSelected = m.monthIndex === state.viewMonth;
          return `<g data-hover-year="${idx}" data-click-year-month="${m.monthIndex}" style="cursor:pointer;">
            ${
              !m.isFutureMonth
                ? `<circle cx="${m.x}" cy="${m.y}" r="${isSelected ? 4.5 : 3}" fill="${
                    isSelected ? '#7DD3FC' : 'rgba(56,189,248,0.85)'
                  }" stroke="${isSelected ? '#0D1526' : 'none'}" stroke-width="${isSelected ? 2 : 0}" />`
                : ''
            }
            <text x="${m.x}" y="${chartH - 5}" text-anchor="middle" fill="${
            isSelected ? '#7DD3FC' : '#64748b'
          }" font-weight="${isSelected ? '700' : '400'}" class="font-mono" font-size="9">${escapeHtml(m.label)}</text>
            <circle cx="${m.x}" cy="${m.y}" r="13" fill="transparent" />
          </g>`;
        })
        .join('')}`;
  }

  const svgHTML = `<svg id="year-chart-svg" viewBox="0 0 ${chartW} ${chartH}" class="chart-svg" role="img" aria-label="Whole year consistency chart for ${state.viewYear}">
    <defs>
      <linearGradient id="ctYearAreaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0EA5E9" stop-opacity="0.4" />
        <stop offset="100%" stop-color="#0EA5E9" stop-opacity="0.02" />
      </linearGradient>
    </defs>
    ${gridLines}
    ${dataLayer}
  </svg>`;

  return { readoutHTML, svgHTML, overview };
}

function buildMonthChartSVGAndReadout(overview, monthLabel) {
  const chartW = 620;
  const chartH = 208;
  const padL = 32;
  const padR = 12;
  const padT = 8;
  const padB = 18;
  const innerW = chartW - padL - padR;
  const innerH = chartH - padT - padB;

  const activeSeries = overview.dailySeries.filter((d) => !d.isFuture);
  const totalDays = overview.dailySeries.length;
  const slotW = totalDays > 0 ? innerW / totalDays : innerW;

  const coords = activeSeries.map((pt) => ({
    ...pt,
    x:
      totalDays > 1
        ? padL + ((pt.dayNum - 1) / (totalDays - 1)) * innerW
        : padL + innerW / 2,
    barX: padL + (pt.dayNum - 1) * slotW + slotW * 0.16,
    barW: Math.max(4, slotW * 0.68),
    y: padT + innerH - (pt.rate / 100) * innerH,
  }));

  const hoveredPoint =
    state.hoveredDayIdx !== null && coords[state.hoveredDayIdx]
      ? coords[state.hoveredDayIdx]
      : coords[coords.length - 1] || null;

  let monthCurvePath = '';
  let monthStepPath = '';
  if (coords.length === 1) {
    monthCurvePath = `M ${coords[0].x} ${coords[0].y}`;
    monthStepPath = monthCurvePath;
  } else if (coords.length > 1) {
    monthCurvePath = `M ${coords[0].x} ${coords[0].y}`;
    monthStepPath = `M ${coords[0].x} ${coords[0].y}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i];
      const p1 = coords[i + 1];
      const mx = (p0.x + p1.x) / 2;
      monthCurvePath += ` C ${mx} ${p0.y}, ${mx} ${p1.y}, ${p1.x} ${p1.y}`;
      monthStepPath += ` L ${mx} ${p0.y} L ${mx} ${p1.y} L ${p1.x} ${p1.y}`;
    }
  }

  const baseY = padT + innerH;
  const monthCurveArea =
    coords.length > 0
      ? `${monthCurvePath} L ${coords[coords.length - 1].x} ${baseY} L ${coords[0].x} ${baseY} Z`
      : '';
  const monthStepArea =
    coords.length > 0
      ? `${monthStepPath} L ${coords[coords.length - 1].x} ${baseY} L ${coords[0].x} ${baseY} Z`
      : '';

  const readoutHTML = hoveredPoint
    ? `<span id="month-readout" class="font-mono tabular-nums" style="font-size:11px;color:var(--text-secondary);white-space:nowrap;flex-shrink:0;">
        ${escapeHtml(formatReadableDate(hoveredPoint.key))} · <span style="font-weight:700;color:var(--sky-400);">${hoveredPoint.rate}%</span> (${hoveredPoint.completedSteps}/${hoveredPoint.totalSteps})
      </span>`
    : `<span id="month-readout" style="font-size:10px;color:var(--text-secondary);flex-shrink:0;">No logs</span>`;

  const gridLines = [0, 25, 50, 75, 100]
    .map((val) => {
      const y = padT + innerH - (val / 100) * innerH;
      return `<g>
        <line x1="${padL}" x2="${chartW - padR}" y1="${y}" y2="${y}" stroke="#1e293b" stroke-width="1" />
        <text x="${padL - 5}" y="${y + 3}" text-anchor="end" fill="#64748b" class="font-mono" font-size="9">${val}%</text>
      </g>`;
    })
    .join('');

  const targetLine = `<line x1="${padL}" x2="${chartW - padR}" y1="${padT + innerH - 0.8 * innerH}" y2="${
    padT + innerH - 0.8 * innerH
  }" stroke="rgba(56,189,248,0.35)" stroke-dasharray="4 4" stroke-width="1" />`;

  let chartSeries = '';
  if (state.monthChartType === 'curve') {
    chartSeries = `${monthCurveArea ? `<path d="${monthCurveArea}" fill="url(#ctMonthAreaGrad)" />` : ''}
      ${
        monthCurvePath
          ? `<path d="${monthCurvePath}" fill="none" stroke="#38BDF8" stroke-width="2.3" stroke-linecap="round" />`
          : ''
      }
      ${coords
        .map((pt, idx) => {
          const isSelected = hoveredPoint && hoveredPoint.key === pt.key;
          return `<g data-hover-day="${idx}" style="cursor:pointer;">
            ${
              isSelected
                ? `<line x1="${pt.x}" x2="${pt.x}" y1="${padT}" y2="${padT + innerH}" stroke="rgba(56,189,248,0.4)" stroke-width="1" />`
                : ''
            }
            <circle cx="${pt.x}" cy="${pt.y}" r="${isSelected ? 4.5 : 2.5}" fill="${
            isSelected ? '#7DD3FC' : 'rgba(56,189,248,0.8)'
          }" stroke="${isSelected ? '#0D1526' : 'none'}" stroke-width="${isSelected ? 2 : 0}" />
            <circle cx="${pt.x}" cy="${pt.y}" r="10" fill="transparent" />
          </g>`;
        })
        .join('')}`;
  } else if (state.monthChartType === 'bar') {
    chartSeries = coords
      .map((pt, idx) => {
        const barH = Math.max(pt.rate > 0 ? 3 : 0, (pt.rate / 100) * innerH);
        const barY = padT + innerH - barH;
        const isSelected = hoveredPoint && hoveredPoint.key === pt.key;
        const fill = isSelected
          ? '#7DD3FC'
          : pt.rate === 100
          ? '#38BDF8'
          : 'rgba(56,189,248,0.7)';
        return `<g data-hover-day="${idx}" style="cursor:pointer;">
          <rect x="${pt.barX}" y="${padT}" width="${pt.barW}" height="${innerH}" rx="2.5" fill="rgba(15,23,42,0.5)" />
          ${barH > 0 ? `<rect x="${pt.barX}" y="${barY}" width="${pt.barW}" height="${barH}" rx="2.5" fill="${fill}" />` : ''}
        </g>`;
      })
      .join('');
  } else {
    chartSeries = `${monthStepArea ? `<path d="${monthStepArea}" fill="url(#ctMonthAreaGrad)" />` : ''}
      ${
        monthStepPath
          ? `<path d="${monthStepPath}" fill="none" stroke="#38BDF8" stroke-width="2.1" />`
          : ''
      }
      ${coords
        .map((pt, idx) => {
          const isSelected = hoveredPoint && hoveredPoint.key === pt.key;
          const size = isSelected ? 7 : 4;
          const half = size / 2;
          return `<g data-hover-day="${idx}" style="cursor:pointer;">
            <rect x="${pt.x - half}" y="${pt.y - half}" width="${size}" height="${size}" rx="1" fill="${
            isSelected ? '#7DD3FC' : 'rgba(56,189,248,0.85)'
          }" stroke="${isSelected ? '#0D1526' : 'none'}" stroke-width="${isSelected ? 1.5 : 0}" />
            <circle cx="${pt.x}" cy="${pt.y}" r="10" fill="transparent" />
          </g>`;
        })
        .join('')}`;
  }

  const xTicks = overview.dailySeries
    .filter((d) => d.dayNum === 1 || d.dayNum % 5 === 0 || d.dayNum === totalDays)
    .map((d) => {
      const x =
        totalDays > 1
          ? padL + ((d.dayNum - 1) / (totalDays - 1)) * innerW
          : padL + innerW / 2;
      return `<text x="${x}" y="${chartH - 5}" text-anchor="middle" fill="#64748b" class="font-mono" font-size="9">${
        d.dayNum < 10 ? `0${d.dayNum}` : d.dayNum
      }</text>`;
    })
    .join('');

  const svgHTML = `<svg id="month-chart-svg" viewBox="0 0 ${chartW} ${chartH}" class="chart-svg" role="img" aria-label="Monthly daily consistency analysis for ${escapeHtml(monthLabel)}">
    <defs>
      <linearGradient id="ctMonthAreaGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0EA5E9" stop-opacity="0.42" />
        <stop offset="100%" stop-color="#0EA5E9" stop-opacity="0.02" />
      </linearGradient>
    </defs>
    ${gridLines}
    ${targetLine}
    ${chartSeries}
    ${xTicks}
  </svg>`;

  return { readoutHTML, svgHTML };
}

function renderAnalyticsViewHTML() {
  const yearSeries = calculateYearOverview(
    state.habits,
    state.logs,
    state.viewYear,
    state.skipped,
    state.settings.streakSkipBridge
  );
  const overview = calculateMonthOverview(
    state.habits,
    state.logs,
    state.viewYear,
    state.viewMonth,
    state.skipped,
    state.settings.streakSkipBridge
  );
  const weekdayStats = calculateWeekdayBreakdown(
    state.habits,
    state.logs,
    state.viewYear,
    state.viewMonth,
    state.skipped,
    state.settings.weekStartsOn
  );
  const heatmapDays = calculateHeatmapGrid(state.habits, state.logs, 16, state.skipped);
  const habitLeaderboard = state.habits
    .map((habit) => ({
      habit,
      stats: calculateHabitStreaks(
        habit,
        state.logs,
        state.viewYear,
        state.viewMonth,
        state.skipped,
        state.settings.streakSkipBridge
      ),
    }))
    .sort(
      (a, b) =>
        b.stats.currentStreak - a.stats.currentStreak ||
        b.stats.monthRate - a.stats.monthRate
    );

  const monthLabel = getMonthLabel(state.viewYear, state.viewMonth);
  const yearChart = buildYearChartSVGAndReadout(yearSeries, overview);
  const monthChart = buildMonthChartSVGAndReadout(overview, monthLabel);

  const hoveredHeat =
    state.hoveredHeatIdx !== null ? heatmapDays[state.hoveredHeatIdx] : null;
  const heatColumns = [];
  for (let c = 0; c < heatmapDays.length; c += 7) {
    heatColumns.push(heatmapDays.slice(c, c + 7));
  }

  return `<section aria-label="Streak & Consistency Analytics" class="analytics-section">
    <div class="neon-card analytics-header-card">
      <div class="hint-desktop-only" style="font-size:12px;font-weight:500;color:var(--text-secondary);">
        ${overview.overallRate}% monthly consistency · ${overview.perfectDays} perfect days
      </div>

      <div style="display:flex;align-items:center;justify-content:center;gap:6px;">
        <button type="button" data-action="prev-month" aria-label="Previous month" class="month-nav-btn">
          ${iconSvg('chevron-left', '', 'width:16px;height:16px;')}
        </button>
        <span class="month-title">${escapeHtml(monthLabel)}</span>
        <button type="button" data-action="next-month" aria-label="Next month" class="month-nav-btn">
          ${iconSvg('chevron-right', '', 'width:16px;height:16px;')}
        </button>
      </div>

      <div class="month-right-slot font-mono tabular-nums" style="font-size:12px;color:var(--sky-400);">
        Top streak: ${overview.topCurrentStreak}d
      </div>
    </div>

    <div class="analytics-grid-12">
      <!-- Year Overview -->
      <div class="neon-card chart-card col-span-6">
        <div class="card-head-row" style="margin-bottom:6px;">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <h3 class="card-title-sm truncate">Year Overview · ${state.viewYear}</h3>
            <div data-menu-wrap="year" style="position:relative;flex-shrink:0;">
              <button type="button" data-action="toggle-graph-menu" data-menu="year" aria-haspopup="menu" aria-expanded="${
                state.openTypeMenu === 'year' ? 'true' : 'false'
              }" aria-label="Change year graph type" class="graph-type-btn">
                <span style="text-transform:capitalize;">${state.yearChartType}</span>
                ${iconSvg('chevron-down', '', 'width:12px;height:12px;')}
              </button>
              ${
                state.openTypeMenu === 'year'
                  ? `<div role="menu" class="graph-menu-popover">
                      ${['bar', 'curve']
                        .map(
                          (opt) => `<button type="button" role="menuitem" data-action="set-year-graph" data-type="${opt}" class="graph-menu-item ${
                            state.yearChartType === opt ? 'is-selected' : ''
                          }">${opt === 'bar' ? 'Bar' : 'Curve'}</button>`
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            </div>
          </div>
          ${yearChart.readoutHTML}
        </div>
        <div id="year-chart-wrap">${yearChart.svgHTML}</div>
      </div>

      <!-- Month Graph Analysis -->
      <div class="neon-card chart-card col-span-6">
        <div class="card-head-row" style="margin-bottom:6px;">
          <div style="display:flex;align-items:center;gap:8px;min-width:0;">
            <h3 class="card-title-sm truncate">Month Graph · ${escapeHtml(monthLabel)}</h3>
            <div data-menu-wrap="month" style="position:relative;flex-shrink:0;">
              <button type="button" data-action="toggle-graph-menu" data-menu="month" aria-haspopup="menu" aria-expanded="${
                state.openTypeMenu === 'month' ? 'true' : 'false'
              }" aria-label="Change month graph type" class="graph-type-btn">
                <span style="text-transform:capitalize;">${state.monthChartType}</span>
                ${iconSvg('chevron-down', '', 'width:12px;height:12px;')}
              </button>
              ${
                state.openTypeMenu === 'month'
                  ? `<div role="menu" class="graph-menu-popover">
                      ${[
                        { id: 'curve', label: 'Curve' },
                        { id: 'bar', label: 'Bar' },
                        { id: 'step', label: 'Step' },
                      ]
                        .map(
                          (opt) => `<button type="button" role="menuitem" data-action="set-month-graph" data-type="${
                            opt.id
                          }" class="graph-menu-item ${
                            state.monthChartType === opt.id ? 'is-selected' : ''
                          }">${opt.label}</button>`
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            </div>
          </div>
          ${monthChart.readoutHTML}
        </div>
        <div id="month-chart-wrap">${monthChart.svgHTML}</div>
      </div>
    </div>

    <div class="analytics-grid-12">
      <!-- Habit Streak Momentum -->
      <div class="neon-card col-span-4" style="padding:14px;">
        <div class="card-head-row" style="margin-bottom:10px;">
          <div>
            <h3 class="card-title-sm">Habit Streak Momentum</h3>
            <p class="card-sub-sm">Current vs best streak</p>
          </div>
          <span class="font-mono tabular-nums" style="font-size:11px;color:var(--sky-400);">${state.habits.length} habits</span>
        </div>
        ${
          habitLeaderboard.length === 0
            ? `<p style="font-size:12px;color:var(--text-secondary);padding:24px 0;text-align:center;">
                Create habits in Tasks List to compare streaks.
              </p>`
            : `<div style="display:flex;flex-direction:column;gap:10px;">
                ${habitLeaderboard
                  .map(({ habit, stats }) => {
                    const maxScale = Math.max(30, stats.bestStreak);
                    const bestW = Math.min(100, Math.round((stats.bestStreak / maxScale) * 100));
                    const currW = Math.min(100, Math.round((stats.currentStreak / maxScale) * 100));
                    return `<div style="display:flex;flex-direction:column;gap:4px;">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                        <div style="display:flex;align-items:center;gap:6px;min-width:0;">
                          <span aria-hidden="true" class="habit-emoji" style="font-size:14px;flex-shrink:0;">${escapeHtml(resolveHabitEmoji(habit.icon))}</span>
                          <span class="truncate" style="font-size:12px;font-weight:600;color:var(--text-primary);">${escapeHtml(habit.name)}</span>
                        </div>
                        <div class="font-mono tabular-nums" style="display:flex;align-items:center;gap:8px;font-size:11px;flex-shrink:0;">
                          <span style="font-weight:700;color:var(--sky-400);">${stats.currentStreak}d</span>
                          <span style="color:var(--text-muted);">/${stats.bestStreak}d</span>
                          <span style="color:#cbd5e1;font-weight:600;width:32px;text-align:right;">${stats.monthRate}%</span>
                        </div>
                      </div>
                      <div class="streak-track">
                        <div class="streak-bar-best" style="width:${bestW}%;"></div>
                        <div class="streak-bar-curr neon-cell-glow" style="width:${currW}%;"></div>
                      </div>
                    </div>`;
                  })
                  .join('')}
              </div>`
        }
      </div>

      <!-- Weekday Rhythm -->
      <div class="neon-card col-span-4" style="padding:14px;display:flex;flex-direction:column;justify-content:space-between;">
        <div>
          <h3 class="card-title-sm">Weekday Rhythm</h3>
          <p class="card-sub-sm">Average score by day of week</p>
        </div>
        <div class="weekday-grid">
          ${weekdayStats
            .map((w) => {
              const fillStyle =
                w.rate >= 80
                  ? 'background:var(--sky-400);'
                  : w.rate >= 50
                  ? 'background:rgba(56,189,248,0.7);'
                  : 'background:rgba(56,189,248,0.35);';
              const glowClass = w.rate >= 80 ? 'neon-cell-glow' : '';
              return `<div class="weekday-col">
                <span class="font-mono tabular-nums" style="font-size:10px;font-weight:600;color:#cbd5e1;">${w.rate}%</span>
                <div class="weekday-bar-wrap">
                  <div class="weekday-bar-fill ${glowClass}" style="height:${Math.max(w.rate, 4)}%;${fillStyle}"></div>
                </div>
                <span style="font-size:10px;font-weight:500;color:var(--text-secondary);">${escapeHtml(w.label)}</span>
              </div>`;
            })
            .join('')}
        </div>
      </div>

      <!-- 16-Week Matrix -->
      <div class="neon-card col-span-4" style="padding:14px;display:flex;flex-direction:column;justify-content:space-between;">
        <div style="display:flex;flex-wrap:wrap;align-items:flex-start;justify-content:space-between;gap:6px;margin-bottom:10px;">
          <div style="min-width:0;">
            <h3 class="card-title-sm">16-Week Matrix</h3>
            <p id="heat-readout" class="card-sub-sm truncate">${
              hoveredHeat && !hoveredHeat.isFuture
                ? `${escapeHtml(formatReadableDate(hoveredHeat.key))} · ${hoveredHeat.rate}%`
                : 'Last 112 days'
            }</p>
          </div>
          <div style="display:flex;align-items:center;gap:4px;font-size:9px;color:var(--text-secondary);flex-shrink:0;">
            <span>0%</span>
            <span style="width:10px;height:10px;border-radius:2px;background:#0f172a;border:1px solid #1e293b;"></span>
            <span style="width:10px;height:10px;border-radius:2px;background:rgba(56,189,248,0.3);"></span>
            <span style="width:10px;height:10px;border-radius:2px;background:rgba(56,189,248,0.65);"></span>
            <span style="width:10px;height:10px;border-radius:2px;background:var(--sky-400);"></span>
            <span>100%</span>
          </div>
        </div>

        <div class="heat-grid">
          ${heatColumns
            .map((col, colIdx) => {
              const cells = col
                .map((cell, rowIdx) => {
                  const globalIdx = colIdx * 7 + rowIdx;
                  let styleStr = 'background:#0f172a;border:1px solid rgba(30,41,59,0.8);';
                  let extraClass = '';
                  if (cell.isFuture) {
                    styleStr = 'background:transparent;border:1px dashed rgba(30,41,59,0.4);';
                  } else if (cell.rate === 100) {
                    styleStr = 'background:var(--sky-400);';
                    extraClass = 'neon-cell-glow';
                  } else if (cell.rate >= 70) {
                    styleStr = 'background:rgba(56,189,248,0.7);';
                  } else if (cell.rate >= 40) {
                    styleStr = 'background:rgba(56,189,248,0.4);';
                  } else if (cell.rate > 0) {
                    styleStr = 'background:rgba(56,189,248,0.2);';
                  }
                  const aria = cell.isFuture
                    ? `${cell.key} upcoming`
                    : `${cell.key}: ${cell.rate}% completion`;
                  const tip = cell.isFuture
                    ? `${formatReadableDate(cell.key)} (upcoming)`
                    : `${formatReadableDate(cell.key)}: ${cell.rate}%`;
                  return `<button type="button" ${cell.isFuture ? 'disabled' : ''} data-hover-heat="${globalIdx}" aria-label="${escapeHtml(aria)}" title="${escapeHtml(tip)}" class="heat-cell ${extraClass}" style="${styleStr}"></button>`;
                })
                .join('');
              return `<div class="heat-col">${cells}</div>`;
            })
            .join('')}
        </div>
      </div>
    </div>
  </section>`;
}

// ---------- Modals ----------

function renderDayInspectorModalHTML() {
  if (!state.inspector) return '';
  const habit = state.habits.find((h) => h.id === state.inspector.habitId);
  if (!habit) return '';
  const dateKey = state.inspector.dateKey;
  const st = getHabitDayStatus(habit, state.logs, dateKey, state.skipped);
  const isSkipped = !!(state.skipped[dateKey] && state.skipped[dateKey][habit.id]);

  return `<div class="modal-backdrop" data-action="close-inspector-backdrop">
    <div role="dialog" aria-modal="true" aria-labelledby="day-inspector-title" class="modal-panel modal-panel--md">
      <div class="modal-handle"></div>
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;">
        <div style="display:flex;align-items:center;gap:10px;min-width:0;">
          <div style="width:36px;height:36px;border-radius:12px;border:1px solid rgba(14,165,233,0.25);background:rgba(14,165,233,0.1);display:flex;align-items:center;justify-content:center;flex-shrink:0;font-size:18px;">
            ${escapeHtml(resolveHabitEmoji(habit.icon))}
          </div>
          <div style="min-width:0;">
            <h3 id="day-inspector-title" class="truncate" style="font-size:15px;font-weight:700;color:#ffffff;">${escapeHtml(habit.name)}</h3>
            <p style="font-size:12px;color:var(--text-secondary);">
              ${escapeHtml(formatReadableDate(dateKey))}${dateKey === getTodayKey() ? ' · Today' : ''}
            </p>
          </div>
        </div>
        <button type="button" data-action="close-inspector" aria-label="Close day checklist" class="modal-close-btn">
          ${iconSvg('x', '', 'width:16px;height:16px;')}
        </button>
      </div>

      <div style="margin-top:14px;display:flex;flex-direction:column;gap:6px;">
        ${habit.steps
          .map((step) => {
            const done = !!(state.logs[dateKey]?.[habit.id]?.includes(step.id));
            return `<button type="button" data-action="toggle-inspector-step" data-step-id="${escapeHtml(step.id)}" style="width:100%;min-height:42px;display:flex;align-items:center;gap:10px;border-radius:12px;border:1px solid ${
              done ? 'rgba(14,165,233,0.6)' : '#1e293b'
            };background:${done ? 'rgba(14,165,233,0.1)' : 'rgba(15,23,42,0.6)'};padding:8px 12px;text-align:left;color:${
              done ? '#ffffff' : '#cbd5e1'
            };">
              <span class="${done ? 'neon-cell-glow' : ''}" style="width:20px;height:20px;border-radius:6px;display:flex;align-items:center;justify-content:center;flex-shrink:0;${
              done
                ? 'background:var(--sky-400);color:#020617;'
                : 'border:1px solid #334155;background:#020617;'
            }">
                ${done ? iconSvg('check', '', 'width:14px;height:14px;stroke-width:2.8;') : ''}
              </span>
              <span style="font-size:13px;font-weight:500;${done ? 'text-decoration:line-through;opacity:0.75;' : ''}">
                ${escapeHtml(step.title)}
              </span>
            </button>`;
          })
          .join('')}
      </div>

      <div style="margin-top:16px;display:flex;flex-wrap:wrap;align-items:center;gap:8px;">
        <button type="button" data-action="inspector-complete-all" class="btn-primary-sky neon-cta-glow" style="flex:1;min-height:40px;padding:8px 14px;font-size:13px;">
          ${iconSvg('sparkles', '', 'width:16px;height:16px;')}
          <span>${st.isComplete ? 'Clear All' : 'Complete All'}</span>
        </button>
        <button type="button" data-action="inspector-skip" style="min-height:40px;border-radius:12px;border:1px solid rgba(245,158,11,0.6);background:rgba(245,158,11,0.1);padding:8px 14px;font-size:13px;font-weight:600;color:var(--amber-300);">
          ${isSkipped ? 'Unskip' : 'Skip (-)'}
        </button>
        <button type="button" data-action="close-inspector" class="btn-outline-slate" style="min-height:40px;padding:8px 14px;font-size:13px;font-weight:500;">
          Done
        </button>
      </div>
    </div>
  </div>`;
}

function renderHabitModalHTML() {
  const m = state.habitModal;
  if (!m) return '';
  const isEdit = !!m.editingHabitId;
  const resolvedIcon = resolveHabitEmoji(m.icon);

  return `<div class="modal-backdrop" data-action="close-habit-modal-backdrop">
    <div role="dialog" aria-modal="true" aria-labelledby="habit-modal-title" class="modal-panel modal-panel--lg">
      <div class="modal-handle"></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
        <h2 id="habit-modal-title" style="font-size:17px;font-weight:700;color:#ffffff;">
          ${isEdit ? 'Edit Habit & Tasks' : 'New Consistency Habit'}
        </h2>
        <button type="button" data-action="close-habit-modal" aria-label="Close modal" class="modal-close-btn">
          ${iconSvg('x', '', 'width:16px;height:16px;')}
        </button>
      </div>

      <form data-form="save-habit" style="margin-top:16px;display:flex;flex-direction:column;gap:16px;">
        <div>
          <label for="habit-name-input" style="display:block;font-size:12px;font-weight:600;color:#cbd5e1;margin-bottom:4px;">Habit Name</label>
          <input id="habit-name-input" type="text" data-input="modal-habit-name" value="${escapeHtml(m.name)}" placeholder="e.g., Morning Discipline, Daily Study" class="modal-input" />
          ${m.error ? `<p id="habit-modal-error" style="margin-top:4px;font-size:12px;color:var(--rose-500);">${escapeHtml(m.error)}</p>` : ''}
        </div>

        <div>
          <span style="display:block;font-size:12px;font-weight:600;color:#cbd5e1;margin-bottom:4px;">Category</span>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;">
            ${HABIT_CATEGORIES.map((cat) => {
              const active = m.category === cat;
              return `<button type="button" data-action="modal-set-category" data-category="${escapeHtml(cat)}" style="min-height:34px;border-radius:8px;font-size:12px;${
                active
                  ? 'background:var(--sky-500);color:#020617;font-weight:600;'
                  : 'border:1px solid #1e293b;background:rgba(15,23,42,0.6);color:#cbd5e1;font-weight:500;'
              }">${escapeHtml(cat)}</button>`;
            }).join('')}
          </div>
        </div>

        <div>
          <div class="card-head-row" style="margin-bottom:6px;">
            <span style="font-size:12px;font-weight:600;color:#cbd5e1;">Emoji Icon</span>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:11px;color:var(--text-secondary);">
              <span>Custom:</span>
              <input type="text" data-input="modal-custom-icon" value="${escapeHtml(m.icon)}" maxlength="6" aria-label="Custom emoji icon" style="width:48px;height:28px;border-radius:8px;border:1px solid #1e293b;background:#0f172a;text-align:center;font-size:14px;color:#fff;" />
            </label>
          </div>
          <div class="emoji-grid">
            ${HABIT_ICON_OPTIONS.map((opt) => {
              const selected = resolvedIcon === opt.id;
              return `<button type="button" data-action="modal-set-icon" data-icon="${escapeHtml(opt.id)}" title="${escapeHtml(opt.label)}" aria-label="${escapeHtml(opt.label)}" class="emoji-opt-btn ${selected ? 'is-selected neon-cell-glow' : ''}">
                <span aria-hidden="true" style="font-size:16px;line-height:1;">${opt.id}</span>
              </button>`;
            }).join('')}
          </div>
        </div>

        <div>
          <div class="card-head-row" style="margin-bottom:6px;">
            <span style="font-size:12px;font-weight:600;color:#cbd5e1;">Sub-Tasks / Steps (Optional)</span>
            <span class="font-mono" style="font-size:11px;color:var(--text-muted);">
              ${m.steps.length === 0 ? 'Single-toggle habit' : `${m.steps.length} tasks`}
            </span>
          </div>

          ${
            m.steps.length > 0
              ? `<div style="margin-bottom:10px;display:flex;flex-direction:column;gap:6px;">
                  ${m.steps
                    .map(
                      (step, idx) => `<div style="display:flex;align-items:center;gap:8px;border-radius:12px;border:1px solid #1e293b;background:rgba(15,23,42,0.6);padding:6px 10px;">
                        <span class="font-mono" style="font-size:12px;color:var(--sky-400);width:20px;text-align:center;flex-shrink:0;">${idx + 1}.</span>
                        <input type="text" data-input="modal-step-title" data-step-id="${escapeHtml(step.id)}" value="${escapeHtml(step.title)}" style="flex:1;min-width:0;background:transparent;border:none;font-size:13px;color:#f1f5f9;" />
                        <button type="button" data-action="modal-move-step" data-step-idx="${idx}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} aria-label="Move step up" class="btn-icon-muted" style="min-width:28px;min-height:28px;">
                          ${iconSvg('arrow-up', '', 'width:14px;height:14px;')}
                        </button>
                        <button type="button" data-action="modal-move-step" data-step-idx="${idx}" data-dir="1" ${idx === m.steps.length - 1 ? 'disabled' : ''} aria-label="Move step down" class="btn-icon-muted" style="min-width:28px;min-height:28px;">
                          ${iconSvg('arrow-down', '', 'width:14px;height:14px;')}
                        </button>
                        <button type="button" data-action="modal-remove-step" data-step-id="${escapeHtml(step.id)}" aria-label="Remove step ${escapeHtml(step.title)}" class="btn-icon-muted is-danger" style="min-width:28px;min-height:28px;">
                          ${iconSvg('trash', '', 'width:14px;height:14px;')}
                        </button>
                      </div>`
                    )
                    .join('')}
                </div>`
              : ''
          }

          <div style="display:flex;gap:8px;">
            <input type="text" data-input="modal-new-step" value="${escapeHtml(m.newStepTitle)}" placeholder="Add task (e.g. Walk for 10 mins)" class="modal-input" style="flex:1;min-height:38px;font-size:13px;" />
            <button type="button" data-action="modal-add-step" class="btn-outline-sky" style="min-height:38px;padding:0 12px;border-radius:12px;font-size:12px;">
              ${iconSvg('plus', '', 'width:14px;height:14px;')}
              <span>Add</span>
            </button>
          </div>

          <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;">
            ${STEP_SUGGESTIONS.filter(
              (sug) => !m.steps.some((s) => s.title.toLowerCase() === sug.toLowerCase())
            )
              .map(
                (sug) => `<button type="button" data-action="modal-add-suggestion" data-title="${escapeHtml(sug)}" style="border-radius:8px;border:1px solid #1e293b;background:rgba(15,23,42,0.5);padding:4px 8px;font-size:11px;font-weight:500;color:#cbd5e1;">+ ${escapeHtml(sug)}</button>`
              )
              .join('')}
          </div>
        </div>

        <div style="padding-top:10px;border-top:1px solid #1e293b;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;">
          ${
            isEdit
              ? m.confirmDelete
                ? `<div style="display:flex;align-items:center;gap:8px;">
                    <button type="button" data-action="modal-confirm-delete" class="btn-danger" style="min-height:36px;padding:0 12px;border-radius:12px;font-size:12px;">Confirm Delete</button>
                    <button type="button" data-action="modal-cancel-delete" style="min-height:36px;border-radius:12px;border:1px solid #334155;padding:0 12px;font-size:12px;font-weight:500;color:#cbd5e1;">Cancel</button>
                  </div>`
                : `<button type="button" data-action="modal-ask-delete" style="min-height:36px;display:inline-flex;align-items:center;gap:6px;border-radius:12px;padding:0 10px;font-size:12px;font-weight:600;color:var(--rose-400);">
                    ${iconSvg('trash', '', 'width:14px;height:14px;')}
                    <span>Delete</span>
                  </button>`
              : '<span></span>'
          }
          <div style="display:flex;align-items:center;gap:8px;margin-left:auto;">
            <button type="button" data-action="close-habit-modal" class="btn-outline-slate" style="min-height:40px;padding:0 16px;font-size:13px;font-weight:500;">Cancel</button>
            <button type="submit" class="btn-primary-sky neon-cta-glow" style="min-height:40px;padding:0 20px;font-size:13px;">
              ${isEdit ? 'Save Changes' : 'Create Habit'}
            </button>
          </div>
        </div>
      </form>
    </div>
  </div>`;
}

function renderSettingsModalHTML() {
  if (!state.settingsOpen) return '';
  const habitCount = state.habits.length;
  const loggedDaysCount = Object.keys(state.logs).length;

  return `<div class="modal-backdrop" data-action="close-settings-backdrop">
    <div role="dialog" aria-modal="true" aria-labelledby="settings-modal-title" class="modal-panel modal-panel--xl" style="display:flex;flex-direction:column;gap:16px;">
      <div class="modal-handle"></div>

      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding-bottom:8px;border-bottom:1px solid #1e293b;">
        <div>
          <h2 id="settings-modal-title" style="font-size:17px;font-weight:700;color:#ffffff;">Settings & Backup</h2>
          <p style="font-size:12px;color:var(--text-secondary);">Preferences, offline storage, and portable backups</p>
        </div>
        <button type="button" data-action="close-settings" aria-label="Close settings" class="modal-close-btn">
          ${iconSvg('x', '', 'width:16px;height:16px;')}
        </button>
      </div>

      <div class="settings-box">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            ${iconSvg('shield-check', '', 'width:16px;height:16px;color:var(--sky-400);flex-shrink:0;')}
            <div style="min-width:0;">
              <p style="font-size:13px;font-weight:600;color:#ffffff;">Offline Device Storage</p>
              <p class="font-mono tabular-nums" style="font-size:11px;color:var(--text-secondary);">
                ${habitCount} habits · ${loggedDaysCount} logged days
              </p>
            </div>
          </div>
          ${renderPWAButtonHTML(true)}
        </div>
      </div>

      <div class="settings-box" style="display:flex;flex-direction:column;gap:12px;">
        <h3 style="font-size:12px;font-weight:700;color:#cbd5e1;">Tracker & Streak Rules</h3>

        <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;">
          <div>
            <span style="display:block;font-size:13px;font-weight:500;color:#f1f5f9;">Preserve streak on skipped days (-)</span>
            <span style="display:block;font-size:11px;color:var(--text-secondary);">Tap-and-hold skips bridge streaks instead of resetting to 0</span>
          </div>
          <input type="checkbox" data-input="setting-skip-bridge" ${state.settings.streakSkipBridge ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--sky-500);cursor:pointer;" />
        </label>

        <label style="display:flex;align-items:center;justify-content:space-between;gap:12px;cursor:pointer;padding-top:8px;border-top:1px solid #1e293b;">
          <div>
            <span style="display:block;font-size:13px;font-weight:500;color:#f1f5f9;">Show Mood, Pulse & Motivation Panel</span>
            <span style="display:block;font-size:11px;color:var(--text-secondary);">Display daily mood check-in and insights beside Tracker</span>
          </div>
          <input type="checkbox" data-input="setting-show-sidebar" ${state.settings.showTrackerSidebar ? 'checked' : ''} style="width:16px;height:16px;accent-color:var(--sky-500);cursor:pointer;" />
        </label>

        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:8px;border-top:1px solid #1e293b;">
          <div>
            <span style="display:block;font-size:13px;font-weight:500;color:#f1f5f9;">Week Starts On</span>
            <span style="display:block;font-size:11px;color:var(--text-secondary);">Used in Analytics Weekday Rhythm chart</span>
          </div>
          <div style="display:inline-flex;border-radius:8px;border:1px solid #1e293b;background:var(--bg-card);padding:2px;">
            ${['mon', 'sun']
              .map(
                (day) => `<button type="button" data-action="setting-week-start" data-day="${day}" style="padding:4px 10px;border-radius:6px;font-size:12px;font-weight:600;${
                  state.settings.weekStartsOn === day
                    ? 'background:var(--sky-500);color:#020617;'
                    : 'color:var(--text-secondary);'
                }">${day === 'mon' ? 'Mon' : 'Sun'}</button>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <div class="settings-box" style="display:flex;flex-direction:column;gap:12px;">
        <div>
          <h3 style="font-size:12px;font-weight:700;color:#cbd5e1;">Backup & Export</h3>
          <p style="font-size:11px;color:var(--text-secondary);">
            Export full JSON backup, download monthly CSV spreadsheet, or restore data.
          </p>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" data-action="export-json" class="btn-primary-sky neon-cta-glow" style="min-height:36px;padding:6px 12px;font-size:12px;">
            ${iconSvg('download', '', 'width:14px;height:14px;')}
            <span>Export JSON</span>
          </button>
          <button type="button" data-action="export-csv" class="btn-outline-slate" style="min-height:36px;padding:6px 12px;font-size:12px;">
            ${iconSvg('spreadsheet', '', 'width:14px;height:14px;color:var(--sky-400);')}
            <span>Export CSV</span>
          </button>
          <input id="import-json-input" type="file" accept="application/json,.json" class="hidden" />
          <button type="button" data-action="trigger-import" class="btn-outline-slate" style="min-height:36px;padding:6px 12px;font-size:12px;">
            ${iconSvg('upload', '', 'width:14px;height:14px;color:var(--sky-400);')}
            <span>Import JSON</span>
          </button>
        </div>

        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding-top:8px;border-top:1px solid #1e293b;">
          <button type="button" data-action="restore-starter" class="btn-outline-slate" style="min-height:34px;border-radius:8px;padding:4px 12px;font-size:12px;">
            ${iconSvg('rotate-ccw', '', 'width:14px;height:14px;color:var(--sky-400);')}
            <span>Restore Sample Data</span>
          </button>
          ${
            state.settingsConfirmClear
              ? `<div style="display:flex;align-items:center;gap:6px;">
                  <button type="button" data-action="confirm-clear-all" class="btn-danger" style="min-height:34px;padding:4px 12px;font-size:12px;">Confirm Clear All</button>
                  <button type="button" data-action="cancel-clear-all" style="min-height:34px;border-radius:8px;border:1px solid #334155;padding:4px 10px;font-size:12px;color:#cbd5e1;">Cancel</button>
                </div>`
              : `<button type="button" data-action="ask-clear-all" style="min-height:34px;display:inline-flex;align-items:center;gap:6px;border-radius:8px;border:1px solid rgba(244,63,94,0.3);padding:4px 12px;font-size:12px;font-weight:600;color:var(--rose-400);">
                  ${iconSvg('trash', '', 'width:14px;height:14px;')}
                  <span>Clear All Data</span>
                </button>`
          }
        </div>

        ${
          state.settingsFeedback
            ? `<p style="font-size:12px;font-weight:500;color:${
                state.settingsFeedback.type === 'ok' ? 'var(--sky-400)' : 'var(--rose-400)'
              };">${escapeHtml(state.settingsFeedback.msg)}</p>`
            : ''
        }
      </div>
    </div>
  </div>`;
}

function renderIOSGuideModalHTML() {
  if (!state.showIOSGuide) return '';
  return `<div class="modal-backdrop" data-action="close-ios-guide-backdrop" style="padding:16px;">
    <div class="modal-panel modal-panel--sm" style="border-radius:16px;padding:24px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;">
        <h3 style="font-size:16px;font-weight:600;color:#f1f5f9;">Install on iPhone or iPad</h3>
        <button type="button" data-action="close-ios-guide" aria-label="Close instructions" class="modal-close-btn">
          ${iconSvg('x', '', 'width:16px;height:16px;')}
        </button>
      </div>
      <ol style="margin:16px 0 0;padding:0;list-style:none;display:flex;flex-direction:column;gap:12px;font-size:14px;color:#cbd5e1;">
        <li style="display:flex;gap:10px;">
          <span class="font-mono" style="font-weight:600;color:var(--sky-400);">1.</span>
          <span>Tap the <strong>Share</strong> icon in your Safari toolbar.</span>
        </li>
        <li style="display:flex;gap:10px;">
          <span class="font-mono" style="font-weight:600;color:var(--sky-400);">2.</span>
          <span>Scroll down and select <strong>Add to Home Screen</strong> for offline access.</span>
        </li>
      </ol>
      <button type="button" data-action="close-ios-guide" class="btn-primary-sky" style="margin-top:20px;width:100%;min-height:44px;font-size:14px;color:#fff;background:var(--sky-600);">
        Got it
      </button>
    </div>
  </div>`;
}

// ---------- Main Render ----------

function renderApp() {
  const root = document.getElementById('root');
  if (!root) return;

  const scaleIdx = Math.max(
    0,
    TABLE_SCALE_PRESETS.findIndex((p) => p.key === state.tableScale)
  );
  const currentPreset = TABLE_SCALE_PRESETS[scaleIdx] || TABLE_SCALE_PRESETS[3];
  const currentMeta = NAV_ITEMS.find((n) => n.id === state.activeView) || NAV_ITEMS[0];

  const mobileNavIcon = (id, active) => {
    const iconName = id === 'tracker' ? 'calendar' : id === 'tasks' ? 'list' : 'chart';
    return iconSvg(
      iconName,
      '',
      `width:16px;height:16px;color:${active ? 'var(--sky-400)' : 'var(--text-secondary)'};`
    );
  };

  let activeViewHTML = '';
  if (state.activeView === 'tracker') activeViewHTML = renderTrackerViewHTML();
  else if (state.activeView === 'tasks') activeViewHTML = renderTasksViewHTML();
  else activeViewHTML = renderAnalyticsViewHTML();

  const headerHTML = `<header class="app-header">
    <div class="header-inner">
      <button type="button" data-action="go-tracker" class="brand-btn">
        ${svgBrandMark('brand-mark')}
        <span>Consistency Tracker</span>
      </button>

      <nav aria-label="Primary navigation" class="desktop-nav">
        ${NAV_ITEMS.map((item) => {
          const active = state.activeView === item.id;
          return `<button type="button" data-action="switch-view" data-view="${item.id}" class="desktop-nav-btn ${
            active ? 'is-active' : ''
          }">
            ${escapeHtml(item.label)}
            ${active ? '<span aria-hidden="true" class="desktop-nav-underline"></span>' : ''}
          </button>`;
        }).join('')}
      </nav>

      <div class="header-actions">
        <button type="button" data-action="toggle-tilt" aria-pressed="${
          state.isTilted ? 'true' : 'false'
        }" aria-label="${
    state.isTilted ? 'Reset screen tilt' : 'Tilt screen 90 degrees'
  }" title="${
    state.isTilted ? 'Click to un-tilt view' : 'Tilt view 90°'
  }" class="icon-square-btn tilt-btn-mobile ${state.isTilted ? 'is-tilted neon-cta-glow' : ''}">
          ${svgTiltScreen(state.isTilted)}
        </button>

        <button type="button" data-action="open-settings" aria-label="Open Settings & Backup" title="Settings & Backup" class="icon-square-btn settings-header-btn">
          ${iconSvg('settings', '', 'width:16px;height:16px;')}
        </button>
      </div>
    </div>
  </header>`;

  const contextRowHTML = `<div class="context-row">
    <div class="context-title-wrap">
      <h1 class="context-title truncate">${escapeHtml(currentMeta.title)}</h1>
      <p class="context-subtitle truncate">${escapeHtml(currentMeta.subtitle)}</p>
    </div>

    <div class="context-controls">
      ${renderPWAButtonHTML(true)}
      ${
        state.activeView === 'tracker'
          ? `<div class="table-size-wrap">
              <span class="table-size-label">
                <span class="label-mobile">Size</span>
                <span class="label-desktop">Table Size</span>
              </span>
              <div role="group" aria-label="Adjust tracker table size" title="Table Size" class="table-size-stepper">
                <button type="button" data-action="table-size-step" data-delta="-1" ${
                  scaleIdx === 0 ? 'disabled' : ''
                } aria-label="Decrease table size" class="stepper-btn">
                  ${iconSvg('minus', '', 'width:12px;height:12px;')}
                </button>
                <span class="stepper-value tabular-nums">${escapeHtml(currentPreset.label)}</span>
                <button type="button" data-action="table-size-step" data-delta="1" ${
                  scaleIdx === TABLE_SCALE_PRESETS.length - 1 ? 'disabled' : ''
                } aria-label="Increase table size" class="stepper-btn">
                  ${iconSvg('plus', '', 'width:12px;height:12px;')}
                </button>
              </div>
            </div>`
          : ''
      }
    </div>
  </div>`;

  const mobileNavHTML = `<nav aria-label="Mobile navigation" class="mobile-nav">
    <div class="mobile-nav-grid">
      ${NAV_ITEMS.map((item) => {
        const active = state.activeView === item.id;
        return `<button type="button" data-action="switch-view" data-view="${item.id}" class="mobile-nav-btn">
          ${mobileNavIcon(item.id, active)}
          <span style="font-size:10px;letter-spacing:-0.01em;font-weight:${
            active ? '600' : '500'
          };color:${active ? 'var(--sky-400)' : 'var(--text-secondary)'};">
            ${escapeHtml(item.label)}
          </span>
        </button>`;
      }).join('')}
    </div>
  </nav>`;

  const offlineToastHTML = !state.isOnline
    ? `<div role="status" aria-live="polite" class="offline-toast">
        ${iconSvg('wifi-off', '', 'width:14px;height:14px;color:var(--sky-400);flex-shrink:0;')}
        <span>Offline mode active — changes saved locally</span>
      </div>`
    : '';

  // Preserve scroll position of matrix table across re-renders
  const prevMatrixScroll = root.querySelector('.matrix-scroll-x')?.scrollLeft ?? null;

  root.innerHTML = `<div class="${state.isTilted ? 'app-shell--tilted' : 'app-shell'}">
    ${headerHTML}
    <div class="${state.isTilted ? 'app-viewport--tilted matrix-scroll' : 'app-viewport'}">
      <main class="app-main">
        ${contextRowHTML}
        ${activeViewHTML}
      </main>
    </div>
    ${mobileNavHTML}
    ${renderDayInspectorModalHTML()}
    ${renderHabitModalHTML()}
    ${renderSettingsModalHTML()}
    ${renderIOSGuideModalHTML()}
    ${offlineToastHTML}
  </div>`;

  if (prevMatrixScroll !== null) {
    const newMatrixScroll = root.querySelector('.matrix-scroll-x');
    if (newMatrixScroll) newMatrixScroll.scrollLeft = prevMatrixScroll;
  }
}

// Lightweight targeted Analytics chart updates (avoids tearing down mouse hover targets unnecessarily)
function updateYearChartOnly() {
  const yearSeries = calculateYearOverview(
    state.habits,
    state.logs,
    state.viewYear,
    state.skipped,
    state.settings.streakSkipBridge
  );
  const overview = calculateMonthOverview(
    state.habits,
    state.logs,
    state.viewYear,
    state.viewMonth,
    state.skipped,
    state.settings.streakSkipBridge
  );
  const { readoutHTML, svgHTML } = buildYearChartSVGAndReadout(yearSeries, overview);
  const readoutEl = document.getElementById('year-readout');
  const wrapEl = document.getElementById('year-chart-wrap');
  if (readoutEl) readoutEl.outerHTML = readoutHTML;
  if (wrapEl) wrapEl.innerHTML = svgHTML;
}

function updateMonthChartOnly() {
  const overview = calculateMonthOverview(
    state.habits,
    state.logs,
    state.viewYear,
    state.viewMonth,
    state.skipped,
    state.settings.streakSkipBridge
  );
  const monthLabel = getMonthLabel(state.viewYear, state.viewMonth);
  const { readoutHTML, svgHTML } = buildMonthChartSVGAndReadout(overview, monthLabel);
  const readoutEl = document.getElementById('month-readout');
  const wrapEl = document.getElementById('month-chart-wrap');
  if (readoutEl) readoutEl.outerHTML = readoutHTML;
  if (wrapEl) wrapEl.innerHTML = svgHTML;
}

function updateHeatReadoutOnly() {
  const heatmapDays = calculateHeatmapGrid(state.habits, state.logs, 16, state.skipped);
  const hoveredHeat =
    state.hoveredHeatIdx !== null ? heatmapDays[state.hoveredHeatIdx] : null;
  const el = document.getElementById('heat-readout');
  if (el) {
    el.textContent =
      hoveredHeat && !hoveredHeat.isFuture
        ? `${formatReadableDate(hoveredHeat.key)} · ${hoveredHeat.rate}%`
        : 'Last 112 days';
  }
}

// ---------- Interaction Handlers (Delegated) ----------

let holdTimer = null;
let holdOrigin = null;
let longPressFired = false;
let dragResize = null;

function clearHoldTimer() {
  if (holdTimer !== null) {
    window.clearTimeout(holdTimer);
    holdTimer = null;
  }
  holdOrigin = null;
}

function openHabitModal(habit) {
  if (habit) {
    state.habitModal = {
      editingHabitId: habit.id,
      name: habit.name,
      category: habit.category,
      icon: resolveHabitEmoji(habit.icon),
      steps: habit.steps.map((s) => ({ ...s })),
      newStepTitle: '',
      confirmDelete: false,
      error: '',
    };
  } else {
    state.habitModal = {
      editingHabitId: null,
      name: '',
      category: 'Morning',
      icon: '🌅',
      steps: [],
      newStepTitle: '',
      confirmDelete: false,
      error: '',
    };
  }
  renderApp();
  const input = document.getElementById('habit-name-input');
  if (input) input.focus();
}

function addModalStep(titleOverride) {
  const m = state.habitModal;
  if (!m) return;
  const trimmed = (titleOverride ?? m.newStepTitle).trim();
  if (!trimmed) return;
  const id = `step-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  m.steps.push({ id, title: trimmed });
  if (!titleOverride) m.newStepTitle = '';
  renderApp();
}

function commitStepEdit() {
  if (!state.editingStep) return;
  if (state.editingStep.title.trim()) {
    updateStepInHabit(
      state.editingStep.habitId,
      state.editingStep.stepId,
      state.editingStep.title
    );
  }
  state.editingStep = null;
  renderApp();
}

function saveMottoDraft() {
  const trimmed = state.mottoDraft.trim();
  if (trimmed) {
    state.motivationNote = trimmed;
    persistStore();
  }
  state.editingMotto = false;
  renderApp();
}

function initInteractions() {
  const root = document.getElementById('root');
  if (!root) return;

  // Click delegation
  root.addEventListener('click', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    // Matrix cell click (if tap-and-hold did not just fire)
    const cellBtn = target.closest('[data-cell-habit]');
    if (cellBtn) {
      if (longPressFired) {
        longPressFired = false;
        return;
      }
      const habitId = cellBtn.getAttribute('data-cell-habit');
      const dateKey = cellBtn.getAttribute('data-cell-date');
      const hasSteps = cellBtn.getAttribute('data-has-steps') === '1';
      if (habitId && dateKey) {
        if (hasSteps) {
          state.inspector = { habitId, dateKey };
        } else {
          toggleStepCompletion(dateKey, habitId, SELF_STEP_ID);
        }
        renderApp();
      }
      return;
    }

    // Year Overview month click
    const yearMonthEl = target.closest('[data-click-year-month]');
    if (yearMonthEl) {
      const mIdx = Number(yearMonthEl.getAttribute('data-click-year-month'));
      const hoverIdx = Number(yearMonthEl.getAttribute('data-hover-year'));
      if (!Number.isNaN(hoverIdx)) state.hoveredYearMonthIdx = hoverIdx;
      if (!Number.isNaN(mIdx)) {
        state.viewMonth = mIdx;
        renderApp();
      }
      return;
    }

    // Month Graph day click
    const dayHoverEl = target.closest('[data-hover-day]');
    if (dayHoverEl) {
      const idx = Number(dayHoverEl.getAttribute('data-hover-day'));
      if (!Number.isNaN(idx)) {
        state.hoveredDayIdx = idx;
        updateMonthChartOnly();
      }
      return;
    }

    // Heatmap cell click
    const heatEl = target.closest('[data-hover-heat]');
    if (heatEl) {
      const idx = Number(heatEl.getAttribute('data-hover-heat'));
      if (!Number.isNaN(idx)) {
        state.hoveredHeatIdx = idx;
        updateHeatReadoutOnly();
      }
      return;
    }

    // General action buttons
    const actionEl = target.closest('[data-action]');
    if (!actionEl) return;
    const action = actionEl.getAttribute('data-action');

    switch (action) {
      case 'go-tracker':
        state.activeView = 'tracker';
        renderApp();
        break;
      case 'go-tasks':
        state.activeView = 'tasks';
        renderApp();
        break;
      case 'switch-view': {
        const nextView = actionEl.getAttribute('data-view');
        if (nextView) {
          state.activeView = nextView;
          state.openTypeMenu = null;
          renderApp();
        }
        break;
      }
      case 'toggle-tilt':
        state.isTilted = !state.isTilted;
        renderApp();
        break;
      case 'open-settings':
        state.settingsOpen = true;
        state.settingsFeedback = null;
        state.settingsConfirmClear = false;
        renderApp();
        break;
      case 'close-settings':
        state.settingsOpen = false;
        renderApp();
        break;
      case 'close-settings-backdrop':
        if (target === actionEl) {
          state.settingsOpen = false;
          renderApp();
        }
        break;
      case 'table-size-step': {
        const delta = Number(actionEl.getAttribute('data-delta'));
        const curIdx = Math.max(
          0,
          TABLE_SCALE_PRESETS.findIndex((p) => p.key === state.tableScale)
        );
        const nextIdx = Math.max(
          0,
          Math.min(TABLE_SCALE_PRESETS.length - 1, curIdx + delta)
        );
        state.tableScale = TABLE_SCALE_PRESETS[nextIdx].key;
        persistTableScale();
        renderApp();
        break;
      }
      case 'prev-month': {
        const prev = addMonths(state.viewYear, state.viewMonth, -1);
        state.viewYear = prev.year;
        state.viewMonth = prev.monthIndex;
        state.hoveredDayIdx = null;
        renderApp();
        break;
      }
      case 'next-month': {
        const next = addMonths(state.viewYear, state.viewMonth, 1);
        state.viewYear = next.year;
        state.viewMonth = next.monthIndex;
        state.hoveredDayIdx = null;
        renderApp();
        break;
      }
      case 'jump-current-month': {
        const t = new Date();
        state.viewYear = t.getFullYear();
        state.viewMonth = t.getMonth();
        state.hoveredDayIdx = null;
        renderApp();
        break;
      }
      case 'set-category':
        state.categoryFilter = actionEl.getAttribute('data-category') || 'All';
        renderApp();
        break;
      case 'set-mood': {
        const mood = Number(actionEl.getAttribute('data-mood'));
        if (mood >= 1 && mood <= 5) {
          setMoodForDate(getTodayKey(), mood);
          renderApp();
        }
        break;
      }
      case 'next-prompt':
        state.promptIdx = (state.promptIdx + 1) % CONSISTENCY_PROMPTS.length;
        renderApp();
        break;
      case 'edit-motto':
        state.mottoDraft = state.motivationNote;
        state.editingMotto = true;
        renderApp();
        root.querySelector('[data-input="motto-draft"]')?.focus();
        break;
      case 'save-motto':
        saveMottoDraft();
        break;
      case 'close-inspector':
        state.inspector = null;
        renderApp();
        break;
      case 'close-inspector-backdrop':
        if (target === actionEl) {
          state.inspector = null;
          renderApp();
        }
        break;
      case 'toggle-inspector-step': {
        const stepId = actionEl.getAttribute('data-step-id');
        if (state.inspector && stepId) {
          toggleStepCompletion(state.inspector.dateKey, state.inspector.habitId, stepId);
          renderApp();
        }
        break;
      }
      case 'inspector-complete-all': {
        if (state.inspector) {
          const habit = state.habits.find((h) => h.id === state.inspector.habitId);
          if (habit) {
            toggleAllStepsForDay(state.inspector.dateKey, habit);
            renderApp();
          }
        }
        break;
      }
      case 'inspector-skip': {
        if (state.inspector) {
          toggleSkipDay(state.inspector.dateKey, state.inspector.habitId);
          state.inspector = null;
          renderApp();
        }
        break;
      }
      case 'new-habit':
        openHabitModal(null);
        break;
      case 'edit-habit': {
        const habitId = actionEl.getAttribute('data-habit-id');
        const habit = state.habits.find((h) => h.id === habitId);
        if (habit) openHabitModal(habit);
        break;
      }
      case 'ask-delete-habit':
        state.confirmDeleteHabitId = actionEl.getAttribute('data-habit-id');
        renderApp();
        break;
      case 'cancel-delete-habit':
        state.confirmDeleteHabitId = null;
        renderApp();
        break;
      case 'confirm-delete-habit': {
        const hId = actionEl.getAttribute('data-habit-id');
        if (hId) deleteHabitById(hId);
        state.confirmDeleteHabitId = null;
        renderApp();
        break;
      }
      case 'start-edit-step': {
        const habitId = actionEl.getAttribute('data-habit-id');
        const stepId = actionEl.getAttribute('data-step-id');
        const habit = state.habits.find((h) => h.id === habitId);
        const step = habit?.steps.find((s) => s.id === stepId);
        if (habit && step) {
          state.editingStep = { habitId: habit.id, stepId: step.id, title: step.title };
          renderApp();
          const inp = root.querySelector('[data-input="edit-step"]');
          if (inp) inp.focus();
        }
        break;
      }
      case 'commit-edit-step':
        commitStepEdit();
        break;
      case 'cancel-edit-step':
        state.editingStep = null;
        renderApp();
        break;
      case 'move-step': {
        const habitId = actionEl.getAttribute('data-habit-id');
        const idx = Number(actionEl.getAttribute('data-step-idx'));
        const dir = Number(actionEl.getAttribute('data-dir'));
        if (habitId && !Number.isNaN(idx) && (dir === -1 || dir === 1)) {
          moveStepInHabit(habitId, idx, dir);
          renderApp();
        }
        break;
      }
      case 'remove-step': {
        const habitId = actionEl.getAttribute('data-habit-id');
        const stepId = actionEl.getAttribute('data-step-id');
        if (habitId && stepId) {
          removeStepFromHabit(habitId, stepId);
          renderApp();
        }
        break;
      }
      case 'toggle-graph-menu': {
        const menu = actionEl.getAttribute('data-menu');
        state.openTypeMenu = state.openTypeMenu === menu ? null : menu;
        renderApp();
        break;
      }
      case 'set-year-graph': {
        const type = actionEl.getAttribute('data-type');
        if (type === 'bar' || type === 'curve') {
          state.yearChartType = type;
          state.openTypeMenu = null;
          renderApp();
        }
        break;
      }
      case 'set-month-graph': {
        const type = actionEl.getAttribute('data-type');
        if (type === 'curve' || type === 'bar' || type === 'step') {
          state.monthChartType = type;
          state.openTypeMenu = null;
          renderApp();
        }
        break;
      }
      case 'close-habit-modal':
        state.habitModal = null;
        renderApp();
        break;
      case 'close-habit-modal-backdrop':
        if (target === actionEl) {
          state.habitModal = null;
          renderApp();
        }
        break;
      case 'modal-set-category':
        if (state.habitModal) {
          state.habitModal.category = actionEl.getAttribute('data-category') || 'Morning';
          renderApp();
        }
        break;
      case 'modal-set-icon':
        if (state.habitModal) {
          state.habitModal.icon = actionEl.getAttribute('data-icon') || '🌅';
          renderApp();
        }
        break;
      case 'modal-add-step':
        addModalStep();
        break;
      case 'modal-add-suggestion':
        addModalStep(actionEl.getAttribute('data-title') || '');
        break;
      case 'modal-remove-step':
        if (state.habitModal) {
          const sId = actionEl.getAttribute('data-step-id');
          state.habitModal.steps = state.habitModal.steps.filter((s) => s.id !== sId);
          renderApp();
        }
        break;
      case 'modal-move-step':
        if (state.habitModal) {
          const idx = Number(actionEl.getAttribute('data-step-idx'));
          const dir = Number(actionEl.getAttribute('data-dir'));
          const nextIdx = idx + dir;
          if (nextIdx >= 0 && nextIdx < state.habitModal.steps.length) {
            const copy = [...state.habitModal.steps];
            const [item] = copy.splice(idx, 1);
            copy.splice(nextIdx, 0, item);
            state.habitModal.steps = copy;
            renderApp();
          }
        }
        break;
      case 'modal-ask-delete':
        if (state.habitModal) {
          state.habitModal.confirmDelete = true;
          renderApp();
        }
        break;
      case 'modal-cancel-delete':
        if (state.habitModal) {
          state.habitModal.confirmDelete = false;
          renderApp();
        }
        break;
      case 'modal-confirm-delete':
        if (state.habitModal?.editingHabitId) {
          deleteHabitById(state.habitModal.editingHabitId);
          state.habitModal = null;
          renderApp();
        }
        break;
      case 'setting-week-start': {
        const day = actionEl.getAttribute('data-day');
        if (day === 'mon' || day === 'sun') {
          state.settings.weekStartsOn = day;
          persistStore();
          renderApp();
        }
        break;
      }
      case 'export-json':
        exportBackupJSON();
        state.settingsFeedback = { type: 'ok', msg: 'JSON backup downloaded.' };
        renderApp();
        break;
      case 'export-csv':
        exportMonthCSV(state.viewYear, state.viewMonth);
        state.settingsFeedback = { type: 'ok', msg: 'Month CSV spreadsheet downloaded.' };
        renderApp();
        break;
      case 'trigger-import':
        document.getElementById('import-json-input')?.click();
        break;
      case 'restore-starter': {
        const starter = createStarterData();
        state.habits = starter.habits;
        state.logs = starter.logs;
        state.skipped = starter.skipped;
        state.moodLogs = starter.moodLogs;
        state.motivationNote = starter.motivationNote;
        state.mottoDraft = starter.motivationNote;
        state.settingsConfirmClear = false;
        state.settingsFeedback = { type: 'ok', msg: 'Sample habits and logs restored.' };
        persistStore();
        renderApp();
        break;
      }
      case 'ask-clear-all':
        state.settingsConfirmClear = true;
        renderApp();
        break;
      case 'cancel-clear-all':
        state.settingsConfirmClear = false;
        renderApp();
        break;
      case 'confirm-clear-all':
        state.habits = [];
        state.logs = {};
        state.skipped = {};
        state.moodLogs = {};
        state.settingsConfirmClear = false;
        state.settingsFeedback = { type: 'ok', msg: 'All habits and logs cleared.' };
        persistStore();
        renderApp();
        break;
      case 'pwa-install':
        if (state.deferredInstallPrompt) {
          state.deferredInstallPrompt.prompt();
          state.deferredInstallPrompt.userChoice.then(({ outcome }) => {
            if (outcome === 'accepted') {
              state.isInstalled = true;
              state.deferredInstallPrompt = null;
              renderApp();
            }
          });
        }
        break;
      case 'open-ios-guide':
        state.showIOSGuide = true;
        renderApp();
        break;
      case 'close-ios-guide':
        state.showIOSGuide = false;
        renderApp();
        break;
      case 'close-ios-guide-backdrop':
        if (target === actionEl) {
          state.showIOSGuide = false;
          renderApp();
        }
        break;
    }
  });

  // Form submissions (Tasks inline add-task & Habit modal save)
  root.addEventListener('submit', (e) => {
    const form = e.target;
    if (!(form instanceof HTMLFormElement)) return;

    const formType = form.getAttribute('data-form');
    if (formType === 'add-step') {
      e.preventDefault();
      const habitId = form.getAttribute('data-habit-id');
      if (!habitId) return;
      const val = (state.draftSteps[habitId] ?? '').trim();
      if (!val) return;
      addStepToHabit(habitId, val);
      state.draftSteps[habitId] = '';
      renderApp();
      return;
    }

    if (formType === 'save-habit') {
      e.preventDefault();
      const m = state.habitModal;
      if (!m) return;
      const trimmedName = m.name.trim();
      if (!trimmedName) {
        m.error = 'Please enter a habit name.';
        renderApp();
        return;
      }
      const cleanSteps = m.steps
        .map((s) => ({ ...s, title: s.title.trim() }))
        .filter((s) => s.title.length > 0);
      saveHabitData(
        {
          name: trimmedName,
          category: m.category,
          icon: m.icon.trim() || '✅',
          steps: cleanSteps,
        },
        m.editingHabitId || undefined
      );
      state.habitModal = null;
      renderApp();
    }
  });

  // Live text & checkbox input updates without breaking focus/cursor
  root.addEventListener('input', (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement)) return;
    const kind = el.getAttribute('data-input');

    if (kind === 'mood-note') {
      const todayKey = getTodayKey();
      const curMood = state.moodLogs[todayKey]?.mood ?? 4;
      setMoodForDate(todayKey, curMood, el.value, true);
      return;
    }
    if (kind === 'motto-draft') {
      state.mottoDraft = el.value;
      return;
    }
    if (kind === 'draft-step') {
      const habitId = el.getAttribute('data-habit-id');
      if (habitId) {
        state.draftSteps[habitId] = el.value;
        const btn = root.querySelector(`[data-btn-add-step="${habitId}"]`);
        if (btn instanceof HTMLButtonElement) {
          btn.disabled = !el.value.trim();
        }
      }
      return;
    }
    if (kind === 'edit-step') {
      if (state.editingStep) state.editingStep.title = el.value;
      return;
    }
    if (kind === 'modal-habit-name' && state.habitModal) {
      state.habitModal.name = el.value;
      if (state.habitModal.error && el.value.trim()) {
        state.habitModal.error = '';
        const errEl = document.getElementById('habit-modal-error');
        if (errEl) errEl.remove();
      }
      return;
    }
    if (kind === 'modal-custom-icon' && state.habitModal) {
      state.habitModal.icon = el.value;
      return;
    }
    if (kind === 'modal-step-title' && state.habitModal) {
      const sId = el.getAttribute('data-step-id');
      const step = state.habitModal.steps.find((s) => s.id === sId);
      if (step) step.title = el.value;
      return;
    }
    if (kind === 'modal-new-step' && state.habitModal) {
      state.habitModal.newStepTitle = el.value;
      return;
    }
  });

  root.addEventListener('change', (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement)) return;

    if (el.id === 'import-json-input') {
      const file = el.files && el.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        const res = importBackupJSON(text);
        state.settingsFeedback = res.ok
          ? { type: 'ok', msg: 'Backup imported and saved locally.' }
          : { type: 'err', msg: res.error || 'Import failed.' };
        renderApp();
      };
      reader.readAsText(file);
      el.value = '';
      return;
    }

    const kind = el.getAttribute('data-input');
    if (kind === 'setting-skip-bridge') {
      state.settings.streakSkipBridge = el.checked;
      persistStore();
      renderApp();
    } else if (kind === 'setting-show-sidebar') {
      state.settings.showTrackerSidebar = el.checked;
      persistStore();
      renderApp();
    }
  });

  // Keyboard shortcuts for inline editors
  root.addEventListener('keydown', (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement)) return;
    const kind = el.getAttribute('data-input');

    if (kind === 'motto-draft') {
      if (e.key === 'Enter') {
        e.preventDefault();
        saveMottoDraft();
      } else if (e.key === 'Escape') {
        state.editingMotto = false;
        renderApp();
      }
    } else if (kind === 'edit-step') {
      if (e.key === 'Enter') {
        e.preventDefault();
        commitStepEdit();
      } else if (e.key === 'Escape') {
        state.editingStep = null;
        renderApp();
      }
    } else if (kind === 'modal-new-step') {
      if (e.key === 'Enter') {
        e.preventDefault();
        addModalStep();
      }
    }
  });

  // Pointer down for tap-and-hold skip & column resize
  root.addEventListener('pointerdown', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    // Habit column drag resize handle
    const resizer = target.closest('#habit-col-resizer');
    if (resizer) {
      e.preventDefault();
      e.stopPropagation();
      dragResize = {
        startX: e.clientX,
        startY: e.clientY,
        startW: state.habitColWidth,
      };
      resizer.classList.add('is-resizing');
      return;
    }

    // Matrix cell long-press (450ms -> Skip '-')
    const cellBtn = target.closest('[data-cell-habit]');
    if (cellBtn) {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const habitId = cellBtn.getAttribute('data-cell-habit');
      const dateKey = cellBtn.getAttribute('data-cell-date');
      if (!habitId || !dateKey) return;

      clearHoldTimer();
      longPressFired = false;
      holdOrigin = { x: e.clientX, y: e.clientY };
      holdTimer = window.setTimeout(() => {
        longPressFired = true;
        toggleSkipDay(dateKey, habitId);
        holdTimer = null;
        holdOrigin = null;
        renderApp();
      }, 450);
    }
  });

  root.addEventListener('pointermove', (e) => {
    if (!holdOrigin || holdTimer === null) return;
    const dx = Math.abs(e.clientX - holdOrigin.x);
    const dy = Math.abs(e.clientY - holdOrigin.y);
    if (dx > 8 || dy > 8) {
      clearHoldTimer();
    }
  });

  root.addEventListener('pointerup', clearHoldTimer);
  root.addEventListener('pointercancel', clearHoldTimer);

  // Right-click skip shortcut on matrix cell
  root.addEventListener('contextmenu', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    const cellBtn = target.closest('[data-cell-habit]');
    if (!cellBtn) return;
    e.preventDefault();
    clearHoldTimer();
    const habitId = cellBtn.getAttribute('data-cell-habit');
    const dateKey = cellBtn.getAttribute('data-cell-date');
    if (habitId && dateKey) {
      toggleSkipDay(dateKey, habitId);
      renderApp();
    }
  });

  // Hover readouts on Analytics SVG charts & heatmap
  root.addEventListener('mouseover', (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;

    const yearEl = target.closest('[data-hover-year]');
    if (yearEl) {
      const idx = Number(yearEl.getAttribute('data-hover-year'));
      if (!Number.isNaN(idx) && state.hoveredYearMonthIdx !== idx) {
        state.hoveredYearMonthIdx = idx;
        updateYearChartOnly();
      }
      return;
    }

    const dayEl = target.closest('[data-hover-day]');
    if (dayEl) {
      const idx = Number(dayEl.getAttribute('data-hover-day'));
      if (!Number.isNaN(idx) && state.hoveredDayIdx !== idx) {
        state.hoveredDayIdx = idx;
        updateMonthChartOnly();
      }
      return;
    }

    const heatEl = target.closest('[data-hover-heat]');
    if (heatEl) {
      const idx = Number(heatEl.getAttribute('data-hover-heat'));
      if (!Number.isNaN(idx) && state.hoveredHeatIdx !== idx) {
        state.hoveredHeatIdx = idx;
        updateHeatReadoutOnly();
      }
    }
  });

  // Global listeners: column drag resize, outside dropdown click, Escape key
  window.addEventListener('pointermove', (e) => {
    if (!dragResize) return;
    const delta = state.isTilted
      ? e.clientY - dragResize.startY
      : e.clientX - dragResize.startX;
    const viewportLimit = state.isTilted ? window.innerHeight : window.innerWidth;
    const maxW = Math.min(440, Math.max(180, viewportLimit - 110));
    const nextW = Math.max(104, Math.min(maxW, Math.round(dragResize.startW + delta)));
    state.habitColWidth = nextW;

    const targets = document.querySelectorAll('[data-col-width-target="1"]');
    targets.forEach((cell) => {
      if (cell instanceof HTMLElement) {
        cell.style.width = `${nextW}px`;
        cell.style.minWidth = `${nextW}px`;
        cell.style.maxWidth = `${nextW}px`;
      }
    });
  });

  const endResize = () => {
    if (!dragResize) return;
    dragResize = null;
    const resizer = document.getElementById('habit-col-resizer');
    if (resizer) resizer.classList.remove('is-resizing');
    persistHabitColWidth();
  };

  window.addEventListener('pointerup', endResize);
  window.addEventListener('pointercancel', endResize);

  window.addEventListener('pointerdown', (e) => {
    if (!state.openTypeMenu) return;
    const target = e.target;
    if (!(target instanceof Node)) return;
    const wrap = document.querySelector(`[data-menu-wrap="${state.openTypeMenu}"]`);
    if (wrap && !wrap.contains(target)) {
      state.openTypeMenu = null;
      renderApp();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state.openTypeMenu) {
      state.openTypeMenu = null;
      renderApp();
    }
  });

  // PWA Install & Connectivity Events
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.deferredInstallPrompt = e;
    renderApp();
  });

  window.addEventListener('appinstalled', () => {
    state.isInstalled = true;
    state.deferredInstallPrompt = null;
    renderApp();
  });

  window.addEventListener('online', () => {
    state.isOnline = true;
    renderApp();
  });

  window.addEventListener('offline', () => {
    state.isOnline = false;
    renderApp();
  });
}

// ---------- Service Worker Registration & Boot ----------

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      if (typeof navigator.serviceWorker.getRegistrations === 'function') {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(
          regs
            .filter((r) => {
              const url =
                (r.active && r.active.scriptURL) ||
                (r.waiting && r.waiting.scriptURL) ||
                (r.installing && r.installing.scriptURL) ||
                '';
              return url.includes('dev-sw.js');
            })
            .map((r) => r.unregister())
        );
      }
      await navigator.serviceWorker.register('./sw.js', { scope: './' });
    } catch {
      // Offline SW registration optional on unsupported local origins
    }
  });
}

initInteractions();
try {
  renderApp();
} catch (err) {
  console.error('Failed to render Consistency Tracker:', err);
}
