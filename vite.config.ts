import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';
import fs from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';

const LOCAL_DATA_FILES = {
  about: 'src/data/about.json',
  directing: 'src/data/directing.json',
  filmProgramming: 'src/data/film-programming.json',
  journalism: 'src/data/journalism.json',
  producing: 'src/data/producing.json',
  theme: 'src/data/theme.json',
} as const;

const SAFE_IMAGE_NAME = /^[a-z0-9][a-z0-9._-]{0,80}\.(jpg|jpeg|png|webp)$/i;

function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? (JSON.parse(raw) as Record<string, unknown>) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res: ServerResponse, status: number, data: unknown, headers?: Record<string, string>) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(data));
}

function localEditorApiPlugin(): Plugin {
  let localAuthed = false;

  return {
    name: 'local-editor-api',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0];
        if (!url || !url.startsWith('/api/')) return next();

        const root = server.config.root;
        const devPassword = process.env.EDIT_PASSWORD?.trim() || 'dev';

        try {
          if (url === '/api/auth') {
            if (req.method === 'GET') {
              return sendJson(res, 200, { authenticated: localAuthed, configured: true, localMode: true });
            }
            if (req.method === 'POST') {
              const body = await readJsonBody(req);
              if (body.password !== devPassword) {
                return sendJson(res, 401, { error: `Incorrect password (local dev password is "${devPassword}").` });
              }
              localAuthed = true;
              return sendJson(res, 200, { ok: true, localMode: true });
            }
            if (req.method === 'DELETE') {
              localAuthed = false;
              return sendJson(res, 200, { ok: true });
            }
          }

          if (url === '/api/content' && req.method === 'GET') {
            if (!localAuthed) return sendJson(res, 401, { error: 'Unauthorized' });
            const entries = await Promise.all(
              Object.entries(LOCAL_DATA_FILES).map(async ([key, relPath]) => {
                const raw = await fs.readFile(path.join(root, relPath), 'utf8');
                return [key, JSON.parse(raw)] as const;
              }),
            );
            return sendJson(res, 200, Object.fromEntries(entries));
          }

          if (url === '/api/publish' && req.method === 'POST') {
            if (!localAuthed) return sendJson(res, 401, { error: 'Unauthorized' });
            const body = await readJsonBody(req);
            const content = body.content as Partial<Record<keyof typeof LOCAL_DATA_FILES, unknown>> | undefined;
            const images = body.images as { filename: string; base64: string }[] | undefined;

            if (content && typeof content === 'object') {
              for (const [key, relPath] of Object.entries(LOCAL_DATA_FILES)) {
                const val = content[key as keyof typeof LOCAL_DATA_FILES];
                if (val !== undefined) {
                  await fs.writeFile(path.join(root, relPath), `${JSON.stringify(val, null, 2)}\n`, 'utf8');
                }
              }
            }

            if (Array.isArray(images)) {
              for (const img of images) {
                if (!img?.filename || !SAFE_IMAGE_NAME.test(img.filename) || !img?.base64) {
                  return sendJson(res, 400, { error: `Invalid image: ${img?.filename || 'unknown'}` });
                }
                await fs.writeFile(
                  path.join(root, 'public/assets', img.filename),
                  Buffer.from(img.base64, 'base64'),
                );
              }
            }

            return sendJson(res, 200, { ok: true, localMode: true });
          }
        } catch (err) {
          console.error('[local-editor-api] error:', err);
          return sendJson(res, 500, { error: 'Local editor API error' });
        }

        return next();
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localEditorApiPlugin()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
