import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  Code2,
  Folder,
  GitBranch,
  Home,
  Layers,
  Menu,
  Moon,
  Plug,
  Sun,
  Workflow,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import type { BackendProject } from '../../services/authApi';
import { GitHubMark } from '../ui/BrandIcons';
import { LocalAISetupModal } from '../ui/LocalAISetupModal';

export interface ActiveRepoContext {
  projectId: string | null;
  displayName: string;
  fullName: string;
  branch: string;
  commitRef: string;
  branches: string[];
  recentFiles: string[];
  isLive: boolean;
}

interface AppShellProps {
  repoContext: ActiveRepoContext;
  projects: BackendProject[];
  onSelectProject: (id: string) => void;
  onSelectBranch: (branch: string) => void;
  ollamaOnline: boolean | null;
  onOllamaStatus: (online: boolean) => void;
}

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/projects', label: 'Projects', icon: Folder, end: false },
  { to: '/workflows', label: 'Workflows', icon: Workflow, end: false },
  { to: '/integrations', label: 'Integrations', icon: Plug, end: false },
  { to: '/ai-models', label: 'AI Models', icon: Layers, end: false },
];

export function AppShell({
  repoContext,
  projects,
  onSelectProject,
  onSelectBranch,
  ollamaOnline,
  onOllamaStatus,
}: AppShellProps) {
  const { user, logout, theme, toggleTheme } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);
  const [projectMenuOpen, setProjectMenuOpen] = useState(false);
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const topbarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (topbarRef.current && !topbarRef.current.contains(e.target as Node)) {
        setProjectMenuOpen(false);
        setBranchMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const renderSidebar = (drawer: boolean) => (
    <div
      className="flex h-full w-[220px] flex-col border-r"
      style={{
        backgroundColor: 'var(--rs-bg-sidebar)',
        borderColor: 'var(--rs-border)',
      }}
    >
      {/* Brand header */}
      <div className="flex h-14 shrink-0 items-center justify-between px-4">
        <NavLink to="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2">
          <Code2 className="h-5 w-5" strokeWidth={2.2} style={{ color: 'var(--rs-blue)' }} />
          <span className="text-[16px] font-bold tracking-[-0.02em]" style={{ color: 'var(--rs-text)' }}>
            RepoSathi
          </span>
        </NavLink>
        {drawer && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="rounded-md p-1 hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Exactly 5 nav links matching reference screenshot */}
      <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 pt-4">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={() => setMobileOpen(false)}
            className="rs-focus-ring flex h-10 items-center gap-3 rounded-lg px-3 text-[14px] transition-colors"
            style={({ isActive }) => ({
              backgroundColor: isActive ? 'var(--rs-bg-active-nav)' : 'transparent',
              color: isActive ? 'var(--rs-blue-ink)' : 'var(--rs-text-secondary)',
              fontWeight: isActive ? 600 : 500,
            })}
          >
            <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* Bottom status indicator + Setup Local AI option */}
      <div className="px-4 py-4 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <NavLink
            to="/ai-models"
            onClick={() => setMobileOpen(false)}
            className="flex min-w-0 items-center gap-2 text-[12.5px] font-medium hover:opacity-80"
            style={{ color: 'var(--rs-text-secondary)' }}
          >
            <span
              className="h-2 w-2 shrink-0 rounded-full"
              style={{
                backgroundColor:
                  ollamaOnline === true
                    ? '#16a34a'
                    : ollamaOnline === false
                      ? '#d97706'
                      : '#94a3b8',
              }}
            />
            <span className="truncate">
              {ollamaOnline === true
                ? 'Local AI online'
                : ollamaOnline === false
                  ? 'Local AI offline'
                  : 'Local AI'}
            </span>
          </NavLink>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              setSetupOpen(true);
            }}
            className="shrink-0 rounded border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Setup
          </button>
        </div>
      </div>
    </div>
  );

  const githubConnected = Boolean(user?.github_connected);

  return (
    <div className="flex h-screen w-screen overflow-hidden" style={{ backgroundColor: 'var(--rs-bg-canvas)' }}>
      <aside className="hidden h-full shrink-0 md:block">{renderSidebar(false)}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-slate-900/30" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 h-full">{renderSidebar(true)}</div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top bar matching reference image */}
        <header
          ref={topbarRef}
          className="flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-white px-4 lg:px-6"
          style={{ borderColor: 'var(--rs-border)' }}
        >
          <div className="flex min-w-0 items-center gap-3 text-[13px]">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="rounded-md p-1.5 hover:bg-slate-100 md:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            {/* Workspace / Project selector */}
            <div className="relative flex items-center gap-1.5">
              <span className="hidden sm:inline" style={{ color: 'var(--rs-text-muted)' }}>
                Workspace
              </span>
              <span className="hidden sm:inline" style={{ color: 'var(--rs-text-muted)' }}>
                /
              </span>
              <button
                type="button"
                onClick={() => {
                  setProjectMenuOpen((v) => !v);
                  setBranchMenuOpen(false);
                }}
                className="rs-focus-ring inline-flex items-center gap-1 rounded-md px-1.5 py-1 font-semibold text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <span className="max-w-[160px] truncate">{repoContext.displayName}</span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              </button>

              {projectMenuOpen && (
                <div
                  className="absolute top-full left-0 z-40 mt-1 w-60 rounded-lg border bg-white p-1 shadow-lg"
                  style={{ borderColor: 'var(--rs-border)' }}
                >
                  {projects.length === 0 ? (
                    <button
                      type="button"
                      onClick={() => {
                        setProjectMenuOpen(false);
                        navigate('/projects');
                      }}
                      className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <span>No repositories yet</span>
                      <span className="text-[11px] text-[#111111]">Import</span>
                    </button>
                  ) : (
                    projects.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onSelectProject(p.id);
                          setProjectMenuOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-md px-2.5 py-2 text-left text-xs hover:bg-slate-50 cursor-pointer"
                        style={{
                          fontWeight: p.id === repoContext.projectId ? 600 : 400,
                          color: p.id === repoContext.projectId ? 'var(--rs-blue-ink)' : 'var(--rs-text-secondary)',
                        }}
                      >
                        <span className="truncate font-mono-code">{p.full_name}</span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Branch dropdown (only shown when a repository is active) */}
            {repoContext.branch && (
              <>
                <span className="hidden h-5 w-px bg-slate-200 sm:block" />
                <div className="relative hidden sm:block">
                  <button
                    type="button"
                    onClick={() => {
                      setBranchMenuOpen((v) => !v);
                      setProjectMenuOpen(false);
                    }}
                    className="rs-focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                    style={{ borderColor: '#d5dde9' }}
                  >
                    <GitBranch className="h-3.5 w-3.5 text-slate-500" />
                    <span className="font-mono-code">{repoContext.branch}</span>
                    <ChevronDown className="h-3 w-3 text-slate-400" />
                  </button>
                  {branchMenuOpen && (
                    <div
                      className="absolute top-full left-0 z-40 mt-1 w-40 rounded-lg border bg-white p-1 shadow-lg"
                      style={{ borderColor: 'var(--rs-border)' }}
                    >
                      {repoContext.branches.map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => {
                            onSelectBranch(b);
                            setBranchMenuOpen(false);
                          }}
                          className="flex w-full rounded-md px-2.5 py-1.5 text-left font-mono-code text-xs text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}

            <span className="hidden h-5 w-px bg-slate-200 md:block" />

            {/* GitHub status */}
            <NavLink
              to="/integrations"
              className="hidden items-center gap-2 text-[13px] font-medium text-slate-800 hover:opacity-80 md:inline-flex"
            >
              <GitHubMark className="h-4 w-4 text-slate-900" />
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: githubConnected ? '#16a34a' : '#94a3b8' }}
              />
              <span>{githubConnected ? 'GitHub connected' : 'GitHub not connected'}</span>
            </NavLink>
          </div>

          {/* Right user info + Theme toggle + Sign out */}
          <div className="flex shrink-0 items-center gap-2">
            {user ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="hidden max-w-[140px] truncate text-slate-600 sm:inline">
                  {user.full_name}
                </span>
                <button
                  type="button"
                  onClick={toggleTheme}
                  title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                  className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-3.5 w-3.5 text-amber-400" />
                  ) : (
                    <Moon className="h-3.5 w-3.5 text-slate-600" />
                  )}
                  <span className="hidden sm:inline">{theme === 'dark' ? 'Light' : 'Dark'}</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await logout();
                    navigate('/login', { replace: true });
                  }}
                  className="h-7 rounded-md border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <NavLink
                to="/login"
                className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Sign in
              </NavLink>
            )}
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      <LocalAISetupModal
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        ollamaOnline={ollamaOnline}
        onOllamaStatus={onOllamaStatus}
      />
    </div>
  );
}
