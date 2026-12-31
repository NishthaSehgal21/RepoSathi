import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  FileCode2,
  FileText,
  Folder,
  FolderOpen,
  GitBranch,
  GitCommitHorizontal,
  Globe,
  Layers,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Workflow,
  X,
} from 'lucide-react';
import {
  authApi,
  type BackendProject,
  type BackendProjectSnapshot,
  type RepoIntelligenceResponse,
} from '../services/authApi';
import { loadAISettings, sendBuilderChat } from '../services/aiProviders';
import {
  isLocalFolderSupported,
  pickLocalDirectory,
  readLocalFileText,
  scanLocalDirectory,
} from '../services/localFolderBridge';
import type { ActiveLocalProject } from '../App';
import { useAuth } from '../context/AuthContext';
import { GitHubMark, HeroCircuitArt } from '../components/ui/BrandIcons';

type DetailTab = 'overview' | 'files' | 'architecture' | 'changes';
type RepoFilter = 'all' | 'synced' | 'not_analyzed' | 'public' | 'private' | 'local';

interface TreeNode {
  name: string;
  path: string;
  type: 'dir' | 'file';
  children: TreeNode[];
}

interface ProjectsPageProps {
  localProject: ActiveLocalProject | null;
  onLocalProjectChange: (next: ActiveLocalProject | null) => void;
  onProjectsChanged: () => void;
  onSelectProject: (id: string) => void;
  onAskProject: (projectId: string | null, prompt?: string) => void;
  ollamaOnline: boolean | null;
  onToast: (msg: string) => void;
}

const FILTER_LABELS: Record<RepoFilter, string> = {
  all: 'All repositories',
  synced: 'Synced',
  not_analyzed: 'Not analyzed',
  public: 'Public',
  private: 'Private',
  local: 'Local folder',
};

const SUMMARY_CACHE_KEY = 'reposathi_project_summaries_v1';

