import { useEffect, useState } from 'react';
import { Check, RefreshCw, Save, Zap } from 'lucide-react';
import {
  listOllamaModels,
  loadAISettings,
  saveAISettings,
  sendBuilderChat,
  type LocalAISettings,
} from '../services/aiProviders';
import type { AIModeId } from '../types/domain';
import { OllamaMark } from '../components/ui/BrandIcons';

interface AIModelsPageProps {
  aiMode: AIModeId;
  onChangeAIMode: (mode: AIModeId) => void;
  ollamaOnline: boolean | null;
  onOllamaStatus: (online: boolean) => void;
}

const OPENAI_PRESETS = [
  { label: 'DeepSeek API', url: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { label: 'OpenAI', url: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { label: 'OpenRouter', url: 'https://openrouter.ai/api/v1', model: 'deepseek/deepseek-r1' },
  { label: 'Groq', url: 'https://api.groq.com/openai/v1', model: 'llama-3.3-70b-versatile' },
  { label: 'LM Studio', url: 'http://127.0.0.1:1234/v1', model: 'local-model' },
];

export function AIModelsPage({
  ollamaOnline,
  onOllamaStatus,
}: AIModelsPageProps) {
  const [settings, setSettings] = useState<LocalAISettings>(() => loadAISettings());
  const [checking, setChecking] = useState(false);
  const [testing, setTesting] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const persist = (next: LocalAISettings) => {
    setSettings(next);
    saveAISettings(next);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 1800);
  };

  const checkLocalOllama = async () => {
    setChecking(true);
    setMessage(null);
    try {
      const names = await listOllamaModels(settings.ollamaBaseUrl);
      setModels(names);
      onOllamaStatus(true);
      if (names.length > 0 && !names.includes(settings.ollamaModel)) {
        const next = { ...settings, ollamaModel: names[0] };
        setSettings(next);
        saveAISettings(next);
      }
      setMessage(
        names.length > 0
          ? `Connected! ${names.length} free local model(s) ready — zero API key required.`
          : 'Ollama is running. Pull a model like deepseek-r1:7b or qwen2.5-coder:7b to start.'
      );
    } catch {
      onOllamaStatus(false);
      setModels([]);
      setMessage('Local Ollama is not running yet on 127.0.0.1:11434.');
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    void checkLocalOllama();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const testLocalChat = async () => {
    setTesting(true);
    setTestResult(null);
    saveAISettings(settings);
    try {
      const res = await sendBuilderChat({
        providerId: 'local_ollama',
        settings,
        projectLabel: 'Local Test',
        messages: [{ role: 'user', content: 'Reply with: OK' }],
      });
      onOllamaStatus(true);
      setTestResult({
        ok: true,
        text: `Local model ${res.modelName} responded: "${res.content.slice(0, 140)}"`,
      });
    } catch (err) {
      setTestResult({
        ok: false,
        text: err instanceof Error ? err.message : 'Local chat test failed.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="rs-dot-grid min-h-full px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-mono-code text-[11.5px] font-semibold tracking-[0.06em]" style={{ color: 'var(--rs-blue)' }}>
              $ FREE LOCAL AI
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-slate-900">
              AI Models
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Free offline models run directly on your laptop via Ollama — no API key, no usage fees, and proxied locally so CORS never blocks it.
            </p>
          </div>
          <button
            type="button"
            onClick={() => persist(settings)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white cursor-pointer"
            style={{ backgroundColor: 'var(--rs-blue)' }}
          >
            {savedNotice ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            {savedNotice ? 'Saved' : 'Save settings'}
          </button>
        </header>

        {/* Primary Free Offline Local Ollama */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <OllamaMark className="h-5 w-5 text-slate-900" />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-900">Ollama (Free · Local)</h2>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                    style={
                      ollamaOnline === true
                        ? { backgroundColor: '#dcfce7', color: '#166534' }
                        : ollamaOnline === false
                          ? { backgroundColor: '#fef3c7', color: '#92400e' }
                          : { backgroundColor: '#edf0f5', color: '#475569' }
                    }
                  >
                    {ollamaOnline === true
                      ? 'Online · No API key'
                      : ollamaOnline === false
                        ? 'Offline'
                        : 'Checking...'}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Runs directly on your machine at <span className="font-mono-code">127.0.0.1:11434</span>. Completely free, works offline.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={checking}
                onClick={() => void checkLocalOllama()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
                Refresh models
              </button>
              <button
                type="button"
                disabled={testing || ollamaOnline === false}
                onClick={() => void testLocalChat()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white disabled:opacity-45 cursor-pointer"
                style={{ backgroundColor: 'var(--rs-blue)' }}
              >
                <Zap className={`h-3.5 w-3.5 ${testing ? 'animate-pulse' : ''}`} />
                {testing ? 'Testing...' : 'Test chat'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div>
              <label className="mb-1 block font-medium text-slate-700">Base URL</label>
              <input
                value={settings.ollamaBaseUrl}
                onChange={(e) => setSettings({ ...settings, ollamaBaseUrl: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono-code text-xs focus:border-[#2557e5] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">Active local model</label>
              <input
                value={settings.ollamaModel}
                onChange={(e) => setSettings({ ...settings, ollamaModel: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono-code text-xs focus:border-[#2557e5] focus:outline-none"
              />
            </div>
          </div>

          {message && (
            <div
              className="rounded-lg border px-3 py-2 text-xs"
              style={
                ollamaOnline
                  ? { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' }
                  : { backgroundColor: '#fffbeb', borderColor: '#fde68a', color: '#92400e' }
              }
            >
              {message}
            </div>
          )}

          {testResult && (
            <div
              className="rounded-lg border px-3 py-2 text-xs"
              style={
                testResult.ok
                  ? { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' }
                  : { backgroundColor: '#fef2f2', borderColor: '#fecaca', color: '#b91c1c' }
              }
            >
              {testResult.text}
            </div>
          )}

          {models.length > 0 && (
            <div>
              <div className="mb-1.5 text-[11px] font-semibold text-slate-600">Installed models</div>
              <div className="flex flex-wrap gap-1.5">
                {models.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => persist({ ...settings, ollamaModel: m })}
                    className="rounded-md border px-2.5 py-1 font-mono-code text-[11px] cursor-pointer"
                    style={
                      settings.ollamaModel === m
                        ? { backgroundColor: 'var(--rs-blue-soft)', borderColor: '#9dbaf8', color: 'var(--rs-blue-ink)' }
                        : { backgroundColor: '#f8fafc', borderColor: '#e2e8f2', color: '#334155' }
                    }
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11.5px] text-slate-600">
            Pull free local models in terminal (zero API key required):
            <pre className="mt-1.5 rounded bg-slate-900 px-2.5 py-1.5 font-mono-code text-[11px] text-slate-100">
              ollama pull deepseek-r1:7b{'\n'}ollama pull qwen2.5-coder:7b
            </pre>
          </div>
        </section>

        {/* Optional external APIs */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">OpenAI-compatible API (optional)</h2>
            <p className="text-xs text-slate-500">
              Optional external providers or local LM Studio. Not needed when using Ollama above.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {OPENAI_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() =>
                  setSettings({
                    ...settings,
                    openaiBaseUrl: p.url,
                    openaiModel: p.model,
                  })
                }
                className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div>
              <label className="mb-1 block font-medium text-slate-700">Base URL</label>
              <input
                value={settings.openaiBaseUrl}
                onChange={(e) => setSettings({ ...settings, openaiBaseUrl: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono-code text-xs focus:border-[#2557e5] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">Model</label>
              <input
                value={settings.openaiModel}
                onChange={(e) => setSettings({ ...settings, openaiModel: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono-code text-xs focus:border-[#2557e5] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">API key (optional)</label>
              <input
                type="password"
                value={settings.openaiApiKey}
                onChange={(e) => setSettings({ ...settings, openaiApiKey: e.target.value })}
                placeholder="Optional"
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono-code text-xs focus:border-[#2557e5] focus:outline-none"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Google Gemini API (optional)</h2>
            <p className="text-xs text-slate-500">
              Optional Gemini REST API using your own key (saved only in browser localStorage).
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
            <div>
              <label className="mb-1 block font-medium text-slate-700">Model</label>
              <input
                value={settings.geminiModel}
                onChange={(e) => setSettings({ ...settings, geminiModel: e.target.value })}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono-code text-xs focus:border-[#2557e5] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block font-medium text-slate-700">API key (optional)</label>
              <input
                type="password"
                value={settings.geminiApiKey}
                onChange={(e) => setSettings({ ...settings, geminiApiKey: e.target.value })}
                placeholder="Optional"
                className="h-9 w-full rounded-lg border border-slate-200 px-3 font-mono-code text-xs focus:border-[#2557e5] focus:outline-none"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
