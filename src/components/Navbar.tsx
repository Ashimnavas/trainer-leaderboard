import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  Check,
  Download,
  Eye,
  Home,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  Pencil,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sun,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  SaveProgressResult,
  SaveStatus,
  ThemeMode,
} from '../types/leaderboard';
import { MemoryCardIcon } from './MemoryCardIcon';

interface NavbarProps {
  theme: ThemeMode;
  soundEnabled: boolean;
  isInstructor: boolean;
  tvCleanMode: boolean;
  showHomeButton: boolean;
  saveStatus: SaveStatus;
  lastSavedAt: string | null;
  systemFilePath: string | null;
  onGoHome: () => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onToggleTvCleanMode: () => void;
  onOpenPinModal: () => void;
  onLockInstructor: () => void;
  onOpenSettings: () => void;
  onSaveProgress: () => Promise<SaveProgressResult>;
  onExportBackup: () => string;
  onImportBackup: (jsonText: string) => Promise<void>;
  onReloadLocalStorage: () => Promise<boolean>;
}

function formatSavedTime(iso: string | null): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return '';
  }
}

export function Navbar({
  theme,
  soundEnabled,
  isInstructor,
  tvCleanMode,
  showHomeButton,
  saveStatus,
  lastSavedAt,
  systemFilePath,
  onGoHome,
  onToggleTheme,
  onToggleSound,
  onToggleTvCleanMode,
  onOpenPinModal,
  onLockInstructor,
  onOpenSettings,
  onSaveProgress,
  onExportBackup,
  onImportBackup,
  onReloadLocalStorage,
}: NavbarProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [savingNow, setSavingNow] = useState(false);
  const [justAutoSaved, setJustAutoSaved] = useState(false);
  const [memoryMenuOpen, setMemoryMenuOpen] = useState(false);
  const [menuStatus, setMenuStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [nowClock, setNowClock] = useState(() =>
    new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  );

  const pulseTimerRef = useRef<number | null>(null);
  const prevSavedAtRef = useRef<string | null>(lastSavedAt);
  const menuWrapperRef = useRef<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;
    const syncHeight = () => {
      document.documentElement.style.setProperty('--navbar-h', `${el.offsetHeight}px`);
    };
    syncHeight();
    const ro = new ResizeObserver(syncHeight);
    ro.observe(el);
    window.addEventListener('resize', syncHeight);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncHeight);
    };
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    const clockTimer = window.setInterval(() => {
      setNowClock(
        new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      );
    }, 1000);

    const onOutsideClick = (e: MouseEvent) => {
      if (
        menuWrapperRef.current &&
        !menuWrapperRef.current.contains(e.target as Node)
      ) {
        setMemoryMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);

    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('mousedown', onOutsideClick);
      window.clearInterval(clockTimer);
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (lastSavedAt && lastSavedAt !== prevSavedAtRef.current) {
      prevSavedAtRef.current = lastSavedAt;
      setJustAutoSaved(true);
      if (pulseTimerRef.current) window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = window.setTimeout(() => setJustAutoSaved(false), 1400);
    }
  }, [lastSavedAt]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const handleMemoryCardClick = async () => {
    const nextOpen = !memoryMenuOpen;
    setMemoryMenuOpen(nextOpen);
    if (nextOpen && !savingNow) {
      setSavingNow(true);
      try {
        const result = await onSaveProgress();
        setMenuStatus({ ok: result.ok, text: result.message });
      } finally {
        setSavingNow(false);
      }
    }
  };

  const handleDownloadBackup = () => {
    try {
      const json = onExportBackup();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trainer-leaderboard-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMenuStatus({ ok: true, text: 'Backup (.json) saved to your system.' });
    } catch (err) {
      setMenuStatus({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to export backup.',
      });
    }
  };

  const handleLoadBackupFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      await onImportBackup(text);
      setMenuStatus({ ok: true, text: 'Backup loaded & saved to local storage!' });
    } catch (err) {
      setMenuStatus({
        ok: false,
        text: err instanceof Error ? err.message : 'Invalid backup file.',
      });
    }
  };

  const handleReloadLocal = async () => {
    const found = await onReloadLocalStorage();
    setMenuStatus({
      ok: found,
      text: found
        ? 'Loaded saved data from local storage.'
        : 'No saved local storage data found yet.',
    });
  };

  const timeLabel = formatSavedTime(lastSavedAt);
  const saveTooltip = systemFilePath
    ? `Auto-save active (${systemFilePath})${timeLabel ? ` • Last saved ${timeLabel}` : ''}`
    : `Auto-save active in Local Storage${timeLabel ? ` • Last saved ${timeLabel}` : ''}`;

  const statusDotClass =
    saveStatus === 'error'
      ? 'bg-red-500'
      : saveStatus === 'saving' || savingNow
        ? 'animate-pulse bg-amber-400'
        : 'bg-zinc-900 dark:bg-zinc-100';

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-zinc-300/70 bg-white/95 backdrop-blur-xl dark:border-zinc-800/90 dark:bg-[#050506]/95"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand Identity: TL Logo + Trainer Leaderboard + By ANware */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onGoHome}
            title="Go to All Batches"
            className="group flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-zinc-300 bg-black p-0.5 shadow-sm transition-transform hover:scale-105 focus:outline-none dark:border-zinc-600/80 dark:shadow-[0_0_20px_rgba(228,228,231,0.16)]"
          >
            <img
              src="./trainer-leaderboard-logo.png"
              alt="Trainer Leaderboard logo"
              className="h-full w-full rounded-[10px] object-cover"
            />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onGoHome}
                className="metallic-text text-lg font-extrabold tracking-tight transition-opacity hover:opacity-85 focus:outline-none sm:text-xl"
              >
                Trainer Leaderboard
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-zinc-500 opacity-75 dark:bg-zinc-300" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-zinc-700 dark:bg-zinc-200" />
                </span>
                LIVE
              </span>
              <span className="hidden rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-zinc-600 lg:inline-block dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                {nowClock}
              </span>
            </div>
            <p className="font-mono text-[11px] font-semibold tracking-widest text-zinc-500 uppercase dark:text-zinc-400">
              By ANware
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div ref={menuWrapperRef} className="relative flex flex-wrap items-center gap-2">
          {showHomeButton && (
            <button
              type="button"
              onClick={onGoHome}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:text-white"
            >
              <Home className="h-3.5 w-3.5" />
              <span>All Batches</span>
            </button>
          )}

          {/* Live Sound FX Toggle */}
          <button
            type="button"
            onClick={onToggleSound}
            title={soundEnabled ? 'Mute sound effects' : 'Enable live sound effects'}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
              soundEnabled
                ? 'border-zinc-400 bg-zinc-100 text-zinc-900 hover:bg-zinc-200 dark:border-zinc-600 dark:bg-zinc-800/90 dark:text-zinc-100 dark:hover:bg-zinc-700'
                : 'border-zinc-200 bg-zinc-50 text-zinc-500 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-400'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">{soundEnabled ? 'SFX' : 'Muted'}</span>
          </button>

          {/* Theme Toggle (Light / Dark) */}
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'light' ? 'Switch to Dark Theme' : 'Switch to Light Theme'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:text-white"
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-3.5 w-3.5 text-zinc-800" />
                <span className="hidden sm:inline">Dark</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-zinc-200" />
                <span className="hidden sm:inline">Light</span>
              </>
            )}
          </button>

          {/* TV Fullscreen Toggle */}
          <button
            type="button"
            onClick={() => void toggleFullscreen()}
            title={isFullscreen ? 'Exit TV Fullscreen' : 'Enter TV Fullscreen (HDMI Display)'}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-700 transition hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-200 dark:hover:border-zinc-500 dark:hover:text-white"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5 text-zinc-700 dark:text-zinc-300" />
                <span className="hidden sm:inline">Exit Fullscreen</span>
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5 text-zinc-700 dark:text-zinc-300" />
                <span className="hidden sm:inline">Fullscreen</span>
              </>
            )}
          </button>

          {isInstructor ? (
            <>
              <button
                type="button"
                onClick={onToggleTvCleanMode}
                title={
                  tvCleanMode
                    ? 'Switch back to Scoring Mode'
                    : 'Hide edit buttons for clean TV broadcast'
                }
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  tvCleanMode
                    ? 'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800 dark:border-zinc-200 dark:bg-zinc-100 dark:text-black dark:hover:bg-white'
                    : 'border-zinc-200 bg-zinc-50 text-zinc-700 hover:border-zinc-400 hover:text-zinc-950 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-200 dark:hover:border-zinc-500'
                }`}
              >
                {tvCleanMode ? (
                  <>
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit Scores</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5 text-zinc-700 dark:text-zinc-300" />
                    <span>Clean TV</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-200 dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-200 dark:hover:border-zinc-400"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>PIN &amp; Backup</span>
              </button>

              <button
                type="button"
                onClick={onLockInstructor}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-zinc-100 px-3 py-1.5 text-xs font-semibold text-zinc-800 transition hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-red-300"
                title="Lock Instructor Controls"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Lock</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenPinModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition hover:bg-zinc-800 dark:bg-gradient-to-b dark:from-white dark:to-zinc-300 dark:text-black dark:hover:from-white dark:hover:to-zinc-200"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Unlock Scoring</span>
            </button>
          )}

          {/* Top-Right Memory Card Auto-Save & Backup Menu Button */}
          <button
            type="button"
            onClick={() => void handleMemoryCardClick()}
            disabled={savingNow}
            title={saveTooltip}
            aria-label="Auto-save memory card and backup menu"
            className={`relative inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold shadow-sm transition active:scale-95 disabled:opacity-70 ${
              saveStatus === 'error'
                ? 'border-red-500/45 bg-red-500/10 text-red-700 hover:bg-red-500/20 dark:text-red-300'
                : justAutoSaved
                  ? 'border-zinc-900 bg-zinc-900 text-white shadow-[0_0_18px_rgba(228,228,231,0.3)] dark:border-zinc-100 dark:bg-zinc-100 dark:text-black'
                  : 'border-zinc-300 bg-zinc-100 text-zinc-900 hover:border-zinc-500 hover:bg-zinc-900 hover:text-white dark:border-zinc-600/80 dark:bg-zinc-900/90 dark:text-zinc-200 dark:hover:border-zinc-300 dark:hover:bg-zinc-100 dark:hover:text-black'
            }`}
          >
            <span className="relative flex items-center">
              <MemoryCardIcon className="h-4 w-4" />
              <span
                className={`absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-white dark:ring-[#050506] ${statusDotClass}`}
              />
            </span>
            <span>
              {savingNow || saveStatus === 'saving'
                ? 'Saving...'
                : saveStatus === 'error'
                  ? 'Retry Save'
                  : 'Auto-Saved'}
            </span>
          </button>

          {/* Memory Card Auto-Save & Backup Popover */}
          {memoryMenuOpen && (
            <div className="absolute right-0 top-full z-40 mt-2 w-72 rounded-2xl border border-zinc-300 bg-white p-4 text-xs shadow-2xl dark:border-zinc-700 dark:bg-[#0B0C0E] dark:shadow-[0_12px_40px_rgba(0,0,0,0.8)]">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-2.5 dark:border-zinc-800">
                <span className="font-bold text-zinc-900 dark:text-white">
                  Auto-Save &amp; Backup
                </span>
                {timeLabel && (
                  <span className="font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                    {timeLabel}
                  </span>
                )}
              </div>

              <p className="mt-2.5 text-[11px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                All activity is auto-saved in your browser local storage
                {systemFilePath ? ' and local disk file' : ''}. You can also save or load a system backup anytime:
              </p>

              {menuStatus && (
                <div
                  className={`mt-2.5 flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                    menuStatus.ok
                      ? 'border-zinc-300 bg-zinc-100 text-zinc-800 dark:border-zinc-600 dark:bg-zinc-800/80 dark:text-zinc-100'
                      : 'border-red-500/35 bg-red-500/10 text-red-600 dark:text-red-300'
                  }`}
                >
                  {menuStatus.ok && <Check className="h-3.5 w-3.5 shrink-0" />}
                  <span>{menuStatus.text}</span>
                </div>
              )}

              <div className="mt-3 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleDownloadBackup}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-black dark:hover:bg-white"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Save Backup to System (.json)</span>
                </button>

                <label className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-zinc-300 bg-zinc-100 px-3 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-200 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800">
                  <Upload className="h-3.5 w-3.5" />
                  <span>Load Backup (.json)</span>
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={(e) => void handleLoadBackupFile(e)}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => void handleReloadLocal()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Load from Local Storage</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
