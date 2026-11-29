import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import {
  HABIT_CATEGORIES,
  Habit,
  HabitCategory,
  HabitIconId,
  HabitStep,
} from '../types/habit';
import { HABIT_ICON_OPTIONS, NeonHabitIcon, resolveHabitEmoji } from './NeonIcons';

interface HabitModalProps {
  isOpen: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
  onSave: (data: Omit<Habit, 'id' | 'createdAt'>, existingId?: string) => void;
  onDelete: (habitId: string) => void;
}

const STEP_SUGGESTIONS = [
  'Awake Early (06:00)',
  'Study 1 page',
  'Walk for 10 mins',
  'Drink 500ml water',
  '15m deep focus',
];

export const HabitModal: React.FC<HabitModalProps> = ({
  isOpen,
  editingHabit,
  onClose,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Morning');
  const [icon, setIcon] = useState<HabitIconId>('🌅');
  const [steps, setSteps] = useState<HabitStep[]>([]);
  const [newStepTitle, setNewStepTitle] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingHabit) {
      setName(editingHabit.name);
      setCategory(editingHabit.category);
      setIcon(resolveHabitEmoji(editingHabit.icon));
      setSteps(editingHabit.steps.map((s) => ({ ...s })));
    } else {
      setName('');
      setCategory('Morning');
      setIcon('🌅');
      setSteps([]);
    }
    setNewStepTitle('');
    setConfirmDelete(false);
    setError('');
  }, [isOpen, editingHabit]);

  if (!isOpen) return null;

  const addStep = (titleToAdd?: string) => {
    const trimmed = (titleToAdd ?? newStepTitle).trim();
    if (!trimmed) return;
    const id = `step-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    setSteps((prev) => [...prev, { id, title: trimmed }]);
    if (!titleToAdd) setNewStepTitle('');
  };

  const removeStep = (id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const moveStep = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= steps.length) return;
    setSteps((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please enter a habit name.');
      return;
    }
    const cleanSteps = steps
      .map((s) => ({ ...s, title: s.title.trim() }))
      .filter((s) => s.title.length > 0);

    onSave(
      {
        name: trimmedName,
        category,
        icon: icon.trim() || '✅',
        steps: cleanSteps,
      },
      editingHabit?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="habit-modal-title"
        className="w-full sm:max-w-lg max-h-[90%] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-sky-500/30 bg-white dark:bg-[#0D1526] p-4 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700 mx-auto mb-3 sm:hidden" />

        <div className="flex items-center justify-between gap-3">
          <h2
            id="habit-modal-title"
            className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white"
          >
            {editingHabit ? 'Edit Habit & Tasks' : 'New Consistency Habit'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Habit Name */}
          <div>
            <label
              htmlFor="habit-name-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1"
            >
              Habit Name
            </label>
            <input
              id="habit-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Morning Discipline, Daily Study"
              className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-500 dark:focus:border-sky-400"
            />
            {error && <p className="mt-1 text-xs text-rose-500">{error}</p>}
          </div>

          {/* Category */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Category
            </span>
            <div className="grid grid-cols-3 gap-1.5">
              {HABIT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[34px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-sky-600 dark:bg-sky-500 text-white dark:text-slate-950 font-semibold'
                      : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 hover:border-sky-400/50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Emoji Icon Picker + Custom Emoji Keyboard Input */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Emoji Icon
              </span>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Custom:</span>
                <input
                  type="text"
                  value={icon}
                  maxLength={6}
                  onChange={(e) => setIcon(e.target.value)}
                  aria-label="Custom emoji icon"
                  className="w-12 h-7 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-center text-sm focus:outline-none focus:border-sky-500"
                />
              </label>
            </div>
            <div className="grid grid-cols-8 gap-1.5">
              {HABIT_ICON_OPTIONS.map((opt) => {
                const selected = resolveHabitEmoji(icon) === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setIcon(opt.id)}
                    title={opt.label}
                    aria-label={opt.label}
                    className={`min-h-[38px] rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                      selected
                        ? 'border-2 border-sky-500 dark:border-sky-400 bg-sky-500/15 neon-cell-glow'
                        : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:border-sky-400/50'
                    }`}
                  >
                    <NeonHabitIcon icon={opt.id} className="text-base" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sub-Steps / Daily Tasks Builder */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Sub-Tasks / Steps (Optional)
              </span>
              <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                {steps.length === 0 ? 'Single-toggle habit' : `${steps.length} tasks`}
              </span>
            </div>

            {steps.length > 0 && (
              <div className="mb-2.5 space-y-1.5">
                {steps.map((step, idx) => (
                  <div
                    key={step.id}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 px-2.5 py-1.5"
                  >
                    <span className="font-mono text-xs text-sky-600 dark:text-sky-400 w-5 text-center shrink-0">
                      {idx + 1}.
                    </span>
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSteps((prev) =>
                          prev.map((s) => (s.id === step.id ? { ...s, title: val } : s))
                        );
                      }}
                      className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => moveStep(idx, -1)}
                      disabled={idx === 0}
                      aria-label="Move step up"
                      className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-md text-slate-400 hover:text-sky-500 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveStep(idx, 1)}
                      disabled={idx === steps.length - 1}
                      aria-label="Move step down"
                      className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-md text-slate-400 hover:text-sky-500 disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeStep(step.id)}
                      aria-label={`Remove step ${step.title}`}
                      className="min-w-[28px] min-h-[28px] flex items-center justify-center rounded-md text-slate-400 hover:text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={newStepTitle}
                onChange={(e) => setNewStepTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addStep();
                  }
                }}
                placeholder="Add task (e.g. Walk for 10 mins)"
                className="flex-1 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 px-3 text-xs sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
              />
              <button
                type="button"
                onClick={() => addStep()}
                className="min-h-[38px] rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 text-xs font-semibold text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 transition-colors inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {STEP_SUGGESTIONS.filter(
                (sug) => !steps.some((s) => s.title.toLowerCase() === sug.toLowerCase())
              ).map((sug) => (
                <button
                  key={sug}
                  type="button"
                  onClick={() => addStep(sug)}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:border-sky-400/60 hover:text-sky-600 dark:hover:text-sky-300 transition-colors cursor-pointer"
                >
                  + {sug}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
            {editingHabit ? (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(editingHabit.id);
                      onClose();
                    }}
                    className="min-h-[36px] rounded-xl bg-rose-600 hover:bg-rose-500 px-3 text-xs font-semibold text-white cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              )
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-800 px-4 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[40px] rounded-xl bg-sky-600 hover:bg-sky-500 dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 px-5 text-xs sm:text-sm font-semibold text-white neon-cta-glow transition-colors cursor-pointer"
              >
                {editingHabit ? 'Save Changes' : 'Create Habit'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
