import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronRight,
  Menu,
  Moon,
  Sun,
  CheckCheck,
} from 'lucide-react';
import type {
  NotificationItem,
  ThemeMode,
  UserProfile,
  WorkspaceOption,
} from '../../types/domain';

interface AppHeaderProps {
  pageTitle: string;
  workspaces: WorkspaceOption[];
  activeWorkspaceId: string;
  onChangeWorkspace: (id: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  user: UserProfile;
  onOpenMobileMenu: () => void;
}

export function AppHeader({
  pageTitle,
  workspaces,
  activeWorkspaceId,
  onChangeWorkspace,
  theme,
  onToggleTheme,
  notifications,
  onMarkAllRead,
  user,
  onOpenMobileMenu,
}: AppHeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const actionsRef = useRef<HTMLDivElement>(null);
  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (actionsRef.current && !actionsRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  return (
    <header
      className="flex h-14 shrink-0 items-center justify-between gap-3 border-b px-3 sm:px-5"
      style={{
        backgroundColor: 'var(--rs-bg-panel)',
        borderColor: 'var(--rs-border-subtle)',
      }}
    >
      {/* Left: Mobile toggle + Breadcrumb context + Workspace Selector */}
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rs-focus-ring rs-icon-btn rounded-lg border p-1.5 lg:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex min-w-0 items-center gap-1.5 text-sm">
          <span
            className="hidden text-xs font-medium md:inline"
            style={{ color: 'var(--rs-text-muted)' }}
          >
            RepoSathi
          </span>
          <ChevronRight
            className="hidden h-3.5 w-3.5 shrink-0 md:inline"
            style={{ color: 'var(--rs-text-muted)' }}
            aria-hidden="true"
          />
          <h1
            className="truncate text-[14px] font-semibold tracking-tight sm:text-[15px]"
            style={{ color: 'var(--rs-text-primary)' }}
          >
            {pageTitle}
          </h1>
        </div>

        <span
          className="hidden h-4 w-px sm:block"
          style={{ backgroundColor: 'var(--rs-border-default)' }}
          aria-hidden="true"
        />

        {/* Workspace Selector */}
        <div className="relative hidden items-center sm:flex">
          <label htmlFor="header-workspace-select" className="sr-only">
            Active workspace
          </label>
          <select
            id="header-workspace-select"
            value={activeWorkspaceId}
            onChange={(e) => onChangeWorkspace(e.target.value)}
            className="rs-input h-8 appearance-none rounded-lg border pr-7 pl-2.5 text-xs font-medium cursor-pointer"
          >
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name} · DEMO
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute right-2 h-3.5 w-3.5"
            style={{ color: 'var(--rs-text-muted)' }}
            aria-hidden="true"
          />
        </div>
      </div>

      {/* Right: Theme Toggle + Notifications + User Profile */}
      <div ref={actionsRef} className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          className="rs-focus-ring rs-icon-btn inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium cursor-pointer"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5" style={{ color: 'var(--rs-accent)' }} />
              <span className="hidden md:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5" style={{ color: 'var(--rs-accent)' }} />
              <span className="hidden md:inline">Dark</span>
            </>
          )}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            aria-label={`Notifications (${unreadCount} unread)`}
            aria-expanded={notifOpen}
            className="rs-focus-ring rs-icon-btn relative flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span
                className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--rs-accent)' }}
              />
            )}
          </button>

          {notifOpen && (
            <div
              role="dialog"
              aria-label="Notifications"
              className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-xl border p-3"
              style={{
                backgroundColor: 'var(--rs-bg-panel)',
                borderColor: 'var(--rs-border-default)',
                boxShadow: 'var(--rs-shadow-popover)',
              }}
            >
              <div
                className="flex items-center justify-between border-b pb-2.5"
                style={{ borderColor: 'var(--rs-border-subtle)' }}
              >
                <span className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  Notifications
                  {unreadCount > 0 && (
                    <span
                      className="tabular-nums-ui ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]"
                      style={{
                        backgroundColor: 'var(--rs-accent-soft)',
                        color: 'var(--rs-accent)',
                      }}
                    >
                      {unreadCount}
                    </span>
                  )}
                </span>
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="rs-focus-ring inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium cursor-pointer"
                  style={{ color: 'var(--rs-accent)' }}
                >
                  <CheckCheck className="h-3 w-3" /> Mark all read
                </button>
              </div>
              <ul className="mt-2.5 space-y-2">
                {notifications.map((n) => (
                  <li
                    key={n.id}
                    className="rounded-lg border p-2.5 text-xs"
                    style={{
                      backgroundColor: 'var(--rs-bg-raised)',
                      borderColor: n.read ? 'var(--rs-border-subtle)' : 'var(--rs-accent-border)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium" style={{ color: 'var(--rs-text-primary)' }}>
                        {n.title}
                      </span>
                      <span className="tabular-nums-ui text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                        {n.timestamp}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                      {n.detail}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            aria-label="User profile menu"
            aria-expanded={profileOpen}
            className="rs-focus-ring rs-btn-secondary flex h-8 items-center gap-2 rounded-lg border pr-2.5 pl-1.5 cursor-pointer"
          >
            <span
              className="flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-semibold"
              style={{
                backgroundColor: 'var(--rs-accent-soft)',
                color: 'var(--rs-accent)',
              }}
            >
              {user.initials}
            </span>
            <span
              className="hidden text-xs font-medium md:inline"
              style={{ color: 'var(--rs-text-primary)' }}
            >
              {user.name}
            </span>
          </button>

          {profileOpen && (
            <div
              role="dialog"
              aria-label="Profile details"
              className="absolute right-0 z-40 mt-2 w-64 rounded-xl border p-3.5 text-xs"
              style={{
                backgroundColor: 'var(--rs-bg-panel)',
                borderColor: 'var(--rs-border-default)',
                boxShadow: 'var(--rs-shadow-popover)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border text-xs font-semibold"
                  style={{
                    backgroundColor: 'var(--rs-accent-soft)',
                    borderColor: 'var(--rs-accent-border)',
                    color: 'var(--rs-accent)',
                  }}
                >
                  {user.initials}
                </span>
                <div className="min-w-0">
                  <div className="truncate font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    {user.name}
                  </div>
                  <div className="truncate text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                    {user.email}
                  </div>
                </div>
              </div>
              <div
                className="mt-3 rounded-lg border p-2.5 text-[11px] leading-snug"
                style={{
                  backgroundColor: 'var(--rs-demo-bg)',
                  borderColor: 'var(--rs-demo-bd)',
                  color: 'var(--rs-demo-fg)',
                }}
              >
                Local DEMO session ({user.handle}). Authentication arrives with the FastAPI backend.
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
