import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  FileCode2,
  FileText,
  Folder,
  FolderGit2,
  FolderOpen,
  GitBranch,
  Layers,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { DEMO_REPO_TREE, type RepoTreeNode } from '../../data/demoScreensData';
import type {
  AppConnectionSummary,
  ProjectOption,
  WorkspaceOption,
} from '../../types/domain';

interface ProjectContextPanelProps {
  workspaces: WorkspaceOption[];
  activeWorkspaceId: string;
  onChangeWorkspace: (id: string) => void;
  projects: ProjectOption[];
  activeProject: ProjectOption;
  onChangeProject: (id: string) => void;
  activeBranch: string;
  onChangeBranch: (branch: string) => void;
  selectedFilePaths: string[];
  onToggleFile: (path: string) => void;
  onClearFiles: () => void;
  connections: AppConnectionSummary[];
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  isDrawer?: boolean;
  onCloseDrawer?: () => void;
}

function filterTree(nodes: RepoTreeNode[], query: string): RepoTreeNode[] {
  const q = query.trim().toLowerCase();
  if (!q) return nodes;
  const out: RepoTreeNode[] = [];
  for (const node of nodes) {
    if (node.kind === 'file') {
      if (node.name.toLowerCase().includes(q) || node.path.toLowerCase().includes(q)) {
        out.push(node);
      }
    } else if (node.children) {
      const matched = filterTree(node.children, q);
      if (matched.length > 0 || node.name.toLowerCase().includes(q)) {
        out.push({ ...node, children: matched.length > 0 ? matched : node.children });
      }
    }
  }
  return out;
}

function getFileIcon(name: string) {
  if (name.endsWith('.md') || name.endsWith('.mdx')) {
    return { Icon: FileText, color: 'var(--rs-gold)' };
  }
  return { Icon: FileCode2, color: 'var(--rs-accent)' };
}

