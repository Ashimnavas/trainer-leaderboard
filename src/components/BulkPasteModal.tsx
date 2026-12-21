import { useMemo, useState, type FormEvent } from 'react';
import { ClipboardPaste, ListPlus, X } from 'lucide-react';
import { parseBulkNames } from '../lib/parseList';

interface BulkPasteModalProps {
  open: boolean;
  targetType: 'student' | 'team';
  existingNames: string[];
  onClose: () => void;
  onImport: (names: string[], initialPoints: number) => Promise<void>;
}

export function BulkPasteModal({
  open,
  targetType,
  existingNames,
  onClose,
  onImport,
}: BulkPasteModalProps) {
  const [rawText, setRawText] = useState('');
  const [initialPoints, setInitialPoints] = useState(0);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState('');

  const parsed = useMemo(
    () => parseBulkNames(rawText, existingNames),
    [rawText, existingNames],
  );

  if (!open) return null;

  const label = targetType === 'student' ? 'Students' : 'Teams';
  const singular = targetType === 'student' ? 'Student' : 'Team';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (parsed.valid.length === 0) {
      setError(`Paste at least one new ${singular.toLowerCase()} name.`);
      return;
    }
    setImporting(true);
    setError('');
    try {
      await onImport(parsed.valid, Math.max(0, initialPoints));
      setRawText('');
      setInitialPoints(0);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to import list');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm dark:bg-black/80">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-white p-6 shadow-2xl dark:bg-[#0B0C0E] dark:shadow-[0_0_50px_rgba(0,0,0,0.85)]">
        <div className="flex items-start justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 text-zinc-700 dark:text-zinc-300">
              <ClipboardPaste className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                Paste {singular} List
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Paste from Excel, Google Sheets, WhatsApp, or plain text (one per line or comma-separated)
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
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="font-mono text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                {label} Names
              </label>
              <span className="font-mono text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
                {parsed.valid.length} ready to add
              </span>
            </div>
            <textarea
              rows={8}
              autoFocus
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={
                'Arjun Menon\nFathima Nizar\nRahul Krishnan\n4. Sneha Varghese\n\nOr comma-separated: Arjun, Fathima, Rahul'
              }
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 p-3.5 font-mono text-xs leading-relaxed text-zinc-900 placeholder-zinc-400 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-black/80 dark:text-white dark:placeholder-zinc-600"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 dark:border-zinc-800 dark:bg-black/50">
            <div>
              <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Starting Points
              </p>
              <p className="text-[11px] text-zinc-500">Default is 0 for new entries</p>
            </div>
            <input
              type="number"
              min={0}
              value={initialPoints}
              onChange={(e) => setInitialPoints(Number(e.target.value) || 0)}
              className="w-24 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-center font-mono text-sm font-bold text-zinc-800 focus:border-zinc-600 dark:focus:border-zinc-400 focus:outline-none dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300"
            />
          </div>

          {(parsed.valid.length > 0 ||
            parsed.alreadyExists.length > 0 ||
            parsed.duplicatesInInput.length > 0) && (
            <div className="space-y-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-950/70">
              {parsed.valid.length > 0 && (
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-800 dark:text-zinc-300">
                    New {label} ({parsed.valid.length})
                  </p>
                  <div className="mt-2 flex max-h-28 flex-wrap gap-1.5 overflow-y-auto">
                    {parsed.valid.map((name) => (
                      <span
                        key={name}
                        className="rounded-md border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 px-2 py-0.5 text-xs font-medium text-zinc-900 dark:text-zinc-100"
                      >
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(parsed.alreadyExists.length > 0 || parsed.duplicatesInInput.length > 0) && (
                <p className="text-[11px] text-amber-600 dark:text-amber-300">
                  Skipped {parsed.alreadyExists.length} already in batch
                  {parsed.duplicatesInInput.length > 0
                    ? ` and ${parsed.duplicatesInInput.length} duplicate lines`
                    : ''}
                  .
                </p>
              )}
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={importing || parsed.valid.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-5 py-2 text-xs font-bold text-white transition hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-50 dark:bg-zinc-100 dark:text-black dark:hover:bg-white"
            >
              <ListPlus className="h-4 w-4" />
              <span>
                {importing ? 'Adding...' : `Add ${parsed.valid.length} ${label}`}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
