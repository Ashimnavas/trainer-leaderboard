import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, Search, Shield, Users, X } from 'lucide-react';
import type { Student, Team } from '../types/leaderboard';

interface TeamModalProps {
  open: boolean;
  batchId: string;
  editingTeam: Team | null;
  batchStudents: Student[];
  batchTeams: Team[];
  onClose: () => void;
  onSave: (payload: {
    batchId: string;
    teamId?: string;
    name: string;
    memberStudentIds: string[];
  }) => Promise<void>;
}

export function TeamModal({
  open,
  batchId,
  editingTeam,
  batchStudents,
  batchTeams,
  onClose,
  onSave,
}: TeamModalProps) {
  const [name, setName] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (editingTeam) {
      setName(editingTeam.name);
      setSelectedIds(
        batchStudents.filter((s) => s.teamId === editingTeam.id).map((s) => s.id),
      );
    } else {
      setName('');
      setSelectedIds([]);
    }
    setStudentSearch('');
    setError('');
  }, [editingTeam, open, batchStudents]);

  const teamNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of batchTeams) {
      map.set(t.id, t.name);
    }
    return map;
  }, [batchTeams]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    const sorted = [...batchStudents].sort((a, b) => a.name.localeCompare(b.name));
    if (!q) return sorted;
    return sorted.filter((s) => s.name.toLowerCase().includes(q));
  }, [batchStudents, studentSearch]);

  const selectedTotalPoints = useMemo(() => {
    const set = new Set(selectedIds);
    return batchStudents
      .filter((s) => set.has(s.id))
      .reduce((sum, s) => sum + s.points, 0);
  }, [batchStudents, selectedIds]);

  if (!open) return null;

  const toggleStudent = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSelectUnassigned = () => {
    const unassignedIds = batchStudents
      .filter((s) => !s.teamId || s.teamId === editingTeam?.id)
      .map((s) => s.id);
    setSelectedIds(unassignedIds);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Team name is required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onSave({
        batchId,
        teamId: editingTeam?.id,
        name: name.trim(),
        memberStudentIds: selectedIds,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save team');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm dark:bg-black/80">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-white p-6 shadow-2xl dark:bg-[#0B0C0E] dark:shadow-[0_0_50px_rgba(0,0,0,0.85)]">
        <div className="flex items-start justify-between border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 text-zinc-700 dark:text-zinc-300">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
                {editingTeam ? 'Edit Team & Members' : 'Create Team from Students'}
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Team points automatically equal the sum of all selected students&apos; points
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
              Team Name *
            </label>
            <input
              type="text"
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Red Specter"
              className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-sm font-semibold text-zinc-900 placeholder-zinc-400 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-black/80 dark:text-white dark:placeholder-zinc-600"
            />
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                <Users className="h-3.5 w-3.5 text-zinc-700 dark:text-zinc-300" />
                <span>Select Students ({selectedIds.length} selected)</span>
              </label>

              {batchStudents.length > 0 && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleSelectUnassigned}
                    className="font-mono text-[11px] font-semibold text-zinc-700 hover:underline dark:text-zinc-300"
                  >
                    Select Unassigned
                  </button>
                  {selectedIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="font-mono text-[11px] text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
                    >
                      Clear
                    </button>
                  )}
                </div>
              )}
            </div>

            {batchStudents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-6 text-center text-xs text-zinc-500 dark:border-zinc-800 dark:bg-black/40 dark:text-zinc-400">
                No students added to this batch yet. Add students first, then check them here to
                form a team!
              </div>
            ) : (
              <>
                <div className="relative mb-2">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Filter students..."
                    className="w-full rounded-lg border border-zinc-200 bg-zinc-50 py-2 pl-8 pr-3 text-xs text-zinc-900 placeholder-zinc-400 focus:border-zinc-600 dark:focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-800 dark:bg-black/70 dark:text-white dark:placeholder-zinc-600"
                  />
                </div>

                <div className="max-h-60 divide-y divide-zinc-100 overflow-y-auto rounded-xl border border-zinc-200 bg-zinc-50/70 dark:divide-zinc-800/70 dark:border-zinc-800 dark:bg-black/60">
                  {filteredStudents.map((student) => {
                    const checked = selectedIds.includes(student.id);
                    const otherTeamName =
                      student.teamId && student.teamId !== editingTeam?.id
                        ? teamNameById.get(student.teamId)
                        : null;

                    return (
                      <label
                        key={student.id}
                        className={`flex cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 transition ${
                          checked
                            ? 'bg-zinc-100 dark:bg-zinc-800/70 dark:bg-zinc-200/80 dark:bg-zinc-800/80'
                            : 'hover:bg-white dark:hover:bg-zinc-900/60'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                              checked
                                ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-200 dark:bg-zinc-100 dark:text-black'
                                : 'border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-900'
                            }`}
                          >
                            {checked && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                          </span>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStudent(student.id)}
                            className="sr-only"
                          />
                          <div>
                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                              {student.name}
                            </p>
                            {otherTeamName && (
                              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                                Currently in {otherTeamName} (checking moves them here)
                              </p>
                            )}
                          </div>
                        </div>

                        <span className="rounded-md border border-zinc-200 bg-white px-2 py-0.5 font-mono text-xs font-bold tabular-nums text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                          {student.points} pts
                        </span>
                      </label>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Calculated Team Score Preview */}
          <div className="flex items-center justify-between rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 px-4 py-3">
            <div>
              <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                Auto-Calculated Team Score
              </p>
              <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                Sum of {selectedIds.length} selected {selectedIds.length === 1 ? 'member' : 'members'}
              </p>
            </div>
            <span className="font-mono text-xl font-extrabold tabular-nums text-zinc-800 dark:text-zinc-300">
              {selectedTotalPoints} pts
            </span>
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
              {saving ? 'Saving...' : editingTeam ? 'Save Team' : 'Create Team'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
