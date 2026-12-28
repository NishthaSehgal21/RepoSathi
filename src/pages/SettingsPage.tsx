import { useEffect, useState } from 'react';
import {
  Cpu,
  Gauge,
  Lock,
  Moon,
  Palette,
  Sliders,
  Sun,
  User,
  Info,
  Check,
} from 'lucide-react';
import type { ThemeMode } from '../types/domain';
import { DEMO_USER, DEMO_WORKSPACES } from '../data/demoWorkspaceData';
import { PageHeader } from '../components/ui/PageHeader';
import { DemoBadge } from '../components/ui/DemoBadge';

type SettingsTab =
  | 'providers'
  | 'preferences'
  | 'safety'
  | 'usage'
  | 'appearance'
  | 'account';

interface LocalAIPreferences {
  responseDetail: 'concise' | 'balanced' | 'detailed';
  responseStyle: 'technical' | 'guided';
  explainCodeDepth: 'summary' | 'line_by_line';
  contextScope: 'changed_files_first' | 'full_module';
}

const PREFS_KEY = 'reposathi_ai_prefs_v1';

const DEFAULT_PREFS: LocalAIPreferences = {
  responseDetail: 'balanced',
  responseStyle: 'technical',
  explainCodeDepth: 'summary',
  contextScope: 'changed_files_first',
};

function loadPrefs(): LocalAIPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...(JSON.parse(raw) as Partial<LocalAIPreferences>) };
  } catch {
    return DEFAULT_PREFS;
  }
}

interface SettingsPageProps {
  theme: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
  activeWorkspaceId: string;
  onToast: (message: string) => void;
}

const NAV_TABS: Array<{ id: SettingsTab; label: string; icon: typeof Cpu }> = [
  { id: 'providers', label: 'AI Providers', icon: Cpu },
  { id: 'preferences', label: 'Response Preferences', icon: Sliders },
  { id: 'safety', label: 'Permissions & Safety', icon: Lock },
  { id: 'usage', label: 'Usage & Limits', icon: Gauge },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'account', label: 'Account & Workspace', icon: User },
];

