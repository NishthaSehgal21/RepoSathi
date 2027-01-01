import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Code2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { authApi, setGithubProviderToken } from '../services/authApi';
import { useAuth } from '../context/AuthContext';
import { GitHubMark, GoogleMark } from '../components/ui/BrandIcons';
import { OrbitalTypeStage } from '../components/landing/LandingVisuals';

function AuthPasswordField({
  id,
  label,
  value,
  onChange,
  placeholder = 'Enter password',
  autoComplete = 'current-password',
  minLength,
  required = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  autoComplete?: string;
  minLength?: number;
  required?: boolean;
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block font-mono-code text-[10.5px] font-medium tracking-[0.1em] text-[#a3a3a3] uppercase"
      >
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-10 w-full rounded-md border border-[#2a2a2a] bg-[#141414] pr-10 pl-3 text-[13.5px] text-[#fafafa] placeholder:text-[#666666] transition-colors focus:border-[#f1eee7]/70 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-[#737373] transition-colors hover:text-[#fafafa] cursor-pointer"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}

function AuthFrame({
  eyebrow,
  title,
  subtitle,
  children,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-[100svh] w-full grid-cols-1 bg-[#0a0a0a] text-[#f1eee7] lg:grid-cols-12">
      {/* Left cinematic orbital stage (desktop) */}
      <aside className="relative hidden overflow-hidden border-r border-[#1f1f1f] bg-[#141414] lg:col-span-6 lg:block">
        <OrbitalTypeStage />

        {/* Subtle editorial gradient overlay so caption stays razor crisp */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,10,10,0.6) 0%, rgba(10,10,10,0.08) 38%, rgba(10,10,10,0.82) 100%)',
          }}
        />

        {/* Top-left back link */}
        <Link
          to="/"
          className="absolute top-6 left-7 z-30 inline-flex items-center gap-2 font-mono-code text-[11px] tracking-[0.12em] text-[#f1eee7]/75 uppercase transition-colors hover:text-[#f1eee7]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to overview
        </Link>

        {/* Bottom in-scene editorial statement */}
        <div className="pointer-events-none absolute right-8 bottom-12 left-8 z-30 max-w-[460px]">
          <div className="font-mono-code text-[10.5px] tracking-[0.14em] text-[#f1eee7]/60 uppercase">
            Multi-AI Workspace · Local &amp; Cloud
          </div>
          <h2 className="text-headline-20 mt-3 text-[34px] text-[#f1eee7] xl:text-[40px]">
            Your repo. Every AI. One workspace.
          </h2>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-code text-[10.5px] tracking-[0.08em] text-[#a3a3a3] uppercase">
            <span>@Repo context</span>
            <span>·</span>
            <span>Dual AI parallel</span>
            <span>·</span>
            <span>Browser-local keys</span>
          </div>
        </div>
      </aside>

      {/* Right obsidian auth column */}
      <main className="relative flex flex-col justify-between overflow-hidden px-5 py-8 sm:px-10 lg:col-span-6 lg:px-14">
        {/* Subtle low-key spotlight behind form */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, rgba(241,238,231,0.06) 0%, rgba(10,10,10,0) 58%)',
          }}
        />

        {/* Mobile top nav */}
        <div className="relative z-10 flex items-center justify-between lg:justify-end">
          <Link to="/" className="inline-flex items-center gap-2 lg:hidden">
            <span className="flex h-7 w-7 items-center justify-center rounded-sm bg-[#f1eee7] text-[#141414]">
              <Code2 className="h-4 w-4" strokeWidth={2.4} />
            </span>
            <span className="font-mono-code text-[11px] font-semibold tracking-[0.12em] uppercase">
              RepoSathi
            </span>
          </Link>
          <Link
            to="/"
            className="hidden items-center gap-1.5 font-mono-code text-[10.5px] tracking-[0.12em] text-[#737373] uppercase transition-colors hover:text-[#f1eee7] lg:inline-flex"
          >
            <Code2 className="h-3.5 w-3.5" strokeWidth={2.2} />
            RepoSathi
          </Link>
          <Link
            to="/"
            className="font-mono-code text-[10.5px] tracking-[0.1em] text-[#a3a3a3] uppercase hover:text-[#f1eee7] lg:hidden"
          >
            ← Overview
          </Link>
        </div>

        {/* Centered form container */}
        <div className="relative z-10 mx-auto my-auto w-full max-w-[400px] py-10">
          <div className="font-mono-code text-[10.5px] font-medium tracking-[0.14em] text-[#a3a3a3] uppercase">
            {eyebrow}
          </div>
          <h1 className="text-headline-20 mt-2.5 text-[34px] text-[#f1eee7] sm:text-[38px]">
            {title}
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed text-[#a3a3a3]">{subtitle}</p>

          <div className="mt-7 rounded-xl border border-[#242424] bg-[#0f0f0f]/95 p-6 shadow-[0_24px_60px_rgba(0,0,0,0.5)] backdrop-blur-sm">
            {children}
          </div>
        </div>

        {/* Bottom quiet note */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 font-mono-code text-[10px] tracking-[0.1em] text-[#666666] uppercase">
          <span>Keys stay in your browser</span>
          <span>Local Ollama · Cloud APIs</span>
        </div>
      </main>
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

  const handleGoogle = async () => {
    setError(null);
    try {
      window.sessionStorage.setItem('reposathi_after_oauth', '/');
      const res = await authApi.googleStart();
      if (res.authorize_url) window.location.href = res.authorize_url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enable Google provider in Supabase Auth.');
    }
  };

  const handleGitHub = async () => {
    setError(null);
    try {
      window.sessionStorage.setItem('reposathi_after_oauth', '/');
      const res = await authApi.githubStart();
      if (res.authorize_url) window.location.href = res.authorize_url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enable GitHub provider in Supabase Auth.');
    }
  };

  return (
    <AuthFrame
      eyebrow="$ Authenticate"
      title="Welcome back."
      subtitle="Sign in to open your chats, repositories, and AI models."
    >
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={() => void handleGoogle()}
          className="inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-[#2f2f2f] bg-[#181818] text-[13px] font-medium text-[#fafafa] transition-colors hover:border-[#4a4a4a] hover:bg-[#222222] cursor-pointer"
        >
          <GoogleMark className="h-4 w-4" /> Continue with Google
        </button>
        <button
          type="button"
          onClick={() => void handleGitHub()}
          className="inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-[#2f2f2f] bg-[#181818] text-[13px] font-medium text-[#fafafa] transition-colors hover:border-[#4a4a4a] hover:bg-[#222222] cursor-pointer"
        >
          <GitHubMark className="h-4 w-4" /> Continue with GitHub
        </button>
      </div>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-[#242424]" />
        <span className="font-mono-code text-[10px] tracking-[0.14em] text-[#666666] uppercase">
          or email
        </span>
        <span className="h-px flex-1 bg-[#242424]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="mb-1.5 block font-mono-code text-[10.5px] font-medium tracking-[0.1em] text-[#a3a3a3] uppercase"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-10 w-full rounded-md border border-[#2a2a2a] bg-[#141414] px-3 text-[13.5px] text-[#fafafa] placeholder:text-[#666666] transition-colors focus:border-[#f1eee7]/70 focus:outline-none"
          />
        </div>

        <AuthPasswordField
          id="login-password"
          label="Password"
          value={password}
          onChange={setPassword}
          required
        />

        {error && (
          <div
            role="alert"
            className="rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300"
          >
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#f1eee7] font-mono-code text-[11.5px] font-semibold tracking-[0.1em] text-[#0a0a0a] uppercase transition-colors hover:bg-white disabled:opacity-60 cursor-pointer"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              Sign in <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </form>

      <p className="mt-5 text-center text-[12.5px] text-[#737373]">
        New here?{' '}
        <Link to="/signup" className="font-semibold text-[#f1eee7] underline decoration-[#525252] underline-offset-4 hover:decoration-[#f1eee7]">
          Create account
        </Link>
      </p>
    </AuthFrame>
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

  const handleGoogle = async () => {
    setError(null);
    try {
      window.sessionStorage.setItem('reposathi_after_oauth', '/');
      const res = await authApi.googleStart();
      if (res.authorize_url) window.location.href = res.authorize_url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Enable Google provider in Supabase Auth.');
    }
  };

  return (
    <AuthFrame
      eyebrow="$ New workspace"
      title="Build with context."
      subtitle="Create your private RepoSathi workspace in seconds."
    >
      <button
        type="button"
        onClick={() => void handleGoogle()}
        className="inline-flex h-10 w-full items-center justify-center gap-2.5 rounded-md border border-[#2f2f2f] bg-[#181818] text-[13px] font-medium text-[#fafafa] transition-colors hover:border-[#4a4a4a] hover:bg-[#222222] cursor-pointer"
      >
        <GoogleMark className="h-4 w-4" /> Continue with Google
      </button>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-[#242424]" />
        <span className="font-mono-code text-[10px] tracking-[0.14em] text-[#666666] uppercase">
          or email
        </span>
        <span className="h-px flex-1 bg-[#242424]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="su-name"
            className="mb-1.5 block font-mono-code text-[10.5px] font-medium tracking-[0.1em] text-[#a3a3a3] uppercase"
          >
            Full name
          </label>
          <input
            id="su-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your name"
            className="h-10 w-full rounded-md border border-[#2a2a2a] bg-[#141414] px-3 text-[13.5px] text-[#fafafa] placeholder:text-[#666666] transition-colors focus:border-[#f1eee7]/70 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="su-email"
            className="mb-1.5 block font-mono-code text-[10.5px] font-medium tracking-[0.1em] text-[#a3a3a3] uppercase"
          >
            Email
          </label>
          <input
            id="su-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="h-10 w-full rounded-md border border-[#2a2a2a] bg-[#141414] px-3 text-[13.5px] text-[#fafafa] placeholder:text-[#666666] transition-colors focus:border-[#f1eee7]/70 focus:outline-none"
          />
        </div>

        <AuthPasswordField
          id="su-password"
          label="Password (min 8 chars)"
          value={password}
          onChange={setPassword}
          minLength={8}
          autoComplete="new-password"
          required
        />

        {error && (
          <div
            role="alert"
            className="rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300"
          >
            {error}
          </div>
        )}
        {notice && (
          <div className="rounded-md border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
            {notice}
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[#f1eee7] font-mono-code text-[11.5px] font-semibold tracking-[0.1em] text-[#0a0a0a] uppercase transition-colors hover:bg-white disabled:opacity-60 cursor-pointer"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              Create account <ArrowRight className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </form>

      <p className="mt-5 text-center text-[12.5px] text-[#737373]">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-[#f1eee7] underline decoration-[#525252] underline-offset-4 hover:decoration-[#f1eee7]">
          Sign in
        </Link>
      </p>
    </AuthFrame>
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
          const oauthProvider = window.sessionStorage.getItem('reposathi_oauth_provider');
          const isGithubFlow =
            oauthProvider === 'github' ||
            (!oauthProvider && existing.data.session.user?.app_metadata?.provider === 'github');
          window.sessionStorage.removeItem('reposathi_oauth_provider');
          if (isGithubFlow && existing.data.session.provider_token) {
            setGithubProviderToken(existing.data.session.provider_token);
          }
          await authApi.syncGithubConnection();
          await refreshSession();
          const fallbackRoute = isGithubFlow ? '/integrations' : '/';
          const next = window.sessionStorage.getItem('reposathi_after_oauth') || fallbackRoute;
          window.sessionStorage.removeItem('reposathi_after_oauth');
          navigate(next);
          return;
        }
        const code = searchParams.get('code');
        if (!code) {
          setError('Missing OAuth code.');
          return;
        }
        const oauthProvider = window.sessionStorage.getItem('reposathi_oauth_provider');
        const res = await authApi.githubCallback(code, 'supabase_pkce');
        await setSessionFromToken(res.access_token);
        const fallbackRoute = oauthProvider === 'github' ? '/integrations' : '/';
        const next = window.sessionStorage.getItem('reposathi_after_oauth') || fallbackRoute;
        window.sessionStorage.removeItem('reposathi_after_oauth');
        navigate(next);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'OAuth callback failed.');
      }
    };
    void run();
  }, [searchParams, refreshSession, setSessionFromToken, navigate]);

  return (
    <AuthFrame
      eyebrow="$ Authorizing"
      title="Completing sign-in."
      subtitle="Exchanging your authorization code securely."
    >
      {error ? (
        <div className="space-y-3">
          <div className="rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
          <Link
            to="/login"
            className="inline-flex h-9 items-center rounded-md border border-[#2f2f2f] bg-[#181818] px-3.5 text-xs font-medium text-[#fafafa] hover:bg-[#222222]"
          >
            Back to sign in
          </Link>
        </div>
      ) : (
        <div className="flex items-center justify-center gap-2 py-4 font-mono-code text-xs text-[#a3a3a3]">
          <Loader2 className="h-4 w-4 animate-spin text-[#f1eee7]" /> Authenticating...
        </div>
      )}
    </AuthFrame>
  );
}
