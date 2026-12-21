import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const ROOT_DIR = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DATA_FILE = path.join(DATA_DIR, 'abware-progress.json');
const LEGACY_FILES = [
  path.join(DATA_DIR, 'class-leaderboard-progress.json'),
  path.join(DATA_DIR, 'offenso-progress.json'),
];
const MAX_BODY_BYTES = 25 * 1024 * 1024; // 25 MB

function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let totalBytes = 0;

    req.on('data', (chunk: Buffer) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

function isValidDatabasePayload(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.settings === 'object' &&
    obj.settings !== null &&
    Array.isArray(obj.batches) &&
    Array.isArray(obj.students) &&
    Array.isArray(obj.teams)
  );
}

function migrateLegacyFileIfNeeded(): void {
  if (fs.existsSync(DATA_FILE)) return;
  for (const legacyPath of LEGACY_FILES) {
    if (!fs.existsSync(legacyPath)) continue;
    try {
      const raw = fs.readFileSync(legacyPath, 'utf8');
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (isValidDatabasePayload(parsed)) {
        const settings = (parsed.settings ?? {}) as Record<string, unknown>;
        parsed.settings = {
          ...settings,
          brandName: 'Trainer Leaderboard',
          brandSubtitle: 'By ANware',
          logoDataUrl: null,
        };
        fs.mkdirSync(DATA_DIR, { recursive: true });
        fs.writeFileSync(DATA_FILE, JSON.stringify(parsed, null, 2), 'utf8');
        return;
      }
    } catch {
      // Try next legacy file
    }
  }
}

function createStorageMiddleware() {
  return async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const urlPath = (req.url || '').split('?')[0];
    if (urlPath !== '/api/system-save') {
      next();
      return;
    }

    if (req.method === 'GET') {
      try {
        migrateLegacyFileIfNeeded();
        if (!fs.existsSync(DATA_FILE)) {
          sendJson(res, 200, {
            exists: false,
            filePath: DATA_FILE,
          });
          return;
        }
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        const parsed = JSON.parse(raw) as unknown;
        const stat = fs.statSync(DATA_FILE);
        sendJson(res, 200, {
          exists: true,
          filePath: DATA_FILE,
          savedAt: stat.mtime.toISOString(),
          data: parsed,
        });
      } catch (err) {
        sendJson(res, 500, {
          error: err instanceof Error ? err.message : 'Failed to read system save file',
        });
      }
      return;
    }

    if (req.method === 'POST') {
      try {
        const rawBody = await readRequestBody(req);
        const parsedBody = JSON.parse(rawBody) as { data?: unknown } | Record<string, unknown>;
        const candidate =
          parsedBody && typeof parsedBody === 'object' && 'data' in parsedBody
            ? (parsedBody as { data?: unknown }).data
            : parsedBody;

        if (!isValidDatabasePayload(candidate)) {
          sendJson(res, 400, { error: 'Invalid leaderboard database payload' });
          return;
        }

        fs.mkdirSync(DATA_DIR, { recursive: true });
        const tmpFile = `${DATA_FILE}.tmp`;
        fs.writeFileSync(tmpFile, JSON.stringify(candidate, null, 2), 'utf8');
        fs.renameSync(tmpFile, DATA_FILE);

        sendJson(res, 200, {
          ok: true,
          filePath: DATA_FILE,
          savedAt: new Date().toISOString(),
        });
      } catch (err) {
        sendJson(res, 500, {
          error: err instanceof Error ? err.message : 'Failed to write system save file',
        });
      }
      return;
    }

    sendJson(res, 405, { error: 'Method not allowed' });
  };
}

function localSystemSavePlugin(): Plugin {
  const middleware = createStorageMiddleware();
  return {
    name: 'abware-system-save',
    configureServer(server) {
      server.middlewares.use(middleware);
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), localSystemSavePlugin()],
});