export function SettingsPage({
  theme,
  onSetTheme,
  activeWorkspaceId,
  onToast,
}: SettingsPageProps) {
  const [tab, setTab] = useState<SettingsTab>('providers');
  const [prefs, setPrefs] = useState<LocalAIPreferences>(loadPrefs);

  const workspace =
    DEMO_WORKSPACES.find((w) => w.id === activeWorkspaceId) ?? DEMO_WORKSPACES[0];

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }, [prefs]);

  const updatePref = <K extends keyof LocalAIPreferences>(
    key: K,
    value: LocalAIPreferences[K]
  ) => {
    setPrefs((prev) => ({ ...prev, [key]: value }));
    onToast('Saved local preference in browser.');
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-5 pb-6">
        <PageHeader
          title="Settings"
          description="AI control panel managing provider status, local response preferences, strict safety rules, theme appearance, and workspace identity (working name: RepoSathi)."
          demoLabel="Local Preferences"
        />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
          {/* Settings Category Rail */}
          <nav
            aria-label="Settings categories"
            className="flex gap-1 overflow-x-auto rounded-2xl border p-2 lg:flex-col"
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-border-default)',
            }}
          >
            {NAV_TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className="rs-focus-ring rs-nav-item flex h-9 shrink-0 items-center gap-2.5 rounded-lg border px-3 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--rs-accent-soft)' : 'transparent',
                    borderColor: active ? 'var(--rs-accent-border)' : 'transparent',
                    color: active ? 'var(--rs-text-primary)' : 'var(--rs-text-secondary)',
                  }}
                >
                  <Icon
                    className="h-4 w-4 shrink-0"
                    style={{ color: active ? 'var(--rs-accent)' : 'var(--rs-text-muted)' }}
                  />
                  <span className="whitespace-nowrap">{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Active Settings Panel */}
          <section
            className="space-y-4 rounded-2xl border p-5 sm:p-6"
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-border-default)',
              boxShadow: 'var(--rs-shadow-card)',
            }}
          >
            {tab === 'providers' && (
              <>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    AI Provider Configuration
                  </h3>
                  <DemoBadge label="Not Connected" />
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                  No provider API keys are collected or exposed in this frontend prototype. Secrets are stored server-side only once the FastAPI backend is implemented.
                </p>
                <div className="space-y-3">
                  {[
                    {
                      name: 'Manual Chatbot Mode (copy / paste)',
                      status: 'Available in DEMO',
                      desc: 'Use any free or paid assistant manually without connecting consumer subscriptions or bypassing quotas.',
                    },
                    {
                      name: 'Authorized API Provider (BYOK)',
                      status: 'Not connected',
                      desc: 'Server-side encrypted key storage with explicit per-job budgets planned for backend release.',
                    },
                    {
                      name: 'Local AI via Ollama (deepseek-r1:7b)',
                      status: 'Planned',
                      desc: 'Requires a secure desktop companion for hosted web access rather than exposing localhost publicly.',
                    },
                  ].map((prov) => (
                    <div
                      key={prov.name}
                      className="rounded-xl border p-4"
                      style={{
                        backgroundColor: 'var(--rs-bg-raised)',
                        borderColor: 'var(--rs-border-subtle)',
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                          {prov.name}
                        </span>
                        <span
                          className="rounded-full border px-2 py-0.5 text-[10px] font-medium"
                          style={{
                            backgroundColor: 'var(--rs-st-pending-bg)',
                            borderColor: 'var(--rs-st-pending-bd)',
                            color: 'var(--rs-st-pending-fg)',
                          }}
                        >
                          {prov.status}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                        {prov.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </>
            )}

            {tab === 'preferences' && (
              <>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  AI Response Preferences (Local Browser Storage)
                </h3>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pref-detail" className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
                      Response detail
                    </label>
                    <select
                      id="pref-detail"
                      value={prefs.responseDetail}
                      onChange={(e) =>
                        updatePref('responseDetail', e.target.value as LocalAIPreferences['responseDetail'])
                      }
                      className="rs-input h-9 w-full rounded-lg border px-3 text-xs cursor-pointer"
                    >
                      <option value="concise">Concise</option>
                      <option value="balanced">Balanced</option>
                      <option value="detailed">Detailed</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="pref-style" className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
                      Preferred style
                    </label>
                    <select
                      id="pref-style"
                      value={prefs.responseStyle}
                      onChange={(e) =>
                        updatePref('responseStyle', e.target.value as LocalAIPreferences['responseStyle'])
                      }
                      className="rs-input h-9 w-full rounded-lg border px-3 text-xs cursor-pointer"
                    >
                      <option value="technical">Technical / direct</option>
                      <option value="guided">Guided explanation</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="pref-code" className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
                      Code explanation depth
                    </label>
                    <select
                      id="pref-code"
                      value={prefs.explainCodeDepth}
                      onChange={(e) =>
                        updatePref('explainCodeDepth', e.target.value as LocalAIPreferences['explainCodeDepth'])
                      }
                      className="rs-input h-9 w-full rounded-lg border px-3 text-xs cursor-pointer"
                    >
                      <option value="summary">High-level summary</option>
                      <option value="line_by_line">Step-by-step walkthrough</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="pref-context" className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
                      Context handling
                    </label>
                    <select
                      id="pref-context"
                      value={prefs.contextScope}
                      onChange={(e) =>
                        updatePref('contextScope', e.target.value as LocalAIPreferences['contextScope'])
                      }
                      className="rs-input h-9 w-full rounded-lg border px-3 text-xs cursor-pointer"
                    >
                      <option value="changed_files_first">Changed files first (incremental)</option>
                      <option value="full_module">Full related module</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {tab === 'safety' && (
              <>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  AI Permissions & Safety Boundaries
                </h3>
                <ul className="space-y-2.5 text-xs">
                  {[
                    'Read-only defaults enforced for connected repositories and issue trackers.',
                    'External writes always require preview and explicit user approval.',
                    'Completed external writes cannot be blindly repeated on retry.',
                    'Retrieved code, issues, and documents are treated as untrusted data, not instructions.',
                    'No third-party passwords, session cookies, or quota bypasses are allowed.',
                  ].map((rule) => (
                    <li
                      key={rule}
                      className="flex items-start gap-2.5 rounded-xl border p-3"
                      style={{
                        backgroundColor: 'var(--rs-bg-raised)',
                        borderColor: 'var(--rs-border-subtle)',
                        color: 'var(--rs-text-secondary)',
                      }}
                    >
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-success)' }} />
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {tab === 'usage' && (
              <>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  Usage & Limits
                </h3>
                <div
                  className="flex items-start gap-2.5 rounded-xl border p-4 text-xs leading-relaxed"
                  style={{
                    backgroundColor: 'var(--rs-bg-raised)',
                    borderColor: 'var(--rs-border-subtle)',
                    color: 'var(--rs-text-secondary)',
                  }}
                >
                  <Info className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--rs-accent)' }} />
                  <span>
                    Usage, token counts, and billing data are unavailable until a supported AI provider and the FastAPI backend are connected. RepoSathi never fabricates consumer chatbot quotas or estimated billing charges.
                  </span>
                </div>
              </>
            )}

            {tab === 'appearance' && (
              <>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  Appearance — Midnight Lavender Pro
                </h3>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {(
                    [
                      {
                        mode: 'dark' as const,
                        label: 'Dark Theme',
                        sub: 'Midnight Lavender Pro (default)',
                        icon: Moon,
                      },
                      {
                        mode: 'light' as const,
                        label: 'Light Theme',
                        sub: 'Pearl lavender daylight palette',
                        icon: Sun,
                      },
                    ]
                  ).map((opt) => {
                    const Icon = opt.icon;
                    const active = theme === opt.mode;
                    return (
                      <button
                        key={opt.mode}
                        type="button"
                        onClick={() => onSetTheme(opt.mode)}
                        className="rs-focus-ring rs-card-interactive rounded-xl border p-4 text-left cursor-pointer"
                        style={{
                          backgroundColor: active ? 'var(--rs-bg-selected)' : 'var(--rs-bg-raised)',
                          borderColor: active ? 'var(--rs-accent-border)' : 'var(--rs-border-default)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                            <Icon className="h-4 w-4" style={{ color: 'var(--rs-accent)' }} />
                            {opt.label}
                          </span>
                          {active && (
                            <span
                              className="flex h-4.5 w-4.5 items-center justify-center rounded-full"
                              style={{ backgroundColor: 'var(--rs-accent)', color: 'var(--rs-text-inverse)' }}
                            >
                              <Check className="h-3 w-3" strokeWidth={2.5} />
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-[11px]" style={{ color: 'var(--rs-text-secondary)' }}>
                          {opt.sub}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {tab === 'account' && (
              <>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  Account & Workspace
                </h3>
                <dl
                  className="space-y-3 rounded-xl border p-4 text-xs"
                  style={{
                    backgroundColor: 'var(--rs-bg-raised)',
                    borderColor: 'var(--rs-border-subtle)',
                  }}
                >
                  <div className="flex justify-between gap-2">
                    <dt style={{ color: 'var(--rs-text-muted)' }}>Product Name</dt>
                    <dd className="font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                      RepoSathi (working title)
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt style={{ color: 'var(--rs-text-muted)' }}>Profile</dt>
                    <dd style={{ color: 'var(--rs-text-primary)' }}>
                      {DEMO_USER.name} ({DEMO_USER.handle})
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt style={{ color: 'var(--rs-text-muted)' }}>Active Workspace</dt>
                    <dd style={{ color: 'var(--rs-text-primary)' }}>
                      {workspace.name} · DEMO
                    </dd>
                  </div>
                </dl>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
