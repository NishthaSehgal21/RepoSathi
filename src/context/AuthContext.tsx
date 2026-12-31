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

export type AppTheme = 'light' | 'dark';
const THEME_STORAGE_KEY = 'reposathi_theme';

function readStoredTheme(): AppTheme {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

interface AuthContextValue {
  user: BackendUser | null;
  settings: BackendSettings | null;
  theme: AppTheme;
  toggleTheme: () => void;
  setTheme: (next: AppTheme) => void;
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
  const [theme, setThemeState] = useState<AppTheme>(() => readStoredTheme());
  const [loading, setLoading] = useState(true);
  const [backendOnline, setBackendOnline] = useState(isSupabaseConfigured);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const setTheme = useCallback((next: AppTheme) => {
    setThemeState(next);
    if (isSupabaseConfigured) {
      void supabase.auth.getUser().then(({ data }) => {
        if (!data.user) return;
        void supabase
          .from('user_settings')
          .update({ theme: next })
          .eq('user_id', data.user.id);
      });
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  }, [theme, setTheme]);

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
      if (res.settings?.theme === 'dark' || res.settings?.theme === 'light') {
        const stored = (() => {
          try {
            return window.localStorage.getItem(THEME_STORAGE_KEY);
          } catch {
            return null;
          }
        })();
        if (!stored) setThemeState(res.settings.theme);
      }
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
    try {
      await authApi.logout();
    } finally {
      clearGithubProviderToken();
      setUser(null);
      setSettings(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        settings,
        theme,
        toggleTheme,
        setTheme,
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
