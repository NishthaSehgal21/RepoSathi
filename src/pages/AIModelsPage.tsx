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
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  buildModelSettings,
  getKeyEndpointMismatchWarning,
  listOllamaModels,
  loadAISettings,
  loadConfiguredModels,
  saveAISettings,
  saveConfiguredModels,
  sendBuilderChat,
  type BuilderProviderId,
  type ConfiguredAIModel,
  type LocalAISettings,
} from '../services/aiProviders';
import type { AIModeId } from '../types/domain';
import { DeepSeekMark, HeroCircuitArt, OllamaMark } from '../components/ui/BrandIcons';
import { LocalAISetupModal } from '../components/ui/LocalAISetupModal';

interface AIModelsPageProps {
  aiMode: AIModeId;
  onChangeAIMode: (mode: AIModeId) => void;
  ollamaOnline: boolean | null;
  onOllamaStatus: (online: boolean) => void;
}

type CategoryTab = 'all' | 'local' | 'api';

const API_PRESETS: Array<{
  label: string;
  providerId: 'openai_compat' | 'gemini';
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
    model: 'gemini-4-hydrogen',
    keyPlaceholder: 'AQ.... or AIza...',
    keyHint: 'Get key from aistudio.google.com/apikey (do NOT paste Project name in Model ID)',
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

const GEMINI_SUGGESTED_MODELS = [
  'gemini-4-hydrogen',
  'gemini-2.5-flash',
];

const NVIDIA_VERIFIED_MODELS = [
  'nvidia/nemotron-3.5-lightning-30b-a3b',
  'nvidia/nemotron-3.5-super-vl-120b-a12b',
  'poolside/laguna-xs-2.1',
];

function toAIModeId(providerId: BuilderProviderId): AIModeId {
  if (providerId === 'local_ollama') return 'local_ollama';
  if (providerId === 'manual_chatbot') return 'manual_chatbot';
  return 'supported_api';
}

function makeId(): string {
  return `mdl_${Math.random().toString(36).slice(2, 10)}`;
}

function emptyApiDraft(): ConfiguredAIModel {
  return {
    id: makeId(),
    displayName: 'OpenAI',
    providerId: 'openai_compat',
    modelId: 'gpt-4o-mini',
    endpoint: 'https://api.openai.com/v1',
    apiKey: '',
    temperature: 0.2,
    isDefault: false,
    enabled: true,
    lastStatus: 'not_configured',
  };
}

function ModelIcon({
  providerId,
  hintText,
}: {
  providerId: BuilderProviderId;
  hintText: string;
}) {
  const hint = hintText.toLowerCase();
  if (hint.includes('deepseek')) {
    return <DeepSeekMark className="h-6 w-6 shrink-0" />;
  }
  if (providerId === 'local_ollama') {
    return <OllamaMark className="h-6 w-6 shrink-0 text-slate-900" />;
  }
  return <Cloud className="h-5 w-5 shrink-0 text-slate-700" />;
}

function ToggleSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (next: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold transition-colors cursor-pointer"
      style={{ color: checked ? 'var(--rs-blue-ink)' : 'var(--rs-text-muted)' }}
    >
      <span
        className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors"
        style={{ backgroundColor: checked ? 'var(--rs-blue)' : 'var(--rs-border-strong)' }}
      >
        <span
          className="inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform"
          style={{ transform: checked ? 'translateX(19px)' : 'translateX(3px)' }}
        />
      </span>
      <span className="w-6 text-left">{checked ? 'On' : 'Off'}</span>
    </button>
  );
}

// One-time cleanup: move any legacy local_ollama registry entries into LocalAISettings
// so Local Ollama always appears exactly once as the pinned, non-deletable row.
function loadInitialModelsState(): { removable: ConfiguredAIModel[]; settings: LocalAISettings } {
  const raw = loadConfiguredModels();
  const legacyOllama = raw.find((m) => m.providerId === 'local_ollama');
  const removable = raw.filter((m) => m.providerId !== 'local_ollama');
  let settings = loadAISettings();
  if (legacyOllama) {
    settings = {
      ...settings,
      ollamaBaseUrl: legacyOllama.endpoint || settings.ollamaBaseUrl,
      ollamaModel: legacyOllama.modelId || settings.ollamaModel,
      ollamaEnabled: legacyOllama.enabled ?? settings.ollamaEnabled ?? true,
    };
    saveAISettings(settings);
    saveConfiguredModels(removable);
  }
  return { removable, settings };
}

