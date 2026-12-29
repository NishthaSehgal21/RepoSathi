import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCircle2,
  Cpu,
  Eye,
  GitBranch,
  Info,
  KeyRound,
  Lock,
  Moon,
  Palette,
  PlugZap,
  Shield,
  Sun,
  User,
  UserPlus,
} from 'lucide-react';
import type { ThemeMode } from '../types/domain';
import { DEMO_USER, DEMO_WORKSPACES } from '../data/demoWorkspaceData';
import { useAuth } from '../context/AuthContext';
import { LuminaGoldRule } from '../components/lumina/LuminaVisuals';
import { DemoBadge } from '../components/ui/DemoBadge';
import { PasswordInput } from '../components/ui/PasswordInput';

type SettingsTab =
  | 'profile'
  | 'account'
  | 'security'
  | 'appearance'
  | 'ai_preferences'
  | 'connections'
  | 'notifications'
  | 'privacy';

interface LocalAIPreferences {
  responseDetail: 'concise' | 'balanced' | 'detailed';
  responseStyle: 'technical' | 'guided';
  explainCodeDepth: 'summary' | 'line_by_line';
  contextScope: 'changed_files_first' | 'full_module';
}

interface LocalNotificationPrefs {
  workflowApprovals: boolean;
  failedStepAlerts: boolean;
  syncSummaries: boolean;
}

interface LocalPrivacyPrefs {
  keepLocalHistory: boolean;
  anonymizePreviews: boolean;
  readOnlyByDefault: boolean;
}

const AI_PREFS_KEY = 'reposathi_ai_prefs_v1';
const NOTIF_PREFS_KEY = 'reposathi_notif_prefs_v1';
const PRIVACY_PREFS_KEY = 'reposathi_privacy_prefs_v1';

const DEFAULT_AI_PREFS: LocalAIPreferences = {
  responseDetail: 'balanced',
  responseStyle: 'technical',
  explainCodeDepth: 'summary',
  contextScope: 'changed_files_first',
};

const DEFAULT_NOTIF_PREFS: LocalNotificationPrefs = {
  workflowApprovals: true,
  failedStepAlerts: true,
  syncSummaries: false,
};

const DEFAULT_PRIVACY_PREFS: LocalPrivacyPrefs = {
  keepLocalHistory: true,
  anonymizePreviews: false,
  readOnlyByDefault: true,
};

function loadJson<T extends object>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return fallback;
  }
}

interface SettingsPageProps {
  theme: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
  activeWorkspaceId: string;
  onToast: (message: string) => void;
}

const NAV_TABS: Array<{ id: SettingsTab; label: string; icon: typeof User }> = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'account', label: 'Account', icon: UserPlus },
  { id: 'security', label: 'Security', icon: Shield },
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'ai_preferences', label: 'AI Preferences', icon: Cpu },
  { id: 'connections', label: 'Connections', icon: PlugZap },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'privacy', label: 'Privacy', icon: Eye },
];

function ToggleRow({
  label,
  description,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div
      className="flex items-start justify-between gap-4 rounded-xl border p-3.5"
      style={{
        backgroundColor: 'var(--rs-bg-raised)',
        borderColor: 'var(--rs-border-subtle)',
      }}
    >
      <div>
        <div className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
          {label}
        </div>
        <p className="mt-0.5 text-[11px] leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
          {description}
        </p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className="rs-focus-ring relative h-5 w-9 shrink-0 rounded-full border transition-colors duration-200 cursor-pointer disabled:opacity-60"
        style={{
          backgroundColor: checked ? 'var(--rs-accent)' : 'var(--rs-bg-elevated)',
          borderColor: checked ? 'var(--rs-accent)' : 'var(--rs-border-strong)',
        }}
      >
        <span
          className="block h-3.5 w-3.5 rounded-full bg-white shadow transition-transform duration-200"
          style={{
            transform: checked ? 'translateX(17px)' : 'translateX(2px)',
          }}
        />
      </button>
    </div>
  );
}

