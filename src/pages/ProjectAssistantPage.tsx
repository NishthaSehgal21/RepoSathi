import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  FileCode2,
  Folder,
  Loader2,
  Search,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Network,
} from 'lucide-react';
import {
  authApi,
  type BackendProject,
  type RepoIntelligenceResponse,
} from '../services/authApi';
import { useAuth } from '../context/AuthContext';

export function ProjectAssistantPage() {
  const { user, backendOnline } = useAuth();
  const [searchParams] = useSearchParams();
  const initialProject = searchParams.get('project') ?? '';

  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [projectId, setProjectId] = useState(initialProject);
  const [intel, setIntel] = useState<RepoIntelligenceResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);

  const loadProjects = useCallback(async () => {
    if (!backendOnline || !user) return;
    try {
      const res = await authApi.listProjects();
      setProjects(res.projects);
      if (!projectId && res.projects[0]) setProjectId(res.projects[0].id);
    } catch {
      // Handled cleanly below
    }
  }, [backendOnline, user, projectId]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!backendOnline || !user || !projectId) return;
    setLoading(true);
    setError(null);
    authApi
      .projectIntelligence(projectId)
      .then((res) => {
        setIntel(res);
        setSelectedFile(res.analyzed_files[0] ?? res.nodes[0]?.path ?? null);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unable to fetch repository intelligence.');
        setIntel(null);
      })
      .finally(() => setLoading(false));
  }, [backendOnline, user, projectId]);

  const filteredNodes = useMemo(() => {
    if (!intel) return [];
    const q = search.trim().toLowerCase();
    return intel.nodes
      .filter((n) => !q || n.path.toLowerCase().includes(q))
      .slice(0, 160);
  }, [intel, search]);

  // Compute deterministic circular/layered coordinates for real dependency edges
  const graphNodes = useMemo(() => {
    if (!intel) return [];
    const files = intel.analyzed_files.slice(0, 14);
    const cols = Math.max(2, Math.ceil(Math.sqrt(files.length)));
    return files.map((path, i) => ({
      path,
      label: path.split('/').pop() ?? path,
      x: 110 + (i % cols) * 190,
      y: 70 + Math.floor(i / cols) * 110,
    }));
  }, [intel]);

  const nodeByPath = useMemo(
    () => new Map(graphNodes.map((n) => [n.path, n])),
    [graphNodes]
  );

  // Impact analysis: files that import the selected file (reverse dependencies)
  const impactedBySelected = useMemo(() => {
    if (!intel || !selectedFile) return [];
    return intel.edges.filter((e) => e.target === selectedFile).map((e) => e.source);
  }, [intel, selectedFile]);

  const selectedImports = useMemo(() => {
    if (!intel || !selectedFile) return [];
    return intel.imports_by_file[selectedFile] ?? [];
  }, [intel, selectedFile]);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Top Studio Bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-2.5"
        style={{ backgroundColor: 'var(--rs-bg-panel)', borderColor: 'var(--rs-border-default)' }}
      >
        <div className="flex items-center gap-2.5">
          <Network className="h-4 w-4" style={{ color: 'var(--rs-accent)' }} />
          <span className="font-display text-lg" style={{ color: 'var(--rs-text-primary)' }}>
            Repository Intelligence
          </span>
          {projects.length > 0 && (
            <select
              aria-label="Select repository"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className="rs-input h-8 rounded-lg border px-2.5 text-xs font-medium cursor-pointer"
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.full_name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setZoom((z) => Math.max(0.6, z - 0.15))} aria-label="Zoom out" className="rs-icon-btn h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer">
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="tabular-nums-ui font-mono-code w-11 text-center text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
            {Math.round(zoom * 100)}%
          </span>
          <button type="button" onClick={() => setZoom((z) => Math.min(1.6, z + 0.15))} aria-label="Zoom in" className="rs-icon-btn h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer">
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button type="button" onClick={() => setZoom(1)} aria-label="Reset zoom" className="rs-icon-btn h-8 w-8 rounded-lg border flex items-center justify-center cursor-pointer">
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {!user ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <Network className="h-8 w-8 opacity-60" style={{ color: 'var(--rs-accent)' }} />
          <h3 className="font-display mt-3 text-2xl" style={{ color: 'var(--rs-text-primary)' }}>
            Inspect real repository architecture
          </h3>
          <p className="mt-1 max-w-md text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
            Sign in and import a public or authorized GitHub repository to explore its real directory tree, import graph, and impact analysis.
          </p>
          <Link to="/signup" className="rs-btn-primary mt-4 inline-flex h-9 items-center rounded-xl border px-4 text-xs font-semibold">
            Create Account
          </Link>
        </div>
      ) : projects.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
          <p className="text-sm font-medium" style={{ color: 'var(--rs-text-primary)' }}>No repositories imported yet</p>
          <Link to="/projects" className="rs-btn-accent-soft mt-3 inline-flex h-9 items-center rounded-xl border px-4 text-xs font-semibold">
            Import a GitHub Repository
          </Link>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[270px_minmax(0,1fr)_320px]">
          {/* LEFT: Directory Tree */}
          <aside className="flex h-full min-h-0 flex-col border-r" style={{ backgroundColor: 'var(--rs-bg-panel)', borderColor: 'var(--rs-border-default)' }}>
            <div className="border-b p-3" style={{ borderColor: 'var(--rs-border-subtle)' }}>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2" style={{ color: 'var(--rs-text-muted)' }} />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search repository tree..."
                  className="rs-input h-8 w-full rounded-lg border pr-2.5 pl-8 text-xs"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
              {loading && (
                <div className="flex items-center gap-2 p-3 text-xs" style={{ color: 'var(--rs-text-muted)' }}>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Fetching live GitHub tree...
                </div>
              )}
              {error && <div className="p-3 text-xs" style={{ color: 'var(--rs-error)' }}>{error}</div>}
              {filteredNodes.map((n) => {
                const active = selectedFile === n.path;
                return (
                  <button
                    key={n.path}
                    type="button"
                    onClick={() => n.type === 'file' && setSelectedFile(n.path)}
                    className="rs-focus-ring rs-nav-item flex h-7 w-full items-center gap-1.5 rounded-lg px-2 text-left text-[11px] cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--rs-accent-soft)' : 'transparent',
                      color: active ? 'var(--rs-accent)' : 'var(--rs-text-secondary)',
                    }}
                  >
                    {n.type === 'dir' ? (
                      <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-gold)' }} />
                    ) : (
                      <FileCode2 className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="font-mono-code truncate">{n.path}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* CENTER: Interactive Zoomable Dependency Graph */}
          <section className="relative h-full min-h-0 overflow-auto p-4" style={{ backgroundColor: 'var(--rs-bg-canvas)' }}>
            {loading ? (
              <div className="flex h-full items-center justify-center text-xs" style={{ color: 'var(--rs-text-muted)' }}>
                Analyzing real module imports from GitHub...
              </div>
            ) : intel && graphNodes.length > 0 ? (
              <svg
                width={860 * zoom}
                height={520 * zoom}
                viewBox="0 0 860 520"
                className="rounded-2xl border"
                style={{ backgroundColor: 'var(--rs-bg-panel)', borderColor: 'var(--rs-border-default)' }}
              >
                {/* Real Import Edges */}
                {intel.edges.map((edge, idx) => {
                  const s = nodeByPath.get(edge.source);
                  const t = nodeByPath.get(edge.target);
                  if (!s || !t) return null;
                  const highlighted = edge.source === selectedFile || edge.target === selectedFile;
                  return (
                    <line
                      key={idx}
                      x1={s.x}
                      y1={s.y}
                      x2={t.x}
                      y2={t.y}
                      stroke={highlighted ? 'var(--rs-gold)' : 'var(--rs-accent-secondary)'}
                      strokeWidth={highlighted ? 2.2 : 1.2}
                      strokeOpacity={highlighted ? 0.95 : 0.55}
                    />
                  );
                })}
                {/* Real Module Nodes */}
                {graphNodes.map((n) => {
                  const active = n.path === selectedFile;
                  const isImpacted = impactedBySelected.includes(n.path);
                  return (
                    <g key={n.path} onClick={() => setSelectedFile(n.path)} className="cursor-pointer">
                      <rect
                        x={n.x - 74}
                        y={n.y - 20}
                        width="148"
                        height="40"
                        rx="10"
                        fill={active ? 'var(--rs-accent)' : isImpacted ? 'var(--rs-gold-soft)' : 'var(--rs-bg-raised)'}
                        stroke={active ? 'var(--rs-accent)' : isImpacted ? 'var(--rs-gold)' : 'var(--rs-border-strong)'}
                        strokeWidth={active ? 2 : 1}
                      />
                      <text
                        x={n.x}
                        y={n.y + 4}
                        textAnchor="middle"
                        fontSize="11"
                        fontFamily="JetBrains Mono, monospace"
                        fill={active ? 'var(--rs-text-inverse)' : 'var(--rs-text-primary)'}
                      >
                        {n.label.slice(0, 18)}
                      </text>
                    </g>
                  );
                })}
              </svg>
            ) : (
              <div className="flex h-full items-center justify-center text-xs" style={{ color: 'var(--rs-text-muted)' }}>
                No source files available for dependency graphing in this repository.
              </div>
            )}
          </section>

          {/* RIGHT: File Inspector & Impact Analysis */}
          <aside className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto border-l p-4" style={{ backgroundColor: 'var(--rs-bg-panel)', borderColor: 'var(--rs-border-default)' }}>
            <div>
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--rs-gold)' }}>
                Selected File Inspector
              </span>
              <h3 className="font-mono-code mt-1 break-all text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                {selectedFile ?? 'Select a file from tree or graph'}
              </h3>
            </div>

            <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-subtle)' }}>
              <h4 className="text-[11px] font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                Imports ({selectedImports.length})
              </h4>
              {selectedImports.length ? (
                <ul className="mt-2 space-y-1 font-mono-code text-[10px]" style={{ color: 'var(--rs-text-secondary)' }}>
                  {selectedImports.map((imp) => (
                    <li key={imp} className="truncate">• {imp}</li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>No imports parsed for this file.</p>
              )}
            </div>

            <div className="rounded-xl border p-3" style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-gold-border)' }}>
              <h4 className="text-[11px] font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                Impact Analysis — Reverse Dependents ({impactedBySelected.length})
              </h4>
              {impactedBySelected.length ? (
                <ul className="mt-2 space-y-1 font-mono-code text-[10px]" style={{ color: 'var(--rs-gold)' }}>
                  {impactedBySelected.map((src) => (
                    <li key={src}>
                      <button type="button" onClick={() => setSelectedFile(src)} className="hover:underline cursor-pointer text-left">
                        ← {src}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                  No analyzed files import this module directly.
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
