import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import type {
  NotificationItem,
  ThemeMode,
  UserProfile,
  WorkspaceOption,
} from '../../types/domain';
import { AppSidebar, APP_NAV_ITEMS } from './AppSidebar';
import { AppHeader } from './AppHeader';

interface AppShellProps {
  workspaces: WorkspaceOption[];
  activeWorkspaceId: string;
  onChangeWorkspace: (id: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  user: UserProfile;
}

export function AppShell({
  workspaces,
  activeWorkspaceId,
  onChangeWorkspace,
  theme,
  onToggleTheme,
  notifications,
  onMarkAllRead,
  user,
}: AppShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const currentNav =
    APP_NAV_ITEMS.find((item) => location.pathname.startsWith(item.path)) ??
    APP_NAV_ITEMS.find((item) => item.key === 'command-center')!;

  return (
    <div
      className="flex h-screen w-screen overflow-hidden"
      style={{
        backgroundColor: 'var(--rs-bg-canvas)',
        color: 'var(--rs-text-primary)',
      }}
    >
      <AppSidebar
        workspaces={workspaces}
        activeWorkspaceId={activeWorkspaceId}
        onChangeWorkspace={onChangeWorkspace}
        user={user}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppHeader
          pageTitle={currentNav.label}
          workspaces={workspaces}
          activeWorkspaceId={activeWorkspaceId}
          onChangeWorkspace={onChangeWorkspace}
          theme={theme}
          onToggleTheme={onToggleTheme}
          notifications={notifications}
          onMarkAllRead={onMarkAllRead}
          user={user}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />

        <main className="rs-celestial-canvas min-h-0 flex-1 overflow-hidden">
          <div key={location.pathname} className="rs-page-enter h-full">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
