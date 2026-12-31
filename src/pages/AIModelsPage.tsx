import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Cloud,
  Eye,
  EyeOff,
  Info,
  Layers,
  Link2,
  Loader2,
  Monitor,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  listOllamaModels,
  loadAISettings,
  loadConfiguredModels,
  saveConfiguredModels,
  sendBuilderChat,
  type BuilderProviderId,
  type ConfiguredAIModel,
  type LocalAISettings,
} from '../services/aiProviders';
import type { AIModeId } from '../types/domain';
import { DeepSeekMark, HeroCircuitArt, OllamaMark } from '../components/ui/BrandIcons';

interface AIModelsPageProps {
  aiMode: AIModeId;
  onChangeAIMode: (mode: AIModeId) => void;
  ollamaOnline: boolean | null;
  onOllamaStatus: (online: boolean) => void;
}

type CategoryTab = 'all' | 'local' | 'api';

const PROVIDER_META: Record<
  BuilderProviderId,
  { label: string; shortLabel: string; category: 'local' | 'api'; defaultEndpoint: string; defaultModel: string }
> = {
  local_ollama: {
    label: 'Ollama (Local)',
    shortLabel: 'Ollama · Local',
    category: 'local',
    defaultEndpoint: 'http://127.0.0.1:11434',
    defaultModel: '',
  },
  openai_compat: {
    label: 'OpenAI-compatible API',
    shortLabel: 'API provider',
    category: 'api',
    defaultEndpoint: 'https://api.openai.com/v1',
    defaultModel: '',
  },
  gemini: {
    label: 'Google Gemini API',
    shortLabel: 'Gemini API',
    category: 'api',
    defaultEndpoint: 'https://generativelanguage.googleapis.com',
    defaultModel: 'gemini-2.5-flash',
  },
  manual_chatbot: {
    label: 'Manual copy / paste',
    shortLabel: 'Manual',
    category: 'local',
    defaultEndpoint: '',
    defaultModel: 'manual',
  },
};

const API_PRESETS: Array<{
  label: string;
  providerId: BuilderProviderId;
  url: string;
  model: string;
  keyPlaceholder: string;
  keyHint: string;
}> = [
  {
    label: 'OpenAI',
    providerId: 'openai_compat',
    url: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    keyPlaceholder: 'sk-proj-...',
    keyHint: 'Get key from platform.openai.com/api-keys',
  },
  {
    label: 'NVIDIA',
    providerId: 'openai_compat',
    url: 'https://integrate.api.nvidia.com/v1',
    model: 'nvidia/nemotron-3.5-lightning-30b-a3b',
    keyPlaceholder: 'nvapi-...',
    keyHint: 'Get free key from build.nvidia.com (routed via RepoSathi proxy)',
  },
  {
    label: 'Gemini',
    providerId: 'gemini',
    url: 'https://generativelanguage.googleapis.com',
    model: 'gemini-2.5-flash',
    keyPlaceholder: 'AIza...',
    keyHint: 'Get free key from aistudio.google.com/apikey',
  },
  {
    label: 'DeepSeek',
    providerId: 'openai_compat',
    url: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    keyPlaceholder: 'sk-...',
    keyHint: 'Get key from platform.deepseek.com/api_keys',
  },
  {
    label: 'OpenRouter',
    providerId: 'openai_compat',
    url: 'https://openrouter.ai/api/v1',
    model: 'deepseek/deepseek-r1',
    keyPlaceholder: 'sk-or-...',
    keyHint: 'Get key from openrouter.ai/keys',
  },
  {
    label: 'Groq',
    providerId: 'openai_compat',
    url: 'https://api.groq.com/openai/v1',
    model: 'llama-3.3-70b-versatile',
    keyPlaceholder: 'gsk_...',
    keyHint: 'Get free key from console.groq.com/keys',
  },
  {
    label: 'Other API',
    providerId: 'openai_compat',
    url: '',
    model: '',
    keyPlaceholder: 'Paste your API key',
    keyHint: 'Any OpenAI-compatible provider URL + key',
  },
];

function makeId(): string {
  return `mdl_${Math.random().toString(36).slice(2, 10)}`;
}

