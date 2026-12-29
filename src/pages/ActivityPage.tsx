import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, ScrollText, Search } from 'lucide-react';
import {
  DEMO_ACTIVITY_EVENTS,
  type DemoActivityRecord,
} from '../data/demoScreensData';
import { LuminaGoldRule } from '../components/lumina/LuminaVisuals';
import { DemoBadge } from '../components/ui/DemoBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { WorkflowStatusBadge } from '../components/command-center/WorkflowStatusBadge';

type GroupBy = 'dateGroup' | 'project' | 'workflow' | 'application';

export function ActivityPage() {
  const [query, setQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState('all');
  const [appFilter, setAppFilter] = useState('all');
  const [groupBy, setGroupBy] = useState<GroupBy>('dateGroup');
  const [collapsed, setCollapsed] = useState<Set<string>>(() => new Set());
  const [selectedEvent, setSelectedEvent] = useState<DemoActivityRecord | null>(
    DEMO_ACTIVITY_EVENTS[0]
  );

  const projects = useMemo(
    () => Array.from(new Set(DEMO_ACTIVITY_EVENTS.map((e) => e.project))),
    []
  );
  const apps = useMemo(
    () => Array.from(new Set(DEMO_ACTIVITY_EVENTS.map((e) => e.application))),
    []
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_ACTIVITY_EVENTS.filter((e) => {
      const matchQuery =
        !q ||
        e.title.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.workflow.toLowerCase().includes(q);
      const matchProj = projectFilter === 'all' || e.project === projectFilter;
      const matchApp = appFilter === 'all' || e.application === appFilter;
      return matchQuery && matchProj && matchApp;
    });
  }, [query, projectFilter, appFilter]);

  const groups = useMemo(() => {
    const map = new Map<string, DemoActivityRecord[]>();
    for (const evt of filtered) {
      const key = evt[groupBy];
      const list = map.get(key) ?? [];
      list.push(evt);
      map.set(key, list);
    }
    return Array.from(map.entries());
  }, [filtered, groupBy]);

  const toggleGroup = (key: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-5 pb-6">
        <header>
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--rs-gold)' }}>
            Smart Activity Feed
          </span>
          <h2 className="font-display mt-1 text-3xl" style={{ color: 'var(--rs-text-primary)' }}>
            Activity
          </h2>
          <p className="mt-1 text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
            Organized events across projects, workflows, and applications. Sample entries are clearly marked DEMO.
          </p>
        </header>

        {/* Filters */}
        <div
          className="rs-surface-card rs-no-tilt flex flex-wrap items-center gap-2.5 rounded-2xl p-3"
        >
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--rs-text-muted)' }}
            />
            <label htmlFor="activity-search" className="sr-only">
              Search activity
            </label>
            <input
              id="activity-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search activity events..."
              className="rs-input h-9 w-full rounded-lg border pr-3 pl-9 text-xs"
            />
          </div>

          <select
            aria-label="Filter by project"
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="rs-input h-9 rounded-lg border px-3 text-xs font-medium cursor-pointer"
          >
            <option value="all">All projects</option>
            {projects.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>

          <select
            aria-label="Filter by application"
            value={appFilter}
            onChange={(e) => setAppFilter(e.target.value)}
            className="rs-input h-9 rounded-lg border px-3 text-xs font-medium cursor-pointer"
          >
            <option value="all">All apps</option>
            {apps.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>

          <select
            aria-label="Group activity by"
            value={groupBy}
            onChange={(e) => setGroupBy(e.target.value as GroupBy)}
            className="rs-input h-9 rounded-lg border px-3 text-xs font-medium cursor-pointer"
          >
            <option value="dateGroup">Group: Date</option>
            <option value="project">Group: Project</option>
            <option value="workflow">Group: Workflow</option>
            <option value="application">Group: Application</option>
          </select>
        </div>

        {/* Feed + Detail Split */}
        {groups.length === 0 ? (
          <EmptyState
            icon={ScrollText}
            title="No matching activity"
            description="Clear your filters or search term to view sample DEMO events."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-8">
              {groups.map(([key, events]) => {
                const isCollapsed = collapsed.has(key);
                return (
                  <section
                    key={key}
                    className="overflow-hidden rounded-2xl border"
                    style={{
                      backgroundColor: 'var(--rs-bg-panel)',
                      borderColor: 'var(--rs-border-default)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => toggleGroup(key)}
                      aria-expanded={!isCollapsed}
                      className="rs-focus-ring flex w-full items-center justify-between px-4 py-3 text-left cursor-pointer"
                      style={{ backgroundColor: 'var(--rs-bg-raised)' }}
                    >
                      <span className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                        {isCollapsed ? (
                          <ChevronRight className="h-3.5 w-3.5" />
                        ) : (
                          <ChevronDown className="h-3.5 w-3.5" />
                        )}
                        {key}
                      </span>
                      <span
                        className="tabular-nums-ui rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{
                          backgroundColor: 'var(--rs-bg-panel)',
                          color: 'var(--rs-text-muted)',
                        }}
                      >
                        {events.length}
                      </span>
                    </button>

                    {!isCollapsed && (
                      <ul className="divide-y" style={{ borderColor: 'var(--rs-border-subtle)' }}>
                        {events.map((evt) => {
                          const active = selectedEvent?.id === evt.id;
                          return (
                            <li key={evt.id} className="relative">
                              <button
                                type="button"
                                onClick={() => setSelectedEvent(evt)}
                                className="rs-focus-ring flex w-full gap-3 px-4 py-3.5 text-left transition-colors cursor-pointer"
                                style={{
                                  backgroundColor: active ? 'var(--rs-bg-selected)' : 'transparent',
                                }}
                              >
                                <span
                                  aria-hidden="true"
                                  className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                                  style={{
                                    backgroundColor: active ? 'var(--rs-gold)' : 'var(--rs-accent)',
                                  }}
                                />
                                <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                                  <span className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-[13px] font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                                      {evt.title}
                                    </span>
                                    <span className="flex items-center gap-2">
                                      <span className="tabular-nums-ui text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                                        {evt.timestamp}
                                      </span>
                                      <WorkflowStatusBadge status={evt.status} compact />
                                    </span>
                                  </span>
                                  <span className="text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                                    {evt.description}
                                  </span>
                                  <span className="flex flex-wrap items-center gap-2 text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                                    <span>{evt.project}</span>
                                    <span>·</span>
                                    <span>{evt.workflow}</span>
                                    <span>·</span>
                                    <span>{evt.application}</span>
                                  </span>
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>

            {/* Event Detail Panel */}
            <aside className="lg:col-span-4">
              <div className="rs-surface-card sticky top-0 rounded-2xl p-4">
                {selectedEvent ? (
                  <div className="space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-accent)' }}>
                        Event Detail
                      </span>
                      <DemoBadge />
                    </div>
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                      {selectedEvent.title}
                    </h3>
                    <WorkflowStatusBadge status={selectedEvent.status} />
                    <p className="leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                      {selectedEvent.detailNote}
                    </p>
                    <dl className="space-y-2 border-t pt-3 text-[11px]" style={{ borderColor: 'var(--rs-border-subtle)' }}>
                      <div className="flex justify-between gap-2">
                        <dt style={{ color: 'var(--rs-text-muted)' }}>Project</dt>
                        <dd style={{ color: 'var(--rs-text-primary)' }}>{selectedEvent.project}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt style={{ color: 'var(--rs-text-muted)' }}>Workflow</dt>
                        <dd className="text-right" style={{ color: 'var(--rs-text-primary)' }}>{selectedEvent.workflow}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt style={{ color: 'var(--rs-text-muted)' }}>Application</dt>
                        <dd style={{ color: 'var(--rs-text-primary)' }}>{selectedEvent.application}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt style={{ color: 'var(--rs-text-muted)' }}>Timestamp</dt>
                        <dd className="tabular-nums-ui" style={{ color: 'var(--rs-text-primary)' }}>
                          {selectedEvent.dateGroup} · {selectedEvent.timestamp}
                        </dd>
                      </div>
                      {selectedEvent.evidenceRef && (
                        <div className="flex justify-between gap-2">
                          <dt style={{ color: 'var(--rs-text-muted)' }}>Reference</dt>
                          <dd className="font-mono-code" style={{ color: 'var(--rs-accent)' }}>
                            {selectedEvent.evidenceRef}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                ) : (
                  <p className="text-xs" style={{ color: 'var(--rs-text-muted)' }}>
                    Select an activity event to inspect details.
                  </p>
                )}
              </div>
            </aside>
          </div>
        )}
        <LuminaGoldRule />
      </div>
    </div>
  );
}