function loadSavedSummaries(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(SUMMARY_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function saveSummary(key: string, text: string): void {
  try {
    const current = loadSavedSummaries();
    current[key] = text;
    window.localStorage.setItem(SUMMARY_CACHE_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage errors
  }
}

function formatRelativeTime(epochSeconds: number | null): string {
  if (!epochSeconds) return 'Not synced yet';
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - epochSeconds);
  if (diff < 60) return 'Last synced just now';
  const mins = Math.floor(diff / 60);
  if (mins < 60) return `Last synced ${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Last synced ${hrs} hr ago`;
  return `Last synced ${Math.floor(hrs / 24)}d ago`;
}

function inferLocalLanguage(entries: Array<{ path: string; kind: 'file' | 'dir' }>): string {
  const counts: Record<string, number> = {};
  const map: Record<string, string> = {
    ts: 'TypeScript',
    tsx: 'TypeScript',
    js: 'JavaScript',
    jsx: 'JavaScript',
    py: 'Python',
    rs: 'Rust',
    go: 'Go',
    java: 'Java',
    md: 'Markdown',
    html: 'HTML',
    css: 'CSS',
  };
  for (const e of entries) {
    if (e.kind !== 'file') continue;
    const ext = e.path.split('.').pop()?.toLowerCase() ?? '';
    const lang = map[ext];
    if (lang) counts[lang] = (counts[lang] ?? 0) + 1;
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : 'Local';
}

function buildCompactTree(
  nodes: Array<{ path: string; type: 'dir' | 'file' }>
): TreeNode[] {
  const root: TreeNode[] = [];
  const dirMap = new Map<string, TreeNode>();

  const ensureDir = (dirPath: string): TreeNode => {
    const existing = dirMap.get(dirPath);
    if (existing) return existing;
    const parts = dirPath.split('/');
    const name = parts[parts.length - 1];
    const node: TreeNode = { name, path: dirPath, type: 'dir', children: [] };
    dirMap.set(dirPath, node);
    if (parts.length === 1) {
      root.push(node);
    } else {
      ensureDir(parts.slice(0, -1).join('/')).children.push(node);
    }
    return node;
  };

  for (const item of nodes) {
    const parts = item.path.split('/');
    if (item.type === 'dir') {
      ensureDir(item.path);
    } else {
      const fileNode: TreeNode = {
        name: parts[parts.length - 1],
        path: item.path,
        type: 'file',
        children: [],
      };
      if (parts.length === 1) {
        root.push(fileNode);
      } else {
        ensureDir(parts.slice(0, -1).join('/')).children.push(fileNode);
      }
    }
  }

  const sortNodes = (list: TreeNode[]) => {
    list.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const item of list) {
      if (item.children.length > 0) sortNodes(item.children);
    }
  };
  sortNodes(root);
  return root;
}

export function ProjectsPage({
  localProject,
  onLocalProjectChange,
  onProjectsChanged,
  onSelectProject,
  onAskProject,
  ollamaOnline,
  onToast,
}: ProjectsPageProps) {
  const { user, backendOnline } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const exploreId = searchParams.get('explore');

  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedKey, setSelectedKey] = useState<string | null>(
    exploreId ?? (localProject ? `local:${localProject.name}` : null)
  );
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<RepoFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);

  const [connectOpen, setConnectOpen] = useState(false);
  const [importTarget, setImportTarget] = useState('');
  const [importing, setImporting] = useState(false);
  const [syncingKey, setSyncingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Per-project on-demand analysis caches (nothing fetched unnecessarily)
  const [snapshots, setSnapshots] = useState<Record<string, BackendProjectSnapshot | null>>({});
  const [intels, setIntels] = useState<Record<string, RepoIntelligenceResponse>>({});
  const [intelLoading, setIntelLoading] = useState(false);
  const [intelError, setIntelError] = useState<string | null>(null);

  const [summaries, setSummaries] = useState<Record<string, string>>(() => loadSavedSummaries());
  const [summarizing, setSummarizing] = useState(false);

  const [expandedDirs, setExpandedDirs] = useState<Record<string, boolean>>({});
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [localFilePreview, setLocalFilePreview] = useState<string>('');
  const [fileQuery, setFileQuery] = useState('');

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const loadProjects = useCallback(async () => {
    if (!user || !backendOnline) {
      setProjects([]);
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.listProjects();
      setProjects(res.projects);
      setSelectedKey((prev) => {
        if (exploreId && res.projects.some((p) => p.id === exploreId)) return exploreId;
        if (prev && (prev.startsWith('local:') || res.projects.some((p) => p.id === prev))) return prev;
        if (res.projects[0]) return res.projects[0].id;
        return localProject ? `local:${localProject.name}` : null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load projects.');
    } finally {
      setLoading(false);
    }
  }, [user, backendOnline, exploreId, localProject]);

  useEffect(() => {
    void loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!selectedKey && localProject) {
      setSelectedKey(`local:${localProject.name}`);
    }
  }, [localProject, selectedKey]);

  const isLocalSelected = Boolean(
    localProject && selectedKey === `local:${localProject.name}`
  );
  const selectedRemote = useMemo(
    () => (isLocalSelected ? null : projects.find((p) => p.id === selectedKey) ?? null),
    [isLocalSelected, projects, selectedKey]
  );

  // Load stored snapshot from Supabase (cheap DB read) when a remote project is selected.
  useEffect(() => {
    if (!selectedRemote || !user || !backendOnline || selectedRemote.id in snapshots) return;
    let alive = true;
    authApi
      .getProjectSnapshot(selectedRemote.id)
      .then((snap) => {
        if (alive) setSnapshots((prev) => ({ ...prev, [selectedRemote.id]: snap }));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [selectedRemote, user, backendOnline, snapshots]);

  const fetchRemoteStructure = useCallback(
    async (projectId: string) => {
      if (!user || !backendOnline) return;
      setIntelLoading(true);
      setIntelError(null);
      try {
        const res = await authApi.projectIntelligence(projectId);
        setIntels((prev) => ({ ...prev, [projectId]: res }));
        setSelectedFile(res.analyzed_files[0] ?? res.nodes.find((n) => n.type === 'file')?.path ?? null);
        const topDirs: Record<string, boolean> = {};
        for (const n of res.nodes) {
          if (n.type === 'dir' && !n.path.includes('/') && Object.keys(topDirs).length < 2) {
            topDirs[n.path] = true;
          }
        }
        setExpandedDirs(topDirs);
      } catch (err) {
        setIntelError(err instanceof Error ? err.message : 'Unable to load repository structure.');
      } finally {
        setIntelLoading(false);
      }
    },
    [user, backendOnline]
  );

  // Auto-expand first 2 top dirs for a real local folder.
  useEffect(() => {
    if (!isLocalSelected || !localProject) return;
    const topDirs: Record<string, boolean> = {};
    for (const e of localProject.entries) {
      if (e.kind === 'dir' && !e.path.includes('/') && Object.keys(topDirs).length < 2) {
        topDirs[e.path] = true;
      }
    }
    setExpandedDirs(topDirs);
  }, [isLocalSelected, localProject]);

  // Read preview text when clicking a file inside a local folder.
  useEffect(() => {
    if (!isLocalSelected || !localProject || !selectedFile) {
      setLocalFilePreview('');
      return;
    }
    const entry = localProject.entries.find((e) => e.kind === 'file' && e.path === selectedFile);
    if (!entry) return;
    let alive = true;
    readLocalFileText(entry.handle as FileSystemFileHandle)
      .then((txt) => {
        if (alive) setLocalFilePreview(txt);
      })
      .catch(() => {
        if (alive) setLocalFilePreview('(Unable to preview binary or large file.)');
      });
    return () => {
      alive = false;
    };
  }, [isLocalSelected, localProject, selectedFile]);

  const handleOpenLocalFolder = async () => {
    setError(null);
    try {
      const { name, handle } = await pickLocalDirectory();
      const entries = await scanLocalDirectory(handle);
      onLocalProjectChange({
        name,
        handle,
        entries,
        lastRefreshedAt: Math.floor(Date.now() / 1000),
      });
      setSelectedKey(`local:${name}`);
      setConnectOpen(false);
      setActiveTab('overview');
      onToast(`Opened local project: ${name}`);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'Failed to open local folder.');
    }
  };

  const handleRefreshLocal = async () => {
    if (!localProject) return;
    setSyncingKey(`local:${localProject.name}`);
    try {
      const entries = await scanLocalDirectory(localProject.handle);
      onLocalProjectChange({
        ...localProject,
        entries,
        lastRefreshedAt: Math.floor(Date.now() / 1000),
      });
      onToast(`Refreshed ${localProject.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Refresh failed.');
    } finally {
      setSyncingKey(null);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importTarget.trim() || !user) return;
    setImporting(true);
    setError(null);
    try {
      const res = await authApi.importPublicRepo(importTarget.trim());
      setImportTarget('');
      setConnectOpen(false);
      onToast(`Imported ${res.imported} repository record(s).`);
      await loadProjects();
      onProjectsChanged();
      if (res.project_id) {
        setSelectedKey(res.project_id);
        onSelectProject(res.project_id);
        setSearchParams({ explore: res.project_id });
        void fetchRemoteStructure(res.project_id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setImporting(false);
    }
  };

  const handleSyncRemote = async (project: BackendProject) => {
    setSyncingKey(project.id);
    setError(null);
    try {
      await authApi.syncProject(project.id, 30);
      const snap = await authApi.getProjectSnapshot(project.id).catch(() => null);
      setSnapshots((prev) => ({ ...prev, [project.id]: snap }));
      await loadProjects();
      await fetchRemoteStructure(project.id);
      onProjectsChanged();
      onToast(`Synced ${project.name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncingKey(null);
    }
  };

  const handleDeleteRemote = async (project: BackendProject) => {
    try {
      await authApi.deleteProject(project.id);
      const next = projects.filter((p) => p.id !== project.id);
      setProjects(next);
      onProjectsChanged();
      if (selectedKey === project.id) {
        const nextKey = next[0]?.id ?? (localProject ? `local:${localProject.name}` : null);
        setSelectedKey(nextKey);
        setSearchParams(next[0] ? { explore: next[0].id } : {});
      }
      onToast(`Removed ${project.full_name}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove project.');
    }
  };

  const handleGenerateSummary = async () => {
    const key = isLocalSelected && localProject ? `local:${localProject.name}` : selectedRemote?.id;
    if (!key) return;
    setSummarizing(true);
    setError(null);
    try {
      const settings = loadAISettings();
      let contextText = '';
      if (isLocalSelected && localProject) {
        const fileList = localProject.entries
          .filter((e) => e.kind === 'file')
          .slice(0, 45)
          .map((e) => e.path)
          .join('\n');
        let readmeSnippet = '';
        const readme = localProject.entries.find(
          (e) => e.kind === 'file' && /^readme\.md$/i.test(e.name)
        );
        if (readme) {
          readmeSnippet = (await readLocalFileText(readme.handle as FileSystemFileHandle)).slice(0, 2000);
        }
        contextText = `Project: ${localProject.name}\nFiles:\n${fileList}\n\nREADME:\n${readmeSnippet || '(none)'}`;
      } else if (selectedRemote) {
        const intel = intels[selectedRemote.id];
        const snap = snapshots[selectedRemote.id];
        const fileList = intel
          ? intel.nodes.filter((n) => n.type === 'file').slice(0, 45).map((n) => n.path).join('\n')
          : '(file tree not loaded yet)';
        contextText = `Repository: ${selectedRemote.full_name}\nLanguage: ${selectedRemote.language || 'Unknown'}\nDescription: ${selectedRemote.description || '(none)'}\nCommits(30d): ${snap?.commits_count ?? 'unknown'}\nFiles:\n${fileList}`;
      }

      const reply = await sendBuilderChat({
        providerId: 'local_ollama',
        settings,
        projectLabel: isLocalSelected && localProject ? localProject.name : selectedRemote?.name ?? 'Project',
        messages: [
          {
            role: 'user',
            content: `Write a crisp 2-sentence technical summary of this project based strictly on the real data below. No filler or hype.\n\n${contextText}`,
          },
        ],
      });
      const text = reply.content.trim();
      saveSummary(key, text);
      setSummaries((prev) => ({ ...prev, [key]: text }));
      onToast('Summary generated with local Ollama.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not generate summary. Ensure local Ollama is running on /ai-models.'
      );
    } finally {
      setSummarizing(false);
    }
  };

  // Combine real local + remote projects for the left list (zero mock/reference items).
  const listItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const out: Array<{
      key: string;
      name: string;
      subtitle: string;
      isLocal: boolean;
      synced: boolean;
      remote?: BackendProject;
    }> = [];

    if (localProject) {
      const lang = inferLocalLanguage(localProject.entries);
      const item = {
        key: `local:${localProject.name}`,
        name: localProject.name,
        subtitle: `${lang} · Local`,
        isLocal: true,
        synced: true,
      };
      const matchesQ = !q || item.name.toLowerCase().includes(q) || lang.toLowerCase().includes(q);
      const matchesF = filter === 'all' || filter === 'local' || filter === 'synced';
      if (matchesQ && matchesF) out.push(item);
    }

    for (const p of projects) {
      const synced = Boolean(p.last_synced_at);
      const matchesQ =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.full_name.toLowerCase().includes(q) ||
        (p.language ?? '').toLowerCase().includes(q);
      const matchesF =
        filter === 'all' ||
        (filter === 'synced' && synced) ||
        (filter === 'not_analyzed' && !synced) ||
        (filter === 'public' && p.visibility === 'public') ||
        (filter === 'private' && p.visibility === 'private');
      if (matchesQ && matchesF) {
        out.push({
          key: p.id,
          name: p.name,
          subtitle: `${p.language || 'Unknown'} · ${synced ? 'Synced' : 'Not analyzed'}`,
          isLocal: false,
          synced,
          remote: p,
        });
      }
    }
    return out;
  }, [localProject, projects, query, filter]);

  const hasAnyProject = Boolean(localProject) || projects.length > 0;
  const activeKey = isLocalSelected && localProject ? `local:${localProject.name}` : selectedRemote?.id ?? null;
  const activeIntel = selectedRemote ? intels[selectedRemote.id] ?? null : null;
  const activeSnapshot = selectedRemote ? snapshots[selectedRemote.id] ?? null : null;
  const activeSummary = activeKey ? summaries[activeKey] ?? null : null;

  const activeNodes = useMemo(() => {
    if (isLocalSelected && localProject) {
      return localProject.entries.map((e) => ({
        path: e.path,
        type: e.kind === 'dir' ? ('dir' as const) : ('file' as const),
      }));
    }
    return activeIntel?.nodes ?? [];
  }, [isLocalSelected, localProject, activeIntel]);

  const treeRoots = useMemo(() => buildCompactTree(activeNodes), [activeNodes]);

  const filteredFiles = useMemo(() => {
    const q = fileQuery.trim().toLowerCase();
    return activeNodes
      .filter((n) => n.type === 'file' && (!q || n.path.toLowerCase().includes(q)))
      .slice(0, 200);
  }, [activeNodes, fileQuery]);

  const renderTreeNodes = (nodes: TreeNode[], depth = 0) => {
    const visible = depth === 0 ? nodes.slice(0, 8) : nodes.slice(0, 6);
    return visible.map((node) => {
      if (node.type === 'dir') {
        const isExpanded = Boolean(expandedDirs[node.path]);
        return (
          <div key={node.path}>
            <button
              type="button"
              onClick={() =>
                setExpandedDirs((prev) => ({ ...prev, [node.path]: !prev[node.path] }))
              }
              className="flex h-7 w-full items-center gap-1.5 rounded-md px-1 text-left text-[13px] font-medium text-slate-800 hover:bg-slate-100/80 cursor-pointer"
            >
              {isExpanded ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              )}
              <Folder className="h-4 w-4 shrink-0 text-slate-500" strokeWidth={1.7} />
              <span className="truncate font-mono-code text-[12.5px]">{node.name}</span>
            </button>
            {isExpanded && node.children.length > 0 && (
              <div className="relative ml-5 border-l border-slate-200 pl-3.5">
                {renderTreeNodes(node.children, depth + 1)}
              </div>
            )}
          </div>
        );
      }

      return (
        <button
          key={node.path}
          type="button"
          onClick={() => {
            setSelectedFile(node.path);
            setActiveTab('files');
          }}
          className="relative flex h-7 w-full items-center gap-2 rounded-md px-1.5 text-left text-[12.5px] text-slate-700 hover:bg-slate-100/80 cursor-pointer"
        >
          {depth > 0 && (
            <span className="pointer-events-none absolute -left-3.5 top-1/2 h-px w-2.5 bg-slate-200" />
          )}
          <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.7} />
          <span className="truncate font-mono-code">{node.name}</span>
        </button>
      );
    });
  };

  const activeName = isLocalSelected && localProject ? localProject.name : selectedRemote?.name ?? '';
  const selectedImports = activeIntel && selectedFile ? activeIntel.imports_by_file[selectedFile] ?? [] : [];
  const reverseDeps =
    activeIntel && selectedFile
      ? activeIntel.edges.filter((e) => e.target === selectedFile).map((e) => e.source)
      : [];

  const suggestedSteps = useMemo(() => {
    if (!activeName) return [];
    const target = isLocalSelected ? activeName : selectedRemote?.full_name ?? activeName;
    return [
      {
        label: 'Review code structure and tests',
        prompt: `Review ${target} structure, identify missing tests or edge cases, and suggest concrete improvements.`,
      },
      {
        label: 'Improve setup documentation',
        prompt: `Check ${target} setup steps and draft concise README documentation improvements.`,
      },
    ];
  }, [activeName, isLocalSelected, selectedRemote]);

  return (
    <div className="rs-dot-grid relative flex min-h-full flex-col overflow-x-hidden">
      <HeroCircuitArt />

      <div className="relative z-10 mx-auto flex w-full max-w-[1060px] flex-1 flex-col px-5 pt-9 pb-10 sm:px-8">
        {/* Reference header */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div
              className="font-mono-code text-[12px] font-semibold tracking-[0.06em]"
              style={{ color: 'var(--rs-blue)' }}
            >
              $ WORKSPACE READY
            </div>
            <h1
              className="mt-2 text-[34px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[40px]"
              style={{ color: 'var(--rs-text)' }}
            >
              Projects
            </h1>
            <p className="mt-1.5 text-[15.5px] text-slate-500">
              Connect repositories. Understand your codebase.
            </p>
          </div>

          <div className="flex items-center gap-2 pt-4">
            <button
              type="button"
              onClick={() => void handleOpenLocalFolder()}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <FolderOpen className="h-4 w-4 text-[#2557e5]" />
              Open local
            </button>
            <button
              type="button"
              onClick={() => setConnectOpen((v) => !v)}
              className="rs-focus-ring inline-flex h-10 items-center gap-2 rounded-lg px-4 text-[13.5px] font-semibold text-white transition-colors cursor-pointer"
              style={{ backgroundColor: 'var(--rs-blue)' }}
            >
              <Plus className="h-4 w-4" strokeWidth={2.2} />
              Connect repository
            </button>
          </div>
        </header>

        {/* Inline Connect Repository Drawer */}
        {connectOpen && (
          <div className="rs-prompt-card mt-5 flex flex-wrap items-center gap-2 rounded-xl p-2.5">
            {user ? (
              <form onSubmit={handleImport} className="flex flex-1 flex-wrap items-center gap-2">
                <GitHubMark className="ml-2 h-4 w-4 text-slate-600" />
                <input
                  type="text"
                  autoFocus
                  value={importTarget}
                  onChange={(e) => setImportTarget(e.target.value)}
                  placeholder="owner/repo, GitHub URL, or username"
                  className="min-w-[220px] flex-1 bg-transparent px-2 py-1.5 font-mono-code text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={importing || !importTarget.trim()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                  style={{ backgroundColor: 'var(--rs-blue)' }}
                >
                  {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
                  Import
                </button>
              </form>
            ) : (
              <div className="flex flex-1 items-center justify-between gap-2 px-2 py-1 text-xs text-slate-600">
                <span>Sign in to import GitHub repositories into your Supabase workspace, or click Open local above.</span>
                <Link
                  to="/login"
                  className="inline-flex h-8 items-center rounded-lg px-3 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--rs-blue)' }}
                >
                  Sign in
                </Link>
              </div>
            )}
            <button
              type="button"
              onClick={() => setConnectOpen(false)}
              aria-label="Close"
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* Filter bar */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-[400px]">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a project..."
              className="h-10 w-full rounded-lg border border-slate-200/90 bg-white pr-3 pl-9 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:border-[#2557e5] focus:outline-none"
            />
          </div>

          <span className="hidden h-6 w-px bg-slate-200 sm:block" />

          <div ref={filterRef} className="relative">
            <button
              type="button"
              onClick={() => setFilterOpen((v) => !v)}
              className="rs-focus-ring inline-flex h-10 min-w-[180px] items-center justify-between gap-2 rounded-lg border border-slate-200/90 bg-white px-3 text-[13px] font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Layers className="h-4 w-4 text-slate-500" />
                {FILTER_LABELS[filter]}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>
            {filterOpen && (
              <div className="absolute top-full left-0 z-30 mt-1.5 w-48 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                {(Object.keys(FILTER_LABELS) as RepoFilter[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setFilter(key);
                      setFilterOpen(false);
                    }}
                    className="flex w-full items-center rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-slate-50 cursor-pointer"
                    style={{
                      fontWeight: filter === key ? 600 : 400,
                      color: filter === key ? 'var(--rs-blue-ink)' : '#334155',
                    }}
                  >
                    {FILTER_LABELS[key]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Empty state — NO demo/reference data shown until user opens or connects a real project */}
        {loading && !hasAnyProject ? (
          <div className="mt-8 flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading projects...
          </div>
        ) : !hasAnyProject ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <GitHubMark className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="mt-3 text-base font-bold text-slate-900">No projects added yet</h2>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
              {isLocalFolderSupported()
                ? 'Open a local project folder (works immediately, even offline) or connect a GitHub repository. Once you open or use a project, it will appear here in full detail.'
                : 'Connect a GitHub repository to view its structure, architecture, and commit history here.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleOpenLocalFolder()}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--rs-blue)' }}
              >
                <FolderOpen className="h-3.5 w-3.5" /> Open local folder
              </button>
              <button
                type="button"
                onClick={() => setConnectOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Connect GitHub repo
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-[268px_minmax(0,1fr)] lg:gap-0">
            {/* Left project list */}
            <aside className="space-y-1.5 lg:border-r lg:border-slate-200 lg:pr-6">
              {listItems.length === 0 ? (
                <p className="px-2 py-6 text-xs text-slate-500">No matching projects.</p>
              ) : (
                listItems.map((item) => {
                  const active = selectedKey === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setSelectedKey(item.key);
                        setActiveTab('overview');
                        setSelectedFile(null);
                        setIntelError(null);
                        if (!item.isLocal && item.remote) {
                          onSelectProject(item.remote.id);
                          setSearchParams({ explore: item.remote.id });
                        } else {
                          setSearchParams({});
                        }
                      }}
                      className="rs-focus-ring flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? '#ebf1fd' : 'transparent',
                        border: active ? '1px solid #c2d4fa' : '1px solid transparent',
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        {item.isLocal ? (
                          <Folder className="h-6 w-6 shrink-0 text-slate-800" strokeWidth={1.7} />
                        ) : (
                          <GitHubMark className="h-6 w-6 shrink-0 text-slate-900" />
                        )}
                        <span className="min-w-0">
                          <span className="block truncate text-[14px] font-semibold text-slate-900">
                            {item.name}
                          </span>
                          <span className="mt-0.5 block truncate text-[12px] text-slate-500">
                            {item.subtitle}
                          </span>
                        </span>
                      </span>
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.synced ? '#16a34a' : '#94a3b8' }}
                      />
                    </button>
                  );
                })
              )}
            </aside>

            {/* Right detail panel matching reference layout */}
            {activeKey && (
              <section className="min-w-0 lg:pl-8">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    {isLocalSelected ? (
                      <Folder className="h-7 w-7 shrink-0 text-slate-900" strokeWidth={1.7} />
                    ) : (
                      <GitHubMark className="h-7 w-7 shrink-0 text-slate-900" />
                    )}
                    <h2 className="truncate text-[26px] font-bold tracking-[-0.025em] text-slate-900">
                      {activeName}
                    </h2>
                    <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11.5px] font-medium text-slate-600">
                      {isLocalSelected ? (
                        <FolderOpen className="h-3 w-3" />
                      ) : selectedRemote?.visibility === 'private' ? (
                        <Lock className="h-3 w-3" />
                      ) : (
                        <Globe className="h-3 w-3" />
                      )}
                      {isLocalSelected
                        ? 'Local folder'
                        : selectedRemote?.visibility === 'private'
                          ? 'Private'
                          : 'Public'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11.5px] font-medium text-slate-600">
                      <Eye className="h-3 w-3" />
                      {isLocalSelected ? 'Editable' : 'Read-only'}
                    </span>
                  </div>

                  {!isLocalSelected && selectedRemote && (
                    <div className="flex items-center gap-1">
                      {selectedRemote.html_url && (
                        <a
                          href={selectedRemote.html_url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`Open ${selectedRemote.full_name} on GitHub`}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => void handleDeleteRemote(selectedRemote)}
                        aria-label={`Remove ${selectedRemote.full_name}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Meta strip + Sync changes button */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[12.5px] text-slate-600">
                    {!isLocalSelected && selectedRemote && (
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 font-mono-code text-[12px] text-slate-800">
                        <GitBranch className="h-3.5 w-3.5 text-slate-500" />
                        {selectedRemote.default_branch}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {formatRelativeTime(
                        isLocalSelected && localProject
                          ? localProject.lastRefreshedAt
                          : selectedRemote?.last_synced_at ?? null
                      )}
                    </span>
                    {!isLocalSelected && activeSnapshot?.latest_commit_sha && (
                      <>
                        <span className="hidden h-4 w-px bg-slate-200 sm:block" />
                        <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono-code text-[12px] text-slate-700">
                          <GitCommitHorizontal className="h-3.5 w-3.5 text-slate-500" />
                          {activeSnapshot.latest_commit_sha}
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={syncingKey === activeKey}
                    onClick={() =>
                      isLocalSelected
                        ? void handleRefreshLocal()
                        : selectedRemote && void handleSyncRemote(selectedRemote)
                    }
                    className="rs-focus-ring inline-flex h-9 items-center gap-1.5 rounded-lg border bg-white px-3.5 text-[13px] font-semibold transition-colors hover:bg-blue-50/60 disabled:opacity-60 cursor-pointer"
                    style={{ borderColor: '#9dbaf8', color: 'var(--rs-blue-ink)' }}
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${syncingKey === activeKey ? 'animate-spin' : ''}`}
                    />
                    {isLocalSelected ? 'Refresh files' : 'Sync changes'}
                  </button>
                </div>

                {/* Underline Tabs */}
                <div className="mt-5 flex items-center gap-6 overflow-x-auto border-b border-slate-200">
                  {[
                    { id: 'overview' as const, label: 'Overview', icon: FileText },
                    { id: 'files' as const, label: 'Files', icon: Folder },
                    { id: 'architecture' as const, label: 'Architecture', icon: Layers },
                    { id: 'changes' as const, label: 'Changes', icon: GitBranch },
                  ].map(({ id, label, icon: Icon }) => {
                    const active = activeTab === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveTab(id)}
                        className="relative -mb-px inline-flex shrink-0 items-center gap-2 border-b-2 pb-3 pt-1 text-[13.5px] transition-colors cursor-pointer"
                        style={{
                          borderBottomColor: active ? 'var(--rs-blue)' : 'transparent',
                          color: active ? 'var(--rs-blue-ink)' : '#334155',
                          fontWeight: active ? 600 : 500,
                        }}
                      >
                        <Icon className="h-4 w-4" strokeWidth={1.8} />
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* Tab Content */}
                <div className="pt-6">
                  {activeTab === 'overview' && (
                    <>
                      <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
                        {/* Repository structure */}
                        <div className="md:col-span-6 md:border-r md:border-slate-200 md:pr-6">
                          <h3 className="text-[15.5px] font-bold text-slate-900">
                            Repository structure
                          </h3>
                          <div className="mt-3.5">
                            {intelLoading ? (
                              <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading structure...
                              </div>
                            ) : intelError ? (
                              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                                {intelError}
                              </div>
                            ) : treeRoots.length > 0 ? (
                              <div className="space-y-0.5">
                                {renderTreeNodes(treeRoots)}
                                {activeNodes.length > 8 && (
                                  <button
                                    type="button"
                                    onClick={() => setActiveTab('files')}
                                    className="mt-2.5 text-[12px] font-semibold hover:underline cursor-pointer"
                                    style={{ color: 'var(--rs-blue)' }}
                                  >
                                    View all {activeNodes.filter((n) => n.type === 'file').length} files →
                                  </button>
                                )}
                              </div>
                            ) : !isLocalSelected && selectedRemote ? (
                              <button
                                type="button"
                                onClick={() => void fetchRemoteStructure(selectedRemote.id)}
                                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                              >
                                <Folder className="h-3.5 w-3.5 text-[#2557e5]" />
                                Load structure
                              </button>
                            ) : (
                              <p className="text-xs text-slate-500">Folder is empty.</p>
                            )}
                          </div>
                        </div>

                        {/* AI project summary + Suggested next steps */}
                        <div className="space-y-5 md:col-span-6">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-[15.5px] font-bold text-slate-900">
                                AI project summary
                              </h3>
                              <button
                                type="button"
                                disabled={summarizing}
                                onClick={() => void handleGenerateSummary()}
                                className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                              >
                                {summarizing ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Sparkles className="h-3 w-3 text-[#2557e5]" />
                                )}
                                {activeSummary ? 'Refresh' : 'Generate'}
                              </button>
                            </div>
                            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-600">
                              {activeSummary
                                ? activeSummary
                                : selectedRemote?.description?.trim()
                                  ? selectedRemote.description
                                  : ollamaOnline === false
                                    ? 'Start local Ollama on /ai-models, then click Generate to summarize this project from its real files.'
                                    : 'Click Generate to create a summary from this project’s real files using local Ollama.'}
                            </p>
                          </div>

                          <div>
                            <h3 className="text-[15px] font-bold text-slate-900">
                              Suggested next steps
                            </h3>
                            <div className="mt-2.5 space-y-2">
                              {suggestedSteps.map((step) => (
                                <button
                                  key={step.label}
                                  type="button"
                                  onClick={() => {
                                    onAskProject(
                                      isLocalSelected ? null : selectedRemote?.id ?? null,
                                      step.prompt
                                    );
                                    navigate('/');
                                  }}
                                  className="flex w-full items-center gap-2.5 rounded-md py-1 text-left text-[13.5px] font-medium text-slate-800 hover:text-[#1e4fd6] cursor-pointer"
                                >
                                  <Workflow
                                    className="h-4 w-4 shrink-0"
                                    style={{ color: 'var(--rs-blue)' }}
                                  />
                                  <span>{step.label}</span>
                                </button>
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              onAskProject(isLocalSelected ? null : selectedRemote?.id ?? null);
                              navigate('/');
                            }}
                            className="rs-focus-ring inline-flex h-10 items-center gap-2 rounded-lg border bg-white px-4 text-[13.5px] font-semibold transition-colors hover:bg-blue-50/60 cursor-pointer"
                            style={{ borderColor: '#9dbaf8', color: 'var(--rs-blue-ink)' }}
                          >
                            <Sparkles className="h-4 w-4" />
                            Ask about this project
                          </button>
                        </div>
                      </div>

                      {/* Analysis footer */}
                      <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-slate-200 pt-4 text-[12.5px] text-slate-600">
                        {isLocalSelected ? (
                          <span>
                            Based on local folder{' '}
                            <span className="rounded-md bg-[#eef2f8] px-2 py-0.5 font-mono-code text-[12px] text-slate-800">
                              {localProject?.name}
                            </span>
                          </span>
                        ) : activeSnapshot?.latest_commit_sha ? (
                          <>
                            <span>Analysis based on commit</span>
                            <span className="rounded-md bg-[#eef2f8] px-2 py-0.5 font-mono-code text-[12px] text-slate-800">
                              {activeSnapshot.latest_commit_sha}
                            </span>
                          </>
                        ) : (
                          <>
                            <span>Analysis based on branch</span>
                            <span className="rounded-md bg-[#eef2f8] px-2 py-0.5 font-mono-code text-[12px] text-slate-800">
                              {selectedRemote?.default_branch}
                            </span>
                          </>
                        )}
                      </div>
                    </>
                  )}

                  {activeTab === 'files' && (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                      {activeNodes.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">
                          {selectedRemote ? (
                            <button
                              type="button"
                              onClick={() => void fetchRemoteStructure(selectedRemote.id)}
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                            >
                              Load files
                            </button>
                          ) : (
                            'No files in folder.'
                          )}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 divide-y md:grid-cols-12 md:divide-x md:divide-y-0 md:divide-slate-200">
                          <div className="p-2 md:col-span-5">
                            <input
                              type="search"
                              value={fileQuery}
                              onChange={(e) => setFileQuery(e.target.value)}
                              placeholder="Filter files..."
                              className="mb-2 h-8 w-full rounded-md border border-slate-200 px-2.5 text-xs focus:border-[#2557e5] focus:outline-none"
                            />
                            <div className="max-h-80 overflow-y-auto space-y-0.5">
                              {filteredFiles.map((f) => (
                                <button
                                  key={f.path}
                                  type="button"
                                  onClick={() => setSelectedFile(f.path)}
                                  className="flex h-7 w-full items-center gap-2 rounded-md px-2 text-left font-mono-code text-[11.5px] hover:bg-slate-50 cursor-pointer"
                                  style={{
                                    backgroundColor:
                                      selectedFile === f.path ? 'var(--rs-blue-soft)' : undefined,
                                    color:
                                      selectedFile === f.path ? 'var(--rs-blue-ink)' : '#334155',
                                  }}
                                >
                                  <FileCode2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                  <span className="truncate">{f.path}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-3 p-4 text-xs md:col-span-7">
                            <div className="font-mono-code font-medium text-slate-900">
                              {selectedFile || 'Select a file'}
                            </div>
                            {isLocalSelected ? (
                              <pre className="max-h-72 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono-code text-[11px] text-slate-800 whitespace-pre-wrap">
                                {localFilePreview || 'Select a file to preview.'}
                              </pre>
                            ) : (
                              <>
                                <div>
                                  <div className="font-semibold text-slate-800">
                                    Imports ({selectedImports.length})
                                  </div>
                                  {selectedImports.length > 0 ? (
                                    <ul className="mt-1 space-y-1 font-mono-code text-[11px] text-slate-600">
                                      {selectedImports.map((imp) => (
                                        <li key={imp}>{imp}</li>
                                      ))}
                                    </ul>
                                  ) : (
                                    <p className="mt-1 text-[11px] text-slate-400">None parsed.</p>
                                  )}
                                </div>
                                <div>
                                  <div className="font-semibold text-slate-800">
                                    Imported by ({reverseDeps.length})
                                  </div>
                                  {reverseDeps.length > 0 ? (
                                    <ul className="mt-1 space-y-1 font-mono-code text-[11px]" style={{ color: 'var(--rs-blue)' }}>
                                      {reverseDeps.map((r) => (
                                        <li key={r}>
                                          <button
                                            type="button"
                                            onClick={() => setSelectedFile(r)}
                                            className="hover:underline cursor-pointer"
                                          >
                                            {r}
                                          </button>
                                        </li>
                                      ))}
                                    </ul>
                                  ) : (
                                    <p className="mt-1 text-[11px] text-slate-400">None found.</p>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {activeTab === 'architecture' && (
                    <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-600">
                      {isLocalSelected && localProject ? (
                        <div>
                          <h3 className="text-sm font-bold text-slate-900">Folder summary</h3>
                          <p className="mt-2">
                            {localProject.entries.filter((e) => e.kind === 'dir').length} directories ·{' '}
                            {localProject.entries.filter((e) => e.kind === 'file').length} files · primary language:{' '}
                            <span className="font-semibold text-slate-900">
                              {inferLocalLanguage(localProject.entries)}
                            </span>
                          </p>
                        </div>
                      ) : activeIntel && activeIntel.edges.length > 0 ? (
                        <div className="space-y-2">
                          <h3 className="text-sm font-bold text-slate-900">
                            Internal dependency edges ({activeIntel.edges.length})
                          </h3>
                          <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto font-mono-code text-[11px]">
                            {activeIntel.edges.slice(0, 40).map((edge, idx) => (
                              <div key={`${edge.source}-${edge.target}-${idx}`} className="py-1.5">
                                {edge.source} <span className="text-slate-400">→</span> {edge.target}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p>
                          Click <strong>Sync changes</strong> or <strong>Load structure</strong> to inspect module imports and dependencies.
                        </p>
                      )}
                    </div>
                  )}

                  {activeTab === 'changes' && (
                    <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-600">
                      {isLocalSelected ? (
                        <p>
                          Git commit history is shown for synced GitHub repositories. Edit and run this local folder directly from <strong>Home → Workbench</strong>.
                        </p>
                      ) : activeSnapshot ? (
                        <div className="space-y-4">
                          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                            {[
                              { label: `Commits (${activeSnapshot.window_days}d)`, value: activeSnapshot.commits_count },
                              { label: 'Open PRs', value: activeSnapshot.open_prs_count },
                              { label: 'Merged PRs', value: activeSnapshot.merged_prs_count },
                              { label: 'Open issues', value: activeSnapshot.open_issues_count },
                            ].map((s) => (
                              <div key={s.label} className="rounded-lg border border-slate-200 px-3 py-2.5">
                                <div className="text-[11px] text-slate-500">{s.label}</div>
                                <div className="mt-0.5 text-lg font-bold text-slate-900">{s.value}</div>
                              </div>
                            ))}
                          </div>
                          {activeSnapshot.recent_commits.length > 0 ? (
                            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                              {activeSnapshot.recent_commits.map((c) => (
                                <div key={c.sha} className="flex items-center justify-between gap-3 px-3 py-2">
                                  <span className="truncate font-medium text-slate-900">
                                    {c.message || '(no message)'}
                                  </span>
                                  <span className="shrink-0 rounded bg-[#eef2f8] px-2 py-0.5 font-mono-code text-[11px]">
                                    {c.sha}
                                  </span>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p>No commits in the last {activeSnapshot.window_days} days.</p>
                          )}
                        </div>
                      ) : (
                        <p>Click <strong>Sync changes</strong> to fetch commit, PR, and issue metrics.</p>
                      )}
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
