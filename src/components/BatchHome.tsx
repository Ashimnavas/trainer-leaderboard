import { useMemo, useState } from 'react';
import {
  ChevronRight,
  Clock,
  Crown,
  Edit3,
  Folder,
  FolderPlus,
  MapPin,
  Search,
  Shield,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import type { Batch, Student, Team } from '../types/leaderboard';

interface BatchHomeProps {
  batches: Batch[];
  students: Student[];
  teams: Team[];
  isInstructor: boolean;
  onSelectBatch: (batchId: string) => void;
  onCreateBatch: () => void;
  onEditBatch: (batch: Batch) => void;
  onDeleteBatch: (batchId: string) => Promise<void>;
}

export function BatchHome({
  batches,
  students,
  teams,
  isInstructor,
  onSelectBatch,
  onCreateBatch,
  onEditBatch,
  onDeleteBatch,
}: BatchHomeProps) {
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const stats = useMemo(() => {
    const totalPoints = students.reduce((acc, s) => acc + s.points, 0);
    return {
      batchesCount: batches.length,
      studentsCount: students.length,
      teamsCount: teams.length,
      totalPoints,
    };
  }, [batches.length, students, teams.length]);

  const filteredBatches = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return batches;
    return batches.filter(
      (b) =>
        b.batchCode.toLowerCase().includes(q) ||
        b.sectorName.toLowerCase().includes(q) ||
        b.timeSlot.toLowerCase().includes(q) ||
        (b.description ?? '').toLowerCase().includes(q),
    );
  }, [batches, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-emerald-600/20 bg-white p-6 shadow-[0_10px_40px_rgba(16,185,129,0.08)] sm:p-8 dark:border-emerald-500/25 dark:bg-gradient-to-br dark:from-[#0B140F] dark:via-[#070B08] dark:to-black">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-widest text-emerald-700 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500 dark:bg-emerald-400" />
              <span>
                ABware •{' '}
                <a
                  href="https://www.linkedin.com/in/ashim-m-n"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-emerald-500/50 underline-offset-2 transition hover:text-emerald-600 dark:hover:text-emerald-200"
                >
                  Ashim M N
                </a>
              </span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-4xl dark:text-white">
              Select Your{' '}
              <span className="text-emerald-600 dark:text-emerald-400">Batch Folder</span>
            </h1>
            <p className="mt-2 text-sm text-zinc-600 sm:text-base dark:text-zinc-400">
              Open a batch folder to view student rankings, team standings, live timer, and picker wheel.
            </p>
          </div>

          {/* Summary KPI Grid */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/90 px-4 py-3 dark:border-zinc-800/90 dark:bg-black/60">
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Batches
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">
                {stats.batchesCount}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/90 px-4 py-3 dark:border-zinc-800/90 dark:bg-black/60">
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Students
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {stats.studentsCount}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/90 px-4 py-3 dark:border-zinc-800/90 dark:bg-black/60">
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">Teams</p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                {stats.teamsCount}
              </p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-zinc-50/90 px-4 py-3 dark:border-zinc-800/90 dark:bg-black/60">
              <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                Total Pts
              </p>
              <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-zinc-900 dark:text-white">
                {stats.totalPoints}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Toolbar */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Batch Code, Batch Name, or Start Time..."
            className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder-zinc-400 shadow-sm focus:border-emerald-500 focus:outline-none dark:border-zinc-800 dark:bg-[#0A0F0C] dark:text-white dark:placeholder-zinc-500"
          />
        </div>

        {isInstructor && (
          <button
            type="button"
            onClick={onCreateBatch}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-[0_4px_16px_rgba(16,185,129,0.25)] transition hover:bg-emerald-500 active:scale-95 dark:bg-emerald-500 dark:text-black dark:hover:bg-emerald-400"
          >
            <FolderPlus className="h-4 w-4" />
            <span>Add Batch Folder</span>
          </button>
        )}
      </div>

      {/* Batch Folder Cards Grid */}
      {filteredBatches.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-zinc-300 bg-white/80 p-12 text-center dark:border-zinc-800 dark:bg-[#080C09]">
          <Folder className="mx-auto h-12 w-12 text-zinc-400 dark:text-zinc-700" />
          <h3 className="mt-3 text-base font-bold text-zinc-800 dark:text-zinc-200">
            {batches.length === 0 ? 'No Batch Folders Yet' : 'No Matching Batches'}
          </h3>
          <p className="mt-1 text-sm text-zinc-500">
            {batches.length === 0
              ? isInstructor
                ? 'Click "Add Batch Folder" to create your first batch with Batch Code, Batch Name, and Start Time.'
                : 'Unlock scoring to create batch folders.'
              : 'Try searching with a different Batch Code or Batch Name.'}
          </p>
        </div>
      ) : (
        <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBatches.map((batch) => {
            const batchStudents = students
              .filter((s) => s.batchId === batch.id)
              .sort((a, b) => b.points - a.points);
            const batchTeams = teams
              .filter((t) => t.batchId === batch.id)
              .map((t) => ({
                ...t,
                points: batchStudents
                  .filter((s) => s.teamId === t.id)
                  .reduce((sum, s) => sum + s.points, 0),
              }))
              .sort((a, b) => b.points - a.points);

            const topStudent = batchStudents[0];
            const topTeam = batchTeams[0];

            return (
              <div key={batch.id} className="group relative flex flex-col pt-3">
                {/* Folder Top Tab */}
                <div className="ml-3 flex w-fit items-center gap-1.5 rounded-t-xl border border-b-0 border-emerald-600/25 bg-emerald-50 px-3.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-700 transition-colors group-hover:border-emerald-500/60 group-hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-[#0D1611] dark:text-emerald-400 dark:group-hover:bg-emerald-500/15">
                  <MapPin className="h-3 w-3" />
                  <span className="max-w-[200px] truncate">{batch.sectorName}</span>
                </div>

                {/* Folder Body */}
                <div
                  onClick={() => onSelectBatch(batch.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectBatch(batch.id);
                    }
                  }}
                  className="relative flex flex-1 cursor-pointer flex-col justify-between rounded-2xl rounded-tl-none border border-emerald-600/20 bg-white p-5 shadow-[0_4px_24px_rgba(16,185,129,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/60 hover:shadow-[0_14px_34px_rgba(16,185,129,0.14)] focus:outline-none focus:ring-2 focus:ring-emerald-500/60 dark:border-emerald-500/25 dark:bg-gradient-to-b dark:from-[#0C130F] dark:to-[#070A08]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 transition group-hover:bg-emerald-600 group-hover:text-white dark:border-emerald-500/30 dark:text-emerald-400 dark:group-hover:bg-emerald-500 dark:group-hover:text-black">
                          <Folder className="h-5 w-5" />
                        </div>
                        <div>
                          <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                            BATCH CODE
                          </span>
                          <h2 className="font-mono text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white">
                            {batch.batchCode}
                          </h2>
                        </div>
                      </div>

                      {isInstructor && (
                        <div
                          className="flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onEditBatch(batch)}
                            title="Edit batch"
                            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-emerald-600 dark:hover:bg-zinc-800 dark:hover:text-emerald-300"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          {confirmDeleteId === batch.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                void onDeleteBatch(batch.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-lg bg-red-600 px-2 py-1 text-[11px] font-bold text-white hover:bg-red-500"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(batch.id)}
                              title="Delete batch"
                              className="rounded-lg p-1.5 text-zinc-400 hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Start Time */}
                    <div className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-black/60 dark:text-zinc-300">
                      <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span className="font-mono">{batch.timeSlot}</span>
                    </div>

                    {batch.description && (
                      <p className="mt-2.5 line-clamp-2 text-xs text-zinc-500 dark:text-zinc-400">
                        {batch.description}
                      </p>
                    )}

                    {/* Leaders Preview */}
                    <div className="mt-4 space-y-2 rounded-xl border border-zinc-100 bg-zinc-50/80 p-3 dark:border-zinc-800/80 dark:bg-black/50">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                          <Crown className="h-3.5 w-3.5 text-amber-500 dark:text-amber-400" />
                          Top Student
                        </span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {topStudent ? `${topStudent.name} (${topStudent.points} pts)` : '—'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                          <Trophy className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          Top Team
                        </span>
                        <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {topTeam ? `${topTeam.name} (${topTeam.points} pts)` : '—'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Footer Counts */}
                  <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs dark:border-zinc-800/80">
                    <div className="flex items-center gap-4 text-zinc-500 dark:text-zinc-400">
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <Users className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        {batchStudents.length} Students
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <Shield className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        {batchTeams.length} Teams
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 transition-transform group-hover:translate-x-0.5 dark:text-emerald-400">
                      Open <ChevronRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
