import { useState } from 'react';
import { Check, RefreshCw } from 'lucide-react';
import { AI_MODES } from '../data/demoWorkspaceData';
import type { AIModeId } from '../types/domain';
import { DeepSeekMark, OllamaMark } from '../components/ui/BrandIcons';

interface AIModelsPageProps {
  aiMode: AIModeId;
  onChangeAIMode: (mode: AIModeId) => void;
  ollamaOnline: boolean | null;
  onOllamaStatus: (online: boolean) => void;
}

export function AIModelsPage({
  aiMode,
  onChangeAIMode,
  ollamaOnline,
  onOllamaStatus,
}: AIModelsPageProps) {
  const [checking, setChecking] = useState(false);
  const [models, setModels] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const checkLocalOllama = async () => {
    setChecking(true);
    setMessage(null);
    try {
      const res = await fetch('http://127.0.0.1:11434/api/tags');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = (await res.json()) as { models?: Array<{ name: string }> };
      const names = (json.models ?? []).map((m) => m.name);
      setModels(names);
      onOllamaStatus(true);
      setMessage(
        names.length > 0
          ? `Ollama is running with ${names.length} model(s).`
          : 'Ollama is running. Pull deepseek-r1:7b to begin.'
      );
    } catch {
      onOllamaStatus(false);
      setModels([]);
      setMessage('Could not reach http://127.0.0.1:11434. Install/start Ollama locally (or check CORS).');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="rs-dot-grid min-h-full px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <div className="font-mono-code text-[11.5px] font-semibold tracking-[0.06em]" style={{ color: 'var(--rs-blue)' }}>
            $ AI RUNTIME
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-slate-900">
            AI Models
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose how RepoSathi plans and explains work — local DeepSeek, manual copy-paste, static recipes, or BYOK API.
          </p>
        </header>

        {/* Active mode picker */}
        <section className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {AI_MODES.map((m) => {
            const active = m.id === aiMode;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeAIMode(m.id)}
                className="flex w-full items-center justify-between gap-4 p-4 text-left hover:bg-slate-50 cursor-pointer"
                style={{ backgroundColor: active ? '#f5f8ff' : undefined }}
              >
                <div className="flex items-start gap-3">
                  <DeepSeekMark className="mt-0.5 h-5 w-5 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{m.label}</div>
                    <p className="mt-0.5 text-xs text-slate-500">{m.note}</p>
                  </div>
                </div>
                {active && (
                  <span
                    className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                    style={{ backgroundColor: 'var(--rs-blue-soft)', color: 'var(--rs-blue-ink)' }}
                  >
                    <Check className="h-3 w-3" /> Active
                  </span>
                )}
              </button>
            );
          })}
        </section>

        {/* Ollama Local Setup */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <OllamaMark className="h-5 w-5 text-slate-900" />
              <div>
                <h2 className="text-sm font-bold text-slate-900">DeepSeek · Local (Ollama)</h2>
                <p className="text-xs text-slate-500">
                  Target model: <span className="font-mono-code">deepseek-r1:7b</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={checking}
              onClick={() => void checkLocalOllama()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--rs-blue)' }}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${checking ? 'animate-spin' : ''}`} />
              Check Ollama
            </button>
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

          {models.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {models.map((m) => (
                <span key={m} className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono-code text-[11px] text-slate-700">
                  {m}
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 font-mono-code text-[11px]">
            {[
              { ep: 'GET /api/tags', desc: 'List local models' },
              { ep: 'POST /api/pull', desc: 'Download model with consent' },
              { ep: 'POST /api/chat', desc: 'Run local inference' },
            ].map((item) => (
              <div key={item.ep} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="font-semibold text-slate-900">{item.ep}</div>
                <div className="mt-0.5 font-sans text-[11px] text-slate-500">{item.desc}</div>
              </div>
            ))}
          </div>

          <pre className="rounded-lg border border-slate-200 bg-slate-900 p-3 font-mono-code text-[11px] text-slate-100">
            ollama pull deepseek-r1:7b
          </pre>
        </section>
      </div>
    </div>
  );
}
