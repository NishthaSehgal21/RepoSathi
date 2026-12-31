import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  Folder,
  FolderOpen,
  GitBranch,
  GitCommitHorizontal,
  Loader2,
  Lock,
  Pencil,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildModelSettings,
  BUILDER_PROVIDERS,
  getActiveModelLabel,
  loadAISettings,
  loadConfiguredModels,
  sendBuilderChat,
  type BuilderProviderId,
  type ConfiguredAIModel,
} from '../../services/aiProviders';
import {
  readLocalFileText,
  writeLocalFileText,
} from '../../services/localFolderBridge';
import { authApi } from '../../services/authApi';
import type { ActiveLocalProject } from '../../App';
import { MarkdownText } from '../ui/MarkdownText';

interface ExplorerNode {
  name: string;
  path: string;
  type: 'dir' | 'file';
  children: ExplorerNode[];
}

interface ProjectFilesIdeProps {
  projectName: string;
  projectFullName: string;
  projectId: string | null;
  branch: string;
  commitSha: string | null;
  isLocal: boolean;
  canEditGithub: boolean;
  localProject: ActiveLocalProject | null;
  nodes: Array<{ path: string; type: 'dir' | 'file' }>;
  loadingTree: boolean;
  ollamaOnline: boolean | null;
  onEnableGithubEdit: () => void;
  onCommitted: (sha: string | null) => void;
  onRefresh: () => void;
  onToast: (msg: string) => void;
  initialFile?: string | null;
}

function getLanguageFromPath(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  const map: Record<string, string> = {
    ts: 'TypeScript',
    tsx: 'TypeScript React',
    js: 'JavaScript',
    jsx: 'JavaScript React',
    py: 'Python',
    json: 'JSON',
    md: 'Markdown',
    css: 'CSS',
    html: 'HTML',
    yml: 'YAML',
    yaml: 'YAML',
    toml: 'TOML',
    sql: 'SQL',
    rs: 'Rust',
    go: 'Go',
    sh: 'Shell',
  };
  return map[ext] || 'Plain Text';
}

function FileTypeBadge({ path }: { path: string }) {
  const lower = path.toLowerCase();
  const isTest = /\.(test|spec)\.[jt]sx?$/.test(lower);
  const ext = lower.split('.').pop() ?? '';

  let label = 'TX';
  let bg = '#e2e8f0';
  let fg = '#475569';

  if (isTest) {
    label = 'TS';
    bg = '#0f766e';
    fg = '#ffffff';
  } else if (ext === 'ts' || ext === 'tsx') {
    label = 'TS';
    bg = '#2563eb';
    fg = '#ffffff';
  } else if (ext === 'js' || ext === 'jsx' || ext === 'mjs') {
    label = 'JS';
    bg = '#d97706';
    fg = '#ffffff';
  } else if (ext === 'py') {
    label = 'PY';
    bg = '#15803d';
    fg = '#ffffff';
  } else if (ext === 'md') {
    label = 'M';
    bg = '#cbd5e1';
    fg = '#334155';
  } else if (ext === 'json') {
    label = '{}';
    bg = '#e2e8f0';
    fg = '#475569';
  } else if (ext === 'css' || ext === 'html') {
    label = ext === 'css' ? '#' : '<>';
    bg = ext === 'css' ? '#7c3aed' : '#ea580c';
    fg = '#ffffff';
  }

  return (
    <span
      className="inline-flex h-[15px] min-w-[17px] shrink-0 items-center justify-center rounded-[3px] px-0.5 font-mono-code text-[8.5px] font-bold leading-none"
      style={{ backgroundColor: bg, color: fg }}
    >
      {label}
    </span>
  );
}

