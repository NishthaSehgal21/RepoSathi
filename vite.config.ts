import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const AI_PROXY_ALLOWED_HOSTS = new Set([
  'integrate.api.nvidia.com',
  'api.openai.com',
  'api.deepseek.com',
  'openrouter.ai',
  'api.groq.com',
  'api.mistral.ai',
  'api.together.xyz',
  'api.fireworks.ai',
  'api.x.ai',
]);

function localOllamaProxyPlugin(): Plugin {
  return {
    name: 'reposathi-local-ollama-proxy',
    configureServer(server) {
      // Proxies local browser calls to Ollama on 127.0.0.1:11434 so users never hit CORS errors.
      // 100% local, zero API keys, zero external calls.
      server.middlewares.use('/api/ollama', async (req, res) => {
        const subPath = (req.url || '/').split('?')[0] || '/';
        if (!/^\/(tags|chat|version|ps)$/.test(subPath)) {
          res.statusCode = 404;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Endpoint not allowed' }));
          return;
        }

        let body = '';
        if (req.method === 'POST') {
          try {
            await new Promise<void>((resolve, reject) => {
              req.on('data', (chunk) => {
                body += chunk.toString('utf8');
                if (body.length > 512_000) reject(new Error('Payload too large'));
              });
              req.on('end', () => resolve());
              req.on('error', reject);
            });
          } catch (err) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: err instanceof Error ? err.message : 'Bad request' }));
            return;
          }
        }

        try {
          const upstream = await fetch(`http://127.0.0.1:11434/api${subPath}`, {
            method: req.method || 'GET',
            headers: req.method === 'POST' ? { 'Content-Type': 'application/json' } : undefined,
            body: req.method === 'POST' ? body : undefined,
          });
          const text = await upstream.text();
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
          res.end(text);
        } catch {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: 'Local Ollama is not running on http://127.0.0.1:11434. Start Ollama first.',
            })
          );
        }
      });

      // Dev-only proxy for allowlisted cloud AI APIs that block browser CORS (e.g. NVIDIA NIM).
      // Mirrors supabase/functions/ai-proxy — never logs or persists API keys.
      server.middlewares.use('/api/ai-proxy', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ error: 'Method not allowed' }));
          return;
        }
        let raw = '';
        try {
          await new Promise<void>((resolve, reject) => {
            req.on('data', (chunk) => {
              raw += chunk.toString('utf8');
              if (raw.length > 4_500_000) reject(new Error('Payload too large'));
            });
            req.on('end', () => resolve());
            req.on('error', reject);
          });
          const parsedBody = JSON.parse(raw) as {
            endpoint?: string;
            apiKey?: string;
            model?: string;
            messages?: unknown[];
            temperature?: number;
          };
          const url = new URL(String(parsedBody.endpoint ?? ''));
          if (
            url.protocol !== 'https:' ||
            url.username ||
            url.password ||
            url.search ||
            !AI_PROXY_ALLOWED_HOSTS.has(url.hostname) ||
            !url.pathname.endsWith('/chat/completions') ||
            url.pathname.includes('..')
          ) {
            res.statusCode = 403;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Target host or path is not allowed.' }));
            return;
          }
          const payload: Record<string, unknown> = {
            model: String(parsedBody.model ?? ''),
            messages: Array.isArray(parsedBody.messages) ? parsedBody.messages : [],
          };
          if (typeof parsedBody.temperature === 'number' && Number.isFinite(parsedBody.temperature)) {
            payload.temperature = Math.min(2, Math.max(0, parsedBody.temperature));
          }
          const upstream = await fetch(url.toString(), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
              Authorization: `Bearer ${String(parsedBody.apiKey ?? '').trim()}`,
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(55_000),
          });
          const text = await upstream.text();
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', upstream.headers.get('content-type') || 'application/json');
          res.end(text || JSON.stringify({ error: `${url.hostname} returned HTTP ${upstream.status}.` }));
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({ error: err instanceof Error ? err.message : 'AI proxy request failed.' })
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localOllamaProxyPlugin()],
  server: {
    port: 5173,
    open: false,
  },
});
