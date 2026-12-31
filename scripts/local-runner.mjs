// Safe local command runner bridge for RepoSathi.
// Binds strictly to 127.0.0.1 and requires a per-session random token.
// Start manually with: npm run runner

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

const HOST = '127.0.0.1';
const PORT = Number(process.env.REPOSATHI_RUNNER_PORT || 4177);
const ALLOWED_ORIGINS = new Set(
  [
    'https://reposathi.vercel.app',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
    process.env.REPOSATHI_ALLOWED_ORIGIN || '',
  ].filter(Boolean)
);
const TOKEN = crypto.randomBytes(16).toString('hex');
const MAX_LOG_CHARS = 120_000;

let activeProc = null;
let activeState = {
  running: false,
  command: '',
  cwd: '',
  exitCode: null,
  startedAt: null,
  output: '',
};

function appendOutput(chunk) {
  const text = chunk.toString('utf8');
  activeState.output = (activeState.output + text).slice(-MAX_LOG_CHARS);
}

function setCors(req, res) {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-RepoSathi-Token');
}

function isAuthorized(req) {
  const provided = String(req.headers['x-reposathi-token'] || '');
  if (!provided || provided.length !== TOKEN.length) return false;
  return crypto.timingSafeEqual(Buffer.from(provided), Buffer.from(TOKEN));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk.toString('utf8');
      if (body.length > 64_000) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  setCors(req, res);
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    sendJson(res, 403, { error: 'Origin not allowed.' });
    return;
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);

  if (url.pathname === '/api/health' && req.method === 'GET') {
    sendJson(res, 200, { ok: true, requiresToken: true });
    return;
  }

  if (!isAuthorized(req)) {
    sendJson(res, 401, { error: 'Invalid or missing pairing token.' });
    return;
  }

  if (url.pathname === '/api/status' && req.method === 'GET') {
    sendJson(res, 200, {
      ...activeState,
      platform: process.platform,
    });
    return;
  }

  if (url.pathname === '/api/stop' && req.method === 'POST') {
    if (activeProc && activeState.running) {
      try {
        if (process.platform === 'win32') {
          spawn('taskkill', ['/pid', String(activeProc.pid), '/f', '/t']);
        } else {
          activeProc.kill('SIGTERM');
        }
        appendOutput('\n[stopped by user]\n');
      } catch (err) {
        appendOutput(`\n[stop error: ${err.message}]\n`);
      }
    }
    sendJson(res, 200, { stopped: true });
    return;
  }

  if (url.pathname === '/api/run' && req.method === 'POST') {
    if (activeState.running) {
      sendJson(res, 409, { error: 'A command is already running. Stop it first.' });
      return;
    }

    let body;
    try {
      body = await readJson(req);
    } catch (err) {
      sendJson(res, 400, { error: err.message });
      return;
    }

    const command = String(body.command || '').trim();
    const rawCwd = String(body.cwd || '').trim();
    if (!command) {
      sendJson(res, 400, { error: 'Command is required.' });
      return;
    }
    if (!rawCwd) {
      sendJson(res, 400, { error: 'Project directory path is required.' });
      return;
    }
    const resolvedCwd = path.resolve(rawCwd);
    if (!fs.existsSync(resolvedCwd) || !fs.statSync(resolvedCwd).isDirectory()) {
      sendJson(res, 400, { error: `Directory not found: ${resolvedCwd}` });
      return;
    }

    activeState = {
      running: true,
      command,
      cwd: resolvedCwd,
      exitCode: null,
      startedAt: new Date().toISOString(),
      output: `$ ${command}\n[cwd: ${resolvedCwd}]\n\n`,
    };

    try {
      const child = spawn(command, {
        cwd: resolvedCwd,
        shell: true,
        env: process.env,
      });
      activeProc = child;

      child.stdout.on('data', appendOutput);
      child.stderr.on('data', appendOutput);
      child.on('error', (err) => {
        appendOutput(`\n[process error: ${err.message}]\n`);
        activeState.running = false;
        activeState.exitCode = -1;
        activeProc = null;
      });
      child.on('close', (code) => {
        appendOutput(`\n[exited with code ${code ?? 0}]\n`);
        activeState.running = false;
        activeState.exitCode = code ?? 0;
        activeProc = null;
      });

      sendJson(res, 200, { started: true, pid: child.pid });
    } catch (err) {
      activeState.running = false;
      activeState.exitCode = -1;
      activeProc = null;
      sendJson(res, 500, { error: err.message });
    }
    return;
  }

  sendJson(res, 404, { error: 'Not found.' });
});

server.listen(PORT, HOST, () => {
  console.log('');
  console.log('RepoSathi Local Runner listening strictly on http://' + HOST + ':' + PORT);
  console.log('Pairing token (paste into RepoSathi -> Run locally):');
  console.log('');
  console.log('  ' + TOKEN);
  console.log('');
  console.log('Allowed origins:', Array.from(ALLOWED_ORIGINS).join(', '));
  console.log('Press Ctrl+C to stop.');
  console.log('');
});
