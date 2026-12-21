import type { AppSettings, Batch, PointEvent, Student, Team } from '../types/leaderboard';

export interface LocalDatabase {
  settings: AppSettings;
  pinHash: string;
  batches: Batch[];
  students: Student[];
  teams: Team[];
  events: PointEvent[];
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

/**
 * Clean zero-state database for new users.
 */
export function createSeedDatabase(defaultPinHash: string): LocalDatabase {
  return {
    settings: {
      id: 'default',
      brandName: 'Trainer Leaderboard',
      brandSubtitle: 'By ANware',
      logoDataUrl: null,
      soundEnabled: true,
    },
    pinHash: defaultPinHash,
    batches: [],
    teams: [],
    students: [],
    events: [],
  };
}
