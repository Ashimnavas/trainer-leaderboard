import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AppSettings,
  Batch,
  PointEvent,
  SaveProgressResult,
  SaveStatus,
  Student,
  Team,
  ThemeMode,
} from '../types/leaderboard';
import { createSeedDatabase, sha256Hex, type LocalDatabase } from '../lib/seed';
import {
  beaconSaveToSystemDisk,
  loadFromSystemDisk,
  readDbFromIndexedDb,
  saveToSystemDisk,
  writeDbToIndexedDb,
} from '../lib/systemStorage';

const LOCAL_DB_KEY = 'abware_leaderboard_db_v1';
const LEGACY_DB_KEYS = ['class_leaderboard_db_v1', 'offenso_local_db_v1'];
const PIN_SESSION_KEY = 'abware_pin_session';
const LEGACY_PIN_SESSION_KEYS = ['class_leaderboard_pin_session', 'offenso_instructor_pin_session'];
const PIN_PERSIST_KEY = 'abware_pin_persist';
const LEGACY_PIN_PERSIST_KEYS = ['class_leaderboard_pin_persist', 'offenso_instructor_pin_persist'];
const THEME_KEY = 'abware_theme';
const LEGACY_THEME_KEYS = ['class_leaderboard_theme', 'offenso_theme_mode'];

function normalizeBrandSettings(db: LocalDatabase): LocalDatabase {
  return {
    ...db,
    settings: {
      ...db.settings,
      id: db.settings?.id || 'default',
      brandName: 'ABware',
      brandSubtitle: 'Ashim M N',
      logoDataUrl: null,
      soundEnabled: db.settings?.soundEnabled ?? true,
    },
  };
}

function readLocalDbSync(): LocalDatabase | null {
  try {
    const primary = localStorage.getItem(LOCAL_DB_KEY);
    if (primary) {
      return normalizeBrandSettings(JSON.parse(primary) as LocalDatabase);
    }
    for (const key of LEGACY_DB_KEYS) {
      const legacy = localStorage.getItem(key);
      if (legacy) {
        return normalizeBrandSettings(JSON.parse(legacy) as LocalDatabase);
      }
    }
    return null;
  } catch {
    return null;
  }
}

