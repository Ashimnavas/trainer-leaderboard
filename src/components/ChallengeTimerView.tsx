import { useState, type FormEvent } from 'react';
import { Check, Pause, Play, Plus, RotateCcw, Timer } from 'lucide-react';

interface ChallengeTimerViewProps {
  durationSec: number;
  remainingSec: number;
  running: boolean;
  timerFinished: boolean;
  onSetDuration: (seconds: number) => void;
  onToggleRunning: () => void;
  onReset: () => void;
  onAddSeconds: (seconds: number) => void;
}

const TIMER_PRESETS = [
  { label: '30s', seconds: 30 },
  { label: '1m', seconds: 60 },
  { label: '3m', seconds: 180 },
  { label: '5m', seconds: 300 },
  { label: '10m', seconds: 600 },
  { label: '15m', seconds: 900 },
  { label: '30m', seconds: 1800 },
];

function formatCountdown(totalSec: number): string {
  const hrs = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ChallengeTimerView({
  durationSec,
  remainingSec,
  running,
  timerFinished,
  onSetDuration,
  onToggleRunning,
  onReset,
  onAddSeconds,
}: ChallengeTimerViewProps) {
  const [customMin, setCustomMin] = useState(() => String(Math.floor(durationSec / 60)));
  const [customSec, setCustomSec] = useState(() => String(durationSec % 60));

  const pct = durationSec > 0 ? Math.min(100, Math.round((remainingSec / durationSec) * 100)) : 0;
  const urgent = remainingSec > 0 && remainingSec <= 10;
  const warning = remainingSec > 10 && remainingSec <= 30;

  const handleApplyCustom = (e: FormEvent) => {
    e.preventDefault();
    const mins = Math.max(0, Math.min(180, Number.parseInt(customMin || '0', 10) || 0));
    const secs = Math.max(0, Math.min(59, Number.parseInt(customSec || '0', 10) || 0));
    const total = mins * 60 + secs;
    if (total <= 0) return;
    onSetDuration(total);
  };

  const handleSelectPreset = (sec: number) => {
    setCustomMin(String(Math.floor(sec / 60)));
    setCustomSec(String(sec % 60));
    onSetDuration(sec);
  };

  return (
    <section
      className={`rounded-2xl border p-6 shadow-[0_6px_30px_rgba(0,0,0,0.06)] transition sm:p-8 ${
        timerFinished
          ? 'border-red-500/60 bg-red-500/10 dark:bg-red-950/25'
          : 'border-zinc-300/80 bg-white dark:border-zinc-300/80 dark:border-zinc-800 dark:bg-[#0B0C0E]'
      }`}
    >
      <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Title + Big Countdown */}
        <div className="flex-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 text-zinc-700 dark:text-zinc-300">
              <Timer className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                Challenge Countdown Timer
              </h2>
              <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
                {timerFinished
                  ? "Time's up!"
                  : running
                    ? 'Timer running live — continues while switching tabs'
                    : 'Set any custom minutes and seconds below'}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-6">
            <span
              className={`font-mono text-6xl font-extrabold tabular-nums tracking-tight sm:text-7xl ${
                timerFinished || urgent
                  ? 'text-red-600 dark:text-red-400'
                  : warning
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-zinc-900 dark:text-white'
              }`}
            >
              {formatCountdown(remainingSec)}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleRunning}
                className={`inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-bold shadow-sm transition active:scale-95 ${
                  running
                    ? 'border border-amber-500/45 bg-amber-500/15 text-amber-700 hover:bg-amber-500/25 dark:text-amber-300'
                    : 'bg-zinc-900 text-white hover:bg-zinc-800 dark:hover:bg-white dark:bg-zinc-100 dark:text-black dark:hover:bg-white'
                }`}
              >
                {running ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>{remainingSec === 0 ? 'Restart' : 'Start'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onAddSeconds(30)}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 font-mono text-xs font-bold text-zinc-700 hover:border-zinc-300 dark:border-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>30s</span>
              </button>

              <button
                type="button"
                onClick={() => onAddSeconds(60)}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 font-mono text-xs font-bold text-zinc-700 hover:border-zinc-300 dark:border-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>1m</span>
              </button>

              <button
                type="button"
                onClick={onReset}
                title="Reset timer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-3 text-xs font-semibold text-zinc-700 hover:border-zinc-300 dark:border-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div className="mt-6 h-2.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-900">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                timerFinished || urgent
                  ? 'bg-red-500'
                  : warning
                    ? 'bg-amber-500'
                    : 'bg-gradient-to-r from-zinc-700 to-zinc-400 dark:from-zinc-500 dark:to-zinc-100'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* Right: Custom Time Input + Quick Presets */}
        <div className="w-full space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50/80 p-5 lg:max-w-sm dark:border-zinc-800 dark:bg-black/50">
          <form onSubmit={handleApplyCustom} className="space-y-3">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
              Custom Time
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Minutes (0-180)
                </label>
                <input
                  type="number"
                  min={0}
                  max={180}
                  value={customMin}
                  onChange={(e) => setCustomMin(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 font-mono text-sm font-bold text-zinc-900 focus:border-zinc-600 dark:focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                  Seconds (0-59)
                </label>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={customSec}
                  onChange={(e) => setCustomSec(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 font-mono text-sm font-bold text-zinc-900 focus:border-zinc-600 dark:focus:border-zinc-400 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-zinc-800 dark:hover:bg-white dark:bg-zinc-100 dark:text-black dark:hover:bg-white"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Set Custom Timer</span>
            </button>
          </form>

          <div className="border-t border-zinc-200 pt-3 dark:border-zinc-800">
            <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              Quick Presets
            </p>
            <div className="flex flex-wrap gap-1.5">
              {TIMER_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => handleSelectPreset(p.seconds)}
                  className={`rounded-lg px-2.5 py-1.5 font-mono text-xs font-semibold transition ${
                    durationSec === p.seconds
                      ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black'
                      : 'border border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 dark:border-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
