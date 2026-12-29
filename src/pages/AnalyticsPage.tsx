import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  GitBranch,
  GitPullRequest,
  AlertCircle,
  RefreshCw,
  ShieldCheck,
  Info,
  Download,
} from 'lucide-react';
import {
  authApi,
  type AnalyticsResponse,
  type BackendProject,
} from '../services/authApi';
import { useAuth } from '../context/AuthContext';
import {
  ContributionHeatmap,
  PrimaryAnalyticsChart,
  type ChartMode,
} from '../components/analytics/AnalyticsChartSuite';
import { LuminaGoldRule } from '../components/lumina/LuminaVisuals';

export function AnalyticsPage() {
  const { user, backendOnline } = useAuth();
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [chartMode, setChartMode] = useState<ChartMode>('area');
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!backendOnline || !user) return;
    setLoading(true);
    setError(null);
    try {
      const [projRes, anaRes] = await Promise.all([
        authApi.listProjects(),
        authApi.analytics(days, selectedProjectId || undefined),
      ]);
      setProjects(projRes.projects);
      setAnalytics(anaRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load analytics.');
    } finally {
      setLoading(false);
    }
  }, [backendOnline, user, days, selectedProjectId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSync = async () => {
    const targetId = selectedProjectId || projects[0]?.id;
    if (!targetId) return;
    setSyncing(true);
    setError(null);
    try {
      await authApi.syncProject(targetId, days);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  const handleExportCsv = () => {
    if (!analytics?.daily_series.length) return;
    const rows = [
      'date,commits,pull_requests,issues',
      ...analytics.daily_series.map((d) => `${d.date},${d.commits},${d.prs},${d.issues}`),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reposathi-analytics-${days}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    if (!analytics) return;
    const blob = new Blob([JSON.stringify(analytics, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `reposathi-analytics-${days}d.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const summary = analytics?.summary;
  const isLive = analytics?.data_status === 'live';

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-5 pb-8 rs-reveal">
        {/* Header & Filters */}
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--rs-gold)' }}>
              Repository & Workflow Telemetry
            </span>
            <h2 className="font-display mt-1 text-3xl leading-tight" style={{ color: 'var(--rs-text-primary)' }}>
              Analytics Studio
            </h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
              Real commit, PR, issue, language, heatmap, and workflow health metrics scoped strictly to your account.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* 7d / 30d / 90d */}
            <div className="inline-flex rounded-xl border p-0.5" style={{ backgroundColor: 'var(--rs-bg-panel)', borderColor: 'var(--rs-border-default)' }}>
              {([7, 30, 90] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setDays(w)}
                  className="rs-focus-ring h-8 rounded-lg border px-2.5 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: days === w ? 'var(--rs-accent-soft)' : 'transparent',
                    borderColor: days === w ? 'var(--rs-accent-border)' : 'transparent',
                    color: days === w ? 'var(--rs-accent)' : 'var(--rs-text-secondary)',
                  }}
                >
                  {w}d
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by repository"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="rs-input h-9 rounded-xl border px-3 text-xs font-medium cursor-pointer"
            >
              <option value="">All repositories ({projects.length})</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.full_name}</option>
              ))}
            </select>

            <button
              type="button"
              disabled={syncing || projects.length === 0}
              onClick={handleSync}
              className="rs-focus-ring rs-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              Sync GitHub
            </button>

            {analytics && (
              <button
                type="button"
                onClick={handleExportJson}
                className="rs-focus-ring rs-btn-secondary inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> JSON
              </button>
            )}
          </div>
        </header>

        {error && (
          <div role="alert" className="rounded-xl border px-4 py-2.5 text-xs" style={{ backgroundColor: 'var(--rs-st-failed-bg)', borderColor: 'var(--rs-st-failed-bd)', color: 'var(--rs-st-failed-fg)' }}>
            {error}
          </div>
        )}

        {/* KPI Cards — Real values or honest "—" */}
        <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          {[
            { label: `Commits (${days}d)`, value: summary ? summary.commits : '—', icon: GitBranch },
            { label: 'Pull Requests (Open / Merged)', value: summary ? `${summary.open_prs} / ${summary.merged_prs}` : '—', icon: GitPullRequest },
            { label: 'Issues (Open / Closed)', value: summary ? `${summary.open_issues} / ${summary.closed_issues}` : '—', icon: AlertCircle },
            { label: 'Workflows Saved', value: analytics ? analytics.workflow_health.total : '—', icon: Activity },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div key={kpi.label} className="rs-surface-card rounded-2xl p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium" style={{ color: 'var(--rs-text-secondary)' }}>{kpi.label}</span>
                  <Icon className="h-4 w-4" style={{ color: 'var(--rs-accent)' }} />
                </div>
                <div className="tabular-nums-ui font-display mt-2 text-3xl leading-none" style={{ color: 'var(--rs-text-primary)' }}>
                  {loading ? '…' : kpi.value}
                </div>
              </div>
            );
          })}
        </section>

        {/* Primary Single-Mode Switchable Chart */}
        <PrimaryAnalyticsChart
          data={analytics?.daily_series ?? []}
          mode={chartMode}
          onChangeMode={setChartMode}
          title="Commit, PR & Issue Activity"
          subtitle={`Showing ${days}-day window — switch between Smooth Area, Rounded Bar, or Multi-Line trend.`}
          isLive={isLive}
          onExportCsv={handleExportCsv}
        />

        {/* Contribution Heatmap + Language Distribution */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rs-surface-card rounded-2xl p-5 lg:col-span-7">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
              Contribution Heatmap
            </h3>
            <p className="mt-0.5 mb-4 text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
              Daily activity intensity from synced GitHub commits, PRs, and issues.
            </p>
            <ContributionHeatmap data={analytics?.heatmap ?? []} />
          </div>

          <div className="rs-surface-card rounded-2xl p-5 lg:col-span-5">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
              Language Distribution
            </h3>
            <p className="mt-0.5 mb-4 text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
              Actual repository byte proportions reported by GitHub.
            </p>
            {analytics?.languages.length ? (
              <div className="space-y-3">
                {analytics.languages.map((l) => (
                  <div key={l.language}>
                    <div className="mb-1 flex justify-between text-xs tabular-nums-ui">
                      <span className="font-medium" style={{ color: 'var(--rs-text-primary)' }}>{l.language}</span>
                      <span style={{ color: 'var(--rs-text-muted)' }}>{l.share}%</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--rs-bg-elevated)' }}>
                      <div className="h-full rounded-full" style={{ width: `${l.share}%`, backgroundColor: 'var(--rs-accent)' }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed p-6 text-center text-xs" style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-default)', color: 'var(--rs-text-muted)' }}>
                No language telemetry synced yet.
              </div>
            )}
          </div>
        </section>

        <LuminaGoldRule />

        {/* Repository Health & AI Usage */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rs-surface-card rounded-2xl p-5 lg:col-span-7">
            <h3 className="flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
              <ShieldCheck className="h-4 w-4" style={{ color: 'var(--rs-success)' }} />
              Repository Health Indicators
            </h3>
            {analytics?.repository_health.length ? (
              <div className="mt-3 space-y-2.5">
                {analytics.repository_health.map((rh) => (
                  <div key={rh.project_id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3" style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-subtle)' }}>
                    <div>
                      <div className="font-mono-code text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>{rh.full_name}</div>
                      <div className="mt-0.5 text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                        Description: {rh.has_description ? 'Yes' : 'Missing'} · License: {rh.has_license ? 'Yes' : 'Missing'} · Recent commits: {rh.recent_activity ? 'Yes' : 'None in window'}
                      </div>
                    </div>
                    <span className="tabular-nums-ui rounded-full border px-2.5 py-0.5 text-xs font-semibold" style={{ backgroundColor: 'var(--rs-accent-soft)', borderColor: 'var(--rs-accent-border)', color: 'var(--rs-accent)' }}>
                      {rh.score}/100
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-xs" style={{ color: 'var(--rs-text-muted)' }}>
                Import and sync a repository to evaluate health indicators.
              </p>
            )}
          </div>

          <div className="rs-surface-card rounded-2xl p-5 lg:col-span-5">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
              AI Usage & Billing
            </h3>
            <div className="mt-3 flex items-start gap-2.5 rounded-xl border p-4 text-xs leading-relaxed" style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-subtle)', color: 'var(--rs-text-secondary)' }}>
              <Info className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--rs-gold)' }} />
              <span>
                No AI provider API is connected yet. RepoSathi reports real provider-supplied token usage only and never fabricates usage or billing numbers.
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