function writeLocalStorageSafe(db: LocalDatabase): void {
  try {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch {
    // Ignore localStorage quota errors; IndexedDB + system disk handle large payloads
  }
}

function cloneDb(db: LocalDatabase): LocalDatabase {
  return JSON.parse(JSON.stringify(db)) as LocalDatabase;
}

function getInitialPin(): string | null {
  try {
    const direct =
      localStorage.getItem(PIN_PERSIST_KEY) ?? sessionStorage.getItem(PIN_SESSION_KEY);
    if (direct) return direct;
    for (const k of LEGACY_PIN_PERSIST_KEYS) {
      const v = localStorage.getItem(k);
      if (v) return v;
    }
    for (const k of LEGACY_PIN_SESSION_KEYS) {
      const v = sessionStorage.getItem(k);
      if (v) return v;
    }
    return null;
  } catch {
    return null;
  }
}

function getInitialTheme(): ThemeMode {
  try {
    const saved =
      localStorage.getItem(THEME_KEY) ??
      LEGACY_THEME_KEYS.map((k) => localStorage.getItem(k)).find(Boolean);
    return saved === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function useLeaderboardStore() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<AppSettings>({
    id: 'default',
    brandName: 'ABware',
    brandSubtitle: 'Ashim M N',
    logoDataUrl: null,
    soundEnabled: true,
  });
  const [batches, setBatches] = useState<Batch[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [events, setEvents] = useState<PointEvent[]>([]);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [systemFilePath, setSystemFilePath] = useState<string | null>(null);
  const [systemSyncAvailable, setSystemSyncAvailable] = useState<boolean>(false);

  const [instructorPin, setInstructorPin] = useState<string | null>(getInitialPin);
  const isInstructor = instructorPin !== null;

  const dbRef = useRef<LocalDatabase | null>(null);
  const dirtyRef = useRef<boolean>(false);
  const lastSavedAtRef = useRef<string | null>(null);
  const broadcastRef = useRef<BroadcastChannel | null>(null);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage write error
    }
  }, [theme]);

  const applyDbToState = useCallback((rawDb: LocalDatabase) => {
    const db = normalizeBrandSettings(rawDb);
    dbRef.current = db;
    setSettings(db.settings);
    setBatches(db.batches);
    setStudents(db.students);
    setTeams(db.teams);
    setEvents(db.events.filter((e) => e.targetType === 'student'));
    if (db.settings.theme === 'dark' || db.settings.theme === 'light') {
      setTheme(db.settings.theme);
    }
  }, []);

  const syncDbToSystem = useCallback(async (db: LocalDatabase): Promise<boolean> => {
    setSaveStatus('saving');
    dirtyRef.current = true;
    const res = await saveToSystemDisk(db);
    if (res.ok) {
      dirtyRef.current = false;
      setSystemSyncAvailable(true);
      setSaveStatus('saved');
      if (res.savedAt) {
        lastSavedAtRef.current = res.savedAt;
        setLastSavedAt(res.savedAt);
      }
      if (res.filePath) setSystemFilePath(res.filePath);
      return true;
    }
    if (!res.available) {
      dirtyRef.current = false;
      setSystemSyncAvailable(false);
      setSaveStatus('local-only');
      const nowIso = new Date().toISOString();
      lastSavedAtRef.current = nowIso;
      setLastSavedAt(nowIso);
      return false;
    }
    setSaveStatus('error');
    return false;
  }, []);

  const persistLocalDb = useCallback(
    (rawDb: LocalDatabase) => {
      const db = normalizeBrandSettings(rawDb);
      applyDbToState(db);
      writeLocalStorageSafe(db);
      void writeDbToIndexedDb(db);
      void syncDbToSystem(db);
      broadcastRef.current?.postMessage({ type: 'SYNC' });
    },
    [applyDbToState, syncDbToSystem],
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      const currentDb = dbRef.current;
      if (currentDb) {
        const updated = cloneDb(currentDb);
        updated.settings = { ...updated.settings, theme: next };
        persistLocalDb(updated);
      }
      return next;
    });
  }, [persistLocalDb]);

  const toggleSound = useCallback(() => {
    const currentDb = dbRef.current;
    if (!currentDb) return;
    const updated = cloneDb(currentDb);
    const nextSound = !(updated.settings.soundEnabled ?? true);
    updated.settings = { ...updated.settings, soundEnabled: nextSound };
    persistLocalDb(updated);
  }, [persistLocalDb]);

  const loadLocal = useCallback(async () => {
    const sysRes = await loadFromSystemDisk();
    if (sysRes.filePath) {
      setSystemFilePath(sysRes.filePath);
    }
    setSystemSyncAvailable(sysRes.available);

    let db: LocalDatabase | null = null;
    if (sysRes.available && sysRes.exists && sysRes.data) {
      db = normalizeBrandSettings(sysRes.data);
      writeLocalStorageSafe(db);
      void writeDbToIndexedDb(db);
      setSaveStatus('saved');
      if (sysRes.savedAt) {
        lastSavedAtRef.current = sysRes.savedAt;
        setLastSavedAt(sysRes.savedAt);
      }
    } else {
      const localFound = readLocalDbSync() ?? (await readDbFromIndexedDb());
      if (!localFound) {
        const defaultHash = await sha256Hex('1337');
        db = createSeedDatabase(defaultHash);
      } else {
        db = normalizeBrandSettings(localFound);
      }
      writeLocalStorageSafe(db);
      void writeDbToIndexedDb(db);
      if (sysRes.available) {
        await syncDbToSystem(db);
      } else {
        setSaveStatus('local-only');
        const nowIso = new Date().toISOString();
        lastSavedAtRef.current = nowIso;
        setLastSavedAt(nowIso);
      }
    }

    applyDbToState(db);
    setLoading(false);
    setError(null);
  }, [applyDbToState, syncDbToSystem]);

  const reloadFromLocalStorage = useCallback(async (): Promise<boolean> => {
    const found = readLocalDbSync() ?? (await readDbFromIndexedDb());
    if (!found) return false;
    const normalized = normalizeBrandSettings(found);
    applyDbToState(normalized);
    writeLocalStorageSafe(normalized);
    void writeDbToIndexedDb(normalized);
    if (systemSyncAvailable) {
      await syncDbToSystem(normalized);
    } else {
      const nowIso = new Date().toISOString();
      lastSavedAtRef.current = nowIso;
      setLastSavedAt(nowIso);
    }
    return true;
  }, [applyDbToState, syncDbToSystem, systemSyncAvailable]);

  useEffect(() => {
    void loadLocal();

    const handleBeforeUnload = () => {
      if (dirtyRef.current && dbRef.current) {
        beaconSaveToSystemDisk(dbRef.current);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    let ch: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== 'undefined') {
      ch = new BroadcastChannel('abware_leaderboard_sync');
      broadcastRef.current = ch;
      ch.onmessage = () => {
        void loadLocal();
      };
    }

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      if (ch) {
        ch.close();
        broadcastRef.current = null;
      }
    };
  }, [loadLocal]);

  // Live multi-window sync polling when local system disk API is active
  useEffect(() => {
    if (!systemSyncAvailable) return;
    const interval = window.setInterval(() => {
      if (dirtyRef.current) return;
      void loadFromSystemDisk().then((res) => {
        if (
          res.available &&
          res.exists &&
          res.data &&
          res.savedAt &&
          res.savedAt !== lastSavedAtRef.current
        ) {
          const normalized = normalizeBrandSettings(res.data);
          lastSavedAtRef.current = res.savedAt;
          setLastSavedAt(res.savedAt);
          writeLocalStorageSafe(normalized);
          void writeDbToIndexedDb(normalized);
          applyDbToState(normalized);
        }
      });
    }, 3000);
    return () => window.clearInterval(interval);
  }, [applyDbToState, systemSyncAvailable]);

  const getMutableDb = useCallback((): LocalDatabase | null => {
    const source = dbRef.current ?? readLocalDbSync();
    return source ? cloneDb(source) : null;
  }, []);

  const unlockInstructor = useCallback(
    async (pin: string, rememberOnDevice = true): Promise<boolean> => {
      const trimmed = pin.trim();
      if (!trimmed) return false;

      const db = dbRef.current ?? readLocalDbSync() ?? (await readDbFromIndexedDb());
      if (!db) return false;
      const candidateHash = await sha256Hex(trimmed);
      if (candidateHash !== db.pinHash) return false;

      sessionStorage.setItem(PIN_SESSION_KEY, trimmed);
      if (rememberOnDevice) {
        localStorage.setItem(PIN_PERSIST_KEY, trimmed);
      } else {
        localStorage.removeItem(PIN_PERSIST_KEY);
      }
      setInstructorPin(trimmed);
      return true;
    },
    [],
  );

  const lockInstructor = useCallback(() => {
    sessionStorage.removeItem(PIN_SESSION_KEY);
    localStorage.removeItem(PIN_PERSIST_KEY);
    for (const k of LEGACY_PIN_SESSION_KEYS) sessionStorage.removeItem(k);
    for (const k of LEGACY_PIN_PERSIST_KEYS) localStorage.removeItem(k);
    setInstructorPin(null);
  }, []);

  const requirePin = useCallback((): string => {
    if (!instructorPin) {
      throw new Error('Instructor mode is locked. Please unlock with your PIN first.');
    }
    return instructorPin;
  }, [instructorPin]);

  const upsertBatch = useCallback(
    async (payload: {
      id?: string;
      batchCode: string;
      timeSlot: string;
      sectorName: string;
      description?: string;
    }) => {
      requirePin();
      const db = getMutableDb();
      if (!db) throw new Error('Local store unavailable');
      const now = new Date().toISOString();
      let saved: Batch;
      if (payload.id) {
        saved = {
          id: payload.id,
          batchCode: payload.batchCode.trim(),
          timeSlot: payload.timeSlot.trim(),
          sectorName: payload.sectorName.trim(),
          description: payload.description?.trim() ?? '',
          createdAt: db.batches.find((b) => b.id === payload.id)?.createdAt ?? now,
        };
        db.batches = db.batches.map((b) => (b.id === payload.id ? saved : b));
      } else {
        saved = {
          id: crypto.randomUUID(),
          batchCode: payload.batchCode.trim(),
          timeSlot: payload.timeSlot.trim(),
          sectorName: payload.sectorName.trim(),
          description: payload.description?.trim() ?? '',
          createdAt: now,
        };
        db.batches = [...db.batches, saved];
      }
      persistLocalDb(db);
      return saved;
    },
    [getMutableDb, persistLocalDb, requirePin],
  );

  const deleteBatch = useCallback(
    async (batchId: string) => {
      requirePin();
      const db = getMutableDb();
      if (!db) return;
      db.batches = db.batches.filter((b) => b.id !== batchId);
      db.students = db.students.filter((s) => s.batchId !== batchId);
      db.teams = db.teams.filter((t) => t.batchId !== batchId);
      db.events = db.events.filter((e) => e.batchId !== batchId);
      persistLocalDb(db);
    },
    [getMutableDb, persistLocalDb, requirePin],
  );

  const bulkAddStudents = useCallback(
    async (batchId: string, names: string[], initialPoints = 0) => {
      requirePin();
      if (names.length === 0) return;

      const db = getMutableDb();
      if (!db) return;
      const now = new Date().toISOString();
      const added: Student[] = names.map((name) => ({
        id: crypto.randomUUID(),
        batchId,
        teamId: null,
        name: name.trim(),
        points: initialPoints,
        attendanceDays: 0,
        createdAt: now,
        updatedAt: now,
      }));
      db.students = [...db.students, ...added];
      persistLocalDb(db);
    },
    [getMutableDb, persistLocalDb, requirePin],
  );

  const deleteStudent = useCallback(
    async (studentId: string) => {
      requirePin();
      const db = getMutableDb();
      if (!db) return;
      db.students = db.students.filter((s) => s.id !== studentId);
      persistLocalDb(db);
    },
    [getMutableDb, persistLocalDb, requirePin],
  );

  const upsertTeamWithMembers = useCallback(
    async (payload: {
      batchId: string;
      teamId?: string;
      name: string;
      memberStudentIds: string[];
    }) => {
      requirePin();
      const db = getMutableDb();
      if (!db) throw new Error('Local store unavailable');
      const now = new Date().toISOString();
      const teamId = payload.teamId ?? crypto.randomUUID();
      const selectedSet = new Set(payload.memberStudentIds);

      if (payload.teamId) {
        db.teams = db.teams.map((t) =>
          t.id === payload.teamId
            ? { ...t, name: payload.name.trim(), updatedAt: now }
            : t,
        );
      } else {
        db.teams = [
          ...db.teams,
          {
            id: teamId,
            batchId: payload.batchId,
            name: payload.name.trim(),
            createdAt: now,
            updatedAt: now,
          },
        ];
      }

      db.students = db.students.map((s) => {
        if (s.batchId !== payload.batchId) return s;
        if (selectedSet.has(s.id)) {
          return { ...s, teamId, updatedAt: now };
        }
        if (s.teamId === teamId) {
          return { ...s, teamId: null, updatedAt: now };
        }
        return s;
      });

      persistLocalDb(db);
    },
    [getMutableDb, persistLocalDb, requirePin],
  );

  const deleteTeam = useCallback(
    async (teamId: string) => {
      requirePin();
      const db = getMutableDb();
      if (!db) return;
      db.teams = db.teams.filter((t) => t.id !== teamId);
      db.students = db.students.map((s) =>
        s.teamId === teamId ? { ...s, teamId: null } : s,
      );
      persistLocalDb(db);
    },
    [getMutableDb, persistLocalDb, requirePin],
  );

  const adjustStudentPoints = useCallback(
    async (
      batchId: string,
      studentId: string,
      delta: number,
      reason = 'Daily challenge',
    ) => {
      requirePin();
      const now = new Date().toISOString();
      const db = getMutableDb();
      if (!db) return;

      let targetName = '';
      db.students = db.students.map((s) => {
        if (s.id !== studentId) return s;
        targetName = s.name;
        return {
          ...s,
          points: Math.max(0, s.points + delta),
          attendanceDays: delta > 0 ? s.attendanceDays + 1 : s.attendanceDays,
          updatedAt: now,
        };
      });

      if (targetName) {
        db.events = [
          {
            id: crypto.randomUUID(),
            batchId,
            targetType: 'student' as const,
            targetId: studentId,
            targetName,
            delta,
            reason,
            createdAt: now,
          },
          ...db.events,
        ].slice(0, 500);
      }
      persistLocalDb(db);
    },
    [getMutableDb, persistLocalDb, requirePin],
  );

  const updateSettings = useCallback(
    async (payload: { newPin?: string }) => {
      requirePin();
      const db = getMutableDb();
      if (!db) return;
      db.settings = {
        ...db.settings,
        brandName: 'ABware',
        brandSubtitle: 'Ashim M N',
        logoDataUrl: null,
        theme,
      };
      if (payload.newPin?.trim() && payload.newPin.trim().length >= 4) {
        const nextPin = payload.newPin.trim();
        db.pinHash = await sha256Hex(nextPin);
        sessionStorage.setItem(PIN_SESSION_KEY, nextPin);
        if (localStorage.getItem(PIN_PERSIST_KEY) !== null) {
          localStorage.setItem(PIN_PERSIST_KEY, nextPin);
        }
        setInstructorPin(nextPin);
      }
      persistLocalDb(db);
    },
    [getMutableDb, persistLocalDb, requirePin, theme],
  );

  const exportBackupJson = useCallback((): string => {
    const db = dbRef.current ?? readLocalDbSync();
    if (!db) throw new Error('No data to export');
    return JSON.stringify(
      {
        version: 2,
        exportedAt: new Date().toISOString(),
        settings: db.settings,
        batches: db.batches,
        students: db.students,
        teams: db.teams,
        events: db.events,
      },
      null,
      2,
    );
  }, []);

  const saveProgressToSystem = useCallback(async (): Promise<SaveProgressResult> => {
    const db = getMutableDb();
    if (!db) {
      return { ok: false, message: 'No leaderboard data loaded to save.' };
    }
    db.settings = { ...db.settings, theme };
    dbRef.current = db;
    writeLocalStorageSafe(db);
    await writeDbToIndexedDb(db);

    setSaveStatus('saving');
    const res = await saveToSystemDisk(db);
    if (res.ok) {
      dirtyRef.current = false;
      setSystemSyncAvailable(true);
      setSaveStatus('saved');
      if (res.savedAt) {
        lastSavedAtRef.current = res.savedAt;
        setLastSavedAt(res.savedAt);
      }
      if (res.filePath) setSystemFilePath(res.filePath);
      return {
        ok: true,
        mode: 'system',
        filePath: res.filePath,
        savedAt: res.savedAt,
        message: 'All activity auto-saved to system!',
      };
    }

    if (!res.available) {
      setSystemSyncAvailable(false);
      setSaveStatus('local-only');
      const nowIso = new Date().toISOString();
      lastSavedAtRef.current = nowIso;
      setLastSavedAt(nowIso);
      return {
        ok: true,
        mode: 'local',
        savedAt: nowIso,
        message: 'Auto-save active (saved in browser local storage).',
      };
    }

    setSaveStatus('error');
    return {
      ok: false,
      message: res.error || 'Failed to save progress to system.',
    };
  }, [getMutableDb, theme]);

  const importBackupJson = useCallback(
    async (rawJson: string) => {
      const parsed = JSON.parse(rawJson) as Partial<LocalDatabase>;
      if (
        !Array.isArray(parsed.batches) ||
        !Array.isArray(parsed.students) ||
        !Array.isArray(parsed.teams)
      ) {
        throw new Error('Invalid backup file format');
      }
      const existing = dbRef.current ?? readLocalDbSync();
      const pinHash = existing?.pinHash ?? (await sha256Hex('1337'));
      const restored: LocalDatabase = normalizeBrandSettings({
        settings: existing?.settings ?? {
          id: 'default',
          brandName: 'ABware',
          brandSubtitle: 'Ashim M N',
          logoDataUrl: null,
          soundEnabled: true,
        },
        pinHash,
        batches: parsed.batches,
        students: parsed.students,
        teams: parsed.teams,
        events: Array.isArray(parsed.events) ? parsed.events : [],
      });
      persistLocalDb(restored);
    },
    [persistLocalDb],
  );

  const clearDemoDataLocal = useCallback(async () => {
    requirePin();
    const db = getMutableDb();
    if (!db) return;
    db.batches = [];
    db.students = [];
    db.teams = [];
    db.events = [];
    persistLocalDb(db);
  }, [getMutableDb, persistLocalDb, requirePin]);

  const resetDemoDataLocal = useCallback(async () => {
    requirePin();
    const db = getMutableDb();
    const pinHash = db?.pinHash ?? (await sha256Hex('1337'));
    const seeded = createSeedDatabase(pinHash);
    if (db?.settings) seeded.settings = db.settings;
    persistLocalDb(seeded);
  }, [getMutableDb, persistLocalDb, requirePin]);

  return {
    theme,
    toggleTheme,
    soundEnabled: settings.soundEnabled ?? true,
    toggleSound,
    loading,
    error,
    settings,
    batches,
    students,
    teams,
    events,
    saveStatus,
    lastSavedAt,
    systemFilePath,
    systemSyncAvailable,
    saveProgressToSystem,
    reloadFromLocalStorage,
    isInstructor,
    unlockInstructor,
    lockInstructor,
    upsertBatch,
    deleteBatch,
    bulkAddStudents,
    deleteStudent,
    upsertTeamWithMembers,
    deleteTeam,
    adjustStudentPoints,
    updateSettings,
    exportBackupJson,
    importBackupJson,
    clearDemoDataLocal,
    resetDemoDataLocal,
    refresh: loadLocal,
  };
}
