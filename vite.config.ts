import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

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
