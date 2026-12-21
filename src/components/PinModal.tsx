import { useState, type FormEvent } from 'react';
import { KeyRound, ShieldAlert, X } from 'lucide-react';

interface PinModalProps {
  open: boolean;
  onClose: () => void;
  onVerify: (pin: string, rememberOnDevice: boolean) => Promise<boolean>;
}

export function PinModal({ open, onClose, onVerify }: PinModalProps) {
  const [pin, setPin] = useState('');
  const [remember, setRemember] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const ok = await onVerify(pin, remember);
      if (ok) {
        setPin('');
        onClose();
      } else {
        setError('Invalid Instructor PIN. Please try again.');
      }
    } catch {
      setError('Verification failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm dark:bg-black/80">
      <div className="w-full max-w-md rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-white p-6 shadow-2xl dark:bg-[#0B0C0E] dark:shadow-[0_0_50px_rgba(228,228,231,0.12)]">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 text-zinc-700 dark:text-zinc-300">
              <KeyRound className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                Unlock Instructor Controls
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Enable live scoring, batch folders &amp; classroom controls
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
            <label className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Instructor PIN
            </label>
            <input
              type="password"
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter PIN (default: 1337)"
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 font-mono text-base tracking-widest text-zinc-900 placeholder-zinc-400 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-zinc-500 dark:border-zinc-800 dark:bg-black/80 dark:text-white dark:placeholder-zinc-600"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-xs text-zinc-700 dark:text-zinc-300">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 accent-zinc-900 dark:border-zinc-700 dark:bg-black dark:accent-zinc-200"
            />
            <span>Keep unlocked on this laptop (no need to re-enter PIN daily)</span>
          </label>

          {error && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-[11px] text-zinc-600 dark:border-zinc-800/80 dark:bg-zinc-900/60 dark:text-zinc-400">
            Default PIN is <code className="font-semibold text-zinc-700 dark:text-zinc-300">1337</code>. Change it anytime in{' '}
            <span className="font-medium text-zinc-900 dark:text-zinc-200">PIN &amp; Backup</span>.
          </p>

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
              disabled={submitting || !pin.trim()}
              className="rounded-xl bg-zinc-900 px-5 py-2 text-xs font-bold text-white transition hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-50 dark:bg-zinc-100 dark:text-black dark:hover:bg-white"
            >
              {submitting ? 'Verifying...' : 'Unlock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
