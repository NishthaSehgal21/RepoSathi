import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  ChevronDown,
  FolderKanban,
  GitBranch,
  Plus,
  Search,
} from 'lucide-react';
import { DEMO_PROJECTS } from '../data/demoWorkspaceData';
import {
  DEMO_PROJECT_BOARD_META,
  type ProjectBoardGroup,
} from '../data/demoScreensData';
import { PageHeader } from '../components/ui/PageHeader';
import { DemoBadge } from '../components/ui/DemoBadge';
import { EmptyState } from '../components/ui/EmptyState';

interface ProjectsPageProps {
  onToast: (message: string) => void;
}

const BOARD_COLUMNS: Array<{ key: ProjectBoardGroup; label: string; hint: string }> = [
  { key: 'active', label: 'Active Projects', hint: 'Primary workspace focus' },
  { key: 'needs_analysis', label: 'Needs Analysis', hint: 'Not analyzed yet' },
  { key: 'recently_updated', label: 'Recently Updated', hint: 'Sample recent records' },
];

export function ProjectsPage({ onToast }: ProjectsPageProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'updated' | 'name'>('updated');

  const languages = useMemo(
    () => Array.from(new Set(DEMO_PROJECTS.map((p) => p.language))),
    []
  );

  const enriched = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DEMO_PROJECTS.map((project) => ({
      project,
      meta: DEMO_PROJECT_BOARD_META.find((m) => m.projectId === project.id)!,
    }))
      .filter(({ project }) => {
        const matchesQuery =
          !q ||
          project.name.toLowerCase().includes(q) ||
          project.repository.toLowerCase().includes(q) ||
          project.language.toLowerCase().includes(q);
        const matchesLang =
          languageFilter === 'all' || project.language === languageFilter;
        return matchesQuery && matchesLang;
      })
      .sort((a, b) =>
        sortBy === 'name'
          ? a.project.name.localeCompare(b.project.name)
          : b.meta.updatedSortScore - a.meta.updatedSortScore
      );
  }, [query, languageFilter, sortBy]);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-5 pb-6">
        <PageHeader
          title="Projects"
          description="Workspace board organizing your sample repositories, visibility, analysis state, and connection status. Real repository imports require the FastAPI backend."
          demoLabel="DEMO Board"
          actions={
            <button
              type="button"
              onClick={() =>
                onToast('Import repository is planned once GitHub App auth is connected to FastAPI.')
              }
              className="rs-focus-ring rs-btn-secondary inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Import Repository
            </button>
          }
        />

        {/* Search, Filter & Sort Toolbar */}
        <div
          className="flex flex-wrap items-center gap-2.5 rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--rs-bg-panel)',
            borderColor: 'var(--rs-border-default)',
          }}
        >
          <div className="relative min-w-[200px] flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--rs-text-muted)' }}
              aria-hidden="true"
            />
            <label htmlFor="projects-search" className="sr-only">
              Search projects
            </label>
            <input
              id="projects-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search projects, repositories, or languages..."
              className="rs-input h-9 w-full rounded-lg border pr-3 pl-9 text-xs"
            />
          </div>

          <div className="relative">
            <label htmlFor="projects-lang-filter" className="sr-only">
              Filter by language
            </label>
            <select
              id="projects-lang-filter"
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="rs-input h-9 appearance-none rounded-lg border pr-8 pl-3 text-xs font-medium cursor-pointer"
            >
              <option value="all">All languages</option>
              {languages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--rs-text-muted)' }}
            />
          </div>

          <div className="relative">
            <label htmlFor="projects-sort" className="sr-only">
              Sort projects
            </label>
            <select
              id="projects-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'updated' | 'name')}
              className="rs-input h-9 appearance-none rounded-lg border pr-8 pl-3 text-xs font-medium cursor-pointer"
            >
              <option value="updated">Sort: Recently updated</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--rs-text-muted)' }}
            />
          </div>
        </div>

        {/* Workspace Board */}
        {enriched.length === 0 ? (
          <EmptyState
            icon={FolderKanban}
            title="No matching projects"
            description="Adjust your search query or language filter to view sample DEMO projects."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setLanguageFilter('all');
                }}
                className="rs-focus-ring rs-btn-secondary h-8 rounded-lg border px-3 text-xs font-medium cursor-pointer"
              >
                Reset filters
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {BOARD_COLUMNS.map((col) => {
              const items = enriched.filter((e) => e.meta.group === col.key);
              return (
                <section
                  key={col.key}
                  aria-label={col.label}
                  className="flex flex-col gap-3 rounded-2xl border p-3.5"
                  style={{
                    backgroundColor: 'var(--rs-bg-panel)',
                    borderColor: 'var(--rs-border-default)',
                  }}
                >
                  <div
                    className="flex items-center justify-between border-b pb-2.5"
                    style={{ borderColor: 'var(--rs-border-subtle)' }}
                  >
                    <div>
                      <h3 className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                        {col.label}
                      </h3>
                      <p className="text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                        {col.hint}
                      </p>
                    </div>
                    <span
                      className="tabular-nums-ui rounded-full px-2 py-0.5 text-[10px] font-semibold"
                      style={{
                        backgroundColor: 'var(--rs-bg-raised)',
                        color: 'var(--rs-text-secondary)',
                      }}
                    >
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <div
                      className="rounded-xl border border-dashed p-5 text-center text-[11px]"
                      style={{
                        borderColor: 'var(--rs-border-subtle)',
                        color: 'var(--rs-text-muted)',
                      }}
                    >
                      No projects in this group.
                    </div>
                  ) : (
                    items.map(({ project, meta }) => (
                      <article
                        key={project.id}
                        className="rs-card-interactive rounded-xl border p-3.5"
                        style={{
                          backgroundColor: 'var(--rs-bg-raised)',
                          borderColor: 'var(--rs-border-subtle)',
                          boxShadow: 'var(--rs-shadow-card)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h4
                              className="truncate text-[13px] font-semibold"
                              style={{ color: 'var(--rs-text-primary)' }}
                            >
                              {project.name}
                            </h4>
                            <div
                              className="font-mono-code mt-0.5 flex items-center gap-1 truncate text-[10px]"
                              style={{ color: 'var(--rs-text-muted)' }}
                            >
                              <GitBranch className="h-3 w-3 shrink-0" style={{ color: 'var(--rs-accent)' }} />
                              {project.repository}
                            </div>
                          </div>
                          <DemoBadge />
                        </div>

                        <p
                          className="mt-2.5 line-clamp-2 text-[11px] leading-relaxed"
                          style={{ color: 'var(--rs-text-secondary)' }}
                        >
                          {project.contextSummary}
                        </p>

                        <dl
                          className="mt-3 grid grid-cols-2 gap-1.5 border-t pt-2.5 text-[10px]"
                          style={{ borderColor: 'var(--rs-border-subtle)' }}
                        >
                          <div>
                            <dt style={{ color: 'var(--rs-text-muted)' }}>Owner / Vis.</dt>
                            <dd style={{ color: 'var(--rs-text-secondary)' }}>
                              {meta.owner} · {meta.visibility}
                            </dd>
                          </div>
                          <div>
                            <dt style={{ color: 'var(--rs-text-muted)' }}>Language</dt>
                            <dd style={{ color: 'var(--rs-text-secondary)' }}>{project.language}</dd>
                          </div>
                        </dl>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <span
                            className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium"
                            style={{
                              backgroundColor: 'var(--rs-st-pending-bg)',
                              borderColor: 'var(--rs-st-pending-bd)',
                              color: 'var(--rs-st-pending-fg)',
                            }}
                          >
                            <AlertCircle className="h-2.5 w-2.5" aria-hidden="true" />
                            {meta.connectionNote}
                          </span>
                          <span className="tabular-nums-ui text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                            {meta.updatedLabel}
                          </span>
                        </div>

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => navigate('/command-center')}
                            className="rs-focus-ring rs-btn-accent-soft inline-flex h-7 flex-1 items-center justify-center gap-1 rounded-lg border px-2.5 text-[11px] font-medium cursor-pointer"
                          >
                            Open in Command Center
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate('/project-assistant')}
                            className="rs-focus-ring rs-btn-secondary inline-flex h-7 items-center justify-center rounded-lg border px-2.5 text-[11px] font-medium cursor-pointer"
                          >
                            Studio
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
