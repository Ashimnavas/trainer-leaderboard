export type ThemeMode = 'light' | 'dark';

export interface AppSettings {
  id: string;
  brandName: string;
  brandSubtitle: string;
  logoDataUrl?: string | null;
  instructorPinHint?: string;
  theme?: ThemeMode;
  soundEnabled?: boolean;
}

export type SaveStatus = 'saving' | 'saved' | 'local-only' | 'error';

export interface SaveProgressResult {
  ok: boolean;
  mode?: 'system' | 'local' | 'file';
  filePath?: string;
  fileName?: string;
  savedAt?: string;
  cancelled?: boolean;
  message: string;
}

export interface Batch {
  id: string;
  batchCode: string; // e.g., "OFF-B14"
  timeSlot: string; // Start time e.g., "9:30 AM"
  sectorName: string; // e.g., "Sector 04 • Cyber Lab A"
  description?: string;
  createdAt: string;
}

export interface Student {
  id: string;
  batchId: string;
  teamId?: string | null;
  name: string;
  points: number;
  attendanceDays: number;
  createdAt: string;
  updatedAt: string;
}

export interface Team {
  id: string;
  batchId: string;
  name: string;
  createdAt: string;
  updatedAt: string;
}

export interface PointEvent {
  id: string;
  batchId: string;
  targetType: 'student';
  targetId: string;
  targetName: string;
  delta: number;
  reason?: string;
  createdAt: string;
}