export function SettingsPage({
  theme,
  onSetTheme,
  activeWorkspaceId,
  onToast,
}: SettingsPageProps) {
  const { user: authUser, backendOnline, githubOAuthConfigured } = useAuth();
  const [tab, setTab] = useState<SettingsTab>('profile');
  const [aiPrefs, setAiPrefs] = useState<LocalAIPreferences>(() =>
    loadJson(AI_PREFS_KEY, DEFAULT_AI_PREFS)
  );
  const [notifPrefs, setNotifPrefs] = useState<LocalNotificationPrefs>(() =>
    loadJson(NOTIF_PREFS_KEY, DEFAULT_NOTIF_PREFS)
  );
  const [privacyPrefs, setPrivacyPrefs] = useState<LocalPrivacyPrefs>(() =>
    loadJson(PRIVACY_PREFS_KEY, DEFAULT_PRIVACY_PREFS)
  );

  // Change password form state (frontend-only validation; backend endpoint awaits explicit approval)
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmNewPw, setConfirmNewPw] = useState('');
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwNotice, setPwNotice] = useState<string | null>(null);

  const workspace =
    DEMO_WORKSPACES.find((w) => w.id === activeWorkspaceId) ?? DEMO_WORKSPACES[0];

  useEffect(() => {
    try {
      window.localStorage.setItem(AI_PREFS_KEY, JSON.stringify(aiPrefs));
    } catch {
      // Ignore storage errors
    }
  }, [aiPrefs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(notifPrefs));
    } catch {
      // Ignore storage errors
    }
  }, [notifPrefs]);

  useEffect(() => {
    try {
      window.localStorage.setItem(PRIVACY_PREFS_KEY, JSON.stringify(privacyPrefs));
    } catch {
      // Ignore storage errors
    }
  }, [privacyPrefs]);

  const updateAiPref = <K extends keyof LocalAIPreferences>(
    key: K,
    value: LocalAIPreferences[K]
  ) => {
    setAiPrefs((prev) => ({ ...prev, [key]: value }));
    onToast('Saved AI preference locally in browser.');
  };

  const handlePasswordChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwNotice(null);
    if (!currentPw) {
      setPwError('Enter your current password.');
      return;
    }
    if (newPw.length < 8) {
      setPwError('New password must be at least 8 characters.');
      return;
    }
    if (newPw !== confirmNewPw) {
      setPwError('New password and confirmation do not match.');
      return;
    }
    // Honest frontend-only behavior: do NOT fabricate a backend password change
    setPwNotice(
      'Password validated in the UI. Updating credentials requires adding a backend change-password endpoint (not modified in this frontend-only phase).'
    );
  };

  const displayName = authUser ? authUser.full_name : DEMO_USER.name;
  const displayEmail = authUser ? authUser.email : 'Not signed in (local preview)';
  const displayInitials = authUser
    ? authUser.full_name
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : DEMO_USER.initials;

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-5 pb-8 rs-reveal">
        <header>
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--rs-gold)' }}
          >
            AI Control Panel
          </span>
          <h2 className="font-display mt-1 text-3xl" style={{ color: 'var(--rs-text-primary)' }}>
            Settings
          </h2>
          <p className="mt-1 text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
            Configure your RepoSathi profile, account, security, Lavender Lumina appearance, AI preferences, connections, notifications, and privacy.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[240px_minmax(0,1fr)]">
          {/* 8-Category Settings Rail */}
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
                  className="rs-focus-ring rs-nav-item flex h-9 shrink-0 items-center gap-2.5 rounded-xl border px-3 text-xs font-medium cursor-pointer"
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
          <section className="rs-surface-card space-y-4 rounded-2xl p-5 sm:p-6">
            {tab === 'profile' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    Profile Information
                  </h3>
                  {!authUser && <DemoBadge label="Local Preview" />}
                </div>
                <div
                  className="flex flex-wrap items-center gap-4 rounded-2xl border p-4"
                  style={{
                    backgroundColor: 'var(--rs-bg-raised)',
                    borderColor: 'var(--rs-border-subtle)',
                  }}
                >
                  <span
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-bold"
                    style={{
                      background: 'var(--rs-brand-badge-bg)',
                      color: 'var(--rs-text-inverse)',
                    }}
                  >
                    {displayInitials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                      {displayName}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
                      {displayEmail}
                    </div>
                    <div className="mt-1 text-[10.5px]" style={{ color: 'var(--rs-text-muted)' }}>
                      Active workspace: {authUser?.workspace?.name ?? `${workspace.name} · DEMO`}
                    </div>
                  </div>
                </div>
                <dl
                  className="space-y-2.5 rounded-xl border p-4 text-xs"
                  style={{
                    backgroundColor: 'var(--rs-bg-raised)',
                    borderColor: 'var(--rs-border-subtle)',
                  }}
                >
                  <div className="flex justify-between gap-2">
                    <dt style={{ color: 'var(--rs-text-muted)' }}>Product</dt>
                    <dd className="font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                      RepoSathi (working title)
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt style={{ color: 'var(--rs-text-muted)' }}>Email Verification</dt>
                    <dd style={{ color: authUser?.email_verified ? 'var(--rs-success)' : 'var(--rs-text-secondary)' }}>
                      {authUser
                        ? authUser.email_verified
                          ? 'Verified'
                          : 'Pending verification'
                        : 'Sign in required'}
                    </dd>
                  </div>
                </dl>
              </>
            )}

            {tab === 'account' && (
              <>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  Account Management
                </h3>
                {authUser ? (
                  <div className="space-y-3">
                    <div
                      className="flex items-start gap-2.5 rounded-xl border p-4 text-xs"
                      style={{
                        backgroundColor: 'var(--rs-st-verified-bg)',
                        borderColor: 'var(--rs-st-verified-bd)',
                        color: 'var(--rs-success)',
                      }}
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                      <div>
                        <div className="font-semibold">Authenticated account active</div>
                        <p className="mt-0.5 opacity-90">
                          Signed in as {authUser.full_name} ({authUser.email}). Your repositories, analytics, and workflows are isolated to your account.
                        </p>
                      </div>
                    </div>
                    <dl
                      className="space-y-2.5 rounded-xl border p-4 text-xs"
                      style={{
                        backgroundColor: 'var(--rs-bg-raised)',
                        borderColor: 'var(--rs-border-subtle)',
                      }}
                    >
                      <div className="flex justify-between gap-2">
                        <dt style={{ color: 'var(--rs-text-muted)' }}>Workspace</dt>
                        <dd style={{ color: 'var(--rs-text-primary)' }}>
                          {authUser.workspace?.name ?? workspace.name}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt style={{ color: 'var(--rs-text-muted)' }}>Onboarding</dt>
                        <dd style={{ color: 'var(--rs-text-primary)' }}>
                          {authUser.onboarding_completed ? 'Completed' : 'In progress'}
                        </dd>
                      </div>
                    </dl>
                    {!authUser.email_verified && (
                      <Link
                        to="/verify-email"
                        className="rs-focus-ring rs-btn-accent-soft inline-flex h-9 items-center rounded-xl border px-4 text-xs font-semibold"
                      >
                        Verify Email Address
                      </Link>
                    )}
                  </div>
                ) : (
                  <div
                    className="space-y-4 rounded-2xl border p-5"
                    style={{
                      backgroundColor: 'var(--rs-bg-raised)',
                      borderColor: 'var(--rs-border-subtle)',
                    }}
                  >
                    <div>
                      <h4 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                        No authenticated account yet
                      </h4>
                      <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                        Create a private RepoSathi account to persist repositories, real GitHub analytics snapshots, and isolated workflow state.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <Link
                        to="/signup"
                        className="rs-focus-ring rs-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Create Account
                      </Link>
                      <Link
                        to="/login"
                        className="rs-focus-ring rs-btn-secondary inline-flex h-9 items-center rounded-xl border px-4 text-xs font-semibold"
                      >
                        Sign In
                      </Link>
                    </div>
                  </div>
                )}
              </>
            )}

            {tab === 'security' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    Security &amp; Password
                  </h3>
                  <span
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-medium"
                    style={{
                      backgroundColor: 'var(--rs-gold-soft)',
                      borderColor: 'var(--rs-gold-border)',
                      color: 'var(--rs-gold)',
                    }}
                  >
                    <KeyRound className="h-3 w-3" />
                    Frontend UI Only
                  </span>
                </div>

                <form onSubmit={handlePasswordChangeSubmit} className="max-w-md space-y-3.5">
                  <PasswordInput
                    id="sec-current-password"
                    label="Current password"
                    value={currentPw}
                    onChange={setCurrentPw}
                    placeholder="Enter current password"
                    autoComplete="current-password"
                    required
                  />
                  <PasswordInput
                    id="sec-new-password"
                    label="New password (min 8 characters)"
                    value={newPw}
                    onChange={setNewPw}
                    placeholder="Enter new password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                  />
                  <PasswordInput
                    id="sec-confirm-password"
                    label="Confirm new password"
                    value={confirmNewPw}
                    onChange={setConfirmNewPw}
                    placeholder="Confirm new password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    error={
                      confirmNewPw && newPw !== confirmNewPw
                        ? 'Passwords do not match.'
                        : undefined
                    }
                  />

                  {pwError && (
                    <div
                      role="alert"
                      className="rounded-xl border px-3 py-2 text-xs"
                      style={{
                        backgroundColor: 'var(--rs-st-failed-bg)',
                        borderColor: 'var(--rs-st-failed-bd)',
                        color: 'var(--rs-st-failed-fg)',
                      }}
                    >
                      {pwError}
                    </div>
                  )}

                  {pwNotice && (
                    <div
                      role="status"
                      className="flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs leading-relaxed"
                      style={{
                        backgroundColor: 'var(--rs-gold-soft)',
                        borderColor: 'var(--rs-gold-border)',
                        color: 'var(--rs-text-primary)',
                      }}
                    >
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-gold)' }} />
                      <span>{pwNotice}</span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="rs-focus-ring rs-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold cursor-pointer"
                  >
                    Validate Password Update
                  </button>
                </form>

                <LuminaGoldRule />

                <ul className="space-y-2 text-xs">
                  {[
                    'Read-only defaults enforced for connected repositories and issue trackers.',
                    'External writes always require preview and explicit user approval.',
                    'Completed external writes cannot be blindly repeated on selective retry.',
                    'Password recovery is available via Forgot Password on the sign-in screen.',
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

            {tab === 'appearance' && (
              <>
                <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  Appearance — Lavender Lumina
                </h3>
                <p className="text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
                  Light Lavender is the default identity. Switch seamlessly to the deep plum Dark theme at any time.
                </p>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {(
                    [
                      {
                        mode: 'light' as const,
                        label: 'Light Lavender',
                        sub: 'Lavender Lumina default palette',
                        icon: Sun,
                      },
                      {
                        mode: 'dark' as const,
                        label: 'Dark Plum',
                        sub: 'Illuminated deep-plum alternative',
                        icon: Moon,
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
                              className="flex h-5 w-5 items-center justify-center rounded-full"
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

            {tab === 'ai_preferences' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    AI Preferences
                  </h3>
                  <DemoBadge label="Local Storage" />
                </div>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                  Preferences are stored locally in your browser. No live AI provider keys are collected or exposed in frontend code.
                </p>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pref-detail" className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
                      Response detail
                    </label>
                    <select
                      id="pref-detail"
                      value={aiPrefs.responseDetail}
                      onChange={(e) =>
                        updateAiPref('responseDetail', e.target.value as LocalAIPreferences['responseDetail'])
                      }
                      className="rs-input h-9 w-full rounded-xl border px-3 text-xs cursor-pointer"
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
                      value={aiPrefs.responseStyle}
                      onChange={(e) =>
                        updateAiPref('responseStyle', e.target.value as LocalAIPreferences['responseStyle'])
                      }
                      className="rs-input h-9 w-full rounded-xl border px-3 text-xs cursor-pointer"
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
                      value={aiPrefs.explainCodeDepth}
                      onChange={(e) =>
                        updateAiPref('explainCodeDepth', e.target.value as LocalAIPreferences['explainCodeDepth'])
                      }
                      className="rs-input h-9 w-full rounded-xl border px-3 text-xs cursor-pointer"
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
                      value={aiPrefs.contextScope}
                      onChange={(e) =>
                        updateAiPref('contextScope', e.target.value as LocalAIPreferences['contextScope'])
                      }
                      className="rs-input h-9 w-full rounded-xl border px-3 text-xs cursor-pointer"
                    >
                      <option value="changed_files_first">Changed files first (incremental)</option>
                      <option value="full_module">Full related module</option>
                    </select>
                  </div>
                </div>
              </>
            )}

            {tab === 'connections' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    Connections Summary
                  </h3>
                  <Link
                    to="/connections"
                    className="text-xs font-semibold hover:underline"
                    style={{ color: 'var(--rs-accent)' }}
                  >
                    Open Integrations Gallery →
                  </Link>
                </div>
                <div className="space-y-3">
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-4"
                    style={{
                      backgroundColor: 'var(--rs-bg-raised)',
                      borderColor: 'var(--rs-border-subtle)',
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <GitBranch className="h-4 w-4" style={{ color: 'var(--rs-accent)' }} />
                      <div>
                        <div className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                          GitHub
                        </div>
                        <div className="text-[11px]" style={{ color: 'var(--rs-text-secondary)' }}>
                          {authUser?.github_connected
                            ? `Connected as @${authUser.github_username ?? 'github-user'}`
                            : githubOAuthConfigured
                              ? 'OAuth configured on backend · Not connected yet'
                              : 'Not connected (OAuth env not configured)'}
                        </div>
                      </div>
                    </div>
                    <span
                      className="rounded-full border px-2.5 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: authUser?.github_connected
                          ? 'var(--rs-st-verified-bg)'
                          : 'var(--rs-st-pending-bg)',
                        borderColor: authUser?.github_connected
                          ? 'var(--rs-st-verified-bd)'
                          : 'var(--rs-st-pending-bd)',
                        color: authUser?.github_connected
                          ? 'var(--rs-success)'
                          : 'var(--rs-st-pending-fg)',
                      }}
                    >
                      {authUser?.github_connected ? 'Connected' : 'Not Connected'}
                    </span>
                  </div>

                  <div
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-4"
                    style={{
                      backgroundColor: 'var(--rs-bg-raised)',
                      borderColor: 'var(--rs-border-subtle)',
                    }}
                  >
                    <div>
                      <div className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                        FastAPI Backend API
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--rs-text-secondary)' }}>
                        {backendOnline
                          ? 'Reachable at localhost:8000'
                          : 'Offline — preview mode active'}
                      </div>
                    </div>
                    <span
                      className="rounded-full border px-2.5 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: backendOnline
                          ? 'var(--rs-st-verified-bg)'
                          : 'var(--rs-st-needs_review-bg)',
                        borderColor: backendOnline
                          ? 'var(--rs-st-verified-bd)'
                          : 'var(--rs-st-needs_review-bd)',
                        color: backendOnline
                          ? 'var(--rs-success)'
                          : 'var(--rs-st-needs_review-fg)',
                      }}
                    >
                      {backendOnline ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>
              </>
            )}

            {tab === 'notifications' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    Notifications
                  </h3>
                  <DemoBadge label="Local Storage" />
                </div>
                <div className="space-y-2.5">
                  <ToggleRow
                    label="Workflow approval reminders"
                    description="Highlight steps paused awaiting your explicit confirmation."
                    checked={notifPrefs.workflowApprovals}
                    onChange={(next) => {
                      setNotifPrefs((p) => ({ ...p, workflowApprovals: next }));
                      onToast('Notification preference saved locally.');
                    }}
                  />
                  <ToggleRow
                    label="Failed step alerts"
                    description="Surface selective retry indicators inside Command Center."
                    checked={notifPrefs.failedStepAlerts}
                    onChange={(next) => {
                      setNotifPrefs((p) => ({ ...p, failedStepAlerts: next }));
                      onToast('Notification preference saved locally.');
                    }}
                  />
                  <ToggleRow
                    label="Repository sync summaries"
                    description="Show local toast confirmations when analytics sync finishes."
                    checked={notifPrefs.syncSummaries}
                    onChange={(next) => {
                      setNotifPrefs((p) => ({ ...p, syncSummaries: next }));
                      onToast('Notification preference saved locally.');
                    }}
                  />
                </div>
              </>
            )}

            {tab === 'privacy' && (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    Privacy &amp; Data Handling
                  </h3>
                  <DemoBadge label="Local Storage" />
                </div>
                <div className="space-y-2.5">
                  <ToggleRow
                    label="Read-only repository default"
                    description="Enforced across RepoSathi: external writes always require approval."
                    checked={privacyPrefs.readOnlyByDefault}
                    onChange={() => {}}
                    disabled
                  />
                  <ToggleRow
                    label="Retain local prompt history"
                    description="Keep recent UI preferences saved inside this browser only."
                    checked={privacyPrefs.keepLocalHistory}
                    onChange={(next) => {
                      setPrivacyPrefs((p) => ({ ...p, keepLocalHistory: next }));
                      onToast('Privacy preference saved locally.');
                    }}
                  />
                  <ToggleRow
                    label="Anonymize preview screenshots"
                    description="UI preference flag for hiding sensitive handles when sharing previews."
                    checked={privacyPrefs.anonymizePreviews}
                    onChange={(next) => {
                      setPrivacyPrefs((p) => ({ ...p, anonymizePreviews: next }));
                      onToast('Privacy preference saved locally.');
                    }}
                  />
                </div>
              </>
            )}
          </section>
        </div>

        <LuminaGoldRule />
      </div>
    </div>
  );
}
