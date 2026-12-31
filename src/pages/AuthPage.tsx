import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Code2, Loader2 } from 'lucide-react';
import { authApi, setGithubProviderToken } from '../services/authApi';
import { useAuth } from '../context/AuthContext';
import { PasswordInput } from '../components/ui/PasswordInput';
import { GitHubMark } from '../components/ui/BrandIcons';

function AuthCard({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="rs-dot-grid flex min-h-screen w-full items-center justify-center p-4">
      <div className="w-full max-w-[380px] space-y-5">
        <div className="flex flex-col items-center text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <Code2 className="h-6 w-6" strokeWidth={2.2} style={{ color: 'var(--rs-blue)' }} />
            <span className="text-lg font-bold tracking-[-0.02em] text-slate-900">RepoSathi</span>
          </Link>
          <h1 className="mt-4 text-xl font-bold tracking-[-0.02em] text-slate-900">{title}</h1>
          <p className="mt-1 text-xs text-slate-500">{subtitle}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const { setSessionFromToken } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await authApi.login({ email, password });
      await setSessionFromToken(res.access_token, res.user);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  };

  const handleGitHub = async () => {
    setError(null);
    try {
      const res = await authApi.githubStart();
      if (res.authorize_url) window.location.href = res.authorize_url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enable GitHub provider in Supabase Auth.');
    }
  };

  return (
    <AuthCard title="Sign in" subtitle="Connect to your Supabase-backed RepoSathi workspace.">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="login-email" className="mb-1 block text-xs font-medium text-slate-700">Email</label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-9 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#2557e5] focus:outline-none"
          />
        </div>
        <PasswordInput id="login-password" label="Password" value={password} onChange={setPassword} required />
        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
        <button type="submit" disabled={busy} className="inline-flex h-9 w-full items-center justify-center rounded-lg text-sm font-semibold text-white disabled:opacity-60 cursor-pointer" style={{ backgroundColor: 'var(--rs-blue)' }}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Sign in'}
        </button>
        <button type="button" onClick={() => void handleGitHub()} className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer">
          <GitHubMark className="h-4 w-4" /> Continue with GitHub
        </button>
      </form>
      <p className="text-center text-xs text-slate-500">
        New here? <Link to="/signup" className="font-semibold hover:underline" style={{ color: 'var(--rs-blue)' }}>Create account</Link>
      </p>
    </AuthCard>
  );
}

export function SignupPage() {
  const navigate = useNavigate();
  const { setSessionFromToken } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await authApi.signup({ full_name: fullName, email, password });
      if (res.access_token) {
        await setSessionFromToken(res.access_token, res.user);
        navigate('/');
      } else {
        setNotice('Account created. Check your email to confirm before signing in.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthCard title="Create account" subtitle="Isolated Postgres workspace secured with Row Level Security.">
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="su-name" className="mb-1 block text-xs font-medium text-slate-700">Full name</label>
          <input id="su-name" type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Your name" className="h-9 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#2557e5] focus:outline-none" />
        </div>
        <div>
          <label htmlFor="su-email" className="mb-1 block text-xs font-medium text-slate-700">Email</label>
          <input id="su-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="h-9 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-[#2557e5] focus:outline-none" />
        </div>
        <PasswordInput id="su-password" label="Password (min 8 chars)" value={password} onChange={setPassword} minLength={8} autoComplete="new-password" required />
        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>}
        {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{notice}</div>}
        <button type="submit" disabled={busy} className="inline-flex h-9 w-full items-center justify-center rounded-lg text-sm font-semibold text-white disabled:opacity-60 cursor-pointer" style={{ backgroundColor: 'var(--rs-blue)' }}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create account'}
        </button>
      </form>
      <p className="text-center text-xs text-slate-500">
        Already have an account? <Link to="/login" className="font-semibold hover:underline" style={{ color: 'var(--rs-blue)' }}>Sign in</Link>
      </p>
    </AuthCard>
  );
}

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setSessionFromToken, refreshSession } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const handledRef = useRef(false);

  useEffect(() => {
    if (handledRef.current) return;
    handledRef.current = true;
    const run = async () => {
      try {
        const { supabase } = await import('../services/supabaseClient');
        const existing = await supabase.auth.getSession();
        if (existing.data.session) {
          if (existing.data.session.provider_token) {
            setGithubProviderToken(existing.data.session.provider_token);
          }
          await authApi.syncGithubConnection();
          await refreshSession();
          const next = window.sessionStorage.getItem('reposathi_after_oauth') || '/integrations';
          window.sessionStorage.removeItem('reposathi_after_oauth');
          navigate(next);
          return;
        }
        const code = searchParams.get('code');
        if (!code) {
          setError('Missing OAuth code.');
          return;
        }
        const res = await authApi.githubCallback(code, 'supabase_pkce');
        await setSessionFromToken(res.access_token);
        const next = window.sessionStorage.getItem('reposathi_after_oauth') || '/integrations';
        window.sessionStorage.removeItem('reposathi_after_oauth');
        navigate(next);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'OAuth callback failed.');
      }
    };
    void run();
  }, [searchParams, refreshSession, setSessionFromToken, navigate]);

  return (
    <AuthCard title="Completing sign-in" subtitle="Exchanging authorization code with Supabase Auth.">
      {error ? (
        <div className="space-y-3">
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{error}</div>
          <Link to="/login" className="inline-flex h-8 items-center rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700">Back to sign in</Link>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-2 py-2 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Authenticating...
        </div>
      )}
    </AuthCard>
  );
}
