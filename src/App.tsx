import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  ListTodo,
  Minus,
  Plus,
  Settings,
} from 'lucide-react';
import { HabitModal } from './components/HabitModal';
import {
  MonthTrackerTable,
  TABLE_SCALE_PRESETS,
  TableScaleKey,
} from './components/MonthTrackerTable';
import { BrandNeonMark, TiltScreenIcon } from './components/NeonIcons';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SettingsModal } from './components/SettingsModal';
import { StreakAnalyticsView } from './components/StreakAnalyticsView';
import { TasksListView } from './components/TasksListView';
import { useHabitStore } from './hooks/useHabitStore';
import { useTheme } from './hooks/useTheme';
import { AppView, Habit } from './types/habit';

const TABLE_SCALE_KEY = 'ct_table_scale_v1';

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  title: string;
  subtitle: string;
}> = [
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

export default function App() {
  useTheme();
  const store = useHabitStore();

  const [activeView, setActiveView] = useState<AppView>('tracker');
  const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => new Date().getMonth());

  const [tableScale, setTableScale] = useState<TableScaleKey>(() => {
    try {
      const saved = localStorage.getItem(TABLE_SCALE_KEY) as TableScaleKey | null;
      if (saved && TABLE_SCALE_PRESETS.some((p) => p.key === saved)) return saved;
    } catch {
      // ignore
    }
    return typeof window !== 'undefined' && window.innerWidth < 640 ? '3' : '4';
  });

  const [isTilted, setIsTilted] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(TABLE_SCALE_KEY, tableScale);
    } catch {
      // ignore
    }
  }, [tableScale]);

  const scaleIndex = Math.max(
    0,
    TABLE_SCALE_PRESETS.findIndex((p) => p.key === tableScale)
  );
  const currentScalePreset = TABLE_SCALE_PRESETS[scaleIndex] ?? TABLE_SCALE_PRESETS[3];

  const stepTableSize = (delta: -1 | 1) => {
    const nextIdx = Math.max(
      0,
      Math.min(TABLE_SCALE_PRESETS.length - 1, scaleIndex + delta)
    );
    setTableScale(TABLE_SCALE_PRESETS[nextIdx].key);
  };

  const openNewHabitModal = () => {
    setEditingHabit(null);
    setModalOpen(true);
  };

  const openEditHabitModal = (habit: Habit) => {
    setEditingHabit(habit);
    setModalOpen(true);
  };

  const currentMeta = NAV_ITEMS.find((n) => n.id === activeView) ?? NAV_ITEMS[0];

  const renderMobileIcon = (id: AppView, isActive: boolean) => {
    const cls = `w-4 h-4 ${isActive ? 'text-sky-400' : 'text-slate-400'}`;
    switch (id) {
      case 'tracker':
        return <CalendarDays className={cls} />;
      case 'tasks':
        return <ListTodo className={cls} />;
      case 'analytics':
        return <BarChart3 className={cls} />;
    }
  };

  return (
    <div
      className={
        isTilted
          ? 'fixed top-0 left-full w-[100dvh] h-[100dvw] origin-top-left rotate-90 overflow-hidden flex flex-col bg-[#060A13] text-slate-100 z-40'
          : 'min-h-screen flex flex-col bg-[#060A13] text-slate-100'
      }
    >
      {/* Top Bar: Brand Icon + Title | 3 Nav Links | Tilt Button & Settings Icon on Top Right */}
      <header
        className={`${
          isTilted ? 'shrink-0 h-11 md:h-12' : 'sticky top-0 z-30 h-12 md:h-13'
        } border-b border-sky-500/15 bg-[#070D1A]/95 backdrop-blur-md`}
      >
        <div className="max-w-[1600px] h-full mx-auto px-3 sm:px-6 flex items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Upgraded Blue Neon Icon + Brand Title */}
          <button
            type="button"
            onClick={() => setActiveView('tracker')}
            className="inline-flex items-center gap-2 font-display text-sm sm:text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg"
          >
            <BrandNeonMark className="w-6 h-6 sm:w-7 sm:h-7" />
            <span>Consistency Tracker</span>
          </button>

          {/* Zone 2: 3 single-line text nav links (Desktop) */}
          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded ${
                    active ? 'text-sky-400 font-semibold' : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[1px] h-0.5 rounded-full bg-sky-400 shadow-[0_0_8px_rgba(14,165,233,0.7)]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Phone-Only Tilt Icon + Settings Icon Button on Header Top Right */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsTilted((prev) => !prev)}
              aria-pressed={isTilted}
              aria-label={isTilted ? 'Reset screen tilt' : 'Tilt screen 90 degrees'}
              title={isTilted ? 'Click to un-tilt view' : 'Tilt view 90°'}
              className={`md:hidden inline-flex items-center justify-center min-w-[34px] min-h-[34px] rounded-xl border transition-all shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                isTilted
                  ? 'border-sky-400 bg-sky-500/20 text-sky-300 neon-cta-glow'
                  : 'border-sky-500/30 bg-[#0D1526] text-slate-200 hover:border-sky-400/70 hover:text-sky-300'
              }`}
            >
              <TiltScreenIcon tilted={isTilted} className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Open Settings & Backup"
              title="Settings & Backup"
              className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] md:min-w-[36px] md:min-h-[36px] rounded-xl border border-sky-500/30 bg-[#0D1526] text-slate-200 hover:border-sky-400/70 hover:text-sky-300 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <div
        className={
          isTilted
            ? 'flex-1 overflow-y-auto overflow-x-hidden matrix-scroll'
            : 'flex-1 flex flex-col'
        }
      >
        <main
          className={`flex-1 w-full max-w-[1600px] mx-auto px-2.5 sm:px-6 pt-2.5 sm:pt-3.5 ${
            isTilted ? 'pb-4' : 'pb-16 md:pb-5'
          } space-y-2.5 sm:space-y-3`}
        >
          {/* Compact Workspace Context Row */}
          <div className="flex items-start justify-between gap-2 px-0.5">
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-lg font-extrabold tracking-tight text-white truncate">
                {currentMeta.title}
              </h1>
              <p className="text-[11px] sm:text-xs text-slate-400 truncate max-w-3xl">
                {currentMeta.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0 pt-0.5">
              <PWAInstallButton compact />

              {activeView === 'tracker' && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[10px] sm:text-[11px] font-medium text-slate-400 whitespace-nowrap">
                    <span className="sm:hidden">Size</span>
                    <span className="hidden sm:inline">Table Size</span>
                  </span>
                  <div
                    role="group"
                    aria-label="Adjust tracker table size"
                    title="Table Size"
                    className="inline-flex items-center rounded-lg border border-sky-500/25 bg-[#0D1526] p-0.5 shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => stepTableSize(-1)}
                      disabled={scaleIndex === 0}
                      aria-label="Decrease table size"
                      className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-md text-slate-200 hover:bg-sky-500/15 hover:text-sky-300 disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="min-w-[26px] text-center font-mono text-[10px] font-bold text-sky-400 tabular-nums px-1">
                      {currentScalePreset.label}
                    </span>
                    <button
                      type="button"
                      onClick={() => stepTableSize(1)}
                      disabled={scaleIndex === TABLE_SCALE_PRESETS.length - 1}
                      aria-label="Increase table size"
                      className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center rounded-md text-slate-200 hover:bg-sky-500/15 hover:text-sky-300 disabled:opacity-35 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Active View */}
          {activeView === 'tracker' && (
            <MonthTrackerTable
              habits={store.habits}
              logs={store.logs}
              skipped={store.skipped}
              moodLogs={store.moodLogs}
              motivationNote={store.motivationNote}
              year={viewYear}
              monthIndex={viewMonth}
              tableScale={tableScale}
              isTilted={isTilted}
              streakSkipBridge={store.settings.streakSkipBridge}
              showSidebar={store.settings.showTrackerSidebar}
              onChangeMonth={(y, m) => {
                setViewYear(y);
                setViewMonth(m);
              }}
              onToggleStep={store.toggleStepCompletion}
              onToggleAllStepsForDay={store.toggleAllStepsForDay}
              onToggleSkipDay={store.toggleSkipDay}
              onSetMood={store.setMoodForDate}
              onSetMotivationNote={store.setMotivationNote}
              onOpenTasks={() => setActiveView('tasks')}
            />
          )}

          {activeView === 'tasks' && (
            <TasksListView
              habits={store.habits}
              onEditHabit={openEditHabitModal}
              onNewHabit={openNewHabitModal}
              onDeleteHabit={store.deleteHabit}
              onAddStep={store.addStepToHabit}
              onUpdateStep={store.updateStepInHabit}
              onRemoveStep={store.removeStepFromHabit}
              onMoveStep={store.moveStepInHabit}
            />
          )}

          {activeView === 'analytics' && (
            <StreakAnalyticsView
              habits={store.habits}
              logs={store.logs}
              skipped={store.skipped}
              year={viewYear}
              monthIndex={viewMonth}
              streakSkipBridge={store.settings.streakSkipBridge}
              weekStartsOn={store.settings.weekStartsOn}
              onChangeMonth={(y, m) => {
                setViewYear(y);
                setViewMonth(m);
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (Thumb Zone) */}
      <nav
        aria-label="Mobile navigation"
        className={`md:hidden ${
          isTilted ? 'shrink-0 h-[46px]' : 'fixed bottom-0 left-0 right-0 z-40 h-[50px]'
        } border-t border-sky-500/20 bg-[#070D1A]/95 backdrop-blur-md`}
      >
        <div className="grid grid-cols-3 h-full">
          {NAV_ITEMS.map((item) => {
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className="min-h-[44px] flex flex-col items-center justify-center gap-0.5 cursor-pointer"
              >
                {renderMobileIcon(item.id, active)}
                <span
                  className={`text-[10px] font-medium tracking-tight ${
                    active ? 'text-sky-400 font-semibold' : 'text-slate-400'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Habit Create / Edit Modal */}
      <HabitModal
        isOpen={modalOpen}
        editingHabit={editingHabit}
        onClose={() => setModalOpen(false)}
        onSave={store.saveHabit}
        onDelete={store.deleteHabit}
      />

      {/* Settings & Backup Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={store.settings}
        onUpdateSettings={store.updateSettings}
        habitCount={store.habits.length}
        loggedDaysCount={Object.keys(store.logs).length}
        onExportJSON={store.exportBackup}
        onExportCSV={() => store.exportCSV(viewYear, viewMonth)}
        onImportJSON={store.importBackup}
        onRestoreStarter={store.restoreStarterData}
        onClearAll={store.clearAllData}
      />

      {/* Offline Status Toast */}
      <OfflineIndicator />
    </div>
  );
}
