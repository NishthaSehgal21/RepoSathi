import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  GitBranch,
  Search,
} from 'lucide-react';
import type { WorkflowStepStatus } from '../types/domain';
import { DEMO_WORKFLOW_GALLERY } from '../data/demoScreensData';
import { LuminaGoldRule } from '../components/lumina/LuminaVisuals';
import { DemoBadge } from '../components/ui/DemoBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { WorkflowStatusBadge } from '../components/command-center/WorkflowStatusBadge';

const ALL_STATUSES: Array<'all' | WorkflowStepStatus> = [
  'all',
  'draft',
  'pending',
  'running',
  'needs_review',
  'waiting_approval',
  'verified',
  'failed',
  'blocked',
  'stale',
];

const STATUS_CSS_KEY: Record<WorkflowStepStatus, string> = {
  draft: 'draft',
  pending: 'pending',
  running: 'running',
  needs_review: 'needs_review',
  waiting_approval: 'waiting_approval',
  verified: 'verified',
  failed: 'failed',
  blocked: 'blocked',
  stale: 'stale',
};

export function WorkflowsPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | WorkflowStepStatus>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'title'>('recent');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_WORKFLOW_GALLERY.filter((wf) => {
      const matchQuery =
        !q ||
        wf.title.toLowerCase().includes(q) ||
        wf.description.toLowerCase().includes(q) ||
        wf.projectName.toLowerCase().includes(q);
      const matchStatus = statusFilter === 'all' || wf.status === statusFilter;
      return matchQuery && matchStatus;
    }).sort((a, b) =>
      sortBy === 'title' ? a.title.localeCompare(b.title) : 0
    );
  }, [query, statusFilter, sortBy]);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-5 pb-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--rs-gold)' }}>
              Visual Workflow Gallery
            </span>
            <h2 className="font-display mt-1 text-3xl" style={{ color: 'var(--rs-text-primary)' }}>
              Workflows
            </h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
              Multi-step automation plans, dependency progress, and approval checkpoints. No external execution occurs in DEMO mode.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/command-center')}
            className="rs-focus-ring rs-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold cursor-pointer"
          >
            New Plan in Command Center
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </header>

        {/* Toolbar */}
        <div
          className="rs-surface-card rs-no-tilt flex flex-wrap items-center gap-2.5 rounded-2xl p-3"
        >
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--rs-text-muted)' }}
            />
            <label htmlFor="workflows-search" className="sr-only">
              Search workflows
            </label>
            <input
              id="workflows-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search workflows or projects..."
              className="rs-input h-9 w-full rounded-lg border pr-3 pl-9 text-xs"
            />
          </div>

          <div className="relative">
            <label htmlFor="workflows-status-filter" className="sr-only">
              Filter by status
            </label>
            <select
              id="workflows-status-filter"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | WorkflowStepStatus)
              }
              className="rs-input h-9 appearance-none rounded-lg border pr-8 pl-3 text-xs font-medium cursor-pointer"
            >
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s === 'all' ? 'All statuses' : s.replace('_', ' ')}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--rs-text-muted)' }}
            />
          </div>

          <div className="relative">
            <label htmlFor="workflows-sort" className="sr-only">
              Sort workflows
            </label>
            <select
              id="workflows-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'title')}
              className="rs-input h-9 appearance-none rounded-lg border pr-8 pl-3 text-xs font-medium cursor-pointer"
            >
              <option value="recent">Sort: Last updated</option>
              <option value="title">Sort: Name (A–Z)</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--rs-text-muted)' }}
            />
          </div>
        </div>

        {/* Visual Gallery */}
        {items.length === 0 ? (
          <EmptyState
            icon={GitBranch}
            title="No matching workflows"
            description="Try clearing your search query or choosing a different status filter."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('all');
                }}
                className="rs-focus-ring rs-btn-secondary h-8 rounded-lg border px-3 text-xs font-medium cursor-pointer"
              >
                Reset filters
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {items.map((wf) => (
              <article
                key={wf.id}
                className="rs-surface-card rs-card-interactive flex flex-col justify-between rounded-2xl p-5"
                style={{
                  borderColor: wf.isActiveInCommandCenter
                    ? 'var(--rs-gold-border)'
                    : 'var(--rs-border-default)',
                  boxShadow: wf.isActiveInCommandCenter
                    ? 'var(--rs-shadow-selected)'
                    : 'var(--rs-shadow-card)',
                }}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className="text-sm font-semibold tracking-tight"
                          style={{ color: 'var(--rs-text-primary)' }}
                        >
                          {wf.title}
                        </h3>
                        <DemoBadge />
                      </div>
                      <p className="mt-0.5 text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                        {wf.projectName} · {wf.updatedLabel}
                      </p>
                    </div>
                    <WorkflowStatusBadge status={wf.status} compact />
                  </div>

                  <p
                    className="mt-3 text-xs leading-relaxed"
                    style={{ color: 'var(--rs-text-secondary)' }}
                  >
                    {wf.description}
                  </p>

                  {/* Segmented step progress bar */}
                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] tabular-nums-ui">
                      <span style={{ color: 'var(--rs-text-secondary)' }}>
                        {wf.verifiedSteps} / {wf.totalSteps} steps verified
                      </span>
                      <span style={{ color: 'var(--rs-text-muted)' }}>
                        {wf.totalSteps} steps
                      </span>
                    </div>
                    <div className="flex gap-1.5">
                      {wf.stepStatuses.map((st, idx) => (
                        <div
                          key={idx}
                          title={`Step ${idx + 1}: ${st.replace('_', ' ')}`}
                          className="h-2 flex-1 rounded-full border"
                          style={{
                            backgroundColor: `var(--rs-st-${STATUS_CSS_KEY[st]}-bg)`,
                            borderColor: `var(--rs-st-${STATUS_CSS_KEY[st]}-bd)`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div
                  className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3.5"
                  style={{ borderColor: 'var(--rs-border-subtle)' }}
                >
                  <span className="text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                    {wf.isActiveInCommandCenter
                      ? 'Active in Command Center'
                      : 'Sample gallery record'}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/command-center')}
                    className={`rs-focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium cursor-pointer ${
                      wf.status === 'failed'
                        ? 'rs-btn-warning'
                        : wf.isActiveInCommandCenter
                        ? 'rs-btn-accent-soft'
                        : 'rs-btn-secondary'
                    }`}
                  >
                    {wf.status === 'failed'
                      ? 'Review & Retry in Center'
                      : 'Inspect in Command Center'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}

        <LuminaGoldRule />
      </div>
    </div>
  );
}
