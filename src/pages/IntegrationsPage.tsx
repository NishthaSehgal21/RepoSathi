import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../services/authApi';
import { useAuth } from '../context/AuthContext';
import { loadAISettings } from '../services/aiProviders';
import { GitHubMark, LinearMark, OllamaMark } from '../components/ui/BrandIcons';

interface IntegrationsPageProps {
  onToast: (msg: string) => void;
}

export function IntegrationsPage({ onToast }: IntegrationsPageProps) {
  const { user, backendOnline, refreshSession } = useAuth();
  const [ghConnected, setGhConnected] = useState(false);
  const [ghHandle, setGhHandle] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!user || !backendOnline) {
      setGhConnected(false);
      setGhHandle(null);
      return;
    }
    try {
      const res = await authApi.listConnections();
      const gh = res.connections.find((c) => c.id === 'github');
      setGhConnected(gh?.status === 'connected');
      setGhHandle(gh?.account_identity ?? null);
    } catch {
      // Ignore
    }
  }, [user, backendOnline]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleConnect = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await authApi.githubStart();
      if (res.authorize_url) window.location.href = res.authorize_url;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Enable GitHub provider in Supabase Auth.';
      setError(msg);
      onToast(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    setBusy(true);
    try {
      await authApi.disconnectGithub();
      await refreshSession();
      await load();
      onToast('GitHub disconnected.');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Disconnect failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rs-dot-grid min-h-full px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <header>
          <div className="font-mono-code text-[11.5px] font-semibold tracking-[0.06em]" style={{ color: 'var(--rs-blue)' }}>
            $ CONNECTED TOOLS
          </div>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-slate-900">
            Integrations
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Connect tools via official OAuth and scoped tokens. RepoSathi never collects passwords or cookies.
          </p>
        </header>

        <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {error && (
            <div role="alert" className="bg-red-50 px-5 py-3 text-xs text-red-700">
              {error}
            </div>
          )}
          {/* GitHub */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-3.5">
              <GitHubMark className="mt-0.5 h-6 w-6 text-slate-900" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">GitHub</span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                      ghConnected
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-slate-200 bg-slate-100 text-slate-600'
                    }`}
                  >
                    {ghConnected ? `Connected (${ghHandle})` : 'Not connected'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Read-only access to repositories, commits, PRs, issues, and file dependency trees.
                </p>
              </div>
            </div>
            {ghConnected ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDisconnect()}
                className="h-9 rounded-lg border border-red-200 bg-red-50 px-4 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConnect()}
                className="h-9 rounded-lg px-4 text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--rs-blue)' }}
              >
                Connect GitHub
              </button>
            )}
          </div>

          {/* Linear */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-3.5">
              <LinearMark className="mt-0.5 h-6 w-6 text-slate-900" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">Linear</span>
                  <span className="rounded-full bg-[#edf0f5] px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    Planned
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Issue tracker connector for reading bugs and drafting approval-gated status updates.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToast('Linear OAuth integration is planned for the next milestone.')}
              className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Coming soon
            </button>
          </div>

          {/* Ollama */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <div className="flex items-start gap-3.5">
              <OllamaMark className="mt-0.5 h-6 w-6 text-slate-900" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">Ollama (Local AI)</span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                    style={{ backgroundColor: 'var(--rs-blue-soft)', color: 'var(--rs-blue-ink)' }}
                  >
                    Local runtime
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Runs <span className="font-mono-code">{loadAISettings().ollamaModel || 'local model'}</span> on your machine at <span className="font-mono-code">localhost:11434</span>.
                </p>
              </div>
            </div>
            <Link
              to="/ai-models"
              className="inline-flex h-9 items-center rounded-lg border border-slate-200 bg-white px-4 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Configure
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
