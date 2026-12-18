import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Clock,
  Columns2,
  Dices,
  Folder,
  MapPin,
  RotateCcw,
  Shield,
  Timer,
  Users,
} from 'lucide-react';
import type { Batch, PointEvent, Student, Team } from '../types/leaderboard';
import { StudentLeaderboard } from './StudentLeaderboard';
import { TeamLeaderboard } from './TeamLeaderboard';
import { BulkPasteModal } from './BulkPasteModal';
import { TeamModal } from './TeamModal';
import { ChallengeTimerView } from './ChallengeTimerView';
import { PickerWheelView } from './PickerWheelView';
import { playTimerCompleteSound } from '../lib/liveEffects';

interface BatchLeaderboardProps {
  batch: Batch;
  students: Student[];
  teams: Team[];
  events: PointEvent[];
  isInstructor: boolean;
  soundEnabled: boolean;
  onBack: () => void;
  onAdjustStudentPoints: (
    batchId: string,
    studentId: string,
    delta: number,
    reason?: string,
  ) => Promise<void>;
  onBulkAddStudents: (
    batchId: string,
    names: string[],
    initialPoints?: number,
  ) => Promise<void>;
  onDeleteStudent: (studentId: string) => Promise<void>;
  onUpsertTeamWithMembers: (payload: {
    batchId: string;
    teamId?: string;
    name: string;
    memberStudentIds: string[];
  }) => Promise<void>;
  onDeleteTeam: (teamId: string) => Promise<void>;
}

type ViewTab = 'students' | 'teams' | 'split' | 'timer' | 'picker';

function formatRelativeTime(iso: string, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(iso).getTime()) / 1000));
  if (diffSec < 5) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(iso).toLocaleDateString();
}

