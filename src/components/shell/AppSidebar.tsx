import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BarChart3,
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
  LogOut,
  LogIn,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import type { RouteKey, UserProfile, WorkspaceOption } from '../../types/domain';
import { useAuth } from '../../context/AuthContext';

export interface NavItemConfig {
  key: RouteKey | 'analytics';
  path: string;
  label: string;
  icon: typeof TerminalSquare;
  isPrimary?: boolean;
}

export const APP_NAV_ITEMS: NavItemConfig[] = [
  { key: 'overview', path: '/overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'analytics', path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { key: 'projects', path: '/projects', label: 'Projects', icon: FolderKanban },
  { key: 'project-assistant', path: '/project-assistant', label: 'AI Project Assistant', icon: FolderGit2 },
  { key: 'command-center', path: '/command-center', label: 'Command Center', icon: TerminalSquare, isPrimary: true },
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

const ITEM_ROW_PX = 40; // h-9 (36px) + space-y-1 (4px)

export function AppSidebar({
  workspaces,
  activeWorkspaceId,
  onChangeWorkspace,
  user,
  mobileOpen,
  onCloseMobile,
}: AppSidebarProps) {
  const { user: authUser, backendOnline, logout } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const activeIdx = Math.max(
    0,
    APP_NAV_ITEMS.findIndex((item) => location.pathname.startsWith(item.path))
  );

  const displayName = authUser ? authUser.full_name : user.name;
  const displayEmail = authUser ? authUser.email : 'Local preview session';
  const initials = authUser
    ? authUser.full_name
        .split(' ')
        .map((p) => p[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : user.initials;

  const renderInner = (isMobileDrawer: boolean) => {
    const isNarrow = collapsed && !isMobileDrawer;

    return (
      <div
        className={`flex h-full flex-col border-r transition-[width] duration-250 ease-out ${
          isNarrow ? 'w-[74px]' : 'w-64'
        }`}
        style={{
          backgroundColor: 'var(--rs-bg-sidebar)',
          borderColor: 'var(--rs-border-default)',
        }}
      >
        {/* Wordmark + Desktop Collapse Toggle */}
        <div
          className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-3.5"
          style={{ borderColor: 'var(--rs-border-default)' }}
        >
          <div className="flex min-w-0 items-center gap-2.5 overflow-hidden">
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold tracking-tight"
              style={{
                background: 'var(--rs-brand-badge-bg)',
                color: 'var(--rs-text-inverse)',
                boxShadow: 'var(--rs-shadow-btn-primary)',
              }}
              aria-hidden="true"
            >
              R
            </div>
            {!isNarrow && (
              <div className="min-w-0 leading-none">
                <div
                  className="font-display truncate text-xl font-normal tracking-tight"
                  style={{ color: 'var(--rs-text-primary)' }}
                >
                  RepoSathi
                </div>
                <p
                  className="mt-0.5 truncate text-[10px] font-medium uppercase tracking-wider"
                  style={{ color: 'var(--rs-gold)' }}
                >
                  Lavender Lumina
                </p>
              </div>
            )}
          </div>

          {isMobileDrawer ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="rs-focus-ring rs-icon-btn rounded-lg border p-1 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={isNarrow ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isNarrow ? 'Expand sidebar' : 'Collapse sidebar'}
              className="rs-focus-ring rs-icon-btn hidden h-7 w-7 shrink-0 items-center justify-center rounded-lg border lg:flex cursor-pointer"
            >
              {isNarrow ? (
                <PanelLeftOpen className="h-3.5 w-3.5" />
              ) : (
                <PanelLeftClose className="h-3.5 w-3.5" />
              )}
            </button>
          )}
        </div>

        {/* Workspace Selector (hidden cleanly when collapsed) */}
        {!isNarrow && (
          <div className="border-b px-3 py-3" style={{ borderColor: 'var(--rs-border-subtle)' }}>
            <label
              htmlFor={isMobileDrawer ? 'sidebar-ws-mobile' : 'sidebar-workspace-select'}
              className="mb-1.5 block px-1 text-[10px] font-semibold uppercase tracking-[0.12em]"
              style={{ color: 'var(--rs-text-muted)' }}
            >
              Workspace
            </label>
            <div className="relative">
              <select
                id={isMobileDrawer ? 'sidebar-ws-mobile' : 'sidebar-workspace-select'}
                value={activeWorkspaceId}
                onChange={(e) => onChangeWorkspace(e.target.value)}
                className="rs-input h-9 w-full appearance-none rounded-xl border pr-8 pl-3 text-xs font-medium cursor-pointer"
              >
                {authUser?.workspace ? (
                  <option value={activeWorkspaceId}>{authUser.workspace.name}</option>
                ) : (
                  workspaces.map((ws) => (
                    <option key={ws.id} value={ws.id}>
                      {ws.name} · DEMO
                    </option>
                  ))
                )}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--rs-text-muted)' }}
              />
            </div>
          </div>
        )}

        {/* Primary Navigation with Smoothly Sliding Active Indicator */}
        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-2.5 py-3">
          <div className="relative">
            {/* Sliding active background + left lavender/gold accent pill */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute right-0 left-0 h-9 rounded-xl border transition-transform duration-250 ease-out"
              style={{
                transform: `translateY(${activeIdx * ITEM_ROW_PX}px)`,
                backgroundColor: 'var(--rs-bg-panel)',
                borderColor: 'var(--rs-accent-border)',
                boxShadow: 'var(--rs-shadow-panel)',
              }}
            >
              <span
                className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r-full"
                style={{
                  background: 'linear-gradient(180deg, var(--rs-gold-light) 0%, var(--rs-accent) 100%)',
                }}
              />
            </div>

            <ul className="relative z-10 space-y-1">
              {APP_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.key}>
                    <NavLink
                      to={item.path}
                      title={isNarrow ? item.label : undefined}
                      onClick={onCloseMobile}
                      className={`rs-focus-ring group flex h-9 items-center ${
                        isNarrow ? 'justify-center px-0' : 'justify-between px-3'
                      } gap-2.5 rounded-xl text-[13px] font-medium transition-colors duration-150`}
                      style={({ isActive }) => ({
                        color: isActive ? 'var(--rs-accent)' : 'var(--rs-text-secondary)',
                      })}
                    >
                      {({ isActive }) => (
                        <>
                          <span className="flex min-w-0 items-center gap-2.5">
                            <Icon
                              className={`h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                                isActive ? 'scale-105' : ''
                              }`}
                              style={{
                                color: isActive ? 'var(--rs-accent)' : 'var(--rs-text-muted)',
                              }}
                            />
                            {!isNarrow && <span className="truncate">{item.label}</span>}
                          </span>
                          {!isNarrow && item.isPrimary && !isActive && (
                            <span
                              className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
                              style={{
                                backgroundColor: 'var(--rs-gold-soft)',
                                color: 'var(--rs-gold)',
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
          </div>
        </nav>

        {/* Bottom Profile & Backend Status */}
        <div className="space-y-2 border-t p-3" style={{ borderColor: 'var(--rs-border-default)' }}>
          <div
            className={`flex items-center ${
              isNarrow ? 'justify-center p-1.5' : 'gap-2.5 p-2.5'
            } rounded-xl border`}
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-border-default)',
            }}
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold"
              style={{ backgroundColor: 'var(--rs-accent-soft)', color: 'var(--rs-accent)' }}
              title={displayName}
            >
              {initials}
            </span>
            {!isNarrow && (
              <>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="truncate text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    {displayName}
                  </div>
                  <div className="truncate text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                    {displayEmail}
                  </div>
                </div>
                {authUser ? (
                  <button
                    type="button"
                    onClick={() => void logout()}
                    title="Sign out"
                    aria-label="Sign out"
                    className="rs-focus-ring rs-icon-btn rounded-lg border p-1.5 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  <NavLink
                    to="/login"
                    title="Sign in"
                    aria-label="Sign in"
                    className="rs-focus-ring rs-icon-btn rounded-lg border p-1.5"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                  </NavLink>
                )}
              </>
            )}
          </div>

          {!isNarrow && (
            <div className="flex items-center gap-1.5 px-1 text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: backendOnline ? 'var(--rs-success)' : 'var(--rs-warning)' }}
              />
              <span>{backendOnline ? 'FastAPI backend connected' : 'Backend offline (preview)'}</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside className="hidden h-full shrink-0 lg:block">{renderInner(false)}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 backdrop-blur-[2px]"
            style={{ backgroundColor: 'var(--rs-backdrop)' }}
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{renderInner(true)}</div>
        </div>
      )}
    </>
  );
}
