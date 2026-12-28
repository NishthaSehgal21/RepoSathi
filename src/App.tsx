import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Info } from 'lucide-react';
import {
  DEMO_USER,
  DEMO_WORKSPACES,
  INITIAL_DEMO_NOTIFICATIONS,
} from './data/demoWorkspaceData';
import type { NotificationItem, ThemeMode } from './types/domain';
import { AppShell } from './components/shell/AppShell';
import { OverviewPage } from './pages/OverviewPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectAssistantPage } from './pages/ProjectAssistantPage';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { WorkflowsPage } from './pages/WorkflowsPage';
import { ConnectionsPage } from './pages/ConnectionsPage';
import { ActivityPage } from './pages/ActivityPage';
import { SettingsPage } from './pages/SettingsPage';

const THEME_STORAGE_KEY = 'reposathi_theme_mode';

function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(DEMO_WORKSPACES[0].id);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_DEMO_NOTIFICATIONS
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <BrowserRouter>
      <Routes>
        <Route
          element={
            <AppShell
              workspaces={DEMO_WORKSPACES}
              activeWorkspaceId={activeWorkspaceId}
              onChangeWorkspace={(id) => {
                setActiveWorkspaceId(id);
                showToast('Switched DEMO workspace.');
              }}
              theme={theme}
              onToggleTheme={() =>
                setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
              }
              notifications={notifications}
              onMarkAllRead={handleMarkAllRead}
              user={DEMO_USER}
            />
          }
        >
          <Route index element={<Navigate to="/command-center" replace />} />

          {/* 1. Overview — C: Intelligence Dashboard */}
          <Route
            path="/overview"
            element={<OverviewPage activeWorkspaceId={activeWorkspaceId} />}
          />

          {/* 2. Projects — C: Workspace Board */}
          <Route
            path="/projects"
            element={<ProjectsPage onToast={showToast} />}
          />

          {/* 3. AI Project Assistant — B: Codebase Intelligence Studio */}
          <Route
            path="/project-assistant"
            element={<ProjectAssistantPage />}
          />

          {/* 4. Command Center — A: Split Workspace (preserved logic) */}
          <Route
            path="/command-center"
            element={
              <CommandCenterPage
                activeWorkspaceId={activeWorkspaceId}
                onChangeWorkspace={setActiveWorkspaceId}
                onToast={showToast}
              />
            }
          />

          {/* 5. Workflows — A: Visual Workflow Gallery */}
          <Route path="/workflows" element={<WorkflowsPage />} />

          {/* 6. Connections — A: Integration Gallery */}
          <Route
            path="/connections"
            element={<ConnectionsPage onToast={showToast} />}
          />

          {/* 7. Activity — C: Smart Activity Feed */}
          <Route path="/activity" element={<ActivityPage />} />

          {/* 8. Settings — B: AI Control Panel */}
          <Route
            path="/settings"
            element={
              <SettingsPage
                theme={theme}
                onSetTheme={(mode) => {
                  setTheme(mode);
                  showToast(`Switched to ${mode} theme.`);
                }}
                activeWorkspaceId={activeWorkspaceId}
                onToast={showToast}
              />
            }
          />

          <Route path="*" element={<Navigate to="/command-center" replace />} />
        </Route>
      </Routes>

      {/* Accessible status toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed right-4 bottom-4 z-50"
        >
          <div
            className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-accent-border)',
              color: 'var(--rs-text-primary)',
              boxShadow: 'var(--rs-shadow-popover)',
            }}
          >
            <Info className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-accent)' }} />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </BrowserRouter>
  );
}