function prettifyModelName(modelId: string): string {
  return modelId
    .replace(/[:_-]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function ModelIcon({ model }: { model: { providerId: BuilderProviderId; modelId: string; displayName: string } }) {
  const hint = `${model.modelId} ${model.displayName}`.toLowerCase();
  if (hint.includes('deepseek')) {
    return <DeepSeekMark className="h-6 w-6 shrink-0" />;
  }
  if (model.providerId === 'local_ollama') {
    return <OllamaMark className="h-6 w-6 shrink-0 text-slate-900" />;
  }
  if (model.providerId === 'manual_chatbot') {
    return <Monitor className="h-5 w-5 shrink-0 text-slate-700" />;
  }
  return <Cloud className="h-5 w-5 shrink-0 text-slate-700" />;
}

function emptyDraft(providerId: BuilderProviderId = 'local_ollama'): ConfiguredAIModel {
  const meta = PROVIDER_META[providerId];
  return {
    id: makeId(),
    displayName: '',
    providerId,
    modelId: meta.defaultModel,
    endpoint: meta.defaultEndpoint,
    apiKey: '',
    temperature: 0.2,
    isDefault: false,
    lastStatus: providerId === 'local_ollama' ? 'unchecked' : providerId === 'manual_chatbot' ? 'ready' : 'not_configured',
  };
}

export function AIModelsPage({
  ollamaOnline,
  onOllamaStatus,
}: AIModelsPageProps) {
  const [models, setModels] = useState<ConfiguredAIModel[]>(() => loadConfiguredModels());
  const [tab, setTab] = useState<CategoryTab>('all');
  const [query, setQuery] = useState('');

  // Right-side editor state (null = closed / placeholder)
  const [editingId, setEditingId] = useState<string | null>(() => {
    const initial = loadConfiguredModels();
    return initial[0]?.id ?? null;
  });
  const [isAdding, setIsAdding] = useState(false);
  const [draft, setDraft] = useState<ConfiguredAIModel | null>(() => {
    const initial = loadConfiguredModels();
    return initial[0] ? { ...initial[0] } : null;
  });

  const [detectedLocal, setDetectedLocal] = useState<string[]>([]);
  const [detecting, setDetecting] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [showAdvancedUrl, setShowAdvancedUrl] = useState(false);
  const autoDetectedOnce = useRef(false);

  const commitModels = useCallback((next: ConfiguredAIModel[]) => {
    setModels(next);
    saveConfiguredModels(next);
  }, []);

  // Real local Ollama discovery — only ever populates models actually installed on the user's machine.
  const detectOllama = useCallback(
    async (importIntoEmpty: boolean) => {
      setDetecting(true);
      try {
        const baseUrl = loadAISettings().ollamaBaseUrl || 'http://127.0.0.1:11434';
        const installed = await listOllamaModels(baseUrl);
        setDetectedLocal(installed);
        onOllamaStatus(true);

        if (installed.length > 0 && importIntoEmpty) {
          const current = loadConfiguredModels();
          if (current.length === 0) {
            const realEntries: ConfiguredAIModel[] = installed.map((name, idx) => ({
              id: makeId(),
              displayName: prettifyModelName(name),
              providerId: 'local_ollama',
              modelId: name,
              endpoint: baseUrl,
              apiKey: '',
              temperature: 0.2,
              isDefault: idx === 0,
              lastStatus: 'ready',
              lastCheckedAt: new Date().toISOString(),
            }));
            commitModels(realEntries);
            setEditingId(realEntries[0].id);
            setDraft({ ...realEntries[0] });
            setIsAdding(false);
          } else {
            // Update status honestly for matching local Ollama models.
            const updated = current.map((m) =>
              m.providerId === 'local_ollama'
                ? {
                    ...m,
                    lastStatus: installed.includes(m.modelId) ? ('ready' as const) : ('offline' as const),
                    lastCheckedAt: new Date().toISOString(),
                  }
                : m
            );
            commitModels(updated);
          }
        }
      } catch {
        onOllamaStatus(false);
        setDetectedLocal([]);
      } finally {
        setDetecting(false);
      }
    },
    [commitModels, onOllamaStatus]
  );

  // Auto-probe real Ollama once on visit so genuine installed models appear without fake data.
  useEffect(() => {
    if (autoDetectedOnce.current) return;
    autoDetectedOnce.current = true;
    void detectOllama(true);
  }, [detectOllama]);

  const startAdd = (mode: 'local' | 'api' = 'local') => {
    setIsAdding(true);
    setEditingId(null);
    setFormError(null);
    setTestResult(null);
    setShowKey(false);
    setShowAdvancedUrl(false);
    const next =
      mode === 'api'
        ? {
            ...emptyDraft('openai_compat'),
            displayName: 'OpenAI',
            endpoint: 'https://api.openai.com/v1',
            modelId: 'gpt-4o-mini',
          }
        : emptyDraft('local_ollama');
    if (models.length === 0) next.isDefault = true;
    setDraft(next);
  };

  const startEdit = (m: ConfiguredAIModel) => {
    setIsAdding(false);
    setEditingId(m.id);
    setFormError(null);
    setTestResult(null);
    setShowKey(false);
    setShowAdvancedUrl(false);
    setDraft({ ...m });
  };

  const cancelEdit = () => {
    setIsAdding(false);
    setFormError(null);
    setTestResult(null);
    if (editingId) {
      const orig = models.find((m) => m.id === editingId);
      setDraft(orig ? { ...orig } : null);
    } else {
      setDraft(null);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setFormError(null);

    const displayName = draft.displayName.trim();
    const modelId = draft.modelId.trim() || (draft.providerId === 'manual_chatbot' ? 'manual' : '');
    if (!displayName) {
      setFormError('Enter a display name.');
      return;
    }
    if (!modelId) {
      setFormError('Enter a model identifier.');
      return;
    }

    const status: ConfiguredAIModel['lastStatus'] =
      draft.providerId === 'manual_chatbot'
        ? 'ready'
        : draft.providerId === 'local_ollama'
          ? detectedLocal.includes(modelId)
            ? 'ready'
            : draft.lastStatus
          : draft.apiKey.trim()
            ? 'ready'
            : 'not_configured';

    const saved: ConfiguredAIModel = {
      ...draft,
      displayName,
      modelId,
      endpoint: draft.endpoint.trim(),
      apiKey: draft.apiKey.trim(),
      temperature: Math.min(2, Math.max(0, Number(draft.temperature) || 0)),
      lastStatus: status,
    };

    let next: ConfiguredAIModel[];
    if (isAdding || !models.some((m) => m.id === saved.id)) {
      next = [...models, saved];
    } else {
      next = models.map((m) => (m.id === saved.id ? saved : m));
    }

    if (saved.isDefault || next.length === 1) {
      next = next.map((m) => ({ ...m, isDefault: m.id === saved.id }));
    }

    commitModels(next);
    setIsAdding(false);
    setEditingId(saved.id);
    setDraft(next.find((m) => m.id === saved.id) ?? saved);
    setTestResult({ ok: true, text: isAdding ? 'Model added.' : 'Changes saved.' });
  };

  const handleRemove = (id: string) => {
    const remaining = models.filter((m) => m.id !== id);
    if (remaining.length > 0 && !remaining.some((m) => m.isDefault)) {
      remaining[0] = { ...remaining[0], isDefault: true };
    }
    commitModels(remaining);
    if (editingId === id) {
      const fallback = remaining[0] ?? null;
      setEditingId(fallback?.id ?? null);
      setDraft(fallback ? { ...fallback } : null);
      setIsAdding(false);
      setTestResult(null);
      setFormError(null);
    }
  };

  const handleTestConnection = async () => {
    if (!draft) return;
    setTesting(true);
    setTestResult(null);
    setFormError(null);

    const modelToTest = draft.modelId.trim();
    if (draft.providerId === 'manual_chatbot') {
      setTestResult({ ok: true, text: 'Manual mode requires no connection.' });
      setTesting(false);
      return;
    }
    if (!modelToTest) {
      setFormError('Enter a model identifier first.');
      setTesting(false);
      return;
    }

    const tempSettings: LocalAISettings = {
      ...loadAISettings(),
      ollamaBaseUrl: draft.providerId === 'local_ollama' ? draft.endpoint : loadAISettings().ollamaBaseUrl,
      ollamaModel: draft.providerId === 'local_ollama' ? modelToTest : loadAISettings().ollamaModel,
      openaiBaseUrl: draft.providerId === 'openai_compat' ? draft.endpoint : loadAISettings().openaiBaseUrl,
      openaiApiKey: draft.providerId === 'openai_compat' ? draft.apiKey : loadAISettings().openaiApiKey,
      openaiModel: draft.providerId === 'openai_compat' ? modelToTest : loadAISettings().openaiModel,
      geminiApiKey: draft.providerId === 'gemini' ? draft.apiKey : loadAISettings().geminiApiKey,
      geminiModel: draft.providerId === 'gemini' ? modelToTest : loadAISettings().geminiModel,
      temperature: draft.temperature,
    };

    try {
      await sendBuilderChat({
        providerId: draft.providerId,
        settings: tempSettings,
        projectLabel: 'Connection Test',
        messages: [{ role: 'user', content: 'Reply with OK' }],
        modelOverride: modelToTest,
      });
      if (draft.providerId === 'local_ollama') onOllamaStatus(true);
      setDraft({ ...draft, lastStatus: 'ready', lastCheckedAt: new Date().toISOString() });
      setTestResult({ ok: true, text: 'Connected' });
      if (!isAdding && models.some((m) => m.id === draft.id)) {
        commitModels(
          models.map((m) =>
            m.id === draft.id
              ? { ...m, lastStatus: 'ready', lastCheckedAt: new Date().toISOString() }
              : m
          )
        );
      }
    } catch (err) {
      if (draft.providerId === 'local_ollama') onOllamaStatus(false);
      const msg = err instanceof Error ? err.message : 'Connection failed.';
      setDraft({ ...draft, lastStatus: 'offline' });
      setTestResult({ ok: false, text: msg.slice(0, 120) });
      if (!isAdding && models.some((m) => m.id === draft.id)) {
        commitModels(
          models.map((m) => (m.id === draft.id ? { ...m, lastStatus: 'offline' } : m))
        );
      }
    } finally {
      setTesting(false);
    }
  };

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    return models.filter((m) => {
      const cat = PROVIDER_META[m.providerId].category;
      if (tab === 'local' && cat !== 'local') return false;
      if (tab === 'api' && cat !== 'api') return false;
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        m.modelId.toLowerCase().includes(q) ||
        PROVIDER_META[m.providerId].label.toLowerCase().includes(q)
      );
    });
  }, [models, tab, query]);

  const statusDisplay = (m: ConfiguredAIModel) => {
    if (m.lastStatus === 'ready') return { color: '#16a34a', label: 'Ready' };
    if (m.lastStatus === 'offline') return { color: '#d97706', label: 'Offline' };
    if (m.lastStatus === 'not_configured') return { color: '#94a3b8', label: 'Not configured' };
    return { color: '#94a3b8', label: 'Not checked' };
  };

  return (
    <div className="rs-dot-grid relative flex min-h-full flex-col overflow-x-hidden">
      <HeroCircuitArt />

      <div className="relative z-10 mx-auto flex w-full max-w-[1140px] flex-1 flex-col px-5 pt-9 pb-10 sm:px-8">
        {/* Reference header */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div
              className="font-mono-code text-[12px] font-semibold tracking-[0.06em]"
              style={{ color: 'var(--rs-blue)' }}
            >
              $ WORKSPACE READY
            </div>
            <h1
              className="mt-2 text-[34px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[40px]"
              style={{ color: 'var(--rs-text)' }}
            >
              AI Models
            </h1>
            <p className="mt-1.5 text-[15.5px] text-slate-500">
              Manage the models behind your workflows.
            </p>
          </div>

          <div className="flex items-center gap-2 pt-4">
            <button
              type="button"
              disabled={detecting}
              onClick={() => void detectOllama(true)}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${detecting ? 'animate-spin' : ''}`} />
              Detect local
            </button>
            <button
              type="button"
              onClick={() => startAdd(tab === 'api' ? 'api' : 'local')}
              className="rs-focus-ring inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[13.5px] font-semibold text-white transition-colors cursor-pointer"
              style={{ backgroundColor: 'var(--rs-blue)' }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--rs-blue-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--rs-blue)')}
            >
              <Plus className="h-4 w-4" strokeWidth={2.2} />
              Add model
            </button>
          </div>
        </header>

        {/* Main 2-column layout matching reference screenshot */}
        <div className="mt-7 grid flex-1 grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-0">
          {/* Left: Tabs + Search + Real model rows */}
          <div className="flex flex-col lg:border-r lg:border-slate-200 lg:pr-8">
            {/* Underline category tabs */}
            <div className="flex items-center gap-6 overflow-x-auto border-b border-slate-200">
              {[
                { id: 'all' as const, label: 'All models', icon: Layers },
                { id: 'local' as const, label: 'Local', icon: Monitor },
                { id: 'api' as const, label: 'API providers', icon: Cloud },
              ].map(({ id, label, icon: Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTab(id)}
                    className="relative -mb-px inline-flex shrink-0 items-center gap-2 border-b-2 pb-3 pt-1 text-[13.5px] transition-colors cursor-pointer"
                    style={{
                      borderBottomColor: active ? 'var(--rs-blue)' : 'transparent',
                      color: active ? 'var(--rs-blue-ink)' : '#334155',
                      fontWeight: active ? 600 : 500,
                    }}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.8} />
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Search bar */}
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search models..."
                className="h-10 w-full rounded-lg border border-slate-200/90 bg-white pr-3 pl-10 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:border-[#2557e5] focus:outline-none"
              />
            </div>

            {/* Model list (strictly real entries — never pre-seeded fake data) */}
            <div className="mt-4 flex-1 space-y-2.5">
              {filteredModels.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-10 text-center">
                  <p className="text-sm font-semibold text-slate-800">
                    {models.length === 0 ? 'No models configured yet' : 'No matching models'}
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                    {models.length === 0
                      ? ollamaOnline
                        ? 'Click Detect local to add your installed Ollama models, or click + Add model to add any local or API model.'
                        : 'Click + Add model to configure a local Ollama model or an API provider with your own key.'
                      : 'Try clearing your search or switching tabs.'}
                  </p>
                  {models.length === 0 && (
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => void detectOllama(true)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Detect local Ollama
                      </button>
                      <button
                        type="button"
                        onClick={() => startAdd('api')}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-white cursor-pointer"
                        style={{ backgroundColor: 'var(--rs-blue)' }}
                      >
                        <Plus className="h-3.5 w-3.5" /> Add API key
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                filteredModels.map((m) => {
                  const selected = !isAdding && editingId === m.id;
                  const meta = PROVIDER_META[m.providerId];
                  const st = statusDisplay(m);
                  return (
                    <div
                      key={m.id}
                      onClick={() => startEdit(m)}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3.5 transition-colors cursor-pointer"
                      style={{
                        backgroundColor: selected ? '#ebf1fd' : '#ffffff',
                        border: selected ? '1px solid #b8cef8' : '1px solid #e2e8f2',
                      }}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        <ModelIcon model={m} />
                        <div className="min-w-0">
                          <div className="truncate text-[14.5px] font-bold text-slate-900">
                            {m.displayName}
                          </div>
                          <span className="mt-0.5 inline-block max-w-full truncate rounded bg-[#e8edf5] px-1.5 py-0.5 font-mono-code text-[11px] text-slate-700">
                            {m.modelId}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-[12px]">
                        <span className="hidden h-5 w-px bg-slate-200 sm:block" />
                        <span className="inline-flex items-center gap-1.5 text-slate-700">
                          {meta.category === 'local' ? (
                            <OllamaMark className="h-4 w-4 text-slate-700" />
                          ) : (
                            <Cloud className="h-4 w-4 text-slate-500" />
                          )}
                          <span>{meta.shortLabel}</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: st.color }}
                          />
                          {st.label}
                        </span>
                        {m.isDefault && (
                          <span
                            className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                            style={{ backgroundColor: '#cfe0fd', color: '#1e4fd6' }}
                          >
                            Default
                          </span>
                        )}
                        <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => startEdit(m)}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemove(m.id)}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[11.5px] font-medium text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" /> Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <footer className="mt-8 flex items-center gap-2 border-t border-slate-200 pt-4 text-[12.5px] text-slate-500">
              <Info className="h-4 w-4 shrink-0 text-slate-400" />
              <span>Local models run on your device. API providers use your own key (saved only in this browser).</span>
            </footer>
          </div>

          {/* Right: Add / Edit Model Panel */}
          <aside className="lg:pl-7">
            {!draft ? (
              <div className="rounded-xl border border-slate-200 bg-white/80 p-6 text-center text-xs text-slate-500">
                <p className="font-semibold text-slate-800">No model selected</p>
                <p className="mt-1">Select a model on the left to edit it, or click <strong>+ Add model</strong>.</p>
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <h2 className="text-[18px] font-bold tracking-[-0.01em] text-slate-900">
                    {isAdding ? 'Add model' : 'Edit model'}
                  </h2>
                  <div className="mt-2.5 flex items-center gap-2.5">
                    <ModelIcon model={draft} />
                    <span className="truncate text-[14.5px] font-semibold text-slate-900">
                      {draft.displayName.trim() || 'New model'}
                    </span>
                  </div>
                </div>

                <div className="space-y-3.5 text-[12.5px]">
                  {/* Clear 2-button mode switch so API key fields are never hidden or confusing */}
                  <div>
                    <div className="mb-1.5 text-[11.5px] font-semibold text-slate-600">
                      1. Where does this AI run?
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1">
                      <button
                        type="button"
                        onClick={() => {
                          setTestResult(null);
                          setDraft({
                            ...draft,
                            providerId: 'local_ollama',
                            endpoint: 'http://127.0.0.1:11434',
                            modelId: detectedLocal[0] || '',
                            apiKey: '',
                          });
                        }}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md text-[12px] font-semibold transition-colors cursor-pointer"
                        style={{
                          backgroundColor:
                            draft.providerId === 'local_ollama' || draft.providerId === 'manual_chatbot'
                              ? '#ffffff'
                              : 'transparent',
                          color:
                            draft.providerId === 'local_ollama' || draft.providerId === 'manual_chatbot'
                              ? '#1e4fd6'
                              : '#475569',
                          boxShadow:
                            draft.providerId === 'local_ollama' || draft.providerId === 'manual_chatbot'
                              ? '0 1px 2px rgba(15,23,42,0.08)'
                              : 'none',
                        }}
                      >
                        <Monitor className="h-3.5 w-3.5" /> Local (no key)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setTestResult(null);
                          const isAlreadyApi =
                            draft.providerId === 'openai_compat' || draft.providerId === 'gemini';
                          setDraft({
                            ...draft,
                            providerId: isAlreadyApi ? draft.providerId : 'openai_compat',
                            endpoint: isAlreadyApi
                              ? draft.endpoint
                              : 'https://api.openai.com/v1',
                            modelId: isAlreadyApi ? draft.modelId : 'gpt-4o-mini',
                            displayName: draft.displayName || 'OpenAI',
                          });
                        }}
                        className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md text-[12px] font-semibold transition-colors cursor-pointer"
                        style={{
                          backgroundColor:
                            draft.providerId === 'openai_compat' || draft.providerId === 'gemini'
                              ? '#ffffff'
                              : 'transparent',
                          color:
                            draft.providerId === 'openai_compat' || draft.providerId === 'gemini'
                              ? '#1e4fd6'
                              : '#475569',
                          boxShadow:
                            draft.providerId === 'openai_compat' || draft.providerId === 'gemini'
                              ? '0 1px 2px rgba(15,23,42,0.08)'
                              : 'none',
                        }}
                      >
                        <Cloud className="h-3.5 w-3.5" /> Cloud API key
                      </button>
                    </div>
                  </div>

                  {/* Quick service buttons when Cloud API key mode is active */}
                  {(draft.providerId === 'openai_compat' || draft.providerId === 'gemini') && (
                    <div>
                      <div className="mb-1.5 text-[11.5px] font-semibold text-slate-600">
                        2. Pick your AI service
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {API_PRESETS.map((p) => {
                          const isSelected =
                            draft.providerId === p.providerId &&
                            (p.label === 'Other API'
                              ? !API_PRESETS.slice(0, -1).some(
                                  (x) => x.url === draft.endpoint && x.providerId === draft.providerId
                                )
                              : draft.endpoint === p.url);
                          return (
                            <button
                              key={p.label}
                              type="button"
                              onClick={() => {
                                setTestResult(null);
                                if (p.label === 'Other API') setShowAdvancedUrl(true);
                                setDraft({
                                  ...draft,
                                  providerId: p.providerId,
                                  displayName: p.label === 'Other API' ? draft.displayName : p.label,
                                  endpoint: p.url,
                                  modelId: p.model,
                                });
                              }}
                              className="rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-colors cursor-pointer"
                              style={{
                                backgroundColor: isSelected ? 'var(--rs-blue-soft)' : '#ffffff',
                                borderColor: isSelected ? '#93b4f7' : '#e2e8f2',
                                color: isSelected ? '#1e4fd6' : '#334155',
                              }}
                            >
                              {p.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Display name (friendly label) */}
                  <div>
                    <label htmlFor="mdl-name" className="mb-1 block text-[11.5px] font-semibold text-slate-700">
                      {draft.providerId === 'openai_compat' || draft.providerId === 'gemini'
                        ? '3. Name (shown in RepoSathi)'
                        : '2. Name (shown in RepoSathi)'}
                    </label>
                    <input
                      id="mdl-name"
                      required
                      value={draft.displayName}
                      onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                      placeholder={
                        draft.providerId === 'local_ollama'
                          ? 'e.g. Qwen2.5 Coder 7B'
                          : 'e.g. My Gemini / OpenAI'
                      }
                      className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 focus:border-[#2557e5] focus:outline-none"
                    />
                  </div>

                  {/* API key prominently placed right below Name for Cloud providers */}
                  {(draft.providerId === 'openai_compat' || draft.providerId === 'gemini') && (() => {
                    const matchedPreset = API_PRESETS.find(
                      (p) => p.url && p.url === draft.endpoint && p.providerId === draft.providerId
                    );
                    return (
                      <div className="rounded-lg border border-[#c7dafc] bg-[#f5f8ff] p-3 space-y-1.5">
                        <label
                          htmlFor="mdl-key"
                          className="block text-[11.5px] font-bold text-[#1e4fd6]"
                        >
                          4. Paste your API key here
                        </label>
                        <div className="relative">
                          <input
                            id="mdl-key"
                            type={showKey ? 'text' : 'password'}
                            value={draft.apiKey}
                            onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                            placeholder={matchedPreset?.keyPlaceholder ?? 'Paste your API key'}
                            className="h-9 w-full rounded-lg border border-[#b6cef8] bg-white pr-9 pl-3 font-mono-code text-[12px] text-slate-900 focus:border-[#2557e5] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowKey((v) => !v)}
                            aria-label={showKey ? 'Hide API key' : 'Show API key'}
                            className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                          >
                            {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {matchedPreset?.keyHint ?? 'Saved only in this browser — never sent to our server.'}
                        </p>
                      </div>
                    );
                  })()}

                  {/* Model ID */}
                  {draft.providerId !== 'manual_chatbot' && (
                    <div>
                      <label htmlFor="mdl-id" className="mb-1 block text-[11.5px] font-semibold text-slate-700">
                        {draft.providerId === 'local_ollama'
                          ? '3. Ollama model name'
                          : '5. Model ID (exact name)'}
                      </label>
                      <input
                        id="mdl-id"
                        required
                        value={draft.modelId}
                        onChange={(e) => setDraft({ ...draft, modelId: e.target.value })}
                        placeholder={
                          draft.providerId === 'local_ollama'
                            ? 'qwen2.5-coder:7b'
                            : draft.providerId === 'gemini'
                              ? 'gemini-2.5-flash'
                              : 'gpt-4o-mini'
                        }
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono-code text-[12px] text-slate-900 focus:border-[#2557e5] focus:outline-none"
                      />
                      {draft.providerId === 'openai_compat' &&
                        draft.endpoint.includes('integrate.api.nvidia.com') && (
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {[
                              'nvidia/nemotron-3.5-lightning-30b-a3b',
                              'nvidia/nemotron-3.5-super-vl-120b-a12b',
                              'poolside/laguna-xs-2.1',
                            ].map((name) => (
                              <button
                                key={name}
                                type="button"
                                onClick={() => setDraft({ ...draft, modelId: name })}
                                className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono-code text-[10.5px] text-slate-700 hover:bg-slate-100 cursor-pointer"
                              >
                                {name}
                              </button>
                            ))}
                          </div>
                        )}
                      {draft.providerId === 'local_ollama' && detectedLocal.length > 0 && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                          {detectedLocal.map((name) => (
                            <button
                              key={name}
                              type="button"
                              onClick={() =>
                                setDraft({
                                  ...draft,
                                  modelId: name,
                                  displayName: draft.displayName || prettifyModelName(name),
                                })
                              }
                              className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono-code text-[10.5px] text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              {name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Endpoint (shown plainly for Local Ollama; collapsible advanced toggle for Cloud APIs) */}
                  {draft.providerId === 'local_ollama' && (
                    <div>
                      <label htmlFor="mdl-endpoint" className="mb-1 block text-[11.5px] font-semibold text-slate-700">
                        Local endpoint
                      </label>
                      <input
                        id="mdl-endpoint"
                        value={draft.endpoint}
                        onChange={(e) => setDraft({ ...draft, endpoint: e.target.value })}
                        className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono-code text-[12px] text-slate-900 focus:border-[#2557e5] focus:outline-none"
                      />
                    </div>
                  )}

                  {draft.providerId === 'openai_compat' && (
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowAdvancedUrl((v) => !v)}
                        className="text-[11px] font-medium text-slate-500 hover:text-[#1e4fd6] cursor-pointer"
                      >
                        {showAdvancedUrl ? '▾ Hide API URL' : '▸ Change API URL (advanced)'}
                      </button>
                      {showAdvancedUrl && (
                        <input
                          id="mdl-endpoint"
                          value={draft.endpoint}
                          onChange={(e) => setDraft({ ...draft, endpoint: e.target.value })}
                          placeholder="https://api.openai.com/v1"
                          className="mt-1.5 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono-code text-[12px] text-slate-900 focus:border-[#2557e5] focus:outline-none"
                        />
                      )}
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={draft.isDefault}
                        onChange={(e) => setDraft({ ...draft, isDefault: e.target.checked })}
                        className="h-4 w-4 rounded border-slate-300 accent-[#2557e5]"
                      />
                      Use as default
                    </label>

                    <div className="flex items-center gap-2">
                      <label htmlFor="mdl-temp" className="text-[12px] font-medium text-slate-600">
                        Temperature
                      </label>
                      <input
                        id="mdl-temp"
                        type="number"
                        min={0}
                        max={2}
                        step={0.1}
                        value={draft.temperature}
                        onChange={(e) =>
                          setDraft({ ...draft, temperature: Number(e.target.value) })
                        }
                        className="h-8 w-[66px] rounded-lg border border-slate-200 bg-white px-2 text-center font-mono-code text-[12px] focus:border-[#2557e5] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Test connection */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={testing}
                    onClick={() => void handleTestConnection()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-white px-3.5 text-[12.5px] font-semibold hover:bg-blue-50/60 disabled:opacity-50 cursor-pointer"
                    style={{ borderColor: '#9dbaf8', color: 'var(--rs-blue-ink)' }}
                  >
                    {testing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Link2 className="h-3.5 w-3.5" />
                    )}
                    {testing ? 'Testing...' : 'Test connection'}
                  </button>
                  {testResult && (
                    <span
                      className={`inline-flex items-start gap-1.5 text-[12px] font-medium ${
                        testResult.ok ? '' : 'w-full'
                      }`}
                      style={{ color: testResult.ok ? '#15803d' : '#b91c1c' }}
                    >
                      <span
                        className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: testResult.ok ? '#16a34a' : '#dc2626' }}
                      />
                      <span className={testResult.ok ? 'max-w-[160px] truncate' : 'break-words'} title={testResult.text}>
                        {testResult.text}
                      </span>
                    </span>
                  )}
                </div>

                {formError && (
                  <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {formError}
                  </div>
                )}

                {/* Cancel / Save */}
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={cancelEdit}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="h-9 rounded-lg px-4 text-[13px] font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--rs-blue)' }}
                  >
                    {isAdding ? 'Add model' : 'Save changes'}
                  </button>
                </div>

                {/* Remove configuration footer */}
                {!isAdding && editingId && models.some((m) => m.id === editingId) && (
                  <div className="border-t border-slate-200 pt-4">
                    <button
                      type="button"
                      onClick={() => handleRemove(editingId)}
                      className="flex items-start gap-2.5 text-left hover:opacity-80 cursor-pointer"
                    >
                      <Trash2 className="mt-0.5 h-4 w-4 shrink-0 text-[#b91c1c]" />
                      <span>
                        <span className="block text-[13px] font-semibold text-[#b91c1c]">
                          Remove configuration
                        </span>
                        <span className="block text-[11.5px] text-slate-500">
                          {draft.providerId === 'local_ollama'
                            ? 'Keeps downloaded model files'
                            : 'Removes key & config from this browser'}
                        </span>
                      </span>
                    </button>
                  </div>
                )}
              </form>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