function buildTree(nodes: Array<{ path: string; type: 'dir' | 'file' }>): ExplorerNode[] {
  const root: ExplorerNode[] = [];
  const dirMap = new Map<string, ExplorerNode>();

  const ensureDir = (dirPath: string): ExplorerNode => {
    const existing = dirMap.get(dirPath);
    if (existing) return existing;
    const parts = dirPath.split('/');
    const node: ExplorerNode = {
      name: parts[parts.length - 1],
      path: dirPath,
      type: 'dir',
      children: [],
    };
    dirMap.set(dirPath, node);
    if (parts.length === 1) root.push(node);
    else ensureDir(parts.slice(0, -1).join('/')).children.push(node);
    return node;
  };

  for (const item of nodes) {
    const parts = item.path.split('/');
    if (item.type === 'dir') {
      ensureDir(item.path);
    } else {
      const fNode: ExplorerNode = {
        name: parts[parts.length - 1],
        path: item.path,
        type: 'file',
        children: [],
      };
      if (parts.length === 1) root.push(fNode);
      else ensureDir(parts.slice(0, -1).join('/')).children.push(fNode);
    }
  }

  const sortRec = (list: ExplorerNode[]) => {
    list.sort((a, b) => {
      if (a.type !== b.type) return a.type === 'dir' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
    for (const item of list) {
      if (item.children.length > 0) sortRec(item.children);
    }
  };
  sortRec(root);
  return root;
}

const KEYWORD_RE =
  /\b(import|export|from|function|const|let|var|return|if|else|for|while|async|await|try|catch|new|class|interface|type|extends|implements|true|false|null|undefined|def|class|elif|pass|with|as|raise|yield)\b/g;

function highlightLine(line: string): ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('//') || trimmed.startsWith('#')) {
    return <span className="text-slate-400">{line}</span>;
  }

  const parts: ReactNode[] = [];
  let cursor = 0;
  // Highlight single/double quoted strings and keywords safely without HTML injection.
  const tokenRe = /(['"`])(?:\\.|(?!\1).)*\1|\b(import|export|from|function|const|let|var|return|if|else|for|while|async|await|try|catch|new|class|interface|type|extends|implements|true|false|null|undefined|def|elif|pass|with|as|raise|yield)\b/g;
  let m: RegExpExecArray | null;
  let idx = 0;
  while ((m = tokenRe.exec(line)) !== null) {
    if (m.index > cursor) {
      parts.push(line.slice(cursor, m.index));
    }
    const tok = m[0];
    if (tok.startsWith("'") || tok.startsWith('"') || tok.startsWith('`')) {
      parts.push(
        <span key={idx++} className="text-[#0f766e]">
          {tok}
        </span>
      );
    } else if (KEYWORD_RE.test(tok)) {
      KEYWORD_RE.lastIndex = 0;
      parts.push(
        <span key={idx++} className="text-[#6d28d9]">
          {tok}
        </span>
      );
    } else {
      parts.push(tok);
    }
    cursor = m.index + tok.length;
  }
  if (cursor < line.length) parts.push(line.slice(cursor));
  return parts.length > 0 ? parts : ' ';
}

export function ProjectFilesIde({
  projectName,
  projectFullName,
  projectId,
  branch,
  commitSha,
  isLocal,
  canEditGithub,
  localProject,
  nodes,
  loadingTree,
  ollamaOnline,
  onEnableGithubEdit,
  onCommitted,
  onRefresh,
  onToast,
  initialFile,
}: ProjectFilesIdeProps) {
  const isEditable = isLocal || canEditGithub;
  const [openTabs, setOpenTabs] = useState<string[]>([]);
  const [activeFile, setActiveFile] = useState<string | null>(initialFile ?? null);
  const [fileCache, setFileCache] = useState<Record<string, string>>({});
  const [dirtyMap, setDirtyMap] = useState<Record<string, string>>({});
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [expandedDirs, setExpandedDirs] = useState<Record<string, boolean>>({});
  const [rootExpanded, setRootExpanded] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [cursorLine, setCursorLine] = useState(1);
  const [cursorCol, setCursorCol] = useState(1);

  // Explicit GitHub commit confirmation modal
  const [commitOpen, setCommitOpen] = useState(false);
  const [commitMessage, setCommitMessage] = useState('');
  const [committing, setCommitting] = useState(false);
  const [commitError, setCommitError] = useState<string | null>(null);

  // Inline AI bar
  const [aiPrompt, setAiPrompt] = useState('');
  const [providerId, setProviderId] = useState<BuilderProviderId>('local_ollama');
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);
  const [configuredModels, setConfiguredModels] = useState<ConfiguredAIModel[]>(() =>
    loadConfiguredModels()
  );
  const [providerOpen, setProviderOpen] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiAnswer, setAiAnswer] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [copiedAnswer, setCopiedAnswer] = useState(false);
  const providerRef = useRef<HTMLDivElement>(null);

  const aiSettings = useMemo(() => loadAISettings(), []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (providerRef.current && !providerRef.current.contains(e.target as Node)) {
        setProviderOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // Reset open tabs when switching projects.
  useEffect(() => {
    setOpenTabs([]);
    setActiveFile(null);
    setFileCache({});
    setDirtyMap({});
    setFileError(null);
    setAiAnswer(null);
    setAiError(null);
    const dirs: Record<string, boolean> = {};
    for (const n of nodes) {
      if (n.type === 'dir' && !n.path.includes('/') && Object.keys(dirs).length < 3) {
        dirs[n.path] = true;
      }
    }
    setExpandedDirs(dirs);
  }, [projectId, localProject?.name]); // eslint-disable-line react-hooks/exhaustive-deps

  const openFile = useCallback(
    async (path: string) => {
      setActiveFile(path);
      setOpenTabs((prev) =>
        prev.includes(path) ? prev : [...prev.slice(-7), path]
      );
      setCursorLine(1);
      setCursorCol(1);
      setFileError(null);

      if (path in fileCache) return;

      setFileLoading(true);
      try {
        let text = '';
        if (isLocal && localProject) {
          const entry = localProject.entries.find(
            (e) => e.kind === 'file' && e.path === path
          );
          if (!entry) throw new Error('File not found in local folder.');
          text = await readLocalFileText(entry.handle as FileSystemFileHandle);
        } else if (projectId) {
          const res = await authApi.readProjectFile(projectId, path);
          text = res.content;
        } else {
          throw new Error('No project source available.');
        }
        setFileCache((prev) => ({ ...prev, [path]: text }));
      } catch (err) {
        setFileError(err instanceof Error ? err.message : 'Unable to load file.');
      } finally {
        setFileLoading(false);
      }
    },
    [fileCache, isLocal, localProject, projectId]
  );

  // Open initialFile or first file automatically when tree arrives.
  useEffect(() => {
    if (activeFile) return;
    if (initialFile) {
      void openFile(initialFile);
      return;
    }
    const first =
      nodes.find((n) => n.type === 'file' && /\.(ts|tsx|js|jsx|py)$/.test(n.path)) ??
      nodes.find((n) => n.type === 'file');
    if (first) void openFile(first.path);
  }, [nodes, initialFile, activeFile, openFile]);

  const closeTab = (path: string) => {
    setOpenTabs((prev) => {
      const next = prev.filter((t) => t !== path);
      if (activeFile === path) {
        setActiveFile(next[next.length - 1] ?? null);
      }
      return next;
    });
  };

  const activeContent = activeFile
    ? activeFile in dirtyMap
      ? dirtyMap[activeFile]
      : fileCache[activeFile] ?? ''
    : '';
  const isDirty = Boolean(activeFile && activeFile in dirtyMap && dirtyMap[activeFile] !== fileCache[activeFile]);
  const lines = useMemo(() => activeContent.split('\n'), [activeContent]);

  const handleSave = useCallback(async () => {
    if (!activeFile || !isDirty) return;
    if (!isLocal) {
      if (canEditGithub) {
        setCommitError(null);
        setCommitMessage(`Update ${activeFile}`);
        setCommitOpen(true);
      }
      return;
    }
    if (!localProject) return;
    const entry = localProject.entries.find((e) => e.kind === 'file' && e.path === activeFile);
    if (!entry) return;
    setSaving(true);
    try {
      const updated = dirtyMap[activeFile];
      await writeLocalFileText(entry.handle as FileSystemFileHandle, updated);
      setFileCache((prev) => ({ ...prev, [activeFile]: updated }));
      setDirtyMap((prev) => {
        const copy = { ...prev };
        delete copy[activeFile];
        return copy;
      });
      onToast(`Saved ${activeFile}`);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }, [isLocal, canEditGithub, localProject, activeFile, isDirty, dirtyMap, onToast]);

  const handleConfirmCommit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId || !activeFile || !commitMessage.trim()) return;
    setCommitting(true);
    setCommitError(null);
    try {
      const updated = dirtyMap[activeFile] ?? activeContent;
      const res = await authApi.commitProjectFile({
        projectId,
        path: activeFile,
        content: updated,
        message: commitMessage.trim(),
        branch: branch || undefined,
      });
      setFileCache((prev) => ({ ...prev, [activeFile]: updated }));
      setDirtyMap((prev) => {
        const copy = { ...prev };
        delete copy[activeFile];
        return copy;
      });
      setCommitOpen(false);
      setCommitMessage('');
      onCommitted(res.sha);
      onToast(
        res.sha
          ? `Committed ${activeFile} (${res.sha}) to ${res.branch}.`
          : `Committed ${activeFile} to ${res.branch}.`
      );
    } catch (err) {
      setCommitError(err instanceof Error ? err.message : 'Commit failed.');
    } finally {
      setCommitting(false);
    }
  };

  const runFileAI = async (question: string) => {
    if (!activeFile || !question.trim() || aiBusy) return;
    setAiBusy(true);
    setAiError(null);
    try {
      const freshSettings = loadAISettings();
      const freshModels = loadConfiguredModels();
      const targetModel =
        providerId !== 'local_ollama' && providerId !== 'manual_chatbot'
          ? freshModels.find(
              (m) => (m.enabled ?? true) && m.id === selectedModelId && m.providerId === providerId
            ) ??
            freshModels.find(
              (m) => (m.enabled ?? true) && m.isDefault && m.providerId === providerId
            ) ??
            freshModels.find((m) => (m.enabled ?? true) && m.providerId === providerId)
          : null;
      const res = await sendBuilderChat({
        providerId,
        settings: targetModel ? buildModelSettings(targetModel, freshSettings) : freshSettings,
        projectLabel: projectName,
        messages: [{ role: 'user', content: question.trim() }],
        attachedFiles: [{ path: activeFile, content: activeContent }],
        modelOverride: targetModel?.modelId,
      });
      setAiAnswer(res.content);
      setAiPrompt('');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setAiBusy(false);
    }
  };

  const updateCursor = (target: HTMLTextAreaElement) => {
    const pos = target.selectionStart ?? 0;
    const before = target.value.slice(0, pos).split('\n');
    setCursorLine(before.length);
    setCursorCol(before[before.length - 1].length + 1);
  };

  const treeRoots = useMemo(() => buildTree(nodes), [nodes]);
  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return nodes.filter((n) => n.type === 'file' && n.path.toLowerCase().includes(q)).slice(0, 80);
  }, [nodes, searchQuery]);

  const renderTree = (list: ExplorerNode[], depth = 0) =>
    list.map((node) => {
      if (node.type === 'dir') {
        const expanded = Boolean(expandedDirs[node.path]);
        return (
          <div key={node.path}>
            <button
              type="button"
              onClick={() =>
                setExpandedDirs((prev) => ({ ...prev, [node.path]: !prev[node.path] }))
              }
              className="flex h-[26px] w-full items-center gap-1.5 rounded-md pr-2 text-left text-[12.5px] text-slate-700 hover:bg-slate-200/50 cursor-pointer"
              style={{ paddingLeft: `${depth * 14 + 8}px` }}
            >
              {expanded ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              )}
              {expanded ? (
                <FolderOpen className="h-3.5 w-3.5 shrink-0 text-slate-500" strokeWidth={1.7} />
              ) : (
                <Folder className="h-3.5 w-3.5 shrink-0 text-slate-500" strokeWidth={1.7} />
              )}
              <span className="truncate font-medium">{node.name}</span>
            </button>
            {expanded && node.children.length > 0 && renderTree(node.children, depth + 1)}
          </div>
        );
      }

      const active = activeFile === node.path;
      return (
        <button
          key={node.path}
          type="button"
          onClick={() => void openFile(node.path)}
          className="flex h-[26px] w-full items-center gap-2 rounded-md pr-2 text-left text-[12.5px] transition-colors cursor-pointer"
          style={{
            paddingLeft: `${depth * 14 + 22}px`,
            backgroundColor: active ? 'var(--rs-blue-soft)' : 'transparent',
            color: active ? 'var(--rs-blue-ink)' : 'var(--rs-text-secondary)',
            fontWeight: active ? 600 : 400,
          }}
        >
          <FileTypeBadge path={node.path} />
          <span className="truncate">{node.name}</span>
        </button>
      );
    });

  const activeProviderMeta =
    BUILDER_PROVIDERS.find((p) => p.id === providerId) ?? BUILDER_PROVIDERS[0];
  const breadcrumbs = activeFile ? activeFile.split('/') : [];

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
      {/* Main Explorer + Editor Split */}
      <div className="grid min-h-[500px] grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)]">
        {/* Left Explorer */}
        <aside className="flex flex-col border-b border-slate-200 bg-[#f8fafd] md:border-r md:border-b-0">
          <div className="flex h-9 items-center justify-between border-b border-slate-200/80 px-3">
            <span className="text-[10.5px] font-semibold tracking-[0.06em] text-slate-500">
              EXPLORER
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setSearchOpen((v) => !v);
                  setSearchQuery('');
                }}
                aria-label="Search files"
                className="rounded p-1 text-slate-500 hover:bg-slate-200/60 cursor-pointer"
              >
                <Search className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onRefresh}
                aria-label="Refresh files"
                className="rounded p-1 text-slate-500 hover:bg-slate-200/60 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loadingTree ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {searchOpen && (
            <div className="border-b border-slate-200 p-2">
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter files..."
                className="h-7 w-full rounded-md border border-slate-200 bg-white px-2 text-xs focus:border-[#111111] focus:outline-none"
              />
            </div>
          )}

          <div className="flex-1 overflow-y-auto px-1.5 py-2">
            {loadingTree ? (
              <div className="flex items-center gap-2 px-2 py-4 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Loading files...
              </div>
            ) : nodes.length === 0 ? (
              <p className="px-2 py-4 text-xs text-slate-500">
                No files loaded yet. Click Sync changes.
              </p>
            ) : searchQuery.trim() ? (
              <div className="space-y-0.5">
                {filteredFiles.map((f) => (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => void openFile(f.path)}
                    className="flex h-7 w-full items-center gap-2 rounded-md px-2 text-left text-[12px] hover:bg-slate-200/50 cursor-pointer"
                    style={{
                      backgroundColor: activeFile === f.path ? 'var(--rs-blue-soft)' : undefined,
                      color: activeFile === f.path ? 'var(--rs-blue-ink)' : 'var(--rs-text-secondary)',
                    }}
                  >
                    <FileTypeBadge path={f.path} />
                    <span className="truncate font-mono-code text-[11px]">{f.path}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div>
                <button
                  type="button"
                  onClick={() => setRootExpanded((v) => !v)}
                  className="mb-1 flex h-6 w-full items-center gap-1 px-1 text-[11px] font-bold tracking-[0.04em] text-slate-700 uppercase hover:bg-slate-200/40 rounded cursor-pointer"
                >
                  {rootExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  )}
                  <span className="truncate">{projectName}</span>
                </button>
                {rootExpanded && <div className="space-y-0.5">{renderTree(treeRoots)}</div>}
              </div>
            )}
          </div>

          <div className="flex h-7 items-center gap-2 border-t border-slate-200/80 px-3 text-[11px] text-slate-500">
            <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
            <span>{isLocal ? 'Local' : 'Synced'}</span>
            {commitSha && (
              <>
                <span className="text-slate-300">·</span>
                <span className="font-mono-code">{commitSha}</span>
              </>
            )}
          </div>
        </aside>

        {/* Right Editor Pane */}
        <div className="flex min-w-0 flex-col bg-white">
          {/* Multi-tab strip */}
          <div className="flex h-9 items-end overflow-x-auto border-b border-slate-200 bg-[#f4f7fc]">
            {openTabs.length === 0 ? (
              <div className="px-3 pb-2 text-[11.5px] text-slate-400">No file open</div>
            ) : (
              openTabs.map((tab) => {
                const active = tab === activeFile;
                const name = tab.split('/').pop() ?? tab;
                const dirty = tab in dirtyMap && dirtyMap[tab] !== fileCache[tab];
                return (
                  <div
                    key={tab}
                    className="group relative flex h-full shrink-0 items-center gap-2 border-r border-slate-200/80 px-3 text-[12px]"
                    style={{
                      backgroundColor: active ? 'var(--rs-bg-surface)' : 'transparent',
                      borderTop: active ? '2px solid var(--rs-blue)' : '2px solid transparent',
                      color: active ? 'var(--rs-text)' : 'var(--rs-text-secondary)',
                      fontWeight: active ? 600 : 400,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => void openFile(tab)}
                      className="flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileTypeBadge path={tab} />
                      <span>{name}{dirty ? ' *' : ''}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => closeTab(tab)}
                      aria-label={`Close ${name}`}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Breadcrumb + Explain file */}
          <div className="flex h-10 items-center justify-between gap-2 border-b border-slate-100 px-4">
            <div className="flex min-w-0 items-center gap-1.5 text-[12px] text-slate-500">
              {breadcrumbs.length === 0 ? (
                <span>Select a file from Explorer</span>
              ) : (
                breadcrumbs.map((part, i) => {
                  const isLast = i === breadcrumbs.length - 1;
                  return (
                    <span key={`${part}-${i}`} className="flex items-center gap-1.5 truncate">
                      {i > 0 && <ChevronRight className="h-3 w-3 shrink-0 text-slate-300" />}
                      {isLast && activeFile && <FileTypeBadge path={activeFile} />}
                      <span className={isLast ? 'font-medium text-slate-900 truncate' : 'truncate'}>
                        {part}
                      </span>
                    </span>
                  );
                })
              )}
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {!isLocal && !canEditGithub && (
                <button
                  type="button"
                  onClick={onEnableGithubEdit}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#a1a1aa] bg-white px-2.5 text-[11.5px] font-semibold text-[#111111] hover:bg-zinc-100/70 cursor-pointer"
                >
                  <Pencil className="h-3 w-3" /> Enable editing
                </button>
              )}
              {isEditable && isDirty && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave()}
                  className="inline-flex h-7 items-center gap-1 rounded-md px-2.5 text-[11.5px] font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--rs-blue)' }}
                >
                  {isLocal ? (
                    <>
                      <Save className="h-3 w-3" /> Save
                    </>
                  ) : (
                    <>
                      <GitCommitHorizontal className="h-3.5 w-3.5" /> Commit to GitHub
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                disabled={!activeFile || aiBusy}
                onClick={() =>
                  void runFileAI(
                    `Explain ${activeFile} clearly and concisely: what it does, key exports/functions, and any issues or missing tests.`
                  )
                }
                className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-45 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#111111]" />
                Explain file
              </button>
            </div>
          </div>

          {/* Code Viewer / Local Editor + Minimap */}
          <div className="relative flex flex-1 min-h-[340px] max-h-[520px] overflow-hidden">
            {fileLoading ? (
              <div className="flex flex-1 items-center justify-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading file...
              </div>
            ) : fileError ? (
              <div className="flex flex-1 items-center justify-center p-6 text-xs text-red-600">
                {fileError}
              </div>
            ) : !activeFile ? (
              <div className="flex flex-1 items-center justify-center p-6 text-xs text-slate-400">
                Pick a file from the left Explorer to inspect it.
              </div>
            ) : isEditable ? (
              <div className="flex flex-1 overflow-auto font-mono-code text-[12.5px] leading-[1.65]">
                <div className="select-none border-r border-slate-100 bg-[#fafcff] py-3 pr-3 pl-4 text-right text-slate-400 tabular-nums">
                  {lines.map((_, i) => (
                    <div
                      key={i}
                      style={{ color: i + 1 === cursorLine ? 'var(--rs-blue-ink)' : undefined }}
                    >
                      {i + 1}
                    </div>
                  ))}
                </div>
                <textarea
                  value={activeContent}
                  onChange={(e) => {
                    if (!activeFile) return;
                    setDirtyMap((prev) => ({ ...prev, [activeFile]: e.target.value }));
                    updateCursor(e.target);
                  }}
                  onClick={(e) => updateCursor(e.currentTarget)}
                  onKeyUp={(e) => updateCursor(e.currentTarget)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                      e.preventDefault();
                      void handleSave();
                    }
                  }}
                  spellCheck={false}
                  className="flex-1 resize-none bg-white px-4 py-3 text-slate-900 focus:outline-none whitespace-pre"
                />
              </div>
            ) : (
              <div className="flex flex-1 overflow-auto font-mono-code text-[12.5px] leading-[1.65]">
                <div className="py-3 w-full">
                  {lines.map((line, i) => {
                    const lineNo = i + 1;
                    const active = lineNo === cursorLine;
                    return (
                      <div
                        key={i}
                        onClick={() => setCursorLine(lineNo)}
                        className="flex cursor-pointer"
                        style={{ backgroundColor: active ? 'var(--rs-blue-soft)' : undefined }}
                      >
                        <span
                          className="w-12 shrink-0 select-none pr-4 text-right tabular-nums"
                          style={{ color: active ? 'var(--rs-blue-ink)' : 'var(--rs-text-muted)' }}
                        >
                          {lineNo}
                        </span>
                        <span className="flex-1 whitespace-pre pr-6 text-slate-800">
                          {highlightLine(line)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Subtle real minimap */}
            {activeFile && lines.length > 0 && (
              <div
                aria-hidden="true"
                className="hidden w-16 shrink-0 overflow-hidden border-l border-slate-100 bg-[#fcfdff] px-2 py-3 xl:block"
              >
                <div className="space-y-[2px]">
                  {lines.slice(0, 90).map((line, i) => {
                    const w = Math.min(100, Math.round((line.trim().length / 72) * 100));
                    return (
                      <div
                        key={i}
                        className="h-[2px] rounded-full"
                        style={{
                          width: `${w}%`,
                          backgroundColor:
                            line.trim().length === 0
                              ? 'transparent'
                              : i + 1 === cursorLine
                                ? '#a1a1aa'
                                : 'var(--rs-border-strong)',
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Real AI Answer Drawer */}
          {(aiAnswer || aiError || aiBusy) && (
            <div className="border-t border-slate-200 bg-[#f8fafd] px-4 py-3 text-xs">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                  <Sparkles className="h-3.5 w-3.5 text-[#111111]" />
                  {aiBusy
                    ? `Asking ${activeProviderMeta.shortLabel}...`
                    : `${activeProviderMeta.shortLabel} · ${getActiveModelLabel(providerId, aiSettings)}`}
                </span>
                <div className="flex items-center gap-1.5">
                  {aiAnswer && (
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(aiAnswer).catch(() => {});
                        setCopiedAnswer(true);
                        window.setTimeout(() => setCopiedAnswer(false), 1500);
                      }}
                      className="inline-flex items-center gap-1 rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {copiedAnswer ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                      {copiedAnswer ? 'Copied' : 'Copy'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setAiAnswer(null);
                      setAiError(null);
                    }}
                    className="rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                    aria-label="Close AI answer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {aiBusy ? (
                <div className="flex items-center gap-2 py-2 text-slate-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#111111]" /> Analyzing {activeFile}...
                </div>
              ) : aiError ? (
                <div className="rounded border border-red-200 bg-red-50 px-3 py-2 text-red-700">
                  {aiError}
                </div>
              ) : (
                <div className="max-h-56 overflow-auto rounded-lg border border-slate-200 bg-white px-4 py-3">
                  <MarkdownText content={aiAnswer ?? ''} className="text-[13px]" />
                </div>
              )}
            </div>
          )}

          {/* Bottom Inline File AI Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runFileAI(aiPrompt);
            }}
            className="flex flex-wrap items-center gap-2 border-t border-slate-200 bg-white px-3 py-2.5"
          >
            <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-[#f8fafd] px-3 py-1.5 focus-within:border-[#111111]">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#111111]" />
              <input
                type="text"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder={activeFile ? `Ask AI about ${activeFile}...` : 'Ask AI about this file...'}
                disabled={!activeFile}
                className="w-full bg-transparent text-[12.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
              />
            </div>

            <div ref={providerRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setConfiguredModels(loadConfiguredModels());
                  setProviderOpen((v) => !v);
                }}
                className="inline-flex h-8 items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor:
                      providerId === 'local_ollama' && ollamaOnline === false
                        ? '#d97706'
                        : '#16a34a',
                  }}
                />
                <span className="max-w-[140px] truncate">
                  {providerId !== 'local_ollama' &&
                  providerId !== 'manual_chatbot' &&
                  selectedModelId
                    ? configuredModels.find((m) => m.id === selectedModelId)?.displayName ||
                      activeProviderMeta.shortLabel
                    : activeProviderMeta.shortLabel}
                </span>
                <ChevronDown className="h-3 w-3 text-slate-400" />
              </button>
              {providerOpen && (
                <div className="absolute right-0 bottom-full z-30 mb-1.5 w-60 rounded-lg border border-slate-200 bg-white p-1 shadow-lg">
                  {loadAISettings().ollamaEnabled !== false && (
                    <button
                      type="button"
                      onClick={() => {
                        setProviderId('local_ollama');
                        setSelectedModelId(null);
                        setProviderOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-slate-50 cursor-pointer"
                      style={{
                        fontWeight: providerId === 'local_ollama' ? 600 : 400,
                        color: providerId === 'local_ollama' ? 'var(--rs-blue-ink)' : 'var(--rs-text-secondary)',
                      }}
                    >
                      <span>Local Ollama</span>
                      {providerId === 'local_ollama' && <Check className="h-3 w-3" />}
                    </button>
                  )}
                  {configuredModels
                    .filter(
                      (m) =>
                        (m.enabled ?? true) &&
                        m.providerId !== 'local_ollama' &&
                        m.providerId !== 'manual_chatbot'
                    )
                    .map((m) => {
                      const active = providerId === m.providerId && selectedModelId === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setProviderId(m.providerId);
                            setSelectedModelId(m.id);
                            setProviderOpen(false);
                          }}
                          className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-slate-50 cursor-pointer"
                          style={{
                            fontWeight: active ? 600 : 400,
                            color: active ? 'var(--rs-blue-ink)' : 'var(--rs-text-secondary)',
                          }}
                        >
                          <span className="truncate">{m.displayName}</span>
                          {active && <Check className="h-3 w-3 shrink-0" />}
                        </button>
                      );
                    })}
                  <button
                    type="button"
                    onClick={() => {
                      setProviderId('manual_chatbot');
                      setSelectedModelId(null);
                      setProviderOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs hover:bg-slate-50 cursor-pointer"
                    style={{
                      fontWeight: providerId === 'manual_chatbot' ? 600 : 400,
                      color: providerId === 'manual_chatbot' ? 'var(--rs-blue-ink)' : 'var(--rs-text-secondary)',
                    }}
                  >
                    <span>Manual copy / paste</span>
                    {providerId === 'manual_chatbot' && <Check className="h-3 w-3" />}
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!activeFile || !aiPrompt.trim() || aiBusy}
              aria-label="Send file question"
              className="flex h-8 w-9 items-center justify-center rounded-lg text-white disabled:opacity-45 cursor-pointer"
              style={{ backgroundColor: 'var(--rs-blue)' }}
            >
              {aiBusy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
              )}
            </button>
          </form>
        </div>
      </div>

      {/* Bottom IDE Status Bar */}
      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-[#f1f5fb] px-3.5 py-1.5 font-mono-code text-[11px] text-slate-600">
        <div className="flex items-center gap-3">
          {branch && (
            <span className="inline-flex items-center gap-1">
              <GitBranch className="h-3 w-3 text-slate-500" />
              {branch}
            </span>
          )}
          <span className="inline-flex items-center gap-1">
            {isEditable ? (
              <>
                <Pencil className="h-3 w-3 text-slate-500" /> Editable
              </>
            ) : (
              <>
                <Lock className="h-3 w-3 text-slate-500" /> Read-only
              </>
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <span>
            Ln {cursorLine}, Col {cursorCol}
          </span>
          <span className="hidden sm:inline">Spaces: 2</span>
          <span className="hidden sm:inline">UTF-8</span>
          <span>{activeFile ? getLanguageFromPath(activeFile) : 'Plain Text'}</span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{
                backgroundColor:
                  providerId === 'local_ollama' && ollamaOnline === false
                    ? '#d97706'
                    : '#16a34a',
              }}
            />
            {providerId === 'local_ollama' ? 'Local AI' : activeProviderMeta.shortLabel}
          </span>
        </div>
      </footer>

      {/* Explicit GitHub Commit Confirmation Modal */}
      {commitOpen && activeFile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4">
          <form
            onSubmit={handleConfirmCommit}
            className="w-full max-w-md space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Commit change to GitHub</h3>
                <p className="mt-0.5 font-mono-code text-[11px] text-slate-500">
                  {projectFullName} · {branch} · {activeFile}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCommitOpen(false)}
                className="rounded p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label htmlFor="gh-commit-msg" className="mb-1 block text-xs font-semibold text-slate-700">
                Commit message
              </label>
              <input
                id="gh-commit-msg"
                autoFocus
                required
                value={commitMessage}
                onChange={(e) => setCommitMessage(e.target.value)}
                placeholder={`Update ${activeFile}`}
                className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-[#111111] focus:outline-none"
              />
            </div>

            {commitError && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {commitError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setCommitOpen(false)}
                className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={committing || !commitMessage.trim()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                style={{ backgroundColor: 'var(--rs-blue)' }}
              >
                {committing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <GitCommitHorizontal className="h-3.5 w-3.5" />}
                Confirm commit
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
