import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import aiHandler from './api/ai.js';

const AI_ENV_KEYS = ['GROQ_API_KEY', 'VITE_GROQ_API_KEY', 'GEMINI_API_KEY', 'VITE_GEMINI_API_KEY'];

const attachAiMiddleware = (server, env) => {
  for (const key of AI_ENV_KEYS) {
    if (!process.env[key] && env[key]) {
      process.env[key] = env[key];
    }
  }

  server.middlewares.use('/api/ai', (req, res) => {
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };

    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size <= 64 * 1024) {
        chunks.push(chunk);
      }
    });
    req.on('end', async () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        req.body = raw ? JSON.parse(raw) : {};
      } catch {
        res.status(400).setHeader('Content-Type', 'application/json; charset=utf-8');
        return res.end(JSON.stringify({ error: 'Invalid JSON body' }));
      }
      try {
        await aiHandler(req, res);
      } catch (err) {
        console.error('Local /api/ai error:', err);
        if (!res.headersSent) {
          res.status(500).setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ error: 'Internal server error' }));
        }
      }
    });
  });
};

const localAiApiPlugin = (mode) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    name: 'local-ai-api',
    configureServer: (server) => attachAiMiddleware(server, env),
    configurePreviewServer: (server) => attachAiMiddleware(server, env),
  };
};

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), localAiApiPlugin(mode)],
}));
