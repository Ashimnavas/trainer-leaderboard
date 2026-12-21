import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock,
  Columns2,
  Dices,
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
    return () => {
      window.clearInterval(id);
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

  const navTabs: {
    id: ViewTab;
    label: string;
    icon: typeof Users;
    badge?: string;
    desktopOnly?: boolean;
  }[] = [
    { id: 'students', label: 'Students', icon: Users, badge: String(students.length) },
    { id: 'teams', label: 'Teams', icon: Shield, badge: String(teams.length) },
    { id: 'split', label: 'Split View', icon: Columns2, desktopOnly: true },
    {
      id: 'timer',
      label: 'Timer',
      icon: Timer,
      badge: timerRunning && viewTab !== 'timer' ? formatMiniTime(remainingSec) : undefined,
    },
    { id: 'picker', label: 'Picker', icon: Dices },
  ];

  return (
    <div className="animate-page-enter min-h-screen">
      {/* Fixed Architectural Command Bar (Flush full-width, stays pinned on scroll) */}
      <div
        className="sticky z-30 border-b border-zinc-300/80 bg-white/95 shadow-[0_6px_24px_rgba(0,0,0,0.06)] backdrop-blur-2xl dark:border-zinc-800/90 dark:bg-[#070709]/95 dark:shadow-[0_8px_30px_rgba(0,0,0,0.75)]"
        style={{ top: 'var(--navbar-h, 68px)' }}
      >
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 sm:px-6 lg:flex-row lg:items-stretch lg:gap-6">
          {/* Left: Minimal Batch Identity Breadcrumb */}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5 lg:py-3">
            <button
              type="button"
              onClick={onBack}
              title="Back to Batch Folders"
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300/80 bg-zinc-100 px-2.5 py-1 font-mono text-[11px] font-semibold text-zinc-700 transition hover:border-zinc-500 hover:text-zinc-950 dark:border-zinc-800 dark:bg-zinc-900/90 dark:text-zinc-300 dark:hover:border-zinc-500 dark:hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Batches</span>
            </button>

            <span className="h-4 w-px bg-zinc-300 dark:bg-zinc-800" aria-hidden="true" />

            <h1 className="metallic-text font-mono text-lg font-extrabold tracking-tight sm:text-xl">
              {batch.batchCode}
            </h1>

            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-zinc-600 dark:text-zinc-400">
              <MapPin className="h-3 w-3 text-zinc-500" />
              <span>{batch.sectorName}</span>
            </span>

            <span className="hidden items-center gap-1 font-mono text-[11px] font-medium text-zinc-500 sm:inline-flex">
              <span>•</span>
              <Clock className="h-3 w-3" />
              <span>{batch.timeSlot}</span>
            </span>
          </div>

          {/* Right: Underline Tab Rail (Single navigation bar) */}
          <nav
            aria-label="Leaderboard sections"
            className="flex items-stretch gap-1 overflow-x-auto sm:gap-2"
          >
            {navTabs.map((tab) => {
              const Icon = tab.icon;
              const active = viewTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setViewTab(tab.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className={`${
                    tab.desktopOnly ? 'hidden lg:inline-flex' : 'inline-flex'
                  } relative shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold tracking-wide transition-colors lg:py-3.5 ${
                    active
                      ? 'border-zinc-900 text-zinc-950 dark:border-zinc-100 dark:text-white'
                      : 'border-transparent text-zinc-500 hover:border-zinc-400/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-100'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${
                      active
                        ? 'text-zinc-900 dark:text-zinc-100'
                        : 'text-zinc-400 dark:text-zinc-500'
                    }`}
                  />
                  <span>{tab.label}</span>
                  {tab.badge && (
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                        active
                          ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-black'
                          : 'bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800/90 dark:text-zinc-400'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Scrollable Page Content */}
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-5 sm:px-6">
        {/* Live Activity Feed & Undo Bar */}
        {batchEvents.length > 0 && (
          <div className="mb-5 rounded-xl border border-zinc-300/70 bg-white/80 px-4 py-2.5 text-xs shadow-sm backdrop-blur-sm dark:border-zinc-800/90 dark:bg-[#0B0C0E]/90">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2 text-zinc-500 dark:text-zinc-400">
                <Activity className="h-3.5 w-3.5 text-zinc-700 dark:text-zinc-300" />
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
                          ? 'text-zinc-700 dark:text-zinc-300'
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
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-1 text-[11px] font-semibold text-zinc-600 hover:border-zinc-400 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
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
                            ? 'bg-zinc-200/80 dark:bg-zinc-800/80 text-zinc-800 dark:text-zinc-200'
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

      {/* Main Content Area by Header Tab */}
      <div>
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
