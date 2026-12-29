import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Clock,
  FolderKanban,
  GitBranch,
  GitPullRequest,
  Info,
  ShieldCheck,
  Sparkles,
  TerminalSquare,
} from 'lucide-react';
import { authApi, type AnalyticsResponse } from '../services/authApi';
import { useAuth } from '../context/AuthContext';
import {
  DEMO_ACTIVITY_EVENTS,
  DEMO_WORKFLOW_GALLERY,
} from '../data/demoScreensData';
import {
  ContributionHeatmap,
  PrimaryAnalyticsChart,
  type ChartMode,
} from '../components/analytics/AnalyticsChartSuite';
import { LuminaGoldRule, LuminaIsometricPreview } from '../components/lumina/LuminaVisuals';
import { GeneratePromptModal } from '../components/overview/GeneratePromptModal';
import { DemoBadge } from '../components/ui/DemoBadge';
import { WorkflowStatusBadge } from '../components/command-center/WorkflowStatusBadge';

interface OverviewPageProps {
  activeWorkspaceId: string;
}

export function OverviewPage(_props: OverviewPageProps) {
  const { user, backendOnline } = useAuth();
  const [chartMode, setChartMode] = useState<ChartMode>('area');
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [promptOpen, setPromptOpen] = useState(false);

  useEffect(() => {
    if (!backendOnline || !user) return;
    authApi
      .analytics(days)
      .then(setAnalytics)
      .catch(() => setAnalytics(null));
  }, [backendOnline, user, days]);

  const summary = analytics?.summary;
  const isLive = analytics?.data_status === 'live';

  const totalWorkflows = analytics?.workflow_health.total ?? null;
  const verifiedWorkflows = analytics?.workflow_health.verified ?? null;
  const workflowPct =
    totalWorkflows && totalWorkflows > 0 && verifiedWorkflows !== null
      ? Math.round((verifiedWorkflows / totalWorkflows) * 100)
      : null;

  const openPrs = summary?.open_prs ?? null;
  const mergedPrs = summary?.merged_prs ?? null;
  const totalPrs = openPrs !== null && mergedPrs !== null ? openPrs + mergedPrs : null;
  const mergedRatio =
    totalPrs && totalPrs > 0 && mergedPrs !== null
      ? Math.round((mergedPrs / totalPrs) * 100)
      : null;

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6 pb-8">
        {/* Illuminated Editorial Hero */}
        <section className="rs-hero-surface rs-reveal relative overflow-hidden rounded-3xl p-6 sm:p-8">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">
            <div className="max-w-xl space-y-3.5">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em]"
                style={{
                  backgroundColor: 'var(--rs-gold-soft)',
                  borderColor: 'var(--rs-gold-border)',
                  color: 'var(--rs-gold)',
                }}
              >
                <Sparkles className="h-3 w-3" />
                Lavender Lumina · Workspace Overview
              </span>
              <h2
                className="font-display text-3xl leading-[1.06] sm:text-[44px]"
                style={{ color: 'var(--rs-text-primary)' }}
              >
                {user
                  ? `Welcome back, ${user.full_name.split(' ')[0]}`
                  : 'One prompt. Every tool.'}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                {user
                  ? 'Monitor real repository commits, pull requests, workflow health, and dependency intelligence across your isolated workspace.'
                  : 'Connect your repositories, compose structured engineering prompts, and review approval-gated workflows inside one refined workspace.'}
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPromptOpen(true)}
                  className="rs-focus-ring rs-btn-primary inline-flex h-10 items-center gap-2 rounded-xl border px-4.5 text-xs font-semibold cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate Prompt
                </button>
                <Link
                  to="/analytics"
                  className="rs-focus-ring rs-btn-secondary inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-semibold"
                >
                  <BarChart3 className="h-3.5 w-3.5" style={{ color: 'var(--rs-accent)' }} />
                  Explore Analytics
                </Link>
                <Link
                  to="/command-center"
                  className="rs-focus-ring inline-flex h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold hover:underline"
                  style={{ color: 'var(--rs-accent)' }}
                >
                  <TerminalSquare className="h-3.5 w-3.5" />
                  Command Center
                </Link>
              </div>
            </div>

            <LuminaIsometricPreview />
          </div>
        </section>

        {/* 6 Visually Distinct Metric Presentations (NOT 6 identical cards) */}
        <section className="rs-reveal-delay-1 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Featured Repository Pair */}
          <div
            className="rs-surface-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-5"
            style={{ background: 'var(--rs-composer-bg)' }}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--rs-gold)' }}>
                  Repository Footprint
                </span>
                <div className="mt-2 flex items-baseline gap-3">
                  <span className="tabular-nums-ui font-display text-5xl leading-none" style={{ color: 'var(--rs-text-primary)' }}>
                    {analytics ? analytics.repositories_count : '—'}
                  </span>
                  <span className="text-xs font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
                    Total Repositories
                  </span>
                </div>
              </div>
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                style={{ backgroundColor: 'var(--rs-accent-soft)', color: 'var(--rs-accent)' }}
              >
                <FolderKanban className="h-5 w-5" />
              </span>
            </div>

            <div className="my-4 h-px" style={{ backgroundColor: 'var(--rs-border-subtle)' }} />

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-[11px] font-medium" style={{ color: 'var(--rs-text-muted)' }}>
                  Active Repositories ({days}d window)
                </div>
                <div className="tabular-nums-ui mt-0.5 text-xl font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  {analytics ? analytics.repository_health.filter((r) => r.recent_activity).length : '—'}
                </div>
              </div>
              <span
                className="rounded-full border px-2.5 py-1 text-[10px] font-semibold"
                style={{
                  backgroundColor: isLive ? 'var(--rs-st-verified-bg)' : 'var(--rs-st-pending-bg)',
                  borderColor: isLive ? 'var(--rs-st-verified-bd)' : 'var(--rs-st-pending-bd)',
                  color: isLive ? 'var(--rs-success)' : 'var(--rs-text-muted)',
                }}
              >
                {isLive ? 'GitHub Synced' : 'Awaiting Sync'}
              </span>
            </div>
          </div>

          {/* Right 4 varied telemetry tiles */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-7">
            {/* Total Commits — compact editorial tile */}
            <div className="rs-surface-card flex items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
              <div>
                <span className="text-[11px] font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
                  Total Commits ({days}d)
                </span>
                <div className="tabular-nums-ui font-display mt-1 text-3xl leading-none" style={{ color: 'var(--rs-text-primary)' }}>
                  {summary ? summary.commits : '—'}
                </div>
                <div className="mt-1 text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                  {isLive ? 'From GitHub REST API' : 'Connect & sync GitHub'}
                </div>
              </div>
              <span
                className="flex h-10 w-10 items-center justify-center rounded-full border"
                style={{
                  backgroundColor: 'var(--rs-bg-raised)',
                  borderColor: 'var(--rs-gold-border)',
                  color: 'var(--rs-gold)',
                }}
              >
                <GitBranch className="h-4 w-4" />
              </span>
            </div>

            {/* Pull Requests — inline merged ratio bar */}
            <div className="rs-surface-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
                  Pull Requests
                </span>
                <GitPullRequest className="h-4 w-4" style={{ color: 'var(--rs-accent)' }} />
              </div>
              <div className="tabular-nums-ui mt-1 flex items-baseline gap-2">
                <span className="font-display text-3xl leading-none" style={{ color: 'var(--rs-text-primary)' }}>
                  {openPrs !== null ? openPrs : '—'}
                </span>
                <span className="text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                  open · {mergedPrs !== null ? `${mergedPrs} merged` : 'no data'}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--rs-bg-elevated)' }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${mergedRatio ?? 0}%`,
                    backgroundColor: 'var(--rs-accent)',
                  }}
                />
              </div>
            </div>

            {/* Open Issues — crisp horizontal pill accent */}
            <div
              className="rs-surface-card flex items-center gap-3.5 rounded-2xl p-4 sm:p-5"
              style={{ borderLeft: '3px solid var(--rs-warning)' }}
            >
              <AlertCircle className="h-5 w-5 shrink-0" style={{ color: 'var(--rs-warning)' }} />
              <div className="min-w-0 flex-1">
                <span className="text-[11px] font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
                  Open Issues
                </span>
                <div className="tabular-nums-ui font-display mt-0.5 text-3xl leading-none" style={{ color: 'var(--rs-text-primary)' }}>
                  {summary ? summary.open_issues : '—'}
                </div>
              </div>
            </div>

            {/* Workflow Health — percentage indicator */}
            <div className="rs-surface-card flex flex-col justify-between rounded-2xl p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
                  Workflow Health
                </span>
                <ShieldCheck className="h-4 w-4" style={{ color: 'var(--rs-success)' }} />
              </div>
              <div className="tabular-nums-ui mt-1 flex items-baseline justify-between gap-2">
                <span className="font-display text-3xl leading-none" style={{ color: 'var(--rs-text-primary)' }}>
                  {workflowPct !== null ? `${workflowPct}%` : '—'}
                </span>
                <span className="text-[10.5px]" style={{ color: 'var(--rs-text-muted)' }}>
                  {totalWorkflows !== null ? `${verifiedWorkflows}/${totalWorkflows} verified` : 'Sign in to track'}
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--rs-bg-elevated)' }}>
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${workflowPct ?? 0}%`,
                    backgroundColor: 'var(--rs-success)',
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Date Filter + Single Primary Switchable Chart */}
        <section className="rs-reveal-delay-2 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--rs-text-muted)' }}>
              Engineering Velocity
            </span>
            <div
              className="inline-flex rounded-xl border p-0.5"
              style={{
                backgroundColor: 'var(--rs-bg-panel)',
                borderColor: 'var(--rs-border-default)',
              }}
            >
              {([7, 30, 90] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setDays(w)}
                  className="rs-focus-ring h-7 rounded-lg border px-2.5 text-[11px] font-medium cursor-pointer"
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
          </div>

          <PrimaryAnalyticsChart
            data={analytics?.daily_series ?? []}
            mode={chartMode}
            onChangeMode={setChartMode}
            title="Repository Activity Overview"
            subtitle="One focused chart visible at a time — switch smoothly between Area, Bar, and Multi-Line."
            isLive={isLive}
          />
        </section>

        <LuminaGoldRule />

        {/* Heatmap + Language Distribution + Repository Health */}
        <section className="rs-reveal-delay-3 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rs-surface-card rounded-2xl p-5 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                Contribution Heatmap
              </h3>
              <Link to="/analytics" className="text-xs font-medium hover:underline" style={{ color: 'var(--rs-accent)' }}>
                Details →
              </Link>
            </div>
            <ContributionHeatmap data={analytics?.heatmap ?? []} />
          </div>

          <div className="rs-surface-card rounded-2xl p-5 lg:col-span-3">
            <h3 className="mb-3 text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
              Language Distribution
            </h3>
            {analytics?.languages.length ? (
              <div className="space-y-2.5">
                {analytics.languages.slice(0, 5).map((l) => (
                  <div key={l.language}>
                    <div className="mb-1 flex justify-between text-[11px] tabular-nums-ui">
                      <span style={{ color: 'var(--rs-text-primary)' }}>{l.language}</span>
                      <span style={{ color: 'var(--rs-text-muted)' }}>{l.share}%</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--rs-bg-elevated)' }}>
                      <div className="h-full rounded-full" style={{ width: `${l.share}%`, backgroundColor: 'var(--rs-accent)' }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs leading-relaxed" style={{ color: 'var(--rs-text-muted)' }}>
                No synced language data yet. Import a repository in Projects to inspect real byte shares.
              </p>
            )}
          </div>

          <div className="rs-surface-card rounded-2xl p-5 lg:col-span-4">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
              <ShieldCheck className="h-4 w-4" style={{ color: 'var(--rs-success)' }} />
              Repository Health
            </h3>
            {analytics?.repository_health.length ? (
              <div className="space-y-2.5">
                {analytics.repository_health.slice(0, 3).map((rh) => (
                  <div
                    key={rh.project_id}
                    className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5"
                    style={{
                      backgroundColor: 'var(--rs-bg-raised)',
                      borderColor: 'var(--rs-border-subtle)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="font-mono-code truncate text-[11px] font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                        {rh.full_name}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                        License: {rh.has_license ? 'Yes' : 'No'} · Active: {rh.recent_activity ? 'Yes' : 'No'}
                      </div>
                    </div>
                    <span
                      className="tabular-nums-ui shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold"
                      style={{
                        backgroundColor: 'var(--rs-accent-soft)',
                        borderColor: 'var(--rs-accent-border)',
                        color: 'var(--rs-accent)',
                      }}
                    >
                      {rh.score}/100
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs leading-relaxed" style={{ color: 'var(--rs-text-muted)' }}>
                Health scores appear after syncing at least one repository from GitHub.
              </p>
            )}
          </div>
        </section>

        {/* Recent Activity + Latest Workflows + AI Insights (distinct compositions) */}
        <section className="rs-reveal-delay-3 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Recent Project Activity */}
          <div className="rs-surface-card rounded-2xl p-5 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  Recent Project Activity
                </h3>
                <DemoBadge label="DEMO" />
              </div>
              <Link to="/activity" className="text-xs font-medium hover:underline" style={{ color: 'var(--rs-accent)' }}>
                View all →
              </Link>
            </div>
            <ul className="space-y-2.5">
              {DEMO_ACTIVITY_EVENTS.slice(0, 4).map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-start justify-between gap-3 border-b pb-2.5 last:border-b-0 last:pb-0"
                  style={{ borderColor: 'var(--rs-border-subtle)' }}
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium" style={{ color: 'var(--rs-text-primary)' }}>
                      {ev.title}
                    </div>
                    <div className="mt-0.5 truncate text-[10.5px]" style={{ color: 'var(--rs-text-muted)' }}>
                      {ev.project} · {ev.application}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 text-[10px] tabular-nums-ui" style={{ color: 'var(--rs-text-muted)' }}>
                    <Clock className="h-3 w-3" />
                    {ev.timestamp}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Latest Workflows */}
          <div className="rs-surface-card rounded-2xl p-5 lg:col-span-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  Latest Workflows
                </h3>
                <DemoBadge label="DEMO" />
              </div>
              <Link to="/workflows" className="text-xs font-medium hover:underline" style={{ color: 'var(--rs-accent)' }}>
                Gallery →
              </Link>
            </div>
            <div className="space-y-2.5">
              {DEMO_WORKFLOW_GALLERY.slice(0, 3).map((wf) => (
                <Link
                  key={wf.id}
                  to={wf.isActiveInCommandCenter ? '/command-center' : '/workflows'}
                  className="rs-focus-ring rs-card-interactive block rounded-xl border p-3"
                  style={{
                    backgroundColor: 'var(--rs-bg-raised)',
                    borderColor: 'var(--rs-border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                      {wf.title}
                    </span>
                    <WorkflowStatusBadge status={wf.status} compact />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10.5px] tabular-nums-ui" style={{ color: 'var(--rs-text-muted)' }}>
                    <span>{wf.projectName}</span>
                    <span>{wf.verifiedSteps}/{wf.totalSteps} verified</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* AI Insights — honest unavailable state */}
          <div
            className="rs-glass-card flex flex-col justify-between rounded-2xl p-5 lg:col-span-3"
            style={{ borderColor: 'var(--rs-gold-border)' }}
          >
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" style={{ color: 'var(--rs-gold)' }} />
                <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  AI Insights
                </h3>
              </div>
              <div
                className="mt-3 flex items-start gap-2 rounded-xl border p-3 text-[11px] leading-relaxed"
                style={{
                  backgroundColor: 'var(--rs-gold-soft)',
                  borderColor: 'var(--rs-gold-border)',
                  color: 'var(--rs-text-secondary)',
                }}
              >
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-gold)' }} />
                <span>
                  Live AI insights are unavailable until a supported model provider is connected server-side. RepoSathi never fabricates AI diagnostics.
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPromptOpen(true)}
              className="rs-focus-ring rs-btn-accent-soft mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold cursor-pointer"
            >
              Compose Prompt
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>
      </div>

      <GeneratePromptModal
        open={promptOpen}
        onClose={() => setPromptOpen(false)}
      />
    </div>
  );
}
