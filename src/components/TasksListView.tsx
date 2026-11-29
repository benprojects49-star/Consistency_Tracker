import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Habit } from '../types/habit';
import { NeonHabitIcon } from './NeonIcons';

interface TasksListViewProps {
  habits: Habit[];
  onEditHabit: (habit: Habit) => void;
  onNewHabit: () => void;
  onDeleteHabit: (habitId: string) => void;
  onAddStep: (habitId: string, title: string) => void;
  onUpdateStep: (habitId: string, stepId: string, title: string) => void;
  onRemoveStep: (habitId: string, stepId: string) => void;
  onMoveStep: (habitId: string, stepIdx: number, dir: -1 | 1) => void;
}

export const TasksListView: React.FC<TasksListViewProps> = ({
  habits,
  onEditHabit,
  onNewHabit,
  onDeleteHabit,
  onAddStep,
  onUpdateStep,
  onRemoveStep,
  onMoveStep,
}) => {
  const [draftSteps, setDraftSteps] = useState<Record<string, string>>({});
  const [editingStep, setEditingStep] = useState<{
    habitId: string;
    stepId: string;
    title: string;
  } | null>(null);
  const [confirmDeleteHabitId, setConfirmDeleteHabitId] = useState<string | null>(null);

  const totalTasks = habits.reduce((sum, h) => sum + h.steps.length, 0);

  const handleAddStepSubmit = (e: React.FormEvent, habitId: string) => {
    e.preventDefault();
    const val = (draftSteps[habitId] ?? '').trim();
    if (!val) return;
    onAddStep(habitId, val);
    setDraftSteps((prev) => ({ ...prev, [habitId]: '' }));
  };

  const commitStepEdit = () => {
    if (!editingStep) return;
    if (editingStep.title.trim()) {
      onUpdateStep(editingStep.habitId, editingStep.stepId, editingStep.title);
    }
    setEditingStep(null);
  };

  return (
    <section aria-label="Tasks List Editor" className="space-y-3 sm:space-y-4">
      {/* Compact Summary & Add Habit Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] px-3.5 py-2.5 sm:px-5 sm:py-3.5">
        <div className="min-w-0">
          <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            Habits & Nested Tasks
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {habits.length} {habits.length === 1 ? 'habit' : 'habits'} · {totalTasks}{' '}
            {totalTasks === 1 ? 'task' : 'tasks'} · Daily checking is managed in Tracker
          </p>
        </div>

        <button
          type="button"
          onClick={onNewHabit}
          className="inline-flex items-center gap-1.5 min-h-[36px] sm:min-h-[40px] rounded-xl bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 px-3 sm:px-4 py-1.5 text-xs font-semibold text-white neon-cta-glow transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>Add Habit</span>
        </button>
      </div>

      {/* Empty State */}
      {habits.length === 0 ? (
        <div className="rounded-xl sm:rounded-2xl border border-dashed border-slate-300 dark:border-sky-500/30 bg-white dark:bg-[#0D1526] px-4 py-10 sm:py-14 text-center">
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            No habits yet. Create a habit and break it into daily steps or tasks.
          </p>
          <button
            type="button"
            onClick={onNewHabit}
            className="mt-3.5 inline-flex items-center gap-1.5 min-h-[38px] rounded-xl bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:text-slate-950 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add First Habit</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
          {habits.map((habit) => {
            const draft = draftSteps[habit.id] ?? '';
            const isDeleting = confirmDeleteHabitId === habit.id;

            return (
              <div
                key={habit.id}
                className="rounded-xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/20 bg-white dark:bg-[#0D1526] p-3.5 sm:p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  {/* Habit Header Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-sky-500/25 bg-sky-500/10 flex items-center justify-center shrink-0">
                        <NeonHabitIcon icon={habit.icon} className="text-base sm:text-lg" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                          {habit.name}
                        </h3>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {habit.category} ·{' '}
                          {habit.steps.length === 0
                            ? 'Single daily habit'
                            : `${habit.steps.length} ${habit.steps.length === 1 ? 'task' : 'tasks'}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditHabit(habit)}
                        aria-label={`Edit ${habit.name}`}
                        className="min-w-[32px] min-h-[32px] px-2 flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-sky-400/60 hover:text-sky-600 dark:hover:text-sky-300 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>

                      {isDeleting ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteHabit(habit.id);
                              setConfirmDeleteHabitId(null);
                            }}
                            className="min-h-[32px] px-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-[11px] font-semibold text-white cursor-pointer"
                          >
                            Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteHabitId(null)}
                            aria-label="Cancel delete"
                            className="min-w-[28px] min-h-[32px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteHabitId(habit.id)}
                          aria-label={`Delete ${habit.name}`}
                          className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Tasks / Steps List (Edit / Reorder / Remove only — no checkmarks) */}
                  <div className="mt-3 space-y-1.5">
                    {habit.steps.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-slate-200 dark:border-slate-800 px-3 py-2 text-[11px] text-slate-500 dark:text-slate-400">
                        No sub-tasks added. Tracked as a single cell in the month table, or add tasks below.
                      </p>
                    ) : (
                      habit.steps.map((step, idx) => {
                        const isEditingThis =
                          editingStep?.habitId === habit.id && editingStep?.stepId === step.id;

                        return (
                          <div
                            key={step.id}
                            className="flex items-center gap-1.5 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/55 px-2.5 py-1.5"
                          >
                            <span className="font-mono text-[11px] font-semibold text-sky-600 dark:text-sky-400 w-4 text-center shrink-0 tabular-nums">
                              {idx + 1}.
                            </span>

                            {isEditingThis ? (
                              <div className="flex-1 flex items-center gap-1 min-w-0">
                                <input
                                  type="text"
                                  autoFocus
                                  value={editingStep.title}
                                  onChange={(e) =>
                                    setEditingStep({ ...editingStep, title: e.target.value })
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      commitStepEdit();
                                    } else if (e.key === 'Escape') {
                                      setEditingStep(null);
                                    }
                                  }}
                                  className="flex-1 min-w-0 bg-white dark:bg-slate-950 border border-sky-500 rounded px-2 py-0.5 text-xs text-slate-900 dark:text-white focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={commitStepEdit}
                                  aria-label="Save task name"
                                  className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded bg-sky-600 text-white cursor-pointer"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingStep(null)}
                                  aria-label="Cancel task edit"
                                  className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingStep({
                                      habitId: habit.id,
                                      stepId: step.id,
                                      title: step.title,
                                    })
                                  }
                                  className="flex-1 min-w-0 text-left text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-200 truncate hover:text-sky-600 dark:hover:text-sky-300 cursor-pointer"
                                  title="Click to rename task"
                                >
                                  {step.title}
                                </button>
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingStep({
                                        habitId: habit.id,
                                        stepId: step.id,
                                        title: step.title,
                                      })
                                    }
                                    aria-label={`Rename ${step.title}`}
                                    className="min-w-[26px] min-h-[26px] flex items-center justify-center rounded text-slate-400 hover:text-sky-500 cursor-pointer"
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => onMoveStep(habit.id, idx, -1)}
                                    aria-label="Move task up"
                                    className="min-w-[26px] min-h-[26px] flex items-center justify-center rounded text-slate-400 hover:text-sky-500 disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === habit.steps.length - 1}
                                    onClick={() => onMoveStep(habit.id, idx, 1)}
                                    aria-label="Move task down"
                                    className="min-w-[26px] min-h-[26px] flex items-center justify-center rounded text-slate-400 hover:text-sky-500 disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onRemoveStep(habit.id, step.id)}
                                    aria-label={`Remove ${step.title}`}
                                    className="min-w-[26px] min-h-[26px] flex items-center justify-center rounded text-slate-400 hover:text-rose-500 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Inline Add Task Form */}
                <form
                  onSubmit={(e) => handleAddStepSubmit(e, habit.id)}
                  className="flex items-center gap-1.5 pt-1"
                >
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) =>
                      setDraftSteps((prev) => ({ ...prev, [habit.id]: e.target.value }))
                    }
                    placeholder="Add task under this habit..."
                    aria-label={`Add task under ${habit.name}`}
                    className="flex-1 min-w-0 min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-2.5 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-500/10 px-2.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Task</span>
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
