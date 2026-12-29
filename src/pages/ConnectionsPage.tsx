import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  GitBranch,
  Layers,
  Lock,
} from 'lucide-react';
import { authApi } from '../services/authApi';
import { useAuth } from '../context/AuthContext';
import { LuminaGoldRule } from '../components/lumina/LuminaVisuals';

interface ConnectionsPageProps {
  onToast: (message: string) => void;
}

export function ConnectionsPage({ onToast }: ConnectionsPageProps) {
  const { user, backendOnline, githubOAuthConfigured, refreshSession } = useAuth();
  const [ghConnected, setGhConnected] = useState(false);
  const [ghUser, setGhUser] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!backendOnline || !user) {
      setGhConnected(false);
      setGhUser(null);
      return;
    }
    try {
      const res = await authApi.listConnections();
      const gh = res.connections.find((c) => c.id === 'github');
      setGhConnected(gh?.status === 'connected');
      setGhUser(gh?.account_identity ?? null);
    } catch {
      // ignore
    }
  }, [backendOnline, user]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleConnectGitHub = async () => {
    setBusy(true);
    try {
      const res = await authApi.githubStart();
      window.location.href = res.authorize_url;
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'GitHub OAuth not configured in backend/.env.');
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnectGitHub = async () => {
    setBusy(true);
    try {
      await authApi.disconnectGithub();
      await refreshSession();
      await load();
      onToast('GitHub account disconnected.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-6 pb-8 rs-reveal">
        <header>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--rs-gold)' }}>
            Integration Gallery
          </span>
          <h2 className="font-display mt-1 text-3xl" style={{ color: 'var(--rs-text-primary)' }}>
            Connections
          </h2>
          <p className="mt-1 text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
            Official OAuth authorization and scoped permissions. RepoSathi never collects third-party passwords or fakes connection states.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* GitHub */}
          <article className="rs-surface-card rs-depth-layered rounded-2xl p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: 'var(--rs-accent-soft)', color: 'var(--rs-accent)' }}>
                  <GitBranch className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>GitHub</h3>
                  <p className="text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>Source Control · OAuth / REST API</p>
                </div>
              </div>
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-medium"
                style={{
                  backgroundColor: ghConnected ? 'var(--rs-st-verified-bg)' : 'var(--rs-st-pending-bg)',
                  borderColor: ghConnected ? 'var(--rs-st-verified-bd)' : 'var(--rs-st-pending-bd)',
                  color: ghConnected ? 'var(--rs-success)' : 'var(--rs-st-pending-fg)',
                }}
              >
                {ghConnected ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                {ghConnected ? `Connected (${ghUser})` : 'Not connected'}
              </span>
            </div>

            <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
              Authorizes repository listings, commits, pull requests, issues, languages, and real dependency trees. Public repositories can also be imported directly from the Projects page without OAuth.
            </p>

            <div className="mt-3 flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
              <Lock className="h-3.5 w-3.5" style={{ color: 'var(--rs-gold)' }} />
              {githubOAuthConfigured
                ? 'OAuth credentials detected on backend.'
                : 'Set GITHUB_CLIENT_ID & GITHUB_CLIENT_SECRET in backend/.env to enable OAuth.'}
            </div>

            <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--rs-border-subtle)' }}>
              {ghConnected ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDisconnectGitHub()}
                  className="rs-btn-warning h-9 w-full rounded-xl border text-xs font-semibold cursor-pointer"
                >
                  Disconnect GitHub
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleConnectGitHub()}
                  className="rs-btn-primary h-9 w-full rounded-xl border text-xs font-semibold cursor-pointer"
                >
                  Connect with GitHub OAuth
                </button>
              )}
            </div>
          </article>

          {/* Issue Tracker (Linear) */}
          <article className="rs-surface-card rounded-2xl p-6">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: 'var(--rs-bg-elevated)', color: 'var(--rs-text-secondary)' }}>
                  <Layers className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>Issue Tracker (Linear)</h3>
                  <p className="text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>Issue Tracking · Planned OAuth</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-medium" style={{ backgroundColor: 'var(--rs-st-pending-bg)', borderColor: 'var(--rs-st-pending-bd)', color: 'var(--rs-st-pending-fg)' }}>
                <AlertCircle className="h-3 w-3" /> Not connected
              </span>
            </div>
            <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
              Planned second MVP connector for reading issues and drafting approval-gated status comments. External write operations always require explicit user confirmation.
            </p>
            <div className="mt-4 border-t pt-4" style={{ borderColor: 'var(--rs-border-subtle)' }}>
              <button
                type="button"
                onClick={() => onToast('Linear OAuth integration is not configured yet.')}
                className="rs-btn-secondary h-9 w-full rounded-xl border text-xs font-medium cursor-pointer"
              >
                OAuth Pending Backend Setup
              </button>
            </div>
          </article>
        </div>

        <LuminaGoldRule />
      </div>
    </div>
  );
}