function TreeBranch({
  nodes,
  depth,
  expanded,
  onToggleFolder,
  selectedFilePaths,
  onToggleFile,
  forceExpand,
}: {
  nodes: RepoTreeNode[];
  depth: number;
  expanded: Record<string, boolean>;
  onToggleFolder: (id: string) => void;
  selectedFilePaths: string[];
  onToggleFile: (path: string) => void;
  forceExpand: boolean;
}) {
  return (
    <ul className={depth > 0 ? 'ml-3 border-l pl-2' : 'space-y-0.5'} style={{ borderColor: 'var(--rs-border-default)' }}>
      {nodes.map((node) => {
        if (node.kind === 'folder') {
          const isOpen = forceExpand || Boolean(expanded[node.id]);
          const FolderIcon = isOpen ? FolderOpen : Folder;
          return (
            <li key={node.id} className="my-0.5">
              <button
                type="button"
                onClick={() => onToggleFolder(node.id)}
                aria-expanded={isOpen}
                className="rs-focus-ring group flex h-7 w-full items-center gap-1.5 rounded-lg px-1.5 text-left text-[12px] font-medium transition-colors duration-150 cursor-pointer"
                style={{ color: 'var(--rs-text-primary)' }}
              >
                <ChevronRight
                  className={`h-3 w-3 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-90' : ''
                  }`}
                  style={{ color: 'var(--rs-text-muted)' }}
                />
                <FolderIcon
                  className="h-3.5 w-3.5 shrink-0 transition-colors"
                  style={{ color: isOpen ? 'var(--rs-gold)' : 'var(--rs-accent)' }}
                />
                <span className="truncate group-hover:opacity-90">{node.name}</span>
              </button>

              {node.children && (
                <div className="rs-accordion-body" data-open={isOpen ? 'true' : 'false'}>
                  <div className="rs-accordion-inner">
                    <TreeBranch
                      nodes={node.children}
                      depth={depth + 1}
                      expanded={expanded}
                      onToggleFolder={onToggleFolder}
                      selectedFilePaths={selectedFilePaths}
                      onToggleFile={onToggleFile}
                      forceExpand={forceExpand}
                    />
                  </div>
                </div>
              )}
            </li>
          );
        }

        const isSelected = selectedFilePaths.includes(node.path);
        const { Icon: FileIcon, color } = getFileIcon(node.name);
        return (
          <li key={node.id} className="my-0.5">
            <button
              type="button"
              onClick={() => onToggleFile(node.path)}
              aria-pressed={isSelected}
              className="rs-focus-ring relative flex h-7 w-full items-center gap-1.5 rounded-lg pr-2 pl-3 text-left text-[11.5px] transition-all duration-150 cursor-pointer"
              style={{
                backgroundColor: isSelected ? 'var(--rs-accent-soft)' : 'transparent',
                color: isSelected ? 'var(--rs-text-primary)' : 'var(--rs-text-secondary)',
              }}
            >
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 bottom-1.5 left-0 w-[2.5px] rounded-r-full"
                  style={{ background: 'linear-gradient(180deg, var(--rs-gold-light), var(--rs-accent))' }}
                />
              )}
              <FileIcon
                className="h-3.5 w-3.5 shrink-0"
                style={{ color: isSelected ? color : 'var(--rs-text-muted)' }}
              />
              <span className={`truncate ${isSelected ? 'font-semibold' : 'font-normal'}`}>
                {node.name}
              </span>
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: 'var(--rs-gold)' }}
                />
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export function ProjectContextPanel({
  workspaces,
  activeWorkspaceId,
  onChangeWorkspace,
  projects,
  activeProject,
  onChangeProject,
  activeBranch,
  onChangeBranch,
  selectedFilePaths,
  onToggleFile,
  onClearFiles,
  connections,
  collapsed = false,
  onToggleCollapse,
  isDrawer = false,
  onCloseDrawer,
}: ProjectContextPanelProps) {
  const [fileQuery, setFileQuery] = useState('');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    'dir-src': true,
    'dir-auth': true,
  });
  const [connectionsOpen, setConnectionsOpen] = useState(true);

  const filteredTree = useMemo(
    () => filterTree(DEMO_REPO_TREE, fileQuery),
    [fileQuery]
  );

  // Collapsed desktop edge rail
  if (collapsed && !isDrawer) {
    return (
      <aside
        aria-label="Repository Context (collapsed)"
        className="flex h-full w-full flex-col items-center justify-between py-3"
        style={{ backgroundColor: 'var(--rs-bg-panel)' }}
      >
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand Repository Explorer"
            title="Expand Repository Explorer"
            className="rs-focus-ring rs-icon-btn flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer"
          >
            <PanelLeftOpen className="h-3.5 w-3.5" />
          </button>
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg"
            style={{ backgroundColor: 'var(--rs-accent-soft)', color: 'var(--rs-accent)' }}
            title={`${activeProject.repository} (${activeBranch})`}
          >
            <FolderGit2 className="h-3.5 w-3.5" />
          </span>
          {selectedFilePaths.length > 0 && (
            <span
              className="tabular-nums-ui flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[10px] font-semibold"
              style={{
                backgroundColor: 'var(--rs-gold-soft)',
                border: '1px solid var(--rs-gold-border)',
                color: 'var(--rs-gold)',
              }}
              title={`${selectedFilePaths.length} file(s) selected`}
            >
              {selectedFilePaths.length}
            </span>
          )}
        </div>

        <span
          className="select-none text-[10px] font-semibold uppercase tracking-[0.22em]"
          style={{
            color: 'var(--rs-text-muted)',
            writingMode: 'vertical-rl',
            transform: 'rotate(180deg)',
          }}
        >
          Repository
        </span>

        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--rs-gold)' }} aria-hidden="true" />
      </aside>
    );
  }

  const branchOptions = Array.from(new Set([activeProject.defaultBranch]));

  return (
    <aside
      aria-label="Repository Context"
      className="rs-panel-ambient rs-cc-scroll flex h-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--rs-bg-panel)' }}
    >
      {/* Explorer Header */}
      <div
        className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4"
        style={{ borderColor: 'var(--rs-border-subtle)' }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <FolderGit2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-gold)' }} />
          <span
            className="truncate text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--rs-gold)' }}
          >
            Repository Explorer
          </span>
        </div>
        {isDrawer ? (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Close Repository Explorer drawer"
            className="rs-focus-ring rs-icon-btn flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse Repository Explorer"
              title="Collapse Repository Explorer"
              className="rs-focus-ring rs-icon-btn flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer"
            >
              <PanelLeftClose className="h-3.5 w-3.5" />
            </button>
          )
        )}
      </div>

      {/* Scrollable Body */}
      <div className="rs-cc-scroll flex-1 space-y-4 overflow-y-auto p-3.5">
        {/* Workspace + Repository Selector */}
        <section className="space-y-2.5">
          <div>
            <label
              htmlFor={isDrawer ? 'ctx-ws-drawer' : 'ctx-workspace-select'}
              className="mb-1 block text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--rs-text-muted)' }}
            >
              Workspace
            </label>
            <div className="relative">
              <select
                id={isDrawer ? 'ctx-ws-drawer' : 'ctx-workspace-select'}
                value={activeWorkspaceId}
                onChange={(e) => onChangeWorkspace(e.target.value)}
                className="rs-input h-8 w-full appearance-none rounded-lg border pr-7 pl-2.5 text-xs font-medium cursor-pointer"
              >
                {workspaces.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.name} (DEMO)
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--rs-text-muted)' }}
                aria-hidden="true"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={isDrawer ? 'ctx-proj-drawer' : 'ctx-project-select'}
              className="mb-1 block text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--rs-text-muted)' }}
            >
              Active Repository
            </label>
            <div className="relative">
              <select
                id={isDrawer ? 'ctx-proj-drawer' : 'ctx-project-select'}
                value={activeProject.id}
                onChange={(e) => onChangeProject(e.target.value)}
                className="rs-input h-8.5 w-full appearance-none rounded-lg border pr-7 pl-2.5 text-xs font-semibold cursor-pointer"
                style={{ borderColor: 'var(--rs-accent-border)' }}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {p.repository}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--rs-accent)' }}
                aria-hidden="true"
              />
            </div>
          </div>

          {/* Active Repo Identity Surface */}
          <div
            className="rounded-xl border p-3"
            style={{
              backgroundColor: 'var(--rs-bg-raised)',
              borderColor: 'var(--rs-border-default)',
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: 'var(--rs-gold)' }}
                />
                <span
                  className="font-mono-code truncate text-[11px] font-semibold"
                  style={{ color: 'var(--rs-text-primary)' }}
                >
                  {activeProject.repository}
                </span>
              </div>
              <span
                className="shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                style={{
                  backgroundColor: 'var(--rs-demo-bg)',
                  borderColor: 'var(--rs-demo-bd)',
                  color: 'var(--rs-demo-fg)',
                }}
              >
                DEMO
              </span>
            </div>

            <p className="mt-1.5 text-[11px] leading-snug" style={{ color: 'var(--rs-text-secondary)' }}>
              {activeProject.contextSummary}
            </p>

            {/* Branch Selector */}
            <div className="mt-2.5 flex items-center gap-2 border-t pt-2.5" style={{ borderColor: 'var(--rs-border-subtle)' }}>
              <GitBranch className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-accent)' }} />
              <div className="relative flex-1">
                <label htmlFor={isDrawer ? 'ctx-branch-drawer' : 'ctx-branch-select'} className="sr-only">
                  Active branch
                </label>
                <select
                  id={isDrawer ? 'ctx-branch-drawer' : 'ctx-branch-select'}
                  value={activeBranch}
                  onChange={(e) => onChangeBranch(e.target.value)}
                  className="rs-input font-mono-code h-7 w-full appearance-none rounded-md border pr-6 pl-2 text-[11px] cursor-pointer"
                >
                  {branchOptions.map((br) => (
                    <option key={br} value={br}>
                      {br}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute top-1/2 right-1.5 h-3 w-3 -translate-y-1/2"
                  style={{ color: 'var(--rs-text-muted)' }}
                />
              </div>
              <span
                className="font-mono-code shrink-0 rounded-md border px-1.5 py-1 text-[10px]"
                style={{
                  backgroundColor: 'var(--rs-bg-panel)',
                  borderColor: 'var(--rs-border-subtle)',
                  color: 'var(--rs-accent)',
                }}
                title="Pinned sample commit ref"
              >
                {activeProject.lastCommitRef}
              </span>
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
              <span>{activeProject.language}</span>
              <span className="font-mono-code">Key: {activeProject.trackerProject}</span>
            </div>
          </div>
        </section>

        {/* Nested File Explorer */}
        <section className="border-t pt-3.5" style={{ borderColor: 'var(--rs-border-subtle)' }}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3 className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
              Files (DEMO Tree)
            </h3>
            <span className="tabular-nums-ui text-[10px]" style={{ color: 'var(--rs-gold)' }}>
              {selectedFilePaths.length} selected
            </span>
          </div>

          <div className="relative mb-2.5">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
              style={{ color: 'var(--rs-text-muted)' }}
            />
            <input
              type="search"
              aria-label="Search repository files"
              value={fileQuery}
              onChange={(e) => setFileQuery(e.target.value)}
              placeholder="Search files..."
              className="rs-input h-8 w-full rounded-lg border pr-2.5 pl-8 text-[11.5px]"
            />
          </div>

          {filteredTree.length === 0 ? (
            <div
              className="rounded-lg border border-dashed px-3 py-4 text-center text-[11px]"
              style={{
                borderColor: 'var(--rs-border-default)',
                color: 'var(--rs-text-muted)',
              }}
            >
              No files match &ldquo;{fileQuery}&rdquo;.
            </div>
          ) : (
            <div className="rs-cc-scroll rs-depth-recessed max-h-56 overflow-y-auto rounded-xl border p-1.5" style={{ borderColor: 'var(--rs-border-subtle)' }}>
              <TreeBranch
                nodes={filteredTree}
                depth={0}
                expanded={expanded}
                onToggleFolder={(id) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }))}
                selectedFilePaths={selectedFilePaths}
                onToggleFile={onToggleFile}
                forceExpand={Boolean(fileQuery.trim())}
              />
            </div>
          )}

          {/* Selected Files Context Section */}
          <div className="mt-3 rounded-xl border p-2.5" style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-subtle)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                Attached Context Files
              </span>
              {selectedFilePaths.length > 0 && (
                <button
                  type="button"
                  onClick={onClearFiles}
                  className="text-[10px] font-medium hover:underline cursor-pointer"
                  style={{ color: 'var(--rs-accent)' }}
                >
                  Clear
                </button>
              )}
            </div>
            {selectedFilePaths.length === 0 ? (
              <p className="mt-1.5 text-[10.5px]" style={{ color: 'var(--rs-text-muted)' }}>
                Click any file above to attach it as context.
              </p>
            ) : (
              <ul className="mt-2 space-y-1">
                {selectedFilePaths.map((path) => (
                  <li
                    key={path}
                    className="flex items-center justify-between gap-1.5 rounded-md border px-2 py-1 text-[10.5px]"
                    style={{
                      backgroundColor: 'var(--rs-bg-panel)',
                      borderColor: 'var(--rs-accent-border)',
                      color: 'var(--rs-text-primary)',
                    }}
                  >
                    <span className="font-mono-code truncate">{path}</span>
                    <button
                      type="button"
                      onClick={() => onToggleFile(path)}
                      aria-label={`Remove ${path} from context`}
                      className="shrink-0 opacity-70 hover:opacity-100 cursor-pointer"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Connected Applications (Collapsible, Strictly Honest) */}
        <section className="border-t pt-3.5" style={{ borderColor: 'var(--rs-border-subtle)' }}>
          <button
            type="button"
            onClick={() => setConnectionsOpen((o) => !o)}
            aria-expanded={connectionsOpen}
            className="rs-focus-ring flex w-full items-center justify-between rounded-md py-0.5 text-left cursor-pointer"
          >
            <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
              Connected Apps (DEMO)
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${connectionsOpen ? 'rotate-180' : ''}`}
              style={{ color: 'var(--rs-text-muted)' }}
            />
          </button>

          <div className="rs-accordion-body" data-open={connectionsOpen ? 'true' : 'false'}>
            <div className="rs-accordion-inner space-y-2 pt-2.5">
              {connections.map((conn) => {
                const Icon = conn.id === 'github' ? GitBranch : Layers;
                return (
                  <div
                    key={conn.id}
                    className="rounded-xl border p-2.5"
                    style={{
                      backgroundColor: 'var(--rs-bg-raised)',
                      borderColor: 'var(--rs-border-subtle)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-accent)' }} />
                        <span className="truncate text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                          {conn.name}
                        </span>
                      </div>
                      <span
                        className="inline-flex h-4.5 shrink-0 items-center gap-1 rounded-full border px-1.5 text-[9.5px] font-medium"
                        style={{
                          backgroundColor: 'var(--rs-st-pending-bg)',
                          borderColor: 'var(--rs-st-pending-bd)',
                          color: 'var(--rs-st-pending-fg)',
                        }}
                      >
                        <AlertCircle className="h-2.5 w-2.5" />
                        Offline
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-start gap-1.5 text-[10.5px] leading-snug" style={{ color: 'var(--rs-text-secondary)' }}>
                      <Lock className="mt-0.5 h-3 w-3 shrink-0" style={{ color: 'var(--rs-accent)' }} />
                      <span>{conn.permissionSummary}</span>
                    </div>
                  </div>
                );
              })}

              <div
                className="flex items-start gap-2 rounded-xl border p-2.5 text-[10.5px] leading-snug"
                style={{
                  backgroundColor: 'var(--rs-demo-bg)',
                  borderColor: 'var(--rs-demo-bd)',
                  color: 'var(--rs-demo-fg)',
                }}
              >
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  GitHub and Issue Tracker are not connected yet. Real OAuth flows run via the FastAPI backend.
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>
    </aside>
  );
}
