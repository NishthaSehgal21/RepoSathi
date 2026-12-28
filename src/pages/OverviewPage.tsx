import { Link } from 'react-router-dom';
import {
  ArrowRight,
  FolderKanban,
  GitBranch,
  PlugZap,
  ShieldCheck,
  TerminalSquare,
  AlertCircle,
} from 'lucide-react';
import { DEMO_PROJECTS, DEMO_WORKSPACES } from '../data/demoWorkspaceData';
import {
  DEMO_ACTIVITY_EVENTS,
  DEMO_ACTIVITY_TREND,
  DEMO_LANGUAGE_DISTRIBUTION,
  DEMO_PROJECT_BOARD_META,
  DEMO_WORKFLOW_GALLERY,
} from '../data/demoScreensData';
import { PageHeader } from '../components/ui/PageHeader';
import { DemoBadge } from '../components/ui/DemoBadge';
import { WorkflowStatusBadge } from '../components/command-center/WorkflowStatusBadge';

interface OverviewPageProps {
  activeWorkspaceId: string;
}

export function OverviewPage({ activeWorkspaceId }: OverviewPageProps) {
  const workspace =
    DEMO_WORKSPACES.find((w) => w.id === activeWorkspaceId) ?? DEMO_WORKSPACES[0];
  const workspaceProjects = DEMO_PROJECTS.filter((p) => p.workspaceId === activeWorkspaceId);
  const displayedProjects = workspaceProjects.length > 0 ? workspaceProjects : DEMO_PROJECTS;

  const maxBar = Math.max(...DEMO_ACTIVITY_TREND.map((d) => d.plans + d.reviews));
  const areaPoints = DEMO_ACTIVITY_TREND.map((d, i) => {
    const x = (i / (DEMO_ACTIVITY_TREND.length - 1)) * 280 + 10;
    const y = 104 - (d.plans / 6) * 76;
    return `${x},${y}`;
  }).join(' ');
  const areaFillPath = `M 10,112 L ${areaPoints.replace(/ /g, ' L ')} L 290,112 Z`;

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6 pb-6">
        {/* Welcome & Workspace Header */}
        <PageHeader
          title={`Welcome back · ${workspace.name}`}
          description="Intelligence overview of your developer workspace. Real repository analysis, integrations, and usage metrics will populate once the FastAPI backend connects."
          demoLabel="DEMO Metrics"
          actions={
            <Link
              to="/command-center"
              className="rs-focus-ring rs-btn-primary inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-semibold"
            >
              <TerminalSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Open Command Center
            </Link>
          }
        />

        {/* Key Overview Metrics (strictly available / clearly DEMO) */}
        <section aria-label="Workspace metrics" className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
          {[
            {
              label: 'Total Projects',
              value: String(DEMO_PROJECTS.length),
              sub: `${displayedProjects.length} in current workspace (DEMO)`,
              icon: FolderKanban,
            },
            {
              label: 'Repository Analysis',
              value: '1 / 3',
              sub: 'Sample indexed · 0 live repos',
              icon: GitBranch,
            },
            {
              label: 'Sample Workflows',
              value: String(DEMO_WORKFLOW_GALLERY.length),
              sub: '1 failed · 1 waiting approval',
              icon: ShieldCheck,
            },
            {
              label: 'Connected Apps',
              value: '0 / 2',
              sub: 'GitHub & Tracker not connected',
              icon: PlugZap,
            },
          ].map((metric) => {
            const Icon = metric.icon;
            return (
              <div
                key={metric.label}
                className="rounded-xl border p-4"
                style={{
                  backgroundColor: 'var(--rs-bg-panel)',
                  borderColor: 'var(--rs-border-default)',
                  boxShadow: 'var(--rs-shadow-card)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--rs-text-secondary)' }}
                  >
                    {metric.label}
                  </span>
                  <span
                    className="flex h-7 w-7 items-center justify-center rounded-lg border"
                    style={{
                      backgroundColor: 'var(--rs-bg-raised)',
                      borderColor: 'var(--rs-border-subtle)',
                      color: 'var(--rs-accent)',
                    }}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </div>
                <div
                  className="tabular-nums-ui mt-2 text-2xl font-semibold tracking-tight"
                  style={{ color: 'var(--rs-text-primary)' }}
                >
                  {metric.value}
                </div>
                <div className="mt-1 text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                  {metric.sub}
                </div>
              </div>
            );
          })}
        </section>

        {/* Visualizations Row */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Smooth Area Trend (DEMO) */}
          <div
            className="rounded-2xl border p-5 lg:col-span-7"
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-border-default)',
              boxShadow: 'var(--rs-shadow-card)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3
                  className="text-sm font-semibold"
                  style={{ color: 'var(--rs-text-primary)' }}
                >
                  Sample Planning Activity
                </h3>
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                  Illustrative weekly workflow plans drafted (no live AI execution data)
                </p>
              </div>
              <DemoBadge label="Illustrative" />
            </div>

            <div className="mt-4">
              <svg
                viewBox="0 0 300 132"
                className="h-44 w-full"
                role="img"
                aria-label="Illustrative weekly planning activity trend chart"
              >
                <defs>
                  <linearGradient id="rsAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--rs-accent)" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="var(--rs-accent)" stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                {[28, 56, 84, 112].map((y) => (
                  <line
                    key={y}
                    x1="10"
                    y1={y}
                    x2="290"
                    y2={y}
                    stroke="var(--rs-border-subtle)"
                    strokeWidth="1"
                    strokeDasharray="3 4"
                  />
                ))}
                <path d={areaFillPath} fill="url(#rsAreaGrad)" />
                <polyline
                  points={areaPoints}
                  fill="none"
                  stroke="var(--rs-accent)"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {DEMO_ACTIVITY_TREND.map((d, i) => {
                  const x = (i / (DEMO_ACTIVITY_TREND.length - 1)) * 280 + 10;
                  const y = 104 - (d.plans / 6) * 76;
                  return (
                    <g key={d.label}>
                      <circle
                        cx={x}
                        cy={y}
                        r="3.2"
                        fill="var(--rs-bg-panel)"
                        stroke="var(--rs-accent)"
                        strokeWidth="2"
                      />
                      <text
                        x={x}
                        y="128"
                        textAnchor="middle"
                        fontSize="9"
                        fill="var(--rs-text-muted)"
                      >
                        {d.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Rounded Bar Distribution (DEMO) */}
          <div
            className="rounded-2xl border p-5 lg:col-span-5"
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-border-default)',
              boxShadow: 'var(--rs-shadow-card)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3
                  className="text-sm font-semibold"
                  style={{ color: 'var(--rs-text-primary)' }}
                >
                  Plans vs Reviews
                </h3>
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                  Sample daily distribution (DEMO)
                </p>
              </div>
              <DemoBadge label="DEMO" />
            </div>

            <div className="mt-6 flex h-32 items-end justify-between gap-2 px-1">
              {DEMO_ACTIVITY_TREND.map((d) => {
                const total = d.plans + d.reviews;
                const pct = Math.max(14, Math.round((total / maxBar) * 100));
                const reviewPct = Math.round((d.reviews / total) * 100);
                return (
                  <div key={d.label} className="flex flex-1 flex-col items-center gap-1.5">
                    <div
                      className="flex w-full max-w-[26px] flex-col justify-end overflow-hidden rounded-t-md"
                      style={{
                        height: `${pct}%`,
                        backgroundColor: 'var(--rs-accent-soft)',
                        border: '1px solid var(--rs-accent-border)',
                      }}
                      title={`${d.label}: ${d.plans} plans, ${d.reviews} reviews (DEMO)`}
                    >
                      <div
                        className="w-full"
                        style={{
                          height: `${reviewPct}%`,
                          backgroundColor: 'var(--rs-accent)',
                        }}
                      />
                    </div>
                    <span className="text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div
              className="mt-4 flex items-center gap-4 border-t pt-3 text-[11px]"
              style={{ borderColor: 'var(--rs-border-subtle)', color: 'var(--rs-text-secondary)' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: 'var(--rs-accent-soft)', border: '1px solid var(--rs-accent-border)' }} />
                Plans
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: 'var(--rs-accent)' }} />
                Reviews
              </span>
            </div>
          </div>
        </section>

        {/* Project Intelligence & Recent Activity */}
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Active Projects & Language Distribution */}
          <div
            className="space-y-4 rounded-2xl border p-5 lg:col-span-7"
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-border-default)',
              boxShadow: 'var(--rs-shadow-card)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                Project Intelligence
              </h3>
              <Link
                to="/projects"
                className="rs-focus-ring inline-flex items-center gap-1 rounded text-xs font-medium"
                style={{ color: 'var(--rs-accent)' }}
              >
                View board <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {DEMO_PROJECTS.map((proj) => {
                const meta = DEMO_PROJECT_BOARD_META.find((m) => m.projectId === proj.id);
                return (
                  <div
                    key={proj.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3"
                    style={{
                      backgroundColor: 'var(--rs-bg-raised)',
                      borderColor: 'var(--rs-border-subtle)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                          {proj.name}
                        </span>
                        <span className="font-mono-code text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                          {proj.repository}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                        <span>{proj.language}</span>
                        <span>·</span>
                        <span>{meta?.updatedLabel}</span>
                      </div>
                    </div>
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium"
                      style={{
                        backgroundColor: 'var(--rs-st-pending-bg)',
                        borderColor: 'var(--rs-st-pending-bd)',
                        color: 'var(--rs-st-pending-fg)',
                      }}
                    >
                      <AlertCircle className="h-2.5 w-2.5" aria-hidden="true" />
                      {meta?.analysisState.replace('_', ' ')}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Language Distribution Bar */}
            <div className="border-t pt-4" style={{ borderColor: 'var(--rs-border-subtle)' }}>
              <div className="mb-2 flex items-center justify-between text-[11px]">
                <span className="font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
                  Sample Language Distribution (DEMO)
                </span>
              </div>
              <div
                className="flex h-2.5 w-full overflow-hidden rounded-full border"
                style={{ borderColor: 'var(--rs-border-subtle)' }}
              >
                <div style={{ width: '54%', backgroundColor: 'var(--rs-accent)' }} />
                <div style={{ width: '24%', backgroundColor: 'var(--rs-accent-border)' }} />
                <div style={{ width: '22%', backgroundColor: 'var(--rs-success)' }} />
              </div>
              <div className="mt-2 flex flex-wrap gap-4 text-[11px] tabular-nums-ui" style={{ color: 'var(--rs-text-muted)' }}>
                {DEMO_LANGUAGE_DISTRIBUTION.map((item) => (
                  <span key={item.language}>
                    {item.language}: <strong style={{ color: 'var(--rs-text-secondary)' }}>{item.share}%</strong>
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Activity Strip */}
          <div
            className="space-y-3 rounded-2xl border p-5 lg:col-span-5"
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-border-default)',
              boxShadow: 'var(--rs-shadow-card)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                Recent Activity
              </h3>
              <Link
                to="/activity"
                className="rs-focus-ring inline-flex items-center gap-1 rounded text-xs font-medium"
                style={{ color: 'var(--rs-accent)' }}
              >
                Smart feed <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <ul className="space-y-2.5">
              {DEMO_ACTIVITY_EVENTS.slice(0, 4).map((evt) => (
                <li
                  key={evt.id}
                  className="rounded-xl border p-3"
                  style={{
                    backgroundColor: 'var(--rs-bg-raised)',
                    borderColor: 'var(--rs-border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-medium" style={{ color: 'var(--rs-text-primary)' }}>
                      {evt.title}
                    </span>
                    <WorkflowStatusBadge status={evt.status} compact />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                    <span>{evt.project} · {evt.application}</span>
                    <span className="tabular-nums-ui">{evt.timestamp}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </div>
  );
}
