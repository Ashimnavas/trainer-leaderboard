import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  Database,
  Download,
  HardDrive,
  KeyRound,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MemoryCardIcon } from './MemoryCardIcon';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  systemSyncAvailable: boolean;
  systemFilePath: string | null;
  lastSavedAt: string | null;
  onSavePin: (payload: { newPin?: string }) => Promise<void>;
  onExportBackup: () => string;
  onImportBackup: (jsonText: string) => Promise<void>;
  onReloadLocalStorage: () => Promise<boolean>;
  onClearDemoData: () => Promise<void>;
}

export function SettingsModal({
  open,
  onClose,
  systemSyncAvailable,
  systemFilePath,
  lastSavedAt,
  onSavePin,
  onExportBackup,
  onImportBackup,
  onReloadLocalStorage,
  onClearDemoData,
}: SettingsModalProps) {
  const [newPin, setNewPin] = useState('');
  const [activeTab, setActiveTab] = useState<'backup' | 'security'>('backup');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setNewPin('');
      setStatusMsg('');
      setErrorMsg('');
    }
    wasOpenRef.current = open;
  }, [open]);

  if (!open) return null;

  const handleSavePin = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    setStatusMsg('');
    try {
      if (!newPin.trim() || newPin.trim().length < 4) {
        throw new Error('New PIN must be at least 4 characters');
      }
      await onSavePin({ newPin: newPin.trim() });
      setNewPin('');
      setStatusMsg('Instructor PIN updated and saved.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update PIN');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadBackup = () => {
    setErrorMsg('');
    try {
      const json = onExportBackup();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trainer-leaderboard-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg('Backup JSON downloaded to your system.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to export backup');
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg('');
    try {
      const text = await file.text();
      await onImportBackup(text);
      setStatusMsg('Backup loaded and saved to local storage!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load backup');
    }
  };

  const handleReloadLocal = async () => {
    setErrorMsg('');
    try {
      const ok = await onReloadLocalStorage();
      setStatusMsg(
        ok
          ? 'Loaded saved data from browser local storage.'
          : 'No saved local storage data found yet.',
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reload local storage');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm dark:bg-black/80">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-zinc-300 bg-white p-6 shadow-2xl dark:border-zinc-700 dark:bg-[#0B0C0E] dark:shadow-[0_0_60px_rgba(0,0,0,0.85)]">
        <div className="flex items-center justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
              Trainer Leaderboard • PIN &amp; System Backup
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Save or load backups in your system, reload local storage, or update Instructor PIN
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="mt-4 flex gap-2 border-b border-zinc-200 pb-3 dark:border-zinc-800/80">
          <button
            type="button"
            onClick={() => {
              setActiveTab('backup');
              setStatusMsg('');
              setErrorMsg('');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === 'backup'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black'
                : 'border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 dark:border-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            <HardDrive className="h-3.5 w-3.5" />
            <span>Backup &amp; Local Storage</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('security');
              setStatusMsg('');
              setErrorMsg('');
            }}
            className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === 'security'
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black'
                : 'border border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-300 dark:border-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Instructor PIN</span>
          </button>
        </div>

        {statusMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 px-3.5 py-2.5 text-xs text-zinc-800 dark:text-zinc-200">
            <Check className="h-4 w-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-300">
            {errorMsg}
          </div>
        )}

        {activeTab === 'backup' ? (
          <div className="mt-5 space-y-4">
            {/* System & Browser Auto-Save Status */}
            <div className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900/50 p-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-200/80 dark:bg-zinc-800/80 text-zinc-800 dark:text-zinc-200">
                  <MemoryCardIcon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                    Auto-Save &amp; Local Storage
                  </h3>
                  <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
                    {systemSyncAvailable
                      ? 'Auto-saving all batches, students, teams, scores, and logs to browser local storage and your system disk on every change.'
                      : 'Auto-saving automatically to browser local storage (localStorage & IndexedDB). Next time you open this app, your data loads automatically.'}
                  </p>
                  {systemFilePath && (
                    <p className="mt-1.5 truncate rounded-md border border-zinc-200 dark:border-zinc-800 bg-white/80 px-2.5 py-1 font-mono text-[11px] text-zinc-900 dark:bg-black/60 dark:text-zinc-200">
                      {systemFilePath}
                    </p>
                  )}
                  {lastSavedAt && (
                    <p className="mt-1 font-mono text-[10px] text-zinc-500">
                      Last saved: {new Date(lastSavedAt).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-300/80 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50 p-4">
              <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-900 dark:text-white">
                <Database className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
                <span>System Backup &amp; Restore</span>
              </h3>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                Save a portable `.json` backup file on your system, load a backup anytime, or reload from local storage.
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-bold text-white transition hover:bg-zinc-800 dark:hover:bg-white dark:bg-zinc-100 dark:text-black dark:hover:bg-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Save Backup (.json)</span>
                </button>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 px-4 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-800 dark:hover:bg-white/20 dark:text-zinc-200">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Load Backup (.json)</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={(e) => void handleImportFile(e)}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => void handleReloadLocal()}
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:border-zinc-300 dark:border-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Load Local Storage</span>
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-950/70">
              <div>
                <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  Reset Data
                </p>
                <p className="text-[11px] text-zinc-500">
                  Clear all batches, students, teams, and logs to start fresh from zero
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void onClearDemoData().then(() => setStatusMsg('All batches cleared.'))
                }
                className="inline-flex items-center gap-1 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-500/20 dark:text-red-300"
              >
                <Trash2 className="h-3 w-3" />
                <span>Clear All Data</span>
              </button>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSavePin} className="mt-5 space-y-5">
            <div>
              <label className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Change Instructor PIN
              </label>
              <input
                type="password"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Enter new PIN (min 4 characters)"
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 font-mono text-sm text-zinc-900 placeholder-zinc-400 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-black/80 dark:text-white dark:placeholder-zinc-600"
              />
              <p className="mt-1.5 text-[11px] text-zinc-500">
                Default PIN is <code className="font-semibold text-zinc-700 dark:text-zinc-300">1337</code>.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
              >
                Close
              </button>
              <button
                type="submit"
                disabled={saving || newPin.trim().length < 4}
                className="rounded-xl bg-zinc-900 px-5 py-2 text-xs font-bold text-white transition hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-50 dark:bg-zinc-100 dark:text-black dark:hover:bg-white"
              >
                {saving ? 'Updating...' : 'Update PIN'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
