import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  FolderGit2,
  TerminalSquare,
  GitBranch,
  PlugZap,
  ScrollText,
  Settings,
  X,
  ChevronDown,
} from 'lucide-react';
import type { RouteKey, UserProfile, WorkspaceOption } from '../../types/domain';

export interface NavItemConfig {
  key: RouteKey;
  path: string;
  label: string;
  icon: typeof TerminalSquare;
  isPrimary?: boolean;
}

export const APP_NAV_ITEMS: NavItemConfig[] = [
  { key: 'overview', path: '/overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'projects', path: '/projects', label: 'Projects', icon: FolderKanban },
  {
    key: 'project-assistant',
    path: '/project-assistant',
    label: 'AI Project Assistant',
    icon: FolderGit2,
  },
  {
    key: 'command-center',
    path: '/command-center',
    label: 'Command Center',
    icon: TerminalSquare,
    isPrimary: true,
  },
  { key: 'workflows', path: '/workflows', label: 'Workflows', icon: GitBranch },
  { key: 'connections', path: '/connections', label: 'Connections', icon: PlugZap },
  { key: 'activity', path: '/activity', label: 'Activity', icon: ScrollText },
  { key: 'settings', path: '/settings', label: 'Settings', icon: Settings },
];

interface AppSidebarProps {
  workspaces: WorkspaceOption[];
  activeWorkspaceId: string;
  onChangeWorkspace: (id: string) => void;
  user: UserProfile;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function AppSidebar({
  workspaces,
  activeWorkspaceId,
  onChangeWorkspace,
  user,
  mobileOpen,
  onCloseMobile,
}: AppSidebarProps) {
  const sidebarContent = (
    <div
      className="flex h-full w-64 flex-col border-r"
      style={{
        backgroundColor: 'var(--rs-bg-sidebar)',
        borderColor: 'var(--rs-border-subtle)',
      }}
    >
      {/* Brand */}
      <div
        className="flex h-14 shrink-0 items-center justify-between border-b px-4"
        style={{ borderColor: 'var(--rs-border-subtle)' }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg border"
            style={{
              background: 'var(--rs-brand-badge-bg)',
              borderColor: 'var(--rs-accent-border)',
              color: 'var(--rs-accent)',
            }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.1">
              <circle cx="12" cy="12" r="8.5" opacity="0.38" />
              <path d="M8.5 12h7M12 8.5l3.5 3.5-3.5 3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="leading-none">
            <div className="flex items-center gap-1.5">
              <span
                className="text-[14px] font-semibold tracking-tight"
                style={{ color: 'var(--rs-text-primary)' }}
              >
                RepoSathi
              </span>
              <span
                className="rounded border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                style={{
                  backgroundColor: 'var(--rs-demo-bg)',
                  borderColor: 'var(--rs-demo-bd)',
                  color: 'var(--rs-demo-fg)',
                }}
              >
                DEMO
              </span>
            </div>
            <p className="mt-1 text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
              AI Developer Workspace
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rs-focus-ring rs-icon-btn rounded-lg border p-1 lg:hidden cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Workspace Selector */}
      <div
        className="border-b px-3 py-3"
        style={{ borderColor: 'var(--rs-border-subtle)' }}
      >
        <label
          htmlFor="sidebar-workspace-select"
          className="mb-1.5 block px-1 text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--rs-text-muted)' }}
        >
          Workspace
        </label>
        <div className="relative">
          <select
            id="sidebar-workspace-select"
            value={activeWorkspaceId}
            onChange={(e) => onChangeWorkspace(e.target.value)}
            className="rs-input h-9 w-full appearance-none rounded-lg border pr-8 pl-2.5 text-xs font-medium cursor-pointer"
          >
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name} · DEMO
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2"
            style={{ color: 'var(--rs-text-muted)' }}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-2.5 py-3">
        <div
          className="mb-2 px-2.5 text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--rs-text-muted)' }}
        >
          Navigation
        </div>
        <ul className="space-y-0.5">
          {APP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.key}>
                <NavLink
                  to={item.path}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `rs-focus-ring rs-nav-item relative flex h-9 items-center justify-between gap-2.5 rounded-lg border px-2.5 text-[13px] font-medium ${
                      isActive ? 'rs-nav-active' : ''
                    }`
                  }
                  style={({ isActive }) => ({
                    backgroundColor: isActive ? 'var(--rs-accent-soft)' : 'transparent',
                    borderColor: isActive ? 'var(--rs-accent-border)' : 'transparent',
                    color: isActive ? 'var(--rs-text-primary)' : 'var(--rs-text-secondary)',
                  })}
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r-full"
                          style={{ backgroundColor: 'var(--rs-accent)' }}
                        />
                      )}
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className="h-4 w-4 shrink-0"
                          style={{
                            color: isActive ? 'var(--rs-accent)' : 'var(--rs-text-muted)',
                          }}
                          aria-hidden="true"
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.isPrimary && (
                        <span
                          className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                          style={{
                            backgroundColor: isActive
                              ? 'var(--rs-bg-panel)'
                              : 'var(--rs-bg-raised)',
                            color: isActive ? 'var(--rs-accent)' : 'var(--rs-text-muted)',
                          }}
                        >
                          Core
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Bottom Profile & Prototype Status Section */}
      <div
        className="space-y-2.5 border-t p-3"
        style={{ borderColor: 'var(--rs-border-subtle)' }}
      >
        <div
          className="flex items-center gap-2.5 rounded-xl border p-2.5"
          style={{
            backgroundColor: 'var(--rs-bg-panel)',
            borderColor: 'var(--rs-border-subtle)',
          }}
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-[11px] font-semibold"
            style={{
              backgroundColor: 'var(--rs-accent-soft)',
              borderColor: 'var(--rs-accent-border)',
              color: 'var(--rs-accent)',
            }}
          >
            {user.initials}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <div
              className="truncate text-xs font-semibold"
              style={{ color: 'var(--rs-text-primary)' }}
            >
              {user.name}
            </div>
            <div
              className="truncate text-[10px]"
              style={{ color: 'var(--rs-text-muted)' }}
            >
              {user.handle} · DEMO
            </div>
          </div>
        </div>

        <div className="px-1 text-[10px] leading-snug" style={{ color: 'var(--rs-text-muted)' }}>
          <div className="flex items-center gap-1.5 font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: 'var(--rs-warning)' }}
            />
            Backend not connected
          </div>
          <p className="mt-0.5">FastAPI endpoints stubbed. Sample data only.</p>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden h-full shrink-0 lg:block">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 backdrop-blur-[2px]"
            style={{ backgroundColor: 'var(--rs-backdrop)' }}
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
