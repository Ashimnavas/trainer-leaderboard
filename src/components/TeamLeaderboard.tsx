import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Crown,
  Edit3,
  Medal,
  Plus,
  Search,
  Shield,
  Trash2,
  Users,
} from 'lucide-react';
import type { Student, Team } from '../types/leaderboard';

interface TeamLeaderboardProps {
  teams: Team[];
  students: Student[];
  isInstructor: boolean;
  onCreateTeam: () => void;
  onEditTeam: (team: Team) => void;
  onDeleteTeam: (teamId: string) => Promise<void>;
}

export function TeamLeaderboard({
  teams,
  students,
  isInstructor,
  onCreateTeam,
  onEditTeam,
  onDeleteTeam,
}: TeamLeaderboardProps) {
  const [search, setSearch] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [rankMoves, setRankMoves] = useState<Record<string, { diff: number; key: number }>>({});
  const prevRanksRef = useRef<Record<string, number>>({});

  // Compute each team's live score & member list from assigned students
  const enrichedTeams = useMemo(() => {
    return teams
      .map((team) => {
        const members = students
          .filter((s) => s.teamId === team.id)
          .sort((a, b) => b.points - a.points);
        const points = members.reduce((sum, s) => sum + s.points, 0);
        return { ...team, members, points };
      })
      .sort((a, b) => {
        if (b.points !== a.points) return b.points - a.points;
        return a.name.localeCompare(b.name);
      });
  }, [teams, students]);

  const ranked = useMemo(() => {
    let lastPoints: number | null = null;
    let lastRank = 0;
    return enrichedTeams.map((team, idx) => {
      const rank = team.points === lastPoints ? lastRank : idx + 1;
      lastPoints = team.points;
      lastRank = rank;
      return { ...team, rank };
    });
  }, [enrichedTeams]);

  useEffect(() => {
    const prevRanks = prevRanksRef.current;
    const moves: Record<string, { diff: number; key: number }> = {};

    for (const entry of ranked) {
      const oldRank = prevRanks[entry.id];
      if (oldRank !== undefined && oldRank !== entry.rank) {
        moves[entry.id] = {
          diff: oldRank - entry.rank,
          key: Date.now() + Math.random(),
        };
      }
      prevRanks[entry.id] = entry.rank;
    }

    if (Object.keys(moves).length > 0) {
      setRankMoves((prev) => ({ ...prev, ...moves }));
    }
  }, [ranked]);

  const maxPoints = ranked[0]?.points || 1;
  const topThree = ranked.slice(0, 3);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return ranked;
    return ranked.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.members.some((m) => m.name.toLowerCase().includes(q)),
    );
  }, [ranked, search]);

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
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-zinc-900 dark:text-white">Team Leaderboard</h2>
            <p className="font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
              Auto-summed live from student points • {teams.length}{' '}
              {teams.length === 1 ? 'Team' : 'Teams'}
            </p>
          </div>
        </div>

        {isInstructor && (
          <button
            type="button"
            onClick={onCreateTeam}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-zinc-800 dark:hover:bg-white active:scale-95 dark:border dark:border-zinc-300 dark:border-zinc-600 dark:bg-zinc-200/80 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:bg-white dark:hover:text-black"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Team</span>
          </button>
        )}
      </div>

      {/* Top 3 Podium */}
      {topThree.length > 0 && (
        <div className="grid grid-cols-1 gap-3 border-b border-zinc-100 bg-zinc-100/70 p-4 sm:grid-cols-3 dark:border-zinc-800/70 dark:bg-black/35">
          {topThree.map((team, idx) => (
            <div
              key={team.id}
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
                  Rank #{team.rank}
                </span>
                <span className="font-mono text-lg font-extrabold tabular-nums text-zinc-900 dark:text-white">
                  {team.points}
                  <span className="ml-1 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300">
                    PTS
                  </span>
                </span>
              </div>
              <p className="mt-1.5 truncate text-sm font-bold text-zinc-900 dark:text-zinc-100">
                {team.name}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-zinc-500 dark:text-zinc-400">
                {team.members.length} {team.members.length === 1 ? 'member' : 'members'}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* Search */}
      <div className="border-b border-zinc-100 px-4 py-3 dark:border-zinc-800/70">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search teams or student members..."
            className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pl-8 pr-3 text-xs text-zinc-900 placeholder-zinc-400 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-black/70 dark:text-white dark:placeholder-zinc-500"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
              {teams.length === 0
                ? 'No teams created yet. Create a team and check students to combine their points.'
                : `No teams match "${search}".`}
            </p>
            {isInstructor && teams.length === 0 && (
              <button
                type="button"
                onClick={onCreateTeam}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-zinc-800 dark:hover:bg-white dark:bg-zinc-100 dark:text-black"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Team</span>
              </button>
            )}
          </div>
        ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-zinc-100 bg-zinc-50/80 font-mono text-[10px] uppercase tracking-widest text-zinc-500 dark:border-zinc-800/80 dark:bg-black/40">
                <th className="w-20 px-4 py-3">Rank</th>
                <th className="px-4 py-3">Team &amp; Members</th>
                <th className="px-4 py-3 text-right">Total Points</th>
                {isInstructor && <th className="w-32 px-4 py-3 text-right">Members</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
              {filtered.map((team) => {
                const moveObj = rankMoves[team.id];
                const progressPct = Math.min(100, Math.round((team.points / maxPoints) * 100));
                return (
                  <tr
                    key={team.id}
                    className={`group transition-colors hover:bg-zinc-500/[0.06] ${
                      team.rank === 1 ? 'bg-zinc-500/[0.05]' : ''
                    }`}
                  >
                    <td className="px-4 py-3.5 align-top">
                      <div className="flex items-center gap-1.5">
                        {renderRankBadge(team.rank)}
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
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                          {team.name}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-zinc-500 dark:text-zinc-400">
                          <Users className="h-3 w-3 text-zinc-700 dark:text-zinc-300" />
                          {team.members.length}
                        </span>
                      </div>

                      {team.members.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {team.members.map((m) => (
                            <span
                              key={m.id}
                              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900/80 dark:text-zinc-300"
                            >
                              <span>{m.name}</span>
                              <span className="font-mono font-bold text-zinc-800 dark:text-zinc-300">
                                {m.points}
                              </span>
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 text-[11px] italic text-zinc-400">
                          No students assigned yet
                        </p>
                      )}

                      <div className="mt-2 h-1 w-full max-w-[240px] overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-900">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-zinc-700 to-zinc-400 dark:from-zinc-500 dark:to-zinc-100 transition-all duration-300"
                          style={{ width: `${team.points > 0 ? Math.max(6, progressPct) : 0}%` }}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <span className="inline-flex items-baseline gap-1 font-mono text-xl font-extrabold tabular-nums text-zinc-900 dark:text-white">
                        {team.points}
                        <span className="text-[10px] font-semibold text-zinc-700 dark:text-zinc-300">
                          pts
                        </span>
                      </span>
                    </td>

                    {isInstructor && (
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEditTeam(team)}
                            title="Select / Edit Team Members"
                            className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1.5 text-[11px] font-semibold text-zinc-700 transition hover:border-zinc-500 dark:hover:border-zinc-400 hover:bg-zinc-800 dark:hover:bg-white/10 hover:text-zinc-800 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-white"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Edit</span>
                          </button>

                          {confirmDeleteId === team.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                void onDeleteTeam(team.id);
                                setConfirmDeleteId(null);
                              }}
                              className="rounded-md bg-red-600 px-2 py-1 text-[10px] font-bold text-white hover:bg-red-500"
                            >
                              Del
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(team.id)}
                              title={`Delete ${team.name}`}
                              className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-red-500/15 hover:text-red-600 dark:text-zinc-500 dark:hover:text-red-400"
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
