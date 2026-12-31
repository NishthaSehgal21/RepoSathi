import { withSupabase } from 'npm:@supabase/server@1';

// Explicit allowlist prevents SSRF while unblocking browser CORS for AI providers
// such as NVIDIA NIM (integrate.api.nvidia.com) that omit Access-Control-Allow-Origin.
const ALLOWED_HOSTS = new Set([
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

interface ProxyRequestBody {
  endpoint?: string;
  apiKey?: string;
  model?: string;
  messages?: Array<{ role?: string; content?: string }>;
  temperature?: number;
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed.' }, { status: 405 });
    }

    const userId = ctx.userClaims?.id ?? ctx.jwtClaims?.sub;
    if (!userId) {
      return Response.json({ error: 'Authentication required.' }, { status: 401 });
    }

    let body: ProxyRequestBody;
    try {
      body = (await req.json()) as ProxyRequestBody;
    } catch {
      return Response.json({ error: 'Invalid JSON payload.' }, { status: 400 });
    }

    const rawEndpoint = String(body.endpoint ?? '').trim();
    const apiKey = String(body.apiKey ?? '').trim();
    const model = String(body.model ?? '').trim();
    const messages = Array.isArray(body.messages) ? body.messages : [];

    if (!rawEndpoint) {
      return Response.json({ error: 'endpoint is required.' }, { status: 400 });
    }
    if (!apiKey || apiKey.length > 4096) {
      return Response.json({ error: 'A valid API key is required.' }, { status: 400 });
    }
    if (!model || model.length > 200) {
      return Response.json({ error: 'model is required.' }, { status: 400 });
    }
    if (messages.length === 0 || messages.length > 120) {
      return Response.json({ error: 'messages must contain 1 to 120 items.' }, { status: 400 });
    }

    let parsed: URL;
    try {
      parsed = new URL(rawEndpoint);
    } catch {
      return Response.json({ error: 'Invalid endpoint URL.' }, { status: 400 });
    }

    if (
      parsed.protocol !== 'https:' ||
      parsed.username ||
      parsed.password ||
      parsed.search ||
      !ALLOWED_HOSTS.has(parsed.hostname) ||
      !parsed.pathname.endsWith('/chat/completions') ||
      parsed.pathname.includes('..')
    ) {
      return Response.json(
        { error: `Proxy does not allow target "${parsed.hostname}${parsed.pathname}".` },
        { status: 403 }
      );
    }

    const payload: Record<string, unknown> = {
      model,
      messages: messages.map((m) => ({
        role: m.role === 'system' || m.role === 'assistant' ? m.role : 'user',
        content: String(m.content ?? ''),
      })),
    };
    if (typeof body.temperature === 'number' && Number.isFinite(body.temperature)) {
      payload.temperature = Math.min(2, Math.max(0, body.temperature));
    }

    let upstream: Response;
    try {
      upstream = await fetch(parsed.toString(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(55_000),
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upstream request failed.';
      return Response.json({ error: `Upstream connection failed: ${msg}` }, { status: 502 });
    }

    const contentType = upstream.headers.get('content-type') || 'application/json';
    const text = await upstream.text();
    if (!upstream.ok && !text.trim()) {
      return Response.json(
        { error: `${parsed.hostname} returned HTTP ${upstream.status}.` },
        { status: upstream.status }
      );
    }

    return new Response(text, {
      status: upstream.status,
      headers: {
        'Content-Type': contentType.includes('json') ? 'application/json' : 'text/plain; charset=utf-8',
      },
    });
  }),
};
