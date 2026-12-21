import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Dices, RotateCcw, Sparkles, Trophy, Users } from 'lucide-react';
import type { Student } from '../types/leaderboard';
import {
  launchConfettiBurst,
  playPickerTickSound,
  playPickerWinnerSound,
} from '../lib/liveEffects';

interface PickerWheelViewProps {
  students: Student[];
  pickedIds: string[];
  lastPickedId: string | null;
  isInstructor: boolean;
  soundEnabled: boolean;
  onMarkPicked: (studentId: string) => void;
  onResetWheel: () => void;
  onAwardStudent: (studentId: string, delta: number, reason: string) => Promise<void>;
}

const SLICE_COLORS = [
  '#18181b', // zinc-900
  '#52525b', // zinc-600
  '#27272a', // zinc-800
  '#71717a', // zinc-500
  '#09090b', // zinc-950
  '#3f3f46', // zinc-700
  '#64748b', // slate-500
  '#334155', // slate-700
];

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y} Z`;
}

export function PickerWheelView({
  students,
  pickedIds,
  lastPickedId,
  isInstructor,
  soundEnabled,
  onMarkPicked,
  onResetWheel,
  onAwardStudent,
}: PickerWheelViewProps) {
  const [rotationDeg, setRotationDeg] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [awardedMsg, setAwardedMsg] = useState('');
  const spinTimeoutRef = useRef<number | null>(null);
  const tickIntervalRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (spinTimeoutRef.current) window.clearTimeout(spinTimeoutRef.current);
      if (tickIntervalRef.current) window.clearInterval(tickIntervalRef.current);
    };
  }, []);

  const pickedSet = useMemo(() => new Set(pickedIds), [pickedIds]);

  const remainingStudents = useMemo(
    () => students.filter((s) => !pickedSet.has(s.id)),
    [students, pickedSet],
  );

  const pickedStudents = useMemo(() => {
    const map = new Map(students.map((s) => [s.id, s]));
    return pickedIds
      .map((id) => map.get(id))
      .filter((s): s is Student => Boolean(s));
  }, [students, pickedIds]);

  const lastPickedStudent = useMemo(
    () => students.find((s) => s.id === lastPickedId) ?? null,
    [students, lastPickedId],
  );

  const handleSpin = () => {
    if (spinning || remainingStudents.length === 0) return;

    setSpinning(true);
    setAwardedMsg('');

    const count = remainingStudents.length;
    const chosenIndex = Math.floor(Math.random() * count);
    const chosen = remainingStudents[chosenIndex];

    const sliceAngle = 360 / count;
    const sliceCenter = chosenIndex * sliceAngle + sliceAngle / 2;
    // Align sliceCenter with top pointer (0 deg) after spin
    const targetRemainder = (360 - (sliceCenter % 360)) % 360;
    const currentMod = ((rotationDeg % 360) + 360) % 360;
    let deltaToTarget = targetRemainder - currentMod;
    if (deltaToTarget < 0) deltaToTarget += 360;

    const extraTurns = 5 * 360;
    const nextRotation = rotationDeg + extraTurns + deltaToTarget;
    setRotationDeg(nextRotation);

    if (soundEnabled) {
      tickIntervalRef.current = window.setInterval(() => {
        playPickerTickSound();
      }, 150);
    }

    spinTimeoutRef.current = window.setTimeout(() => {
      if (tickIntervalRef.current) {
        window.clearInterval(tickIntervalRef.current);
        tickIntervalRef.current = null;
      }
      setSpinning(false);
      onMarkPicked(chosen.id);
      if (soundEnabled) playPickerWinnerSound();
      launchConfettiBurst();
    }, 3400);
  };

  const handleReset = () => {
    if (spinning) return;
    setAwardedMsg('');
    onResetWheel();
  };

  const handleAward = async (studentId: string, delta: number, reason: string) => {
    await onAwardStudent(studentId, delta, reason);
    setAwardedMsg(`+${delta} pts added!`);
  };

  const cx = 180;
  const cy = 180;
  const radius = 166;

  return (
    <section className="rounded-2xl border border-zinc-300/80 bg-white p-6 shadow-[0_6px_30px_rgba(0,0,0,0.06)] dark:border-zinc-300/80 dark:border-zinc-800 dark:bg-[#0B0C0E]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4 dark:border-zinc-800/90">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-zinc-300/80 dark:border-zinc-800 bg-zinc-100 dark:bg-zinc-800/70 text-zinc-700 dark:text-zinc-300">
            <Dices className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
              Student Picker Wheel
            </h2>
            <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
              Picks 1 student at a time without repeating • {remainingStudents.length} of{' '}
              {students.length} remaining
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={spinning || pickedIds.length === 0}
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs font-semibold text-zinc-700 transition hover:border-zinc-300 dark:border-zinc-600 disabled:opacity-40 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Wheel</span>
          </button>

          <button
            type="button"
            disabled={spinning || remainingStudents.length === 0}
            onClick={handleSpin}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-zinc-800 dark:hover:bg-white active:scale-95 disabled:opacity-40 dark:bg-zinc-100 dark:text-black dark:hover:bg-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>
              {spinning
                ? 'Spinning...'
                : remainingStudents.length === 0
                  ? 'All Picked'
                  : 'Spin Wheel'}
            </span>
          </button>
        </div>
      </div>

      {students.length === 0 ? (
        <div className="py-12 text-center">
          <Users className="mx-auto h-10 w-10 text-zinc-400 dark:text-zinc-700" />
          <p className="mt-2 text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            No students in this batch yet
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Add students in the Students tab first, then spin the wheel here.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid items-start gap-8 lg:grid-cols-12">
          {/* Left: Spinning SVG Wheel */}
          <div className="flex flex-col items-center lg:col-span-6">
            <div className="relative flex items-center justify-center">
              {/* Top Pointer Arrow */}
              <div
                className="absolute -top-2.5 left-1/2 z-20 -translate-x-1/2 drop-shadow-md"
                aria-hidden="true"
              >
                <div className="h-0 w-0 border-l-[14px] border-r-[14px] border-t-[24px] border-l-transparent border-r-transparent border-t-amber-400" />
              </div>

              <div className="relative h-[310px] w-[310px] sm:h-[360px] sm:w-[360px]">
                <svg
                  viewBox="0 0 360 360"
                  className="h-full w-full drop-shadow-[0_12px_30px_rgba(228,228,231,0.14)]"
                  style={{
                    transform: `rotate(${rotationDeg}deg)`,
                    transition: spinning
                      ? 'transform 3.4s cubic-bezier(0.15, 0.85, 0.18, 1)'
                      : 'none',
                  }}
                >
                  {remainingStudents.length === 0 ? (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={radius}
                      fill="#09090b"
                      stroke="#d4d4d8"
                      strokeWidth="4"
                    />
                  ) : remainingStudents.length === 1 ? (
                    <g>
                      <circle
                        cx={cx}
                        cy={cy}
                        r={radius}
                        fill="#27272a"
                        stroke="#e4e4e7"
                        strokeWidth="3"
                      />
                      <text
                        x={cx}
                        y={cy - 54}
                        textAnchor="middle"
                        fill="#ffffff"
                        fontSize="16"
                        fontWeight="800"
                      >
                        {remainingStudents[0].name.slice(0, 18)}
                      </text>
                    </g>
                  ) : (
                    remainingStudents.map((student, idx) => {
                      const sliceAngle = 360 / remainingStudents.length;
                      const startAngle = idx * sliceAngle;
                      const endAngle = startAngle + sliceAngle;
                      const midAngle = startAngle + sliceAngle / 2;
                      const color = SLICE_COLORS[idx % SLICE_COLORS.length];

                      const labelRadius = remainingStudents.length > 12 ? 115 : 104;
                      const textPos = polarToCartesian(cx, cy, labelRadius, midAngle);
                      const fontSize =
                        remainingStudents.length > 18
                          ? 9
                          : remainingStudents.length > 10
                            ? 11
                            : 13;

                      return (
                        <g key={student.id}>
                          <path
                            d={describeSlice(cx, cy, radius, startAngle, endAngle)}
                            fill={color}
                            stroke="#ffffff"
                            strokeWidth="2"
                          />
                          <text
                            x={textPos.x}
                            y={textPos.y}
                            fill="#ffffff"
                            fontSize={fontSize}
                            fontWeight="700"
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${midAngle - 90}, ${textPos.x}, ${textPos.y})`}
                          >
                            {student.name.length > 14
                              ? `${student.name.slice(0, 13)}…`
                              : student.name}
                          </text>
                        </g>
                      );
                    })
                  )}
                  <circle
                    cx={cx}
                    cy={cy}
                    r="24"
                    fill="#18181b"
                    stroke="#e4e4e7"
                    strokeWidth="4"
                  />
                </svg>

                {/* Center Spin Button */}
                <button
                  type="button"
                  disabled={spinning || remainingStudents.length === 0}
                  onClick={handleSpin}
                  title="Spin the wheel"
                  className="absolute left-1/2 top-1/2 z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-zinc-900 font-mono text-[10px] font-extrabold uppercase tracking-wider text-white shadow-md transition hover:scale-105 hover:bg-zinc-800 dark:hover:bg-white disabled:opacity-50"
                >
                  {spinning ? '...' : 'SPIN'}
                </button>
              </div>
            </div>
          </div>

          {/* Right: Picked Winner Spotlight + Already Picked History */}
          <div className="space-y-4 lg:col-span-6">
            {/* Winner Spotlight */}
            <div className="rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/70 p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-zinc-800 dark:text-zinc-200">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  <span>Selected Student</span>
                </span>
                {awardedMsg && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-zinc-900 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    <Check className="h-3 w-3" />
                    {awardedMsg}
                  </span>
                )}
              </div>

              {lastPickedStudent ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-2xl font-extrabold text-zinc-900 dark:text-white">
                      {lastPickedStudent.name}
                    </p>
                    <p className="font-mono text-xs text-zinc-600 dark:text-zinc-400">
                      Current score: {lastPickedStudent.points} pts
                    </p>
                  </div>

                  {isInstructor && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void handleAward(lastPickedStudent.id, 1, 'Picker Spotlight')
                        }
                        className="rounded-xl bg-zinc-900 px-3.5 py-2 font-mono text-xs font-bold text-white hover:bg-zinc-800 dark:hover:bg-white dark:bg-zinc-100 dark:text-black"
                      >
                        +1 Pt
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleAward(lastPickedStudent.id, 2, 'Picker Bonus')
                        }
                        className="rounded-xl border border-zinc-400 dark:border-zinc-600 bg-white px-3.5 py-2 font-mono text-xs font-bold text-zinc-800 hover:bg-zinc-100 dark:bg-zinc-900 dark:text-zinc-200"
                      >
                        +2 Pts
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                  Click <strong>Spin Wheel</strong> to pick a student. Picked names won&apos;t repeat until you reset.
                </p>
              )}

              {remainingStudents.length === 0 && students.length > 0 && (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-300">
                  <span>All {students.length} students have been picked!</span>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="rounded-lg bg-amber-500 px-3 py-1 font-bold text-black hover:bg-amber-400"
                  >
                    Reset Wheel
                  </button>
                </div>
              )}
            </div>

            {/* Already Picked Pool */}
            <div className="rounded-2xl border border-zinc-200 bg-zinc-50/70 p-4 dark:border-zinc-800 dark:bg-black/50">
              <div className="flex items-center justify-between">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">
                  Already Picked ({pickedStudents.length})
                </p>
                <span className="font-mono text-[11px] text-zinc-500">
                  {remainingStudents.length} left in wheel
                </span>
              </div>

              {pickedStudents.length === 0 ? (
                <p className="mt-2 text-xs text-zinc-500">
                  No students picked yet in this round.
                </p>
              ) : (
                <div className="mt-2.5 flex max-h-48 flex-wrap gap-1.5 overflow-y-auto">
                  {pickedStudents.map((s, idx) => (
                    <span
                      key={s.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300"
                    >
                      <span className="font-mono text-[10px] text-zinc-700 dark:text-zinc-300">
                        #{idx + 1}
                      </span>
                      <span>{s.name}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
