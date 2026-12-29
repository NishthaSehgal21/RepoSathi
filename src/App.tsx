import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Info } from 'lucide-react';
import {
  DEMO_USER,
  DEMO_WORKSPACES,
  INITIAL_DEMO_NOTIFICATIONS,
} from './data/demoWorkspaceData';
import type { NotificationItem, ThemeMode } from './types/domain';
import { AuthProvider, useAuth } from './context/AuthContext';
import { GlobalCursorMotion } from './components/motion/GlobalCursorMotion';
import { authApi } from './services/authApi';
import { AppShell } from './components/shell/AppShell';
import { OverviewPage } from './pages/OverviewPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ProjectsPage } from './pages/ProjectsPage';
import { ProjectAssistantPage } from './pages/ProjectAssistantPage';
import { CommandCenterPage } from './pages/CommandCenterPage';
import { WorkflowsPage } from './pages/WorkflowsPage';
import { ConnectionsPage } from './pages/ConnectionsPage';
import { ActivityPage } from './pages/ActivityPage';
import { SettingsPage } from './pages/SettingsPage';
import {
  AuthCallbackPage,
  ForgotPasswordPage,
  LoginPage,
  OnboardingPage,
  SignupPage,
  VerifyEmailPage,
} from './pages/auth/AuthPages';

const THEME_STORAGE_KEY = 'reposathi_theme_lumina';

function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'light'; // Lavender Lumina Light is the default identity
}

function AppRoutes() {
  const { user: authUser, settings: remoteSettings } = useAuth();
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>(DEMO_WORKSPACES[0].id);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_DEMO_NOTIFICATIONS
  );
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (remoteSettings?.theme === 'light' || remoteSettings?.theme === 'dark') {
      setTheme(remoteSettings.theme);
    }
  }, [remoteSettings?.theme]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3200);
  }, []);

  const handleSetTheme = (next: ThemeMode) => {
    setTheme(next);
    if (authUser) {
      void authApi.saveSettings({ theme: next }).catch(() => {});
    }
  };

  return (
    <>
      <Routes>
        {/* Real Authentication & Onboarding Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/auth/callback" element={<AuthCallbackPage />} />
        <Route path="/onboarding" element={<OnboardingPage />} />

        {/* Main Application Shell */}
        <Route
          element={
            <AppShell
              workspaces={DEMO_WORKSPACES}
              activeWorkspaceId={activeWorkspaceId}
              onChangeWorkspace={(id) => {
                setActiveWorkspaceId(id);
                showToast('Switched workspace.');
              }}
              theme={theme}
              onToggleTheme={() => handleSetTheme(theme === 'light' ? 'dark' : 'light')}
              notifications={notifications}
              onMarkAllRead={() =>
                setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
              }
              user={DEMO_USER}
            />
          }
        >
          <Route index element={<Navigate to="/overview" replace />} />
          <Route path="/overview" element={<OverviewPage activeWorkspaceId={activeWorkspaceId} />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/projects" element={<ProjectsPage onToast={showToast} />} />
          <Route path="/project-assistant" element={<ProjectAssistantPage />} />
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
          <Route path="/workflows" element={<WorkflowsPage />} />
          <Route path="/connections" element={<ConnectionsPage onToast={showToast} />} />
          <Route path="/activity" element={<ActivityPage />} />
          <Route
            path="/settings"
            element={
              <SettingsPage
                theme={theme}
                onSetTheme={(mode) => {
                  handleSetTheme(mode);
                  showToast(`Switched to ${mode} theme.`);
                }}
                activeWorkspaceId={activeWorkspaceId}
                onToast={showToast}
              />
            }
          />
          <Route path="*" element={<Navigate to="/overview" replace />} />
        </Route>
      </Routes>

      {toast && (
        <div role="status" aria-live="polite" className="pointer-events-none fixed right-4 bottom-4 z-50">
          <div
            className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium"
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-gold-border)',
              color: 'var(--rs-text-primary)',
              boxShadow: 'var(--rs-shadow-popover)',
            }}
          >
            <Info className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-accent)' }} />
            <span>{toast}</span>
          </div>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <GlobalCursorMotion />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