function formatMiniTime(totalSec: number): string {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function BatchLeaderboard({
  batch,
  students,
  teams,
  events,
  isInstructor,
  soundEnabled,
  onBack,
  onAdjustStudentPoints,
  onBulkAddStudents,
  onDeleteStudent,
  onUpsertTeamWithMembers,
  onDeleteTeam,
}: BatchLeaderboardProps) {
  const [viewTab, setViewTab] = useState<ViewTab>('students');
  const [feedExpanded, setFeedExpanded] = useState(false);
  const [nowTick, setNowTick] = useState(() => Date.now());
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [pasteStudentsOpen, setPasteStudentsOpen] = useState(false);
  const [teamModalOpen, setTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);

  // Lifted Timer State (keeps ticking when switching tabs)
  const [durationSec, setDurationSec] = useState(300);
  const [remainingSec, setRemainingSec] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerFinished, setTimerFinished] = useState(false);

  // Lifted Picker Wheel State (remembers picked students until reset)
  const [pickedIds, setPickedIds] = useState<string[]>([]);
  const [lastPickedId, setLastPickedId] = useState<string | null>(null);

  useEffect(() => {
    setPickedIds([]);
    setLastPickedId(null);
  }, [batch.id]);

  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 5000);
    const onScroll = () => setShowScrollTop(window.scrollY > 220);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearInterval(id);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          setTimerFinished(true);
          if (soundEnabled) playTimerCompleteSound();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, soundEnabled]);

  const batchEvents = useMemo(
    () => events.filter((e) => e.batchId === batch.id).slice(0, 20),
    [events, batch.id],
  );

  const lastEvent = batchEvents[0];

  const handleUndoLast = async () => {
    if (!lastEvent || !isInstructor) return;
    await onAdjustStudentPoints(
      batch.id,
      lastEvent.targetId,
      -lastEvent.delta,
      'Undo last point change',
    );
  };

  return (
    <div className="animate-page-enter mx-auto max-w-7xl px-4 pb-24 pt-6 sm:px-6">
      {/* Top Batch Header */}
      <div className="rounded-2xl border border-emerald-600/20 bg-white p-5 shadow-[0_6px_30px_rgba(16,185,129,0.06)] sm:p-6 dark:border-emerald-500/25 dark:bg-gradient-to-r dark:from-[#0B140F] dark:via-[#070B08] dark:to-black">
        <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-emerald-600 hover:text-emerald-500 dark:text-emerald-400 dark:hover:text-emerald-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Batch Folders</span>
            </button>

            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <h1 className="font-mono text-2xl font-extrabold tracking-tight text-zinc-900 sm:text-3xl dark:text-white">
                {batch.batchCode}
              </h1>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <MapPin className="h-3.5 w-3.5" />
                {batch.sectorName}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1 font-mono text-xs font-semibold text-zinc-700 dark:border-zinc-800 dark:bg-black/70 dark:text-zinc-300">
                <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                {batch.timeSlot}
              </span>
            </div>
          </div>

          {/* Header View Tabs: Students, Teams, Split View, Timer, Picker */}
          <div className="inline-flex w-fit flex-wrap rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-black/70">
            <button
              type="button"
              onClick={() => setViewTab('students')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewTab === 'students'
                  ? 'bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-black'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Students ({students.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setViewTab('teams')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewTab === 'teams'
                  ? 'bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-black'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Teams ({teams.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setViewTab('split')}
              className={`hidden items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition lg:inline-flex ${
                viewTab === 'split'
                  ? 'bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-black'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span>Split View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewTab('timer')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewTab === 'timer'
                  ? 'bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-black'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <Timer className="h-3.5 w-3.5" />
              <span>Timer</span>
              {timerRunning && viewTab !== 'timer' && (
                <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                  {formatMiniTime(remainingSec)}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setViewTab('picker')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                viewTab === 'picker'
                  ? 'bg-emerald-600 text-white shadow-sm dark:bg-emerald-500 dark:text-black'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              <Dices className="h-3.5 w-3.5" />
              <span>Picker</span>
            </button>
          </div>
        </div>

        {/* Live Activity Feed & Undo Bar */}
        {batchEvents.length > 0 && (
          <div className="mt-4 border-t border-zinc-100 pt-3 text-xs dark:border-zinc-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-zinc-500 dark:text-zinc-400">
                <Activity className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
                  Live Activity:
                </span>
                {batchEvents.slice(0, 4).map((ev) => (
                  <span
                    key={ev.id}
                    className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] dark:border-zinc-800 dark:bg-black/60"
                  >
                    <span
                      className={`font-mono font-bold ${
                        ev.delta > 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {ev.delta > 0 ? `+${ev.delta}` : ev.delta}
                    </span>
                    <span className="font-medium text-zinc-700 dark:text-zinc-200">
                      {ev.targetName}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-400">
                      {formatRelativeTime(ev.createdAt, nowTick)}
                    </span>
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2">
                {batchEvents.length > 4 && (
                  <button
                    type="button"
                    onClick={() => setFeedExpanded((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-600 hover:border-emerald-500/40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                  >
                    <span>Live Feed ({batchEvents.length})</span>
                    {feedExpanded ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <ChevronDown className="h-3 w-3" />
                    )}
                  </button>
                )}

                {isInstructor && lastEvent && (
                  <button
                    type="button"
                    onClick={() => void handleUndoLast()}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:border-amber-500/50 hover:text-amber-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:text-amber-300"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>
                      Undo ({lastEvent.delta > 0 ? `+${lastEvent.delta}` : lastEvent.delta}{' '}
                      {lastEvent.targetName})
                    </span>
                  </button>
                )}
              </div>
            </div>

            {feedExpanded && (
              <div className="mt-3 grid max-h-48 gap-1.5 overflow-y-auto rounded-xl border border-zinc-200 bg-zinc-50/70 p-2.5 sm:grid-cols-2 dark:border-zinc-800 dark:bg-black/50">
                {batchEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1.5 text-[11px] dark:border-zinc-800 dark:bg-zinc-950/70"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono font-bold ${
                          ev.delta > 0
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-red-500/15 text-red-600 dark:text-red-300'
                        }`}
                      >
                        {ev.delta > 0 ? `+${ev.delta}` : ev.delta}
                      </span>
                      <span className="truncate font-semibold text-zinc-800 dark:text-zinc-200">
                        {ev.targetName}
                      </span>
                      {ev.reason && (
                        <span className="truncate rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500 dark:bg-zinc-900 dark:text-zinc-400">
                          {ev.reason}
                        </span>
                      )}
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-zinc-400">
                      {formatRelativeTime(ev.createdAt, nowTick)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Content Area by Header Tab */}
      <div className="mt-6">
        {viewTab === 'timer' ? (
          <ChallengeTimerView
            durationSec={durationSec}
            remainingSec={remainingSec}
            running={timerRunning}
            timerFinished={timerFinished}
            onSetDuration={(sec) => {
              setTimerRunning(false);
              setTimerFinished(false);
              setDurationSec(sec);
              setRemainingSec(sec);
            }}
            onToggleRunning={() => {
              if (remainingSec === 0) setRemainingSec(durationSec);
              setTimerFinished(false);
              setTimerRunning((prev) => !prev);
            }}
            onReset={() => {
              setTimerRunning(false);
              setTimerFinished(false);
              setRemainingSec(durationSec);
            }}
            onAddSeconds={(sec) => {
              setTimerFinished(false);
              setDurationSec((d) => d + sec);
              setRemainingSec((r) => r + sec);
            }}
          />
        ) : viewTab === 'picker' ? (
          <PickerWheelView
            students={students}
            pickedIds={pickedIds}
            lastPickedId={lastPickedId}
            isInstructor={isInstructor}
            soundEnabled={soundEnabled}
            onMarkPicked={(studentId) => {
              setPickedIds((prev) => (prev.includes(studentId) ? prev : [...prev, studentId]));
              setLastPickedId(studentId);
            }}
            onResetWheel={() => {
              setPickedIds([]);
              setLastPickedId(null);
            }}
            onAwardStudent={(studentId, delta, reason) =>
              onAdjustStudentPoints(batch.id, studentId, delta, reason)
            }
          />
        ) : (
          <div
            className={`grid gap-6 ${
              viewTab === 'split' ? 'lg:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {(viewTab === 'students' || viewTab === 'split') && (
              <StudentLeaderboard
                students={students}
                teams={teams}
                isInstructor={isInstructor}
                soundEnabled={soundEnabled}
                onAdjustPoints={(studentId, delta, reason) =>
                  onAdjustStudentPoints(batch.id, studentId, delta, reason)
                }
                onQuickAddOne={(name) => onBulkAddStudents(batch.id, [name], 0)}
                onOpenBulkPaste={() => setPasteStudentsOpen(true)}
                onDeleteStudent={onDeleteStudent}
              />
            )}

            {(viewTab === 'teams' || viewTab === 'split') && (
              <TeamLeaderboard
                teams={teams}
                students={students}
                isInstructor={isInstructor}
                onCreateTeam={() => {
                  setEditingTeam(null);
                  setTeamModalOpen(true);
                }}
                onEditTeam={(team) => {
                  setEditingTeam(team);
                  setTeamModalOpen(true);
                }}
                onDeleteTeam={onDeleteTeam}
              />
            )}
          </div>
        )}
      </div>

      {/* Floating Quick Navigation Dock */}
      <div className="fixed bottom-4 right-4 z-30 flex items-center gap-1 rounded-2xl border border-emerald-500/35 bg-white/90 p-1.5 shadow-[0_10px_30px_rgba(0,0,0,0.18)] backdrop-blur-xl dark:bg-[#09110C]/95 dark:shadow-[0_10px_35px_rgba(0,0,0,0.65)]">
        <button
          type="button"
          onClick={onBack}
          title="Back to All Batches"
          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-emerald-500/15 hover:text-emerald-700 dark:text-zinc-200 dark:hover:text-emerald-300"
        >
          <Folder className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Batches</span>
        </button>

        <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800" />

        {(
          [
            { id: 'students', icon: Users, label: 'Students' },
            { id: 'teams', icon: Shield, label: 'Teams' },
            { id: 'timer', icon: Timer, label: 'Timer' },
            { id: 'picker', icon: Dices, label: 'Picker' },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = viewTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setViewTab(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              title={item.label}
              className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-emerald-600 text-white dark:bg-emerald-500 dark:text-black'
                  : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden md:inline">{item.label}</span>
            </button>
          );
        })}

        {showScrollTop && (
          <>
            <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800" />
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              title="Scroll to top"
              className="rounded-xl p-2 text-emerald-700 transition hover:bg-emerald-500/15 dark:text-emerald-300"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
          </>
        )}
      </div>

      {/* Paste Student List Modal */}
      <BulkPasteModal
        open={pasteStudentsOpen}
        targetType="student"
        existingNames={students.map((s) => s.name)}
        onClose={() => setPasteStudentsOpen(false)}
        onImport={(names, initialPoints) =>
          onBulkAddStudents(batch.id, names, initialPoints)
        }
      />

      {/* Add / Edit Team (with Student Checkboxes) Modal */}
      <TeamModal
        open={teamModalOpen}
        batchId={batch.id}
        editingTeam={editingTeam}
        batchStudents={students}
        batchTeams={teams}
        onClose={() => setTeamModalOpen(false)}
        onSave={onUpsertTeamWithMembers}
      />
    </div>
  );
}
