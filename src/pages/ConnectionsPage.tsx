import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  GitBranch,
  Layers,
  Lock,
  MessageSquare,
  PlugZap,
  Search,
  Workflow,
  X,
} from 'lucide-react';
import {
  DEMO_INTEGRATIONS,
  type DemoIntegrationItem,
  type IntegrationCategory,
} from '../data/demoScreensData';
import { PageHeader } from '../components/ui/PageHeader';
import { EmptyState } from '../components/ui/EmptyState';

interface ConnectionsPageProps {
  onToast: (message: string) => void;
}

const CATEGORIES: Array<'All' | IntegrationCategory> = [
  'All',
  'Source Control',
  'Issue Tracking',
  'Communication',
  'Developer Tools',
];

const APP_ICON_MAP: Record<string, typeof GitBranch> = {
  github: GitBranch,
  issue_tracker: Layers,
  docs_kb: BookOpen,
  cicd: Workflow,
  slack: MessageSquare,
};

export function ConnectionsPage({ onToast }: ConnectionsPageProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | IntegrationCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'not_connected' | 'planned'>('all');
  const [selected, setSelected] = useState<DemoIntegrationItem | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_INTEGRATIONS.filter((item) => {
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      const matchCat = category === 'All' || item.category === category;
      const matchStatus = statusFilter === 'all' || item.status === statusFilter;
      return matchQuery && matchCat && matchStatus;
    });
  }, [query, category, statusFilter]);

  const notConnected = filtered.filter((i) => i.status === 'not_connected');
  const planned = filtered.filter((i) => i.status === 'planned');

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6 pb-6">
        <PageHeader
          title="Connections"
          description="Integration gallery for developer tools. No external accounts are connected in this frontend prototype, and no passwords or session cookies are ever collected."
          demoLabel="OAuth Pending Backend"
        />

        {/* Toolbar */}
        <div
          className="space-y-3 rounded-xl border p-3.5"
          style={{
            backgroundColor: 'var(--rs-bg-panel)',
            borderColor: 'var(--rs-border-default)',
          }}
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[200px] flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--rs-text-muted)' }}
              />
              <label htmlFor="connections-search" className="sr-only">
                Search integrations
              </label>
              <input
                id="connections-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search integrations..."
                className="rs-input h-9 w-full rounded-lg border pr-3 pl-9 text-xs"
              />
            </div>

            <select
              aria-label="Filter integrations by status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'not_connected' | 'planned')
              }
              className="rs-input h-9 rounded-lg border px-3 text-xs font-medium cursor-pointer"
            >
              <option value="all">All statuses</option>
              <option value="not_connected">Not connected (MVP)</option>
              <option value="planned">Planned (post-MVP)</option>
            </select>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rs-focus-ring h-7 rounded-full border px-3 text-[11px] font-medium cursor-pointer ${
                    active ? 'rs-btn-accent-soft' : 'rs-btn-secondary'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Connected Applications (Honestly Empty!) */}
        <section aria-label="Connected applications">
          <h3
            className="mb-2.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--rs-text-muted)' }}
          >
            Connected Applications (0)
          </h3>
          <EmptyState
            icon={PlugZap}
            title="No live applications connected"
            description="Authorization uses official GitHub App / OAuth flows managed by the future FastAPI backend. Disconnected status is intentionally preserved until real auth exists."
          />
        </section>

        {/* Not Connected (MVP Scope) */}
        {notConnected.length > 0 && (
          <section aria-label="Available MVP integrations">
            <h3
              className="mb-2.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--rs-text-muted)' }}
            >
              Not Connected · MVP Scope ({notConnected.length})
            </h3>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {notConnected.map((item) => {
                const Icon = APP_ICON_MAP[item.id] ?? PlugZap;
                return (
                  <article
                    key={item.id}
                    className="rs-card-interactive flex flex-col justify-between rounded-2xl border p-5"
                    style={{
                      backgroundColor: 'var(--rs-bg-panel)',
                      borderColor: 'var(--rs-border-default)',
                      boxShadow: 'var(--rs-shadow-card)',
                    }}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                            style={{
                              backgroundColor: 'var(--rs-accent-soft)',
                              borderColor: 'var(--rs-accent-border)',
                              color: 'var(--rs-accent)',
                            }}
                          >
                            <Icon className="h-5 w-5" />
                          </span>
                          <div>
                            <h4 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                              {item.name}
                            </h4>
                            <span className="text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                              {item.category}
                            </span>
                          </div>
                        </div>

                        <span
                          className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full border px-2 text-[10px] font-medium"
                          style={{
                            backgroundColor: 'var(--rs-st-pending-bg)',
                            borderColor: 'var(--rs-st-pending-bd)',
                            color: 'var(--rs-st-pending-fg)',
                          }}
                        >
                          <AlertCircle className="h-2.5 w-2.5" />
                          Not connected
                        </span>
                      </div>

                      <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                        {item.description}
                      </p>

                      <div className="mt-3 flex items-start gap-1.5 text-[11px]" style={{ color: 'var(--rs-text-secondary)' }}>
                        <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-accent)' }} />
                        <span>{item.permissionSummary}</span>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t pt-3.5" style={{ borderColor: 'var(--rs-border-subtle)' }}>
                      <button
                        type="button"
                        onClick={() =>
                          onToast(
                            `${item.name} OAuth is not live yet — connect once FastAPI backend is deployed.`
                          )
                        }
                        className="rs-focus-ring rs-btn-secondary inline-flex h-8 flex-1 items-center justify-center rounded-lg border px-3 text-xs font-medium cursor-pointer"
                      >
                        Configure (Backend Required)
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelected(item)}
                        className="rs-focus-ring rs-btn-accent-soft inline-flex h-8 items-center justify-center rounded-lg border px-3 text-xs font-medium cursor-pointer"
                      >
                        Permissions
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Planned / Future */}
        {planned.length > 0 && (
          <section aria-label="Planned integrations">
            <h3
              className="mb-2.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--rs-text-muted)' }}
            >
              Planned · Post-MVP ({planned.length})
            </h3>
            <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
              {planned.map((item) => {
                const Icon = APP_ICON_MAP[item.id] ?? PlugZap;
                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-dashed p-4"
                    style={{
                      backgroundColor: 'var(--rs-bg-panel)',
                      borderColor: 'var(--rs-border-default)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                        <Icon className="h-4 w-4" style={{ color: 'var(--rs-text-muted)' }} />
                        {item.name}
                      </span>
                      <span
                        className="rounded-full border px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                        style={{
                          backgroundColor: 'var(--rs-bg-raised)',
                          borderColor: 'var(--rs-border-subtle)',
                          color: 'var(--rs-text-muted)',
                        }}
                      >
                        Planned
                      </span>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                      {item.description}
                    </p>
                    <p className="mt-2 text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                      {item.setupNote}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Permissions Detail Dialog */}
      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-[2px]"
          style={{ backgroundColor: 'var(--rs-backdrop)' }}
          onClick={() => setSelected(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${selected.name} planned permissions`}
            className="w-full max-w-md rounded-2xl border p-5"
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-border-default)',
              boxShadow: 'var(--rs-shadow-popover)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                {selected.name} — Planned Scopes
              </h3>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                className="rs-focus-ring rs-icon-btn rounded-md border p-1 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
              {selected.setupNote}
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {selected.scopes.map((sc) => (
                <span
                  key={sc}
                  className="font-mono-code rounded-md border px-2 py-1 text-[11px]"
                  style={{
                    backgroundColor: 'var(--rs-bg-input)',
                    borderColor: 'var(--rs-border-default)',
                    color: 'var(--rs-accent)',
                  }}
                >
                  {sc}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
