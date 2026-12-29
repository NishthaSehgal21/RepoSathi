import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ExternalLink,
  FileCode2,
  Folder,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  authApi,
  type BackendProject,
  type RepoIntelligenceResponse,
} from '../services/authApi';
import { useAuth } from '../context/AuthContext';
import { GitHubMark } from '../components/ui/BrandIcons';

interface ProjectsPageProps {
  onProjectsChanged: () => void;
  onSelectProject: (id: string) => void;
  onToast: (msg: string) => void;
}

export function ProjectsPage({
  onProjectsChanged,
  onSelectProject,
  onToast,
}: ProjectsPageProps) {
  const { user, backendOnline } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const exploreId = searchParams.get('explore');

  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [importTarget, setImportTarget] = useState('');
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);

  const [intel, setIntel] = useState<RepoIntelligenceResponse | null>(null);
  const [intelLoading, setIntelLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    if (!user || !backendOnline) {
      setProjects([]);
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.listProjects();
      setProjects(res.projects);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }, [user, backendOnline]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!exploreId || !user || !backendOnline) {
      setIntel(null);
      return;
    }
    let active = true;
    setIntelLoading(true);
    setError(null);
    authApi
      .projectIntelligence(exploreId)
      .then((res) => {
        if (!active) return;
        setIntel(res);
        setSelectedFile(res.analyzed_files[0] ?? res.nodes[0]?.path ?? null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to inspect repository.');
        setIntel(null);
      })
      .finally(() => {
        if (active) setIntelLoading(false);
      });
    return () => {
      active = false;
    };
  }, [exploreId, user, backendOnline]);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importTarget.trim() || !user) return;
    setImporting(true);
    setError(null);
    try {
      const res = await authApi.importPublicRepo(importTarget.trim());
      setImportTarget('');
      onToast(`Imported ${res.imported} repository record(s).`);
      await loadProjects();
      onProjectsChanged();
      if (res.project_id) onSelectProject(res.project_id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  const handleSync = async (id: string) => {
    setSyncingId(id);
    setError(null);
    try {
      await authApi.syncProject(id, 30);
      onToast('Synced 30-day repository metrics.');
      await loadProjects();
      onProjectsChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncingId(null);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      await authApi.deleteProject(id);
      setProjects((prev) => prev.filter((p) => p.id !== id));
      onProjectsChanged();
      if (exploreId === id) setSearchParams({});
      onToast(`Removed ${name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove project.');
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter(
      (p) => !q || p.full_name.toLowerCase().includes(q) || (p.description ?? '').toLowerCase().includes(q)
    );
  }, [projects, query]);

  const selectedImports = intel && selectedFile ? (intel.imports_by_file[selectedFile] ?? []) : [];
  const reverseDeps =
    intel && selectedFile
      ? intel.edges.filter((e) => e.target === selectedFile).map((e) => e.source)
      : [];

  return (
    <div className="rs-dot-grid min-h-full px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-mono-code text-[11.5px] font-semibold tracking-[0.06em]" style={{ color: 'var(--rs-blue)' }}>
              $ REPOSITORIES
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-slate-900">
              Projects
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Import and sync public GitHub repositories via Supabase Edge Functions.
            </p>
          </div>
        </header>

        {/* Import bar */}
        <form onSubmit={handleImport} className="rs-prompt-card flex flex-wrap items-center gap-2 rounded-xl p-2.5">
          <GitHubMark className="ml-2 h-4 w-4 text-slate-500" />
          <input
            type="text"
            value={importTarget}
            onChange={(e) => setImportTarget(e.target.value)}
            placeholder="owner/repo or GitHub username (e.g. tiangolo/fastapi)"
            className="min-w-[220px] flex-1 bg-transparent px-2 py-1.5 font-mono-code text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          {user ? (
            <button
              type="submit"
              disabled={importing || !importTarget.trim()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              style={{ backgroundColor: 'var(--rs-blue)' }}
            >
              {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
              Import
            </button>
          ) : (
            <Link
              to="/login"
              className="inline-flex h-9 items-center rounded-lg px-4 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--rs-blue)' }}
            >
              Sign in to import
            </Link>
          )}
        </form>

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {projects.length > 0 && (
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter projects..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-3 pl-8 text-xs focus:border-[#2557e5] focus:outline-none"
            />
          </div>
        )}

        {/* Projects Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          {!user ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-slate-900">Sign in to manage repositories</p>
              <p className="mt-1 text-xs text-slate-500">
                Each account stores isolated repositories and analytics snapshots in Supabase Postgres with RLS.
              </p>
              <Link
                to="/login"
                className="mt-4 inline-flex h-9 items-center rounded-lg px-4 text-xs font-semibold text-white"
                style={{ backgroundColor: 'var(--rs-blue)' }}
              >
                Sign in
              </Link>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 p-10 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading repositories...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              No repositories imported yet. Enter a public GitHub <span className="font-mono-code">owner/repo</span> above.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Repository</th>
                    <th className="px-4 py-2.5">Branch</th>
                    <th className="px-4 py-2.5">Language</th>
                    <th className="px-4 py-2.5">Stars</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="font-mono-code font-medium text-slate-900">{p.full_name}</div>
                        {p.description && (
                          <div className="mt-0.5 line-clamp-1 max-w-md text-[11px] text-slate-500">
                            {p.description}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono-code text-slate-600">{p.default_branch}</td>
                      <td className="px-4 py-3 text-slate-600">{p.language || '—'}</td>
                      <td className="px-4 py-3 text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-3 w-3 text-slate-400" /> {p.stars_count}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={syncingId === p.id}
                            onClick={() => void handleSync(p.id)}
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <RefreshCw className={`h-3 w-3 ${syncingId === p.id ? 'animate-spin' : ''}`} />
                            Sync
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectProject(p.id);
                              setSearchParams({ explore: p.id });
                            }}
                            className="h-7 rounded-md px-2.5 text-[11px] font-semibold cursor-pointer"
                            style={{ backgroundColor: 'var(--rs-blue-soft)', color: 'var(--rs-blue-ink)' }}
                          >
                            Explore
                          </button>
                          {p.html_url && (
                            <a
                              href={p.html_url}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`Open ${p.full_name} on GitHub`}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleDelete(p.id, p.full_name)}
                            aria-label={`Delete ${p.full_name}`}
                            className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Inline Repository Explorer */}
        {exploreId && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <div className="text-xs font-semibold text-slate-900">
                Repository Explorer {intel ? `· ${intel.full_name}@${intel.branch}` : ''}
              </div>
              <button
                type="button"
                onClick={() => setSearchParams({})}
                className="rounded p-1 text-slate-500 hover:bg-slate-200/70 cursor-pointer"
                aria-label="Close explorer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            {intelLoading ? (
              <div className="flex items-center justify-center gap-2 p-10 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Fetching file tree and import edges...
              </div>
            ) : intel ? (
              <div className="grid grid-cols-1 divide-y md:grid-cols-12 md:divide-x md:divide-y-0 md:divide-slate-200">
                <div className="max-h-80 overflow-y-auto p-2 md:col-span-5">
                  {intel.nodes.slice(0, 140).map((n) => (
                    <button
                      key={n.path}
                      type="button"
                      onClick={() => n.type === 'file' && setSelectedFile(n.path)}
                      className="flex h-7 w-full items-center gap-2 rounded-md px-2 text-left font-mono-code text-[11px] hover:bg-slate-50 cursor-pointer"
                      style={{
                        backgroundColor: selectedFile === n.path ? 'var(--rs-blue-soft)' : undefined,
                        color: selectedFile === n.path ? 'var(--rs-blue-ink)' : '#334155',
                      }}
                    >
                      {n.type === 'dir' ? (
                        <Folder className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      ) : (
                        <FileCode2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      )}
                      <span className="truncate">{n.path}</span>
                    </button>
                  ))}
                </div>
                <div className="space-y-4 p-4 text-xs md:col-span-7">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      Selected file
                    </div>
                    <div className="mt-1 font-mono-code font-medium text-slate-900">
                      {selectedFile || 'Select a file'}
                    </div>
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">Imports ({selectedImports.length})</div>
                    {selectedImports.length > 0 ? (
                      <ul className="mt-1.5 space-y-1 font-mono-code text-[11px] text-slate-600">
                        {selectedImports.map((imp) => <li key={imp}>{imp}</li>)}
                      </ul>
                    ) : (
                      <p className="mt-1 text-[11px] text-slate-400">None parsed.</p>
                    )}
                  </div>
                  <div>
                    <div className="font-semibold text-slate-800">Imported by ({reverseDeps.length})</div>
                    {reverseDeps.length > 0 ? (
                      <ul className="mt-1.5 space-y-1 font-mono-code text-[11px]" style={{ color: 'var(--rs-blue)' }}>
                        {reverseDeps.map((r) => (
                          <li key={r}>
                            <button type="button" onClick={() => setSelectedFile(r)} className="hover:underline cursor-pointer">
                              {r}
                            </button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-[11px] text-slate-400">No reverse dependents found.</p>
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </section>
        )}
      </div>
    </div>
  );
}
