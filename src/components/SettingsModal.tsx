import React, { useRef, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppSettings } from '../types/habit';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  habitCount: number;
  loggedDaysCount: number;
  onExportJSON: () => void;
  onExportCSV: () => void;
  onImportJSON: (jsonText: string) => { ok: boolean; error?: string };
  onRestoreStarter: () => void;
  onClearAll: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  habitCount,
  loggedDaysCount,
  onExportJSON,
  onExportCSV,
  onImportJSON,
  onRestoreStarter,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const res = onImportJSON(text);
      if (res.ok) {
        setFeedback({ type: 'ok', msg: 'Backup imported and saved locally.' });
      } else {
        setFeedback({ type: 'err', msg: res.error || 'Import failed.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className="w-full sm:max-w-xl max-h-[90%] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-sky-500/30 bg-[#0D1526] p-4 sm:p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1.5 rounded-full bg-slate-700 mx-auto sm:hidden" />

        <div className="flex items-center justify-between gap-3 pb-2 border-b border-slate-800">
          <div>
            <h2
              id="settings-modal-title"
              className="font-display text-base sm:text-lg font-bold text-white"
            >
              Settings & Backup
            </h2>
            <p className="text-[11px] sm:text-xs text-slate-400">
              Preferences, offline storage, and portable backups
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Offline Device Storage */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck className="w-4 h-4 text-sky-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-semibold text-white">
                  Offline Device Storage
                </p>
                <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {habitCount} habits · {loggedDaysCount} logged days
                </p>
              </div>
            </div>
            <PWAInstallButton compact />
          </div>
        </div>

        {/* Tracker & Streak Preferences */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 space-y-3">
          <h3 className="text-xs font-bold text-slate-300">Tracker & Streak Rules</h3>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <span className="block text-xs sm:text-sm font-medium text-slate-100">
                Preserve streak on skipped days (-)
              </span>
              <span className="block text-[11px] text-slate-400">
                Tap-and-hold skips bridge streaks instead of resetting to 0
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.streakSkipBridge}
              onChange={(e) => onUpdateSettings({ streakSkipBridge: e.target.checked })}
              className="w-4 h-4 accent-sky-500 rounded cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-3 cursor-pointer pt-2 border-t border-slate-800">
            <div>
              <span className="block text-xs sm:text-sm font-medium text-slate-100">
                Show Mood, Pulse & Motivation Panel
              </span>
              <span className="block text-[11px] text-slate-400">
                Display daily mood check-in and insights beside Tracker
              </span>
            </div>
            <input
              type="checkbox"
              checked={settings.showTrackerSidebar}
              onChange={(e) => onUpdateSettings({ showTrackerSidebar: e.target.checked })}
              className="w-4 h-4 accent-sky-500 rounded cursor-pointer"
            />
          </label>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-800">
            <div>
              <span className="block text-xs sm:text-sm font-medium text-slate-100">
                Week Starts On
              </span>
              <span className="block text-[11px] text-slate-400">
                Used in Analytics Weekday Rhythm chart
              </span>
            </div>
            <div className="inline-flex rounded-lg border border-slate-800 bg-[#0D1526] p-0.5">
              {(['mon', 'sun'] as const).map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => onUpdateSettings({ weekStartsOn: day })}
                  className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    settings.weekStartsOn === day
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {day === 'mon' ? 'Mon' : 'Sun'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Export & Import Backup */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 space-y-3">
          <div>
            <h3 className="text-xs font-bold text-slate-300">Backup & Export</h3>
            <p className="text-[11px] text-slate-400">
              Export full JSON backup, download monthly CSV spreadsheet, or restore data.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                onExportJSON();
                setFeedback({ type: 'ok', msg: 'JSON backup downloaded.' });
              }}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 px-3 py-1.5 text-xs font-semibold neon-cta-glow transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export JSON</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onExportCSV();
                setFeedback({ type: 'ok', msg: 'Month CSV spreadsheet downloaded.' });
              }}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0D1526] px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-sky-500 transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-sky-400" />
              <span>Export CSV</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0D1526] px-3 py-1.5 text-xs font-semibold text-slate-100 hover:border-sky-500 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span>Import JSON</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => {
                onRestoreStarter();
                setConfirmClear(false);
                setFeedback({ type: 'ok', msg: 'Sample habits and logs restored.' });
              }}
              className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-slate-700 px-3 py-1 text-xs font-semibold text-slate-200 hover:border-sky-500 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
              <span>Restore Sample Data</span>
            </button>

            {confirmClear ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                    setFeedback({ type: 'ok', msg: 'All habits and logs cleared.' });
                  }}
                  className="min-h-[34px] rounded-lg bg-rose-600 hover:bg-rose-500 px-3 py-1 text-xs font-semibold text-white cursor-pointer"
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[34px] rounded-lg border border-slate-700 px-2.5 py-1 text-xs text-slate-300 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 px-3 py-1 text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All Data</span>
              </button>
            )}
          </div>

          {feedback && (
            <p
              className={`text-xs font-medium ${
                feedback.type === 'ok' ? 'text-sky-400' : 'text-rose-400'
              }`}
            >
              {feedback.msg}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
