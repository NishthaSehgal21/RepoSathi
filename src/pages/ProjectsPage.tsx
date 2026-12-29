import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ExternalLink,
  FolderKanban,
  GitBranch,
  LayoutGrid,
  List,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Star,
  X,
} from 'lucide-react';
import { authApi, type BackendProject } from '../services/authApi';
import { useAuth } from '../context/AuthContext';
import { LuminaGoldRule } from '../components/lumina/LuminaVisuals';

interface ProjectsPageProps {
  onToast: (message: string) => void;
}

type SortKey = 'updated' | 'name' | 'stars';
type ViewMode = 'grid' | 'list';

function formatUpdated(value: number | null | undefined): string {
  if (!value) return 'Not synced yet';
  const ms = value < 1e12 ? value * 1000 : value;
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return 'Not synced yet';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function ProjectsPage({ onToast }: ProjectsPageProps) {
  const navigate = useNavigate();
  const { user, backendOnline } = useAuth();
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [importTarget, setImportTarget] = useState('');
  const [query, setQuery] = useState('');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [sortBy, setSortBy] = useState<SortKey>('updated');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [selectedProject, setSelectedProject] = useState<BackendProject | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    if (!backendOnline || !user) return;
    setLoading(true);
    try {
      const res = await authApi.listProjects();
      setProjects(res.projects);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }, [backendOnline, user]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!selectedProject) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedProject(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedProject]);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importTarget.trim()) return;
    if (!user) {
      navigate('/login');
      return;
    }
    setImporting(true);
    setError(null);
    try {
      const res = await authApi.importPublicRepo(importTarget.trim());
      setImportTarget('');
      onToast(`Imported ${res.imported} real repository record(s) from GitHub.`);
      await loadProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  const handleSync = async (projectId: string) => {
    setSyncingId(projectId);
    setError(null);
    try {
      await authApi.syncProject(projectId, 30);
      onToast('Synced 30-day repository metrics from GitHub.');
      await loadProjects();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncingId(null);
    }
  };

  const availableLanguages = useMemo(() => {
    const langs = new Set<string>();
    for (const p of projects) {
      if (p.language) langs.add(p.language);
    }
    return Array.from(langs).sort();
  }, [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = projects.filter((p) => {
      const matchesQuery =
        !q ||
        p.full_name.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        (p.language ?? '').toLowerCase().includes(q);
      const matchesLang =
        languageFilter === 'all' || (p.language ?? '') === languageFilter;
      return matchesQuery && matchesLang;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'stars') return b.stars_count - a.stars_count;
      return (b.last_synced_at ?? 0) - (a.last_synced_at ?? 0);
    });
  }, [projects, query, languageFilter, sortBy]);

  const featured = useMemo(() => {
    if (projects.length === 0) return null;
    return [...projects].sort((a, b) => b.stars_count - a.stars_count)[0];
  }, [projects]);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6 pb-8">
        <header className="rs-reveal flex flex-wrap items-end justify-between gap-4">
          <div>
            <span
              className="text-[10px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--rs-gold)' }}
            >
              Repository Gallery
            </span>
            <h2 className="font-display mt-1 text-3xl" style={{ color: 'var(--rs-text-primary)' }}>
              Projects
            </h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
              Import real public GitHub repositories (<span className="font-mono-code">owner/repo</span> or username) scoped privately to your account.
            </p>
          </div>
        </header>

        {/* Featured Repository Spotlight */}
        {featured && (
          <section className="rs-hero-surface rs-reveal-delay-1 flex flex-wrap items-center justify-between gap-5 rounded-3xl p-6">
            <div className="min-w-0 max-w-2xl space-y-2">
              <span
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                style={{
                  backgroundColor: 'var(--rs-gold-soft)',
                  borderColor: 'var(--rs-gold-border)',
                  color: 'var(--rs-gold)',
                }}
              >
                <Star className="h-3 w-3" />
                Featured Repository
              </span>
              <h3 className="font-display text-2xl sm:text-3xl" style={{ color: 'var(--rs-text-primary)' }}>
                {featured.name}
              </h3>
              <div className="font-mono-code text-xs" style={{ color: 'var(--rs-accent)' }}>
                {featured.full_name}
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                {featured.description || 'No description provided by GitHub.'}
              </p>
              <div className="tabular-nums-ui flex flex-wrap items-center gap-4 pt-1 text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                <span>{featured.language || 'Unknown'}</span>
                <span className="inline-flex items-center gap-1">
                  <Star className="h-3.5 w-3.5" style={{ color: 'var(--rs-gold)' }} />
                  {featured.stars_count} stars
                </span>
                <span className="inline-flex items-center gap-1">
                  <AlertCircle className="h-3.5 w-3.5" />
                  {featured.open_issues_count} open issues
                </span>
                <span>Last synced: {formatUpdated(featured.last_synced_at)}</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedProject(featured)}
                className="rs-focus-ring rs-btn-primary h-9 rounded-xl border px-4 text-xs font-semibold cursor-pointer"
              >
                Inspect Details
              </button>
              <button
                type="button"
                onClick={() => navigate(`/project-assistant?project=${encodeURIComponent(featured.id)}`)}
                className="rs-focus-ring rs-btn-secondary h-9 rounded-xl border px-4 text-xs font-semibold cursor-pointer"
              >
                Open Explorer
              </button>
            </div>
          </section>
        )}

        {/* Real GitHub Import Bar + Filter / Sort / Grid-List Controls */}
        <div className="rs-reveal-delay-1 rs-surface-card space-y-3 rounded-2xl p-3.5">
          <form onSubmit={handleImport} className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1">
              <GitBranch className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2" style={{ color: 'var(--rs-accent)' }} />
              <input
                type="text"
                value={importTarget}
                onChange={(e) => setImportTarget(e.target.value)}
                placeholder="Import GitHub repo or user (e.g. tiangolo/fastapi)..."
                className="rs-input h-9 w-full rounded-xl border pr-3 pl-9 text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={importing || !importTarget.trim()}
              className="rs-focus-ring rs-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              {user ? 'Import from GitHub' : 'Sign in to Import'}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 border-t pt-3" style={{ borderColor: 'var(--rs-border-subtle)' }}>
            <div className="relative min-w-[180px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2" style={{ color: 'var(--rs-text-muted)' }} />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter repositories..."
                className="rs-input h-8 w-full rounded-xl border pr-3 pl-9 text-xs"
              />
            </div>

            <select
              aria-label="Filter by language"
              value={languageFilter}
              onChange={(e) => setLanguageFilter(e.target.value)}
              className="rs-input h-8 rounded-xl border px-2.5 text-xs cursor-pointer"
            >
              <option value="all">All languages</option>
              {availableLanguages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort repositories"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="rs-input h-8 rounded-xl border px-2.5 text-xs cursor-pointer"
            >
              <option value="updated">Sort: Recently synced</option>
              <option value="stars">Sort: Stars</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>

            <div
              className="inline-flex rounded-xl border p-0.5"
              style={{
                backgroundColor: 'var(--rs-bg-raised)',
                borderColor: 'var(--rs-border-default)',
              }}
            >
              <button
                type="button"
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                onClick={() => setViewMode('grid')}
                className="rs-focus-ring flex h-7 w-7 items-center justify-center rounded-lg cursor-pointer"
                style={{
                  backgroundColor: viewMode === 'grid' ? 'var(--rs-accent-soft)' : 'transparent',
                  color: viewMode === 'grid' ? 'var(--rs-accent)' : 'var(--rs-text-muted)',
                }}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className="rs-focus-ring flex h-7 w-7 items-center justify-center rounded-lg cursor-pointer"
                style={{
                  backgroundColor: viewMode === 'list' ? 'var(--rs-accent-soft)' : 'transparent',
                  color: viewMode === 'list' ? 'var(--rs-accent)' : 'var(--rs-text-muted)',
                }}
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-xl border px-4 py-2.5 text-xs" style={{ backgroundColor: 'var(--rs-st-failed-bg)', borderColor: 'var(--rs-st-failed-bd)', color: 'var(--rs-st-failed-fg)' }}>
            {error}
          </div>
        )}

        <LuminaGoldRule />

        {!user ? (
          <div className="rs-surface-card flex flex-col items-center justify-center rounded-2xl border-dashed p-10 text-center">
            <FolderKanban className="h-8 w-8 opacity-60" style={{ color: 'var(--rs-accent)' }} />
            <h3 className="font-display mt-3 text-xl" style={{ color: 'var(--rs-text-primary)' }}>
              Sign in to manage your repositories
            </h3>
            <p className="mt-1 max-w-md text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
              Every account has completely isolated projects, analytics snapshots, and workflows stored in the FastAPI SQLite database.
            </p>
            <button
              type="button"
              onClick={() => navigate('/signup')}
              className="rs-focus-ring rs-btn-primary mt-4 h-9 rounded-xl border px-4 text-xs font-semibold cursor-pointer"
            >
              Create Account
            </button>
          </div>
        ) : loading ? (
          <div className="flex items-center gap-2 p-6 text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
            <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--rs-accent)' }} /> Loading your repositories...
          </div>
        ) : filtered.length === 0 ? (
          <div className="rs-surface-card rounded-2xl border-dashed p-10 text-center">
            <p className="text-sm font-medium" style={{ color: 'var(--rs-text-primary)' }}>No repositories match</p>
            <p className="mt-1 text-xs" style={{ color: 'var(--rs-text-muted)' }}>
              Paste a public GitHub repo like <span className="font-mono-code">tiangolo/fastapi</span> above or adjust your filters.
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="rs-reveal-delay-2 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <article
                key={p.id}
                onClick={() => setSelectedProject(p)}
                className="rs-surface-card rs-card-interactive flex flex-col justify-between rounded-2xl p-5 cursor-pointer"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                        {p.name}
                      </h3>
                      <div className="font-mono-code mt-0.5 truncate text-[11px]" style={{ color: 'var(--rs-accent)' }}>
                        {p.full_name}
                      </div>
                    </div>
                    <span
                      className="rounded-full border px-2 py-0.5 text-[10px] font-medium capitalize"
                      style={{
                        backgroundColor: 'var(--rs-bg-raised)',
                        borderColor: 'var(--rs-border-default)',
                        color: 'var(--rs-text-secondary)',
                      }}
                    >
                      {p.visibility}
                    </span>
                  </div>
                  <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                    {p.description || 'No description provided by GitHub.'}
                  </p>
                  <div className="tabular-nums-ui mt-3 flex flex-wrap items-center gap-3 text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                    <span>{p.language || 'Unknown'}</span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3 w-3" style={{ color: 'var(--rs-gold)' }} />
                      {p.stars_count}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <AlertCircle className="h-3 w-3" />
                      {p.open_issues_count}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                    Synced: {formatUpdated(p.last_synced_at)}
                  </div>
                </div>

                <div
                  className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3"
                  style={{ borderColor: 'var(--rs-border-subtle)' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    disabled={syncingId === p.id}
                    onClick={() => void handleSync(p.id)}
                    className="rs-focus-ring rs-btn-accent-soft inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold cursor-pointer"
                  >
                    <RefreshCw className={`h-3 w-3 ${syncingId === p.id ? 'animate-spin' : ''}`} />
                    Sync Analytics
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/project-assistant?project=${encodeURIComponent(p.id)}`)}
                    className="rs-focus-ring rs-btn-secondary inline-flex h-8 items-center rounded-lg border px-2.5 text-[11px] font-medium cursor-pointer"
                  >
                    Explorer
                  </button>
                  {p.html_url && (
                    <a
                      href={p.html_url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open ${p.full_name} on GitHub`}
                      className="rs-focus-ring rs-icon-btn inline-flex h-8 w-8 items-center justify-center rounded-lg border"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rs-reveal-delay-2 space-y-2.5">
            {filtered.map((p) => (
              <div
                key={p.id}
                onClick={() => setSelectedProject(p)}
                className="rs-surface-card rs-card-interactive flex flex-wrap items-center justify-between gap-4 rounded-2xl px-5 py-3.5 cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                      {p.name}
                    </span>
                    <span className="font-mono-code truncate text-[11px]" style={{ color: 'var(--rs-accent)' }}>
                      {p.full_name}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] tabular-nums-ui" style={{ color: 'var(--rs-text-muted)' }}>
                    <span>{p.language || 'Unknown'}</span>
                    <span className="inline-flex items-center gap-1"><Star className="h-3 w-3" style={{ color: 'var(--rs-gold)' }} />{p.stars_count}</span>
                    <span>{p.open_issues_count} open issues</span>
                    <span>Synced: {formatUpdated(p.last_synced_at)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    disabled={syncingId === p.id}
                    onClick={() => void handleSync(p.id)}
                    className="rs-focus-ring rs-btn-accent-soft inline-flex h-8 items-center gap-1 rounded-lg border px-3 text-[11px] font-semibold cursor-pointer"
                  >
                    <RefreshCw className={`h-3 w-3 ${syncingId === p.id ? 'animate-spin' : ''}`} />
                    Sync
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/project-assistant?project=${encodeURIComponent(p.id)}`)}
                    className="rs-focus-ring rs-btn-secondary inline-flex h-8 items-center rounded-lg border px-3 text-[11px] font-medium cursor-pointer"
                  >
                    Explorer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Repository Detail Preview Drawer */}
      {selectedProject && (
        <div
          className="fixed inset-0 z-50 flex justify-end backdrop-blur-[2px]"
          style={{ backgroundColor: 'var(--rs-backdrop)' }}
          onClick={() => setSelectedProject(null)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedProject.name} details`}
            onClick={(e) => e.stopPropagation()}
            className="rs-modal-in flex h-full w-full max-w-md flex-col border-l"
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-gold-border)',
              boxShadow: 'var(--rs-shadow-popover)',
            }}
          >
            <div
              className="flex items-start justify-between gap-3 border-b p-5"
              style={{
                background: 'var(--rs-hero-bg)',
                borderColor: 'var(--rs-border-default)',
              }}
            >
              <div className="min-w-0">
                <span className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--rs-gold)' }}>
                  Repository Preview
                </span>
                <h3 className="font-display mt-0.5 truncate text-2xl" style={{ color: 'var(--rs-text-primary)' }}>
                  {selectedProject.name}
                </h3>
                <div className="font-mono-code mt-0.5 truncate text-xs" style={{ color: 'var(--rs-accent)' }}>
                  {selectedProject.full_name}
                </div>
              </div>
              <button
                type="button"
                aria-label="Close preview"
                onClick={() => setSelectedProject(null)}
                className="rs-focus-ring rs-icon-btn flex h-8 w-8 items-center justify-center rounded-xl border cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              <p className="leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                {selectedProject.description || 'No description provided by GitHub.'}
              </p>

              <dl
                className="space-y-2.5 rounded-2xl border p-4 tabular-nums-ui"
                style={{
                  backgroundColor: 'var(--rs-bg-raised)',
                  borderColor: 'var(--rs-border-subtle)',
                }}
              >
                <div className="flex justify-between">
                  <dt style={{ color: 'var(--rs-text-muted)' }}>Language</dt>
                  <dd className="font-medium" style={{ color: 'var(--rs-text-primary)' }}>{selectedProject.language || 'Unknown'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt style={{ color: 'var(--rs-text-muted)' }}>Visibility</dt>
                  <dd className="capitalize" style={{ color: 'var(--rs-text-primary)' }}>{selectedProject.visibility}</dd>
                </div>
                <div className="flex justify-between">
                  <dt style={{ color: 'var(--rs-text-muted)' }}>Stars</dt>
                  <dd style={{ color: 'var(--rs-text-primary)' }}>{selectedProject.stars_count}</dd>
                </div>
                <div className="flex justify-between">
                  <dt style={{ color: 'var(--rs-text-muted)' }}>Open Issues</dt>
                  <dd style={{ color: 'var(--rs-text-primary)' }}>{selectedProject.open_issues_count}</dd>
                </div>
                <div className="flex justify-between">
                  <dt style={{ color: 'var(--rs-text-muted)' }}>Default Branch</dt>
                  <dd className="font-mono-code" style={{ color: 'var(--rs-text-primary)' }}>{selectedProject.default_branch}</dd>
                </div>
                <div className="flex justify-between">
                  <dt style={{ color: 'var(--rs-text-muted)' }}>Last Synced</dt>
                  <dd style={{ color: 'var(--rs-text-primary)' }}>{formatUpdated(selectedProject.last_synced_at)}</dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap gap-2 border-t p-5" style={{ borderColor: 'var(--rs-border-default)' }}>
              <button
                type="button"
                disabled={syncingId === selectedProject.id}
                onClick={() => void handleSync(selectedProject.id)}
                className="rs-focus-ring rs-btn-primary inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${syncingId === selectedProject.id ? 'animate-spin' : ''}`} />
                Sync Analytics
              </button>
              <button
                type="button"
                onClick={() => navigate(`/project-assistant?project=${encodeURIComponent(selectedProject.id)}`)}
                className="rs-focus-ring rs-btn-secondary inline-flex h-9 items-center rounded-xl border px-3.5 text-xs font-semibold cursor-pointer"
              >
                Explorer
              </button>
              {selectedProject.html_url && (
                <a
                  href={selectedProject.html_url}
                  target="_blank"
                  rel="noreferrer"
                  className="rs-focus-ring rs-icon-btn inline-flex h-9 w-9 items-center justify-center rounded-xl border"
                  aria-label="Open on GitHub"
                >
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
