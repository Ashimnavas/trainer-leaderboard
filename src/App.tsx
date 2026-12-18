import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowUp, RefreshCw } from 'lucide-react';
import { useLeaderboardStore } from './hooks/useLeaderboardStore';
import type { Batch } from './types/leaderboard';
import { Navbar } from './components/Navbar';
import { BatchHome } from './components/BatchHome';
import { BatchLeaderboard } from './components/BatchLeaderboard';
import { PinModal } from './components/PinModal';
import { SettingsModal } from './components/SettingsModal';
import { BatchModal } from './components/BatchModal';

function getBatchIdFromUrl(): string | null {
  try {
    return new URLSearchParams(window.location.search).get('batch');
  } catch {
    return null;
  }
}

export function App() {
  const store = useLeaderboardStore();
  const [selectedBatchId, setSelectedBatchId] = useState<string | null>(getBatchIdFromUrl);
  const [tvCleanMode, setTvCleanMode] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [homeScrolled, setHomeScrolled] = useState(false);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (selectedBatchId) {
      url.searchParams.set('batch', selectedBatchId);
    } else {
      url.searchParams.delete('batch');
    }
    window.history.replaceState({}, '', url.toString());
  }, [selectedBatchId]);

  useEffect(() => {
    const onScroll = () => setHomeScrolled(window.scrollY > 220);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const selectedBatch = store.batches.find((b) => b.id === selectedBatchId) ?? null;
  const canEdit = store.isInstructor && !tvCleanMode;

  const handleSelectBatch = (batchId: string) => {
    setSelectedBatchId(batchId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        theme={store.theme}
        soundEnabled={store.soundEnabled}
        isInstructor={store.isInstructor}
        tvCleanMode={tvCleanMode}
        showHomeButton={selectedBatch !== null}
        saveStatus={store.saveStatus}
        lastSavedAt={store.lastSavedAt}
        systemFilePath={store.systemFilePath}
        onGoHome={() => {
          setSelectedBatchId(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onToggleTheme={store.toggleTheme}
        onToggleSound={store.toggleSound}
        onToggleTvCleanMode={() => setTvCleanMode((prev) => !prev)}
        onOpenPinModal={() => setPinModalOpen(true)}
        onLockInstructor={() => {
          setTvCleanMode(false);
          store.lockInstructor();
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onSaveProgress={store.saveProgressToSystem}
        onExportBackup={store.exportBackupJson}
        onImportBackup={store.importBackupJson}
        onReloadLocalStorage={store.reloadFromLocalStorage}
      />

      {store.error && (
        <div className="mx-auto mt-4 flex w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-500 dark:text-red-400" />
            <span>{store.error}</span>
          </div>
          <button
            type="button"
            onClick={() => void store.refresh()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs font-semibold text-zinc-700 hover:border-emerald-500/50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      <main className="flex-1">
        {store.loading ? (
          <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-emerald-500/30 border-t-emerald-500" />
            <p className="mt-3 font-mono text-xs uppercase tracking-widest text-zinc-500 dark:text-zinc-400">
              Loading ABware...
            </p>
          </div>
        ) : selectedBatch ? (
          <BatchLeaderboard
            key={selectedBatch.id}
            batch={selectedBatch}
            students={store.students.filter((s) => s.batchId === selectedBatch.id)}
            teams={store.teams.filter((t) => t.batchId === selectedBatch.id)}
            events={store.events}
            isInstructor={canEdit}
            soundEnabled={store.soundEnabled}
            onBack={() => {
              setSelectedBatchId(null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAdjustStudentPoints={store.adjustStudentPoints}
            onBulkAddStudents={store.bulkAddStudents}
            onDeleteStudent={store.deleteStudent}
            onUpsertTeamWithMembers={store.upsertTeamWithMembers}
            onDeleteTeam={store.deleteTeam}
          />
        ) : (
          <div className="animate-page-enter">
            <BatchHome
              batches={store.batches}
              students={store.students}
              teams={store.teams}
              isInstructor={canEdit}
              onSelectBatch={handleSelectBatch}
              onCreateBatch={() => {
                setEditingBatch(null);
                setBatchModalOpen(true);
              }}
              onEditBatch={(batch) => {
                setEditingBatch(batch);
                setBatchModalOpen(true);
              }}
              onDeleteBatch={store.deleteBatch}
            />
            {homeScrolled && (
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                title="Scroll to top"
                className="fixed bottom-4 right-4 z-30 inline-flex items-center gap-1.5 rounded-2xl border border-emerald-500/35 bg-white/90 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 shadow-xl backdrop-blur-xl transition hover:bg-emerald-50 dark:bg-[#09110C]/95 dark:text-emerald-300"
              >
                <ArrowUp className="h-3.5 w-3.5" />
                <span>Top</span>
              </button>
            )}
          </div>
        )}
      </main>

      <footer className="border-t border-zinc-200 bg-white/70 py-4 text-center font-mono text-[11px] text-zinc-500 dark:border-zinc-900 dark:bg-black/60">
        ABware •{' '}
        <a
          href="https://www.linkedin.com/in/ashim-m-n"
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-zinc-700 underline decoration-emerald-500/40 underline-offset-2 transition hover:text-emerald-600 dark:text-zinc-300 dark:hover:text-emerald-400"
        >
          Ashim M N
        </a>
      </footer>

      <PinModal
        open={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        onVerify={store.unlockInstructor}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        systemSyncAvailable={store.systemSyncAvailable}
        systemFilePath={store.systemFilePath}
        lastSavedAt={store.lastSavedAt}
        onSavePin={store.updateSettings}
        onExportBackup={store.exportBackupJson}
        onImportBackup={store.importBackupJson}
        onReloadLocalStorage={store.reloadFromLocalStorage}
        onClearDemoData={store.clearDemoDataLocal}
      />

      <BatchModal
        open={batchModalOpen}
        editingBatch={editingBatch}
        onClose={() => setBatchModalOpen(false)}
        onSave={store.upsertBatch}
      />
    </div>
  );
}

export default App;
