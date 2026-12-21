import { useEffect, useState, type FormEvent } from 'react';
import { FolderPlus, X } from 'lucide-react';
import type { Batch } from '../types/leaderboard';

interface BatchModalProps {
  open: boolean;
  editingBatch: Batch | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    batchCode: string;
    timeSlot: string;
    sectorName: string;
    description?: string;
  }) => Promise<unknown>;
}

function parseStartTime(raw: string): { timeValue: string; period: 'AM' | 'PM' } {
  const trimmed = raw.trim();
  const match = trimmed.match(/^(.+?)\s+(AM|PM)$/i);
  if (match) {
    return {
      timeValue: match[1].trim(),
      period: match[2].toUpperCase() === 'PM' ? 'PM' : 'AM',
    };
  }
  return { timeValue: trimmed || '9:30', period: 'AM' };
}

export function BatchModal({ open, editingBatch, onClose, onSave }: BatchModalProps) {
  const [batchCode, setBatchCode] = useState('');
  const [batchName, setBatchName] = useState('');
  const [startTime, setStartTime] = useState('9:30');
  const [period, setPeriod] = useState<'AM' | 'PM'>('AM');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingBatch) {
      setBatchCode(editingBatch.batchCode);
      setBatchName(editingBatch.sectorName);
      const parsed = parseStartTime(editingBatch.timeSlot);
      setStartTime(parsed.timeValue);
      setPeriod(parsed.period);
    } else {
      setBatchCode('');
      setBatchName('');
      setStartTime('9:30');
      setPeriod('AM');
    }
    setError('');
  }, [editingBatch, open]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanedTime = startTime.replace(/\s*(AM|PM)\s*$/i, '').trim();
    if (!batchCode.trim() || !batchName.trim() || !cleanedTime) {
      setError('Batch Code, Batch Name, and Start Time are all required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        id: editingBatch?.id,
        batchCode: batchCode.trim(),
        sectorName: batchName.trim(),
        timeSlot: `${cleanedTime} ${period}`,
        description: '',
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save batch');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm dark:bg-black/80">
      <div className="w-full max-w-lg rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-white p-6 shadow-2xl dark:bg-[#0B0C0E] dark:shadow-[0_0_50px_rgba(0,0,0,0.85)]">
        <div className="flex items-start justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 text-zinc-700 dark:text-zinc-300">
              <FolderPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                {editingBatch ? 'Edit Batch Folder' : 'Create New Batch Folder'}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Enter Batch Code, Batch Name, and Start Time
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Batch Code *
              </label>
              <input
                type="text"
                autoFocus
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                placeholder="e.g. BATCH-01"
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 font-mono text-sm font-semibold text-zinc-900 placeholder-zinc-400 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-black/80 dark:text-white dark:placeholder-zinc-600"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Batch Name *
              </label>
              <input
                type="text"
                value={batchName}
                onChange={(e) => setBatchName(e.target.value)}
                placeholder="e.g. Morning Batch"
                className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm font-semibold text-zinc-900 placeholder-zinc-400 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-black/80 dark:text-white dark:placeholder-zinc-600"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Start Time *
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                placeholder="e.g. 9:30"
                className="flex-1 rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 font-mono text-sm font-semibold text-zinc-900 placeholder-zinc-400 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-black/80 dark:text-white dark:placeholder-zinc-600"
              />
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as 'AM' | 'PM')}
                aria-label="AM or PM"
                className="w-28 rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2.5 font-mono text-sm font-bold text-zinc-800 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-black/80 dark:text-zinc-300"
              >
                <option value="AM">AM</option>
                <option value="PM">PM</option>
              </select>
            </div>
            <p className="mt-1.5 text-[11px] text-zinc-500">
              Preview:{' '}
              <span className="font-mono font-semibold text-zinc-700 dark:text-zinc-300">
                {batchCode.trim() || 'BATCH-01'} / {batchName.trim() || 'Morning Batch'} •{' '}
                {startTime.trim() || '9:30'} {period}
              </span>
            </p>
          </div>

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-zinc-900 px-5 py-2 text-xs font-bold text-white transition hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-50 dark:bg-zinc-100 dark:text-black dark:hover:bg-white"
            >
              {saving ? 'Saving...' : editingBatch ? 'Update Batch' : 'Create Batch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
