import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarCheck,
  ClipboardPaste,
  Crown,
  Medal,
  Minus,
  Plus,
  Search,
  Shield,
  Tag,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import type { Student, Team } from '../types/leaderboard';
import { launchConfettiBurst, playPointSound } from '../lib/liveEffects';

interface StudentLeaderboardProps {
  students: Student[];
  teams: Team[];
  isInstructor: boolean;
  soundEnabled: boolean;
  onAdjustPoints: (studentId: string, delta: number, reason?: string) => Promise<void>;
  onQuickAddOne: (name: string) => Promise<void>;
  onOpenBulkPaste: () => void;
  onDeleteStudent: (studentId: string) => Promise<void>;
}

const REASON_PRESETS = [
  'Daily challenge',
  'Attendance',
  'Bonus',
  'Participation',
  'Quiz',
];

export function StudentLeaderboard({
  students,
  teams,
  isInstructor,
  soundEnabled,
  onAdjustPoints,
  onQuickAddOne,
  onOpenBulkPaste,
  onDeleteStudent,
}: StudentLeaderboardProps) {
  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [activeReason, setActiveReason] = useState<string>(REASON_PRESETS[0]);
  const [quickName, setQuickName] = useState('');
  const [adding, setAdding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deltas, setDeltas] = useState<Record<string, { val: number; key: number }>>({});
  const [rankMoves, setRankMoves] = useState<Record<string, { diff: number; key: number }>>({});

  const prevPointsRef = useRef<Record<string, number>>({});
  const prevRanksRef = useRef<Record<string, number>>({});
  const prevLeaderIdRef = useRef<string | null>(null);

  useEffect(() => {
    const prevMap = prevPointsRef.current;
    const nextUpdates: Record<string, { val: number; key: number }> = {};

    for (const item of students) {
      if (prevMap[item.id] !== undefined && prevMap[item.id] !== item.points) {
        nextUpdates[item.id] = {
          val: item.points - prevMap[item.id],
          key: Date.now() + Math.random(),
        };
      }
      prevMap[item.id] = item.points;
    }

    if (Object.keys(nextUpdates).length > 0) {
      setDeltas((prev) => ({ ...prev, ...nextUpdates }));
    }
  }, [students]);

  const teamNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of teams) map.set(t.id, t.name);
    return map;
  }, [teams]);

  const sorted = useMemo(
    () =>
      [...students].sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        return a.name.localeCompare(b.name);
      }),
    [students],
  );

  const ranked = useMemo(() => {
    let lastPoints: number | null = null;
    let lastRank = 0;
    return sorted.map((entry, idx) => {
      const rank = entry.points === lastPoints ? lastRank : idx + 1;
      lastPoints = entry.points;
      lastRank = rank;
      return { ...entry, rank };
    });
  }, [sorted]);

  useEffect(() => {
    const prevRanks = prevRanksRef.current;
    const moves: Record<string, { diff: number; key: number }> = {};

    for (const entry of ranked) {
      const oldRank = prevRanks[entry.id];
      if (oldRank !== undefined && oldRank !== entry.rank) {
        moves[entry.id] = {
          diff: oldRank - entry.rank, // positive = moved up
          key: Date.now() + Math.random(),
        };
      }
      prevRanks[entry.id] = entry.rank;
    }

    if (Object.keys(moves).length > 0) {
      setRankMoves((prev) => ({ ...prev, ...moves }));
    }

    const currentLeader = ranked[0]?.points ? ranked[0].id : null;
    if (
      prevLeaderIdRef.current !== null &&
      currentLeader !== null &&
      currentLeader !== prevLeaderIdRef.current
    ) {
      launchConfettiBurst();
    }
    prevLeaderIdRef.current = currentLeader;
  }, [ranked]);

  const maxPoints = ranked[0]?.points || 1;
  const topThree = ranked.slice(0, 3);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ranked.filter((s) => {
      if (teamFilter === 'unassigned' && s.teamId) return false;
      if (teamFilter !== 'all' && teamFilter !== 'unassigned' && s.teamId !== teamFilter) {
        return false;
      }
      if (!q) return true;
      const tName = s.teamId ? teamNameMap.get(s.teamId) ?? '' : '';
      return s.name.toLowerCase().includes(q) || tName.toLowerCase().includes(q);
    });
  }, [ranked, search, teamFilter, teamNameMap]);

  const handleQuickAdd = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = quickName.trim();
    if (!trimmed) return;
    setAdding(true);
    try {
      await onQuickAddOne(trimmed);
      setQuickName('');
    } finally {
      setAdding(false);
    }
  };

  const handleScoreClick = async (student: (typeof ranked)[number], delta: number) => {
    const nextPoints = Math.max(0, student.points + delta);
    const becomesSoleLeader =
      delta > 0 &&
      student.rank !== 1 &&
      ranked[0] &&
      nextPoints > ranked[0].points;

    if (soundEnabled) {
      playPointSound(delta, becomesSoleLeader || delta >= 5);
    }
    if (delta >= 5) {
      launchConfettiBurst();
    }
    await onAdjustPoints(student.id, delta, activeReason);
  };

  const renderRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/60 bg-amber-400/15 text-amber-600 shadow-sm dark:text-amber-300">
          <Crown className="h-4 w-4" />
        </span>
      );
    }
    if (rank === 2) {
      return (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-300 bg-zinc-100 text-zinc-600 dark:border-zinc-500/40 dark:bg-zinc-400/15 dark:text-zinc-200">
          <Medal className="h-4 w-4" />
        </span>
      );
    }
    if (rank === 3) {
      return (
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-orange-400/50 bg-orange-500/10 text-orange-600 dark:text-orange-300">
          <Medal className="h-4 w-4" />
        </span>
      );
    }
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 font-mono text-xs font-bold text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-400">
        {rank}
      </span>
    );
  };

  return (
    <section className="flex flex-col overflow-hidden rounded-2xl border border-zinc-300/70 bg-white shadow-[0_6px_30px_rgba(0,0,0,0.06)] dark:border-zinc-300/80 dark:border-zinc-800 dark:bg-[#0B0C0E] dark:shadow-[0_0_30px_rgba(0,0,0,0.5)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 px-5 py-4 dark:border-zinc-800/90">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-300/80 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/70 text-zinc-700 dark:border-zinc-300 dark:border-zinc-700 dark:text-zinc-300">
            <Users className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900 dark:text-white">
              Student Leaderboard
            </h2>
            <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              {students.length} {students.length === 1 ? 'Student' : 'Students'} ranked live
            </p>
          </div>
        </div>

        {isInstructor && (
          <button
            type="button"
            onClick={onOpenBulkPaste}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-zinc-800 dark:hover:bg-white active:scale-95 dark:border dark:border-zinc-300 dark:border-zinc-600 dark:bg-zinc-200/80 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:bg-white dark:hover:text-black"
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            <span>Paste Student List</span>
          </button>
        )}
      </div>

      {/* Top 3 Podium */}
      {topThree.length > 0 && (
        <div className="grid grid-cols-1 gap-3 border-b border-zinc-100 bg-zinc-100/70 p-4 sm:grid-cols-3 dark:border-zinc-800/70 dark:bg-black/35">
          {topThree.map((item, idx) => {
            const tName = item.teamId ? teamNameMap.get(item.teamId) : null;
            return (
              <div
                key={item.id}
                className={`relative overflow-hidden rounded-xl border p-3.5 transition-all hover:-translate-y-0.5 ${
                  idx === 0
                    ? 'border-zinc-400 dark:border-zinc-600 bg-white shadow-[0_6px_24px_rgba(228,228,231,0.1)] dark:bg-gradient-to-br dark:from-zinc-700/35 dark:via-black dark:to-black'
                    : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950/80'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`font-mono text-[10px] font-bold uppercase tracking-widest ${
                      idx === 0
                        ? 'text-zinc-700 dark:text-zinc-300'
                        : 'text-zinc-500'
                    }`}
                  >
                    Rank #{item.rank}
                  </span>
                  <span className="font-mono text-lg font-extrabold tabular-nums text-zinc-900 dark:text-white">
                    {item.points}
                    <span className="ml-1 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300">
                      PTS
                    </span>
                  </span>
                </div>
                <p className="mt-1.5 truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                  {item.name}
                </p>
                <div className="mt-0.5 flex items-center justify-between gap-2">
                  {tName ? (
                    <p className="inline-flex items-center gap-1 truncate font-mono text-[10px] font-medium text-zinc-800 dark:text-zinc-300">
                      <Shield className="h-2.5 w-2.5 shrink-0" />
                      {tName}
                    </p>
                  ) : (
                    <span />
                  )}
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                    <CalendarCheck className="h-2.5 w-2.5 text-zinc-600" />
                    {item.attendanceDays}d
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Instructor Active Reason Tag Bar */}
      {isInstructor && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-zinc-100 bg-zinc-50/70 px-4 py-2.5 dark:border-zinc-800/70 dark:bg-black/45">
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
            <Tag className="h-3 w-3 text-zinc-700 dark:text-zinc-300" />
            <span>Reason:</span>
          </span>
          {REASON_PRESETS.map((reason) => (
            <button
              key={reason}
              type="button"
              onClick={() => setActiveReason(reason)}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                activeReason === reason
                  ? 'bg-zinc-900 text-white shadow-sm dark:bg-zinc-100 dark:text-black'
                  : 'border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 dark:border-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300'
              }`}
            >
              {reason}
            </button>
          ))}
        </div>
      )}

      {/* Search, Team Filter & Quick Single Add */}
      <div className="flex flex-col gap-2.5 border-b border-zinc-100 px-4 py-3 sm:flex-row sm:items-center dark:border-zinc-800/70">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search students or team..."
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pl-8 pr-3 text-xs text-zinc-900 placeholder-zinc-400 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-black/70 dark:text-white dark:placeholder-zinc-500"
          />
        </div>

        {teams.length > 0 && (
          <select
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            aria-label="Filter by team"
            className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-medium text-zinc-700 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-black/70 dark:text-zinc-200"
          >
            <option value="all">All Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                Team: {t.name}
              </option>
            ))}
            <option value="unassigned">Unassigned</option>
          </select>
        )}

        {isInstructor && (
          <form onSubmit={handleQuickAdd} className="flex gap-1.5">
            <input
              type="text"
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
              placeholder="Add 1 student..."
              className="w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 placeholder-zinc-400 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none sm:w-40 dark:border-zinc-800 dark:bg-black/70 dark:text-white dark:placeholder-zinc-500"
            />
            <button
              type="submit"
              disabled={adding || !quickName.trim()}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 px-3 py-2 text-xs font-semibold text-zinc-800 transition hover:bg-zinc-900 hover:text-white disabled:opacity-40 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:bg-white dark:hover:text-black"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
              {students.length === 0
                ? 'No students added to this batch yet.'
                : 'No matching students found.'}
            </p>
            {isInstructor && students.length === 0 && (
              <button
                type="button"
                onClick={onOpenBulkPaste}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-zinc-800 dark:hover:bg-white dark:bg-zinc-100 dark:text-black"
              >
                <ClipboardPaste className="h-3.5 w-3.5" />
                <span>Paste Student List</span>
              </button>
            )}
          </div>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-100 bg-zinc-50/80 font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:border-zinc-800/80 dark:bg-black/40">
                <th className="w-20 px-4 py-3">Rank</th>
                <th className="px-4 py-3">Student &amp; Team</th>
                <th className="px-4 py-3 text-right">Points</th>
                {isInstructor && <th className="px-4 py-3 text-right">Live Score</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
              {filtered.map((student) => {
                const deltaObj = deltas[student.id];
                const moveObj = rankMoves[student.id];
                const teamName = student.teamId ? teamNameMap.get(student.teamId) : null;
                const progressPct = Math.min(100, Math.round((student.points / maxPoints) * 100));

                return (
                  <tr
                    key={student.id}
                    className={`group transition-colors hover:bg-zinc-500/[0.06] ${
                      student.rank === 1 ? 'bg-zinc-500/[0.05]' : ''
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {renderRankBadge(student.rank)}
                        {moveObj && moveObj.diff !== 0 && (
                          <span
                            key={moveObj.key}
                            className={`inline-flex items-center rounded px-1 py-0.5 font-mono text-[10px] font-bold ${
                              moveObj.diff > 0
                                ? 'bg-zinc-200/80 dark:bg-zinc-800/80 text-zinc-800 dark:text-zinc-200'
                                : 'bg-red-500/15 text-red-600 dark:text-red-300'
                            }`}
                          >
                            {moveObj.diff > 0 ? (
                              <ArrowUp className="h-2.5 w-2.5" />
                            ) : (
                              <ArrowDown className="h-2.5 w-2.5" />
                            )}
                            {Math.abs(moveObj.diff)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                          {student.name}
                        </span>
                        {teamName && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-zinc-300/80 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/70 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-800 dark:text-zinc-200">
                            <Shield className="h-2.5 w-2.5" />
                            {teamName}
                          </span>
                        )}
                        {deltaObj && (
                          <span
                            key={deltaObj.key}
                            className={`animate-delta inline-flex rounded px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                              deltaObj.val > 0
                                ? 'bg-zinc-200 dark:bg-zinc-700/80 text-zinc-800 dark:text-zinc-200'
                                : 'bg-red-500/20 text-red-700 dark:text-red-300'
                            }`}
                          >
                            {deltaObj.val > 0 ? `+${deltaObj.val}` : deltaObj.val}
                          </span>
                        )}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2.5">
                        <div className="h-1 flex-1 max-w-[200px] overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-900">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-zinc-700 to-zinc-400 dark:from-zinc-500 dark:to-zinc-100 transition-all duration-300"
                            style={{ width: `${student.points > 0 ? Math.max(6, progressPct) : 0}%` }}
                          />
                        </div>
                        <span
                          title="Attendance / Challenge check-ins"
                          className="inline-flex items-center gap-1 font-mono text-[10px] text-zinc-500 dark:text-zinc-400"
                        >
                          <CalendarCheck className="h-2.5 w-2.5 text-zinc-700 dark:text-zinc-300" />
                          {student.attendanceDays}d
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <span className="inline-flex items-baseline gap-1 font-mono text-lg font-extrabold tabular-nums text-zinc-900 dark:text-white">
                        {student.points}
                        <span className="text-[10px] font-semibold text-zinc-700 dark:text-zinc-300">
                          pts
                        </span>
                      </span>
                    </td>

                    {isInstructor && (
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            disabled={student.points <= 0}
                            onClick={() => void handleScoreClick(student, -1)}
                            title={`Subtract 1 point (${activeReason})`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-zinc-50 font-mono text-xs font-bold text-zinc-700 transition hover:border-red-500/50 hover:bg-red-500/15 hover:text-red-600 active:scale-95 disabled:opacity-30 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-red-300"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleScoreClick(student, 1)}
                            title={`Add 1 point (${activeReason})`}
                            className="inline-flex h-8 w-10 items-center justify-center gap-0.5 rounded-lg bg-zinc-900 font-mono text-xs font-extrabold text-white shadow-sm transition hover:bg-zinc-800 dark:hover:bg-white active:scale-95 dark:bg-zinc-100 dark:text-black dark:hover:bg-white"
                          >
                            <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                            <span>1</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleScoreClick(student, 2)}
                            title={`Add 2 points (${activeReason})`}
                            className="hidden h-8 w-9 items-center justify-center rounded-lg border border-zinc-300 dark:border-zinc-600 bg-zinc-100 dark:bg-zinc-800/70 font-mono text-xs font-bold text-zinc-800 transition hover:bg-zinc-900 hover:text-white active:scale-95 sm:inline-flex dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:bg-white dark:hover:text-black"
                          >
                            +2
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleScoreClick(student, 5)}
                            title={`Add 5 bonus points (${activeReason})`}
                            className="hidden h-8 w-9 items-center justify-center rounded-lg border border-amber-500/40 bg-amber-500/10 font-mono text-xs font-bold text-amber-700 transition hover:bg-amber-500 hover:text-white active:scale-95 md:inline-flex dark:text-amber-300 dark:hover:text-black"
                          >
                            +5
                          </button>

                          {confirmDeleteId === student.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                void onDeleteStudent(student.id);
                                setConfirmDeleteId(null);
                              }}
                              className="ml-1 rounded-md bg-red-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-red-500"
                            >
                              Del
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(student.id)}
                              title={`Remove ${student.name}`}
                              className="ml-1 rounded-lg p-1.5 text-zinc-400 opacity-0 transition hover:bg-red-500/15 hover:text-red-600 group-hover:opacity-100 focus:opacity-100 dark:text-zinc-500 dark:hover:text-red-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
