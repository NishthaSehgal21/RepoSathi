import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  ChevronRight,
  Menu,
  Moon,
  Sun,
  CheckCheck,
  Search,
} from 'lucide-react';
import type {
  NotificationItem,
  ThemeMode,
  UserProfile,
  WorkspaceOption,
} from '../../types/domain';
import { useAuth } from '../../context/AuthContext';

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
  theme,
  onToggleTheme,
  notifications,
  onMarkAllRead,
  user,
  onOpenMobileMenu,
}: AppHeaderProps) {
  const { user: authUser, logout } = useAuth();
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

  const displayName = authUser ? authUser.full_name : user.name;
  const displayEmail = authUser ? authUser.email : user.email;
  const initials = authUser
    ? authUser.full_name.split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase()
    : user.initials;

  return (
    <header
      className="flex h-16 shrink-0 items-center justify-between gap-3 border-b px-3 sm:px-5"
      style={{
        backgroundColor: 'var(--rs-bg-panel)',
        borderColor: 'var(--rs-border-default)',
      }}
    >
      {/* Left: Mobile toggle + Page Breadcrumb */}
      <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="rs-focus-ring rs-icon-btn rounded-lg border p-1.5 lg:hidden cursor-pointer"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex min-w-0 items-center gap-1.5">
          <span className="hidden text-xs font-medium md:inline" style={{ color: 'var(--rs-text-muted)' }}>
            RepoSathi
          </span>
          <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 md:inline" style={{ color: 'var(--rs-gold)' }} />
          <h1 className="font-display truncate text-xl font-normal tracking-tight" style={{ color: 'var(--rs-text-primary)' }}>
            {pageTitle}
          </h1>
        </div>
      </div>

      {/* Right: Compact Search + Theme + Notifications + Profile */}
      <div ref={actionsRef} className="flex items-center gap-2">
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2" style={{ color: 'var(--rs-text-muted)' }} />
          <input
            type="search"
            aria-label="Search workspace"
            placeholder="Search workspace…"
            className="rs-input h-8 w-44 rounded-xl border pr-3 pl-8 text-xs lg:w-56"
          />
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          className="rs-focus-ring rs-icon-btn inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium cursor-pointer"
        >
          {theme === 'light' ? (
            <>
              <Moon className="h-3.5 w-3.5" style={{ color: 'var(--rs-accent)' }} />
              <span className="hidden sm:inline">Dark</span>
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5" style={{ color: 'var(--rs-gold)' }} />
              <span className="hidden sm:inline">Light</span>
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
            className="rs-focus-ring rs-icon-btn relative flex h-8 w-8 items-center justify-center rounded-xl border cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--rs-gold)' }} />
            )}
          </button>

          {notifOpen && (
            <div
              role="dialog"
              aria-label="Notifications"
              className="absolute right-0 z-40 mt-2 w-80 max-w-[calc(100vw-1.5rem)] rounded-2xl border p-3.5"
              style={{
                backgroundColor: 'var(--rs-bg-panel)',
                borderColor: 'var(--rs-border-default)',
                boxShadow: 'var(--rs-shadow-popover)',
              }}
            >
              <div className="flex items-center justify-between border-b pb-2" style={{ borderColor: 'var(--rs-border-subtle)' }}>
                <span className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  Notifications
                </span>
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="inline-flex items-center gap-1 text-[11px] font-medium cursor-pointer"
                  style={{ color: 'var(--rs-accent)' }}
                >
                  <CheckCheck className="h-3 w-3" /> Mark all read
                </button>
              </div>
              <ul className="mt-2.5 space-y-2">
                {notifications.map((n) => (
                  <li key={n.id} className="rounded-xl border p-2.5 text-xs" style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-subtle)' }}>
                    <div className="font-medium" style={{ color: 'var(--rs-text-primary)' }}>{n.title}</div>
                    <p className="mt-1 text-[11px]" style={{ color: 'var(--rs-text-secondary)' }}>{n.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            aria-label="User profile menu"
            className="rs-focus-ring rs-btn-secondary flex h-8 items-center gap-2 rounded-xl border pr-2.5 pl-1.5 cursor-pointer"
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-semibold" style={{ backgroundColor: 'var(--rs-accent-soft)', color: 'var(--rs-accent)' }}>
              {initials}
            </span>
            <span className="hidden text-xs font-medium md:inline" style={{ color: 'var(--rs-text-primary)' }}>
              {displayName}
            </span>
          </button>

          {profileOpen && (
            <div
              role="dialog"
              aria-label="Profile details"
              className="absolute right-0 z-40 mt-2 w-60 rounded-2xl border p-3.5 text-xs"
              style={{
                backgroundColor: 'var(--rs-bg-panel)',
                borderColor: 'var(--rs-border-default)',
                boxShadow: 'var(--rs-shadow-popover)',
              }}
            >
              <div className="font-semibold" style={{ color: 'var(--rs-text-primary)' }}>{displayName}</div>
              <div className="text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>{displayEmail}</div>
              <div className="mt-3 flex flex-col gap-1.5 border-t pt-2.5" style={{ borderColor: 'var(--rs-border-subtle)' }}>
                {authUser ? (
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="rs-btn-secondary h-8 rounded-lg border text-xs font-medium cursor-pointer"
                  >
                    Sign out
                  </button>
                ) : (
                  <>
                    <Link to="/login" className="rs-btn-primary inline-flex h-8 items-center justify-center rounded-lg border text-xs font-semibold">
                      Sign in
                    </Link>
                    <Link to="/signup" className="rs-btn-secondary inline-flex h-8 items-center justify-center rounded-lg border text-xs font-medium">
                      Create account
                    </Link>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
