import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  authApi,
  clearGithubProviderToken,
  setGithubProviderToken,
  type BackendSettings,
  type BackendUser,
} from '../services/authApi';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';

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
  const [backendOnline, setBackendOnline] = useState(isSupabaseConfigured);

  const refreshSession = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setBackendOnline(false);
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setBackendOnline(true);
      const res = await authApi.me();
      setUser(res.user);
      setSettings(res.settings);
    } catch {
      setUser(null);
      setSettings(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
    if (!isSupabaseConfigured) return;

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        clearGithubProviderToken();
        setUser(null);
        setSettings(null);
        return;
      }
      if (session.provider_token) {
        setGithubProviderToken(session.provider_token);
      }
      void refreshSession();
    });
    return () => {
      listener.subscription.unsubscribe();
    };
  }, [refreshSession]);

  const setSessionFromToken = useCallback(
    async (_token: string, nextUser?: BackendUser) => {
      if (nextUser) setUser(nextUser);
      await refreshSession();
    },
    [refreshSession]
  );

  const logout = useCallback(async () => {
    await authApi.logout();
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
        githubOAuthConfigured: isSupabaseConfigured,
        smtpConfigured: isSupabaseConfigured,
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