export function AIModelsPage({
  aiMode,
  onChangeAIMode,
  ollamaOnline,
  onOllamaStatus,
}: AIModelsPageProps) {
  const initialState = useMemo(() => loadInitialModelsState(), []);
  const [models, setModels] = useState<ConfiguredAIModel[]>(() => initialState.removable);
  const [ollamaEnabled, setOllamaEnabled] = useState<boolean>(
    () => initialState.settings.ollamaEnabled ?? true
  );
  const [ollamaModel, setOllamaModel] = useState<string>(
    () => initialState.settings.ollamaModel || ''
  );
  const [ollamaEndpoint] = useState<string>(
    () => initialState.settings.ollamaBaseUrl || 'http://127.0.0.1:11434'
  );
  const [detectedLocal, setDetectedLocal] = useState<string[]>([]);
  const [detecting, setDetecting] = useState(false);

  const [tab, setTab] = useState<CategoryTab>('all');
  const [query, setQuery] = useState('');

  // Right panel is strictly for adding new Cloud API models (no Edit mode).
  const [draft, setDraft] = useState<ConfiguredAIModel>(() => emptyApiDraft());
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [verifiedSig, setVerifiedSig] = useState<string>('');
  const [testingRowId, setTestingRowId] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [showKey, setShowKey] = useState(false);
  const [showAdvancedUrl, setShowAdvancedUrl] = useState(false);
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const autoDetectedOnce = useRef(false);

  const commitModels = useCallback((next: ConfiguredAIModel[]) => {
    setModels(next);
    saveConfiguredModels(next);
  }, []);

  const persistOllama = useCallback(
    (patch: Partial<Pick<LocalAISettings, 'ollamaEnabled' | 'ollamaModel' | 'ollamaBaseUrl'>>) => {
      const current = loadAISettings();
      saveAISettings({ ...current, ...patch });
    },
    []
  );

  // Real local Ollama discovery — only ever displays models actually installed on the user's machine.
  const detectOllama = useCallback(async () => {
    setDetecting(true);
    try {
      const baseUrl = loadAISettings().ollamaBaseUrl || 'http://127.0.0.1:11434';
      const installed = await listOllamaModels(baseUrl);
      setDetectedLocal(installed);
      onOllamaStatus(true);
      if (installed.length > 0) {
        setOllamaModel((prev) => {
          const picked = prev && installed.includes(prev) ? prev : installed[0];
          persistOllama({ ollamaModel: picked, ollamaBaseUrl: baseUrl });
          return picked;
        });
      }
    } catch {
      onOllamaStatus(false);
      setDetectedLocal([]);
    } finally {
      setDetecting(false);
    }
  }, [onOllamaStatus, persistOllama]);

  useEffect(() => {
    if (autoDetectedOnce.current) return;
    autoDetectedOnce.current = true;
    void detectOllama();
  }, [detectOllama]);

  // Whether Local Ollama is currently the active default (no enabled cloud model has isDefault).
  const hasEnabledCloudDefault = models.some((m) => (m.enabled ?? true) && m.isDefault);
  const ollamaIsDefault = ollamaEnabled && !hasEnabledCloudDefault;

  const handleToggleOllama = (next: boolean) => {
    setOllamaEnabled(next);
    persistOllama({ ollamaEnabled: next });
    if (!next && aiMode === 'local_ollama') {
      const fallback = models.find((m) => (m.enabled ?? true) && m.isDefault) ?? models.find((m) => m.enabled ?? true);
      if (fallback) onChangeAIMode(toAIModeId(fallback.providerId));
      else onChangeAIMode('no_ai');
    } else if (next && !hasEnabledCloudDefault) {
      onChangeAIMode('local_ollama');
    }
  };

  const handleSetOllamaDefault = () => {
    if (!ollamaEnabled) return;
    const cleared = models.map((m) => ({ ...m, isDefault: false }));
    commitModels(cleared);
    persistOllama({ ollamaEnabled: true, ollamaModel: ollamaModel || detectedLocal[0] || '' });
    onChangeAIMode('local_ollama');
  };

  const handleSelectOllamaModel = (name: string) => {
    setOllamaModel(name);
    persistOllama({ ollamaModel: name });
  };

  const handleToggleModel = (id: string, nextEnabled: boolean) => {
    const updated = models.map((m) =>
      m.id === id
        ? {
            ...m,
            enabled: nextEnabled,
            isDefault: nextEnabled ? m.isDefault : false,
          }
        : m
    );
    commitModels(updated);
    if (!nextEnabled && ollamaEnabled && !updated.some((m) => (m.enabled ?? true) && m.isDefault)) {
      onChangeAIMode('local_ollama');
    }
  };

  const handleSetModelDefault = (id: string) => {
    const target = models.find((m) => m.id === id);
    if (!target || !(target.enabled ?? true)) return;
    const updated = models.map((m) => ({ ...m, isDefault: m.id === id }));
    commitModels(updated);
    onChangeAIMode(toAIModeId(target.providerId));
  };

  const handleRemove = (id: string) => {
    const remaining = models.filter((m) => m.id !== id);
    commitModels(remaining);
    setRowErrors((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    if (ollamaEnabled && !remaining.some((m) => (m.enabled ?? true) && m.isDefault)) {
      onChangeAIMode('local_ollama');
    }
  };

  const handleTestSavedRow = async (m: ConfiguredAIModel) => {
    setTestingRowId(m.id);
    setRowErrors((prev) => {
      const next = { ...prev };
      delete next[m.id];
      return next;
    });
    try {
      await sendBuilderChat({
        providerId: m.providerId,
        settings: buildModelSettings(m, loadAISettings()),
        projectLabel: 'Connection Test',
        messages: [{ role: 'user', content: 'Reply with OK' }],
        modelOverride: m.modelId,
      });
      commitModels(
        models.map((item) =>
          item.id === m.id
            ? { ...item, lastStatus: 'ready', lastCheckedAt: new Date().toISOString() }
            : item
        )
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Connection failed.';
      setRowErrors((prev) => ({ ...prev, [m.id]: msg.slice(0, 220) }));
      commitModels(
        models.map((item) => (item.id === m.id ? { ...item, lastStatus: 'offline' } : item))
      );
    } finally {
      setTestingRowId(null);
    }
  };

  const focusAddForm = () => {
    nameInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    nameInputRef.current?.focus();
  };

  const resetForm = () => {
    setDraft(emptyApiDraft());
    setFormError(null);
    setTestResult(null);
    setShowKey(false);
    setShowAdvancedUrl(false);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const displayName = draft.displayName.trim();
    const modelId = draft.modelId.trim();
    const endpoint = draft.endpoint.trim();
    const apiKey = draft.apiKey.trim();

    if (!displayName) {
      setFormError('Enter a name.');
      return;
    }
    if (!endpoint) {
      setFormError('Enter an API URL (expand "Change API URL (advanced)").');
      return;
    }
    if (!modelId) {
      setFormError('Enter a model ID.');
      return;
    }
    const mismatch = getKeyEndpointMismatchWarning(apiKey, endpoint);
    if (mismatch) {
      setFormError(mismatch);
      return;
    }

    const verified = Boolean(apiKey) && verifiedSig === `${endpoint}|${modelId}|${apiKey}`;
    const saved: ConfiguredAIModel = {
      ...draft,
      id: makeId(),
      displayName,
      modelId,
      endpoint,
      apiKey,
      temperature: Math.min(2, Math.max(0, Number(draft.temperature) || 0)),
      enabled: true,
      lastStatus: verified ? 'ready' : apiKey ? 'unchecked' : 'not_configured',
      ...(verified ? { lastCheckedAt: new Date().toISOString() } : {}),
    };

    const next = saved.isDefault
      ? [...models.map((m) => ({ ...m, isDefault: false })), saved]
      : [...models, saved];

    commitModels(next);
    if (saved.isDefault) {
      onChangeAIMode(toAIModeId(saved.providerId));
    }
    setDraft({
      ...emptyApiDraft(),
      displayName: draft.displayName,
      providerId: draft.providerId,
      endpoint: draft.endpoint,
      modelId: draft.modelId,
      apiKey: '',
    });
    setShowKey(false);
    setVerifiedSig('');
    setTestResult({
      ok: true,
      text: saved.lastStatus === 'ready' ? 'Verified & added.' : 'Model added (click Test to verify).',
    });
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    setFormError(null);

    const modelToTest = draft.modelId.trim();
    const endpointToTest = draft.endpoint.trim();
    const keyToTest = draft.apiKey.trim();
    if (!endpointToTest) {
      setFormError('Enter an API URL first.');
      setTesting(false);
      return;
    }
    if (!modelToTest) {
      setFormError('Enter a model ID first.');
      setTesting(false);
      return;
    }
    if (!keyToTest) {
      setFormError('Paste your API key first.');
      setTesting(false);
      return;
    }
    const mismatch = getKeyEndpointMismatchWarning(keyToTest, endpointToTest);
    if (mismatch) {
      setFormError(mismatch);
      setTesting(false);
      return;
    }

    const tempSettings = buildModelSettings(
      { ...draft, endpoint: endpointToTest, apiKey: keyToTest, modelId: modelToTest },
      loadAISettings()
    );

    try {
      await sendBuilderChat({
        providerId: draft.providerId,
        settings: tempSettings,
        projectLabel: 'Connection Test',
        messages: [{ role: 'user', content: 'Reply with OK' }],
        modelOverride: modelToTest,
      });
      setVerifiedSig(`${endpointToTest}|${modelToTest}|${keyToTest}`);
      setTestResult({ ok: true, text: 'Connected' });
    } catch (err) {
      setVerifiedSig('');
      const msg = err instanceof Error ? err.message : 'Connection failed.';
      setTestResult({ ok: false, text: msg.slice(0, 220) });
    } finally {
      setTesting(false);
    }
  };

  const showOllama = useMemo(() => {
    if (tab === 'api') return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      'local ollama'.includes(q) ||
      ollamaModel.toLowerCase().includes(q) ||
      detectedLocal.some((m) => m.toLowerCase().includes(q))
    );
  }, [tab, query, ollamaModel, detectedLocal]);

  const filteredCloudModels = useMemo(() => {
    if (tab === 'local') return [];
    const q = query.trim().toLowerCase();
    return models.filter((m) => {
      if (!q) return true;
      return (
        m.displayName.toLowerCase().includes(q) ||
        m.modelId.toLowerCase().includes(q) ||
        m.endpoint.toLowerCase().includes(q)
      );
    });
  }, [models, tab, query]);

  const ollamaStatus = (() => {
    if (!ollamaEnabled) return { color: '#94a3b8', label: 'Off' };
    if (ollamaOnline === true && detectedLocal.length > 0) return { color: '#16a34a', label: 'Ready' };
    if (ollamaOnline === true) return { color: '#d97706', label: 'No models' };
    if (ollamaOnline === false) return { color: '#d97706', label: 'Offline' };
    return { color: '#94a3b8', label: 'Checking...' };
  })();

  const modelStatus = (m: ConfiguredAIModel) => {
    if (!(m.enabled ?? true)) return { color: '#94a3b8', label: 'Off' };
    if (getKeyEndpointMismatchWarning(m.apiKey, m.endpoint)) {
      return { color: '#d97706', label: 'Wrong URL' };
    }
    if (m.lastStatus === 'ready') return { color: '#16a34a', label: 'Ready' };
    if (m.lastStatus === 'offline') return { color: '#dc2626', label: 'Error' };
    if (m.lastStatus === 'not_configured') return { color: '#94a3b8', label: 'No key' };
    return { color: '#94a3b8', label: 'Not tested' };
  };

  return (
    <div className="rs-dot-grid relative flex min-h-full flex-col overflow-x-hidden">
      <HeroCircuitArt />

      <div className="relative z-10 mx-auto flex w-full max-w-[1140px] flex-1 flex-col px-5 pt-9 pb-10 sm:px-8">
        {/* Header */}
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
              onClick={() => void detectOllama()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${detecting ? 'animate-spin' : ''}`} />
              Detect local
            </button>
            <button
              type="button"
              onClick={focusAddForm}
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

        {/* Main 2-column layout */}
        <div className="mt-7 grid flex-1 grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-0">
          {/* Left: Tabs + Search + Pinned Ollama + Removable API Models */}
          <div className="flex flex-col lg:border-r lg:border-slate-200 lg:pr-8">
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
                      color: active ? 'var(--rs-blue-ink)' : 'var(--rs-text-secondary)',
                      fontWeight: active ? 600 : 500,
                    }}
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.8} />
                    {label}
                  </button>
                );
              })}
            </div>

            <div className="relative mt-4">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search models..."
                className="h-10 w-full rounded-lg border border-slate-200/90 bg-white pr-3 pl-10 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:border-[#111111] focus:outline-none"
              />
            </div>

            <div className="mt-4 flex-1 space-y-2.5">
              {/* Pinned Local Ollama row — ALWAYS present, On/Off only, NOT editable, NOT deletable */}
              {showOllama && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3.5 transition-opacity ${
                    ollamaEnabled ? '' : 'opacity-70'
                  }`}
                  style={{
                    backgroundColor: ollamaIsDefault ? 'var(--rs-blue-soft)' : 'var(--rs-bg-surface)',
                    border: ollamaIsDefault ? '1px solid #a1a1aa66' : '1px solid var(--rs-border)',
                  }}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <OllamaMark className="h-6 w-6 shrink-0 text-slate-900" />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[14.5px] font-bold text-slate-900">
                          Local Ollama
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-600">
                          Built-in
                        </span>
                      </div>
                      {detectedLocal.length > 1 ? (
                        <select
                          aria-label="Local Ollama model"
                          value={ollamaModel || detectedLocal[0]}
                          onChange={(e) => handleSelectOllamaModel(e.target.value)}
                          className="mt-0.5 h-6 rounded border border-slate-200 bg-[#f1f5fb] px-1.5 font-mono-code text-[11px] text-slate-700 focus:border-[#111111] focus:outline-none cursor-pointer"
                        >
                          {detectedLocal.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span
                          className="mt-0.5 inline-block max-w-full truncate rounded bg-[#e8edf5] px-1.5 py-0.5 font-mono-code text-[11px] text-slate-700"
                          title={ollamaEndpoint}
                        >
                          {detectedLocal[0] || ollamaModel || 'Ollama server'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-[12px]">
                    <span className="hidden h-5 w-px bg-slate-200 sm:block" />
                    <span className="inline-flex items-center gap-1.5 text-slate-700">
                      <OllamaMark className="h-4 w-4 text-slate-700" />
                      <span>Local</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: ollamaStatus.color }}
                      />
                      {ollamaStatus.label}
                    </span>
                    {ollamaIsDefault ? (
                      <span
                        className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                        style={{ backgroundColor: 'var(--rs-bg-active-nav)', color: 'var(--rs-blue-ink)' }}
                      >
                        Default
                      </span>
                    ) : ollamaEnabled ? (
                      <button
                        type="button"
                        onClick={handleSetOllamaDefault}
                        className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                      >
                        Set default
                      </button>
                    ) : null}
                    <ToggleSwitch
                      checked={ollamaEnabled}
                      label="Toggle Local Ollama"
                      onChange={handleToggleOllama}
                    />
                    <button
                      type="button"
                      onClick={() => setSetupModalOpen(true)}
                      className="inline-flex h-7 items-center rounded-md border border-slate-200 bg-white px-2.5 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Setup Local AI
                    </button>
                  </div>
                </div>
              )}

              {/* User-added Cloud API models — On/Off + Test + Deletable, NO Edit */}
              {filteredCloudModels.map((m) => {
                const enabled = m.enabled ?? true;
                const isDef = enabled && m.isDefault;
                const st = modelStatus(m);
                const mismatch = getKeyEndpointMismatchWarning(m.apiKey, m.endpoint);
                const rowErr = rowErrors[m.id] || mismatch;
                return (
                  <div
                    key={m.id}
                    className={`rounded-xl px-4 py-3.5 transition-opacity ${
                      enabled ? '' : 'opacity-70'
                    }`}
                    style={{
                      backgroundColor: isDef ? 'var(--rs-blue-soft)' : 'var(--rs-bg-surface)',
                      border: isDef ? '1px solid #a1a1aa66' : rowErr ? '1px solid #f59e0b' : '1px solid var(--rs-border)',
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex min-w-0 flex-1 items-center gap-3.5">
                        <ModelIcon providerId={m.providerId} hintText={`${m.modelId} ${m.displayName}`} />
                        <div className="min-w-0">
                          <div className="truncate text-[14.5px] font-bold text-slate-900">
                            {m.displayName}
                          </div>
                          <span className="mt-0.5 inline-block max-w-full truncate rounded bg-[#e8edf5] px-1.5 py-0.5 font-mono-code text-[11px] text-slate-700">
                            {m.modelId}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
                        <span className="hidden h-5 w-px bg-slate-200 sm:block" />
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: st.color }}
                          />
                          {st.label}
                        </span>
                        {isDef ? (
                          <span
                            className="rounded-md px-2 py-0.5 text-[11px] font-semibold"
                            style={{ backgroundColor: 'var(--rs-bg-active-nav)', color: 'var(--rs-blue-ink)' }}
                          >
                            Default
                          </span>
                        ) : enabled ? (
                          <button
                            type="button"
                            onClick={() => handleSetModelDefault(m.id)}
                            className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                          >
                            Set default
                          </button>
                        ) : null}
                        <ToggleSwitch
                          checked={enabled}
                          label={`Toggle ${m.displayName}`}
                          onChange={(next) => handleToggleModel(m.id, next)}
                        />
                        <button
                          type="button"
                          disabled={testingRowId === m.id}
                          onClick={() => void handleTestSavedRow(m)}
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                        >
                          {testingRowId === m.id ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Link2 className="h-3 w-3" />
                          )}
                          Test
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
                    {rowErr && (
                      <div className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11.5px] text-amber-800 break-words">
                        {rowErr}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Empty state on API providers tab or unmatched search */}
              {!showOllama && filteredCloudModels.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white/70 p-10 text-center">
                  <p className="text-sm font-semibold text-slate-800">
                    {tab === 'api' && models.length === 0
                      ? 'No API models added yet'
                      : 'No matching models'}
                  </p>
                  <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                    {tab === 'api' && models.length === 0
                      ? 'Add OpenAI, NVIDIA, Gemini, DeepSeek, or any OpenAI-compatible API key in the panel on the right.'
                      : 'Try clearing your search or switching tabs.'}
                  </p>
                </div>
              )}
            </div>

            <footer className="mt-8 flex items-center gap-2 border-t border-slate-200 pt-4 text-[12.5px] text-slate-500">
              <Info className="h-4 w-4 shrink-0 text-slate-400" />
              <span>
                Local Ollama is always available and cannot be deleted. Toggle models on or off anytime. API keys stay only in this browser.
              </span>
            </footer>
          </div>

          {/* Right: Add Model Panel (Cloud API key models — no Edit mode) */}
          <aside className="lg:pl-7">
            <form onSubmit={handleAdd} className="space-y-4">
              <div>
                <h2 className="text-[18px] font-bold tracking-[-0.01em] text-slate-900">
                  Add model
                </h2>
                <p className="mt-1 text-[12px] text-slate-500">
                  Add a cloud AI with your own API key. Local Ollama is already built in on the left.
                </p>
              </div>

              <div className="space-y-3.5 text-[12.5px]">
                {/* 1. Service presets */}
                <div>
                  <div className="mb-1.5 text-[11.5px] font-semibold text-slate-600">
                    1. Pick your AI service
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
                            backgroundColor: isSelected ? 'var(--rs-blue-soft)' : 'var(--rs-bg-surface)',
                            borderColor: isSelected ? '#a1a1aa' : 'var(--rs-border)',
                            color: isSelected ? 'var(--rs-blue-ink)' : 'var(--rs-text-secondary)',
                          }}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Friendly name */}
                <div>
                  <label htmlFor="mdl-name" className="mb-1 block text-[11.5px] font-semibold text-slate-700">
                    2. Name (shown in RepoSathi)
                  </label>
                  <input
                    ref={nameInputRef}
                    id="mdl-name"
                    required
                    value={draft.displayName}
                    onChange={(e) => setDraft({ ...draft, displayName: e.target.value })}
                    placeholder="e.g. My NVIDIA / Gemini"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-[13px] text-slate-900 focus:border-[#111111] focus:outline-none"
                  />
                </div>

                {/* 3. API Key */}
                {(() => {
                  const matchedPreset = API_PRESETS.find(
                    (p) => p.url && p.url === draft.endpoint && p.providerId === draft.providerId
                  );
                  return (
                    <div className="space-y-1.5 rounded-lg border border-[#d4d4d8] bg-[#f4f4f5] p-3">
                      <label htmlFor="mdl-key" className="block text-[11.5px] font-bold text-[#111111]">
                        3. Paste your API key here
                      </label>
                      <div className="relative">
                        <input
                          id="mdl-key"
                          type={showKey ? 'text' : 'password'}
                          value={draft.apiKey}
                          onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                          placeholder={matchedPreset?.keyPlaceholder ?? 'Paste your API key'}
                          className="h-9 w-full rounded-lg border border-[#d4d4d8] bg-white pr-9 pl-3 font-mono-code text-[12px] text-slate-900 focus:border-[#111111] focus:outline-none"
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
                        {matchedPreset?.keyHint ?? 'Saved only in this browser — never sent to our database.'}
                      </p>
                    </div>
                  );
                })()}

                {/* 4. Model ID */}
                <div>
                  <label htmlFor="mdl-id" className="mb-1 block text-[11.5px] font-semibold text-slate-700">
                    4. Model ID (exact name)
                  </label>
                  <input
                    id="mdl-id"
                    required
                    value={draft.modelId}
                    onChange={(e) => setDraft({ ...draft, modelId: e.target.value })}
                    placeholder={draft.providerId === 'gemini' ? 'gemini-4-hydrogen' : 'gpt-4o-mini'}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono-code text-[12px] text-slate-900 focus:border-[#111111] focus:outline-none"
                  />
                  {draft.providerId === 'gemini' && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {GEMINI_SUGGESTED_MODELS.map((name) => (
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
                  {draft.providerId === 'openai_compat' &&
                    draft.endpoint.includes('integrate.api.nvidia.com') && (
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {NVIDIA_VERIFIED_MODELS.map((name) => (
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
                </div>

                {/* Collapsible advanced API URL */}
                {draft.providerId === 'openai_compat' && (
                  <div>
                    <button
                      type="button"
                      onClick={() => setShowAdvancedUrl((v) => !v)}
                      className="text-[11px] font-medium text-slate-500 hover:text-[#111111] cursor-pointer"
                    >
                      {showAdvancedUrl ? '▾ Hide API URL' : '▸ Change API URL (advanced)'}
                    </button>
                    {showAdvancedUrl && (
                      <input
                        id="mdl-endpoint"
                        value={draft.endpoint}
                        onChange={(e) => setDraft({ ...draft, endpoint: e.target.value })}
                        placeholder="https://api.openai.com/v1"
                        className="mt-1.5 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono-code text-[12px] text-slate-900 focus:border-[#111111] focus:outline-none"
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
                      className="h-4 w-4 rounded border-slate-300 accent-[#111111]"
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
                      onChange={(e) => setDraft({ ...draft, temperature: Number(e.target.value) })}
                      className="h-8 w-[66px] rounded-lg border border-slate-200 bg-white px-2 text-center font-mono-code text-[12px] focus:border-[#111111] focus:outline-none"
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
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-white px-3.5 text-[12.5px] font-semibold hover:bg-zinc-100/70 disabled:opacity-50 cursor-pointer"
                  style={{ borderColor: '#a1a1aa', color: 'var(--rs-blue-ink)' }}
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
                    <span className={testResult.ok ? 'max-w-[160px] truncate' : 'break-words'}>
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

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={resetForm}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="h-9 rounded-lg px-4 text-[13px] font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--rs-blue)' }}
                >
                  Add model
                </button>
              </div>
            </form>
          </aside>
        </div>
      </div>

      <LocalAISetupModal
        open={setupModalOpen}
        onClose={() => setSetupModalOpen(false)}
        ollamaOnline={ollamaOnline}
        onOllamaStatus={onOllamaStatus}
      />
    </div>
  );
}
