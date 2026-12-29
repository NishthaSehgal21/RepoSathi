import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  authApi,
  getStoredToken,
  setStoredToken,
  type BackendSettings,
  type BackendUser,
} from '../services/authApi';

interface AuthContextValue {
  user: BackendUser | null;
  settings: BackendSettings | null;
  loading: boolean;
  backendOnline: boolean;
  githubOAuthConfigured: boolean;
  smtpConfigured: boolean;
  refreshSession: () => Promise<void>;
  setSessionFromToken: (token: string, nextUser?: BackendUser) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<BackendUser | null>(null);
  const [settings, setSettings] = useState<BackendSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [backendOnline, setBackendOnline] = useState(false);
  const [githubOAuthConfigured, setGithubOAuthConfigured] = useState(false);
  const [smtpConfigured, setSmtpConfigured] = useState(false);

  const refreshSession = useCallback(async () => {
    try {
      const health = await authApi.health();
      setBackendOnline(health.status === 'ok');
      setGithubOAuthConfigured(health.github_oauth_configured);
      setSmtpConfigured(health.smtp_configured);
    } catch {
      setBackendOnline(false);
      setUser(null);
      setLoading(false);
      return;
    }

    if (!getStoredToken()) {
      // Still probe /auth/me once in case HttpOnly cookie is present
      try {
        const res = await authApi.me();
        setUser(res.user);
        setSettings(res.settings);
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
      return;
    }

    try {
      const res = await authApi.me();
      setUser(res.user);
      setSettings(res.settings);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const setSessionFromToken = useCallback(async (token: string, nextUser?: BackendUser) => {
    setStoredToken(token);
    if (nextUser) setUser(nextUser);
    try {
      const res = await authApi.me();
      setUser(res.user);
      setSettings(res.settings);
      setBackendOnline(true);
    } catch {
      // Keep nextUser if provided
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local session regardless
    }
    setStoredToken(null);
    setUser(null);
    setSettings(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        settings,
        loading,
        backendOnline,
        githubOAuthConfigured,
        smtpConfigured,
        refreshSession,
        setSessionFromToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
