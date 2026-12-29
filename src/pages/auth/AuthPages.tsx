import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  Loader2,
  MailCheck,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { authApi } from '../../services/authApi';
import { useAuth } from '../../context/AuthContext';
import { LuminaGoldRule, LuminaIsometricPreview } from '../../components/lumina/LuminaVisuals';
import { PasswordInput } from '../../components/ui/PasswordInput';

function evaluatePasswordStrength(pw: string): {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  color: string;
} {
  if (!pw) return { score: 0, label: '', color: 'var(--rs-border-default)' };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  const clamped = Math.max(1, Math.min(4, score)) as 1 | 2 | 3 | 4;
  if (clamped === 1) return { score: 1, label: 'Weak', color: 'var(--rs-error)' };
  if (clamped === 2) return { score: 2, label: 'Fair', color: 'var(--rs-warning)' };
  if (clamped === 3) return { score: 3, label: 'Good', color: 'var(--rs-info)' };
  return { score: 4, label: 'Strong', color: 'var(--rs-success)' };
}

function AuthShell({
  title,
  subtitle,
  children,
  showBackButton = false,
  backFallback = '/login',
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  showBackButton?: boolean;
  backFallback?: string;
}) {
  const { backendOnline } = useAuth();
  const navigate = useNavigate();

  const handleBack = () => {
    const historyIdx = (window.history.state as { idx?: number } | null)?.idx;
    if (typeof historyIdx === 'number' && historyIdx > 0) {
      navigate(-1);
    } else {
      navigate(backFallback);
    }
  };

  return (
    <div className="rs-celestial-canvas flex min-h-screen w-full items-center justify-center p-4 sm:p-8">
      <div className="rs-reveal grid w-full max-w-5xl grid-cols-1 overflow-hidden rounded-3xl border lg:grid-cols-[1.05fr_1fr]"
        style={{
          backgroundColor: 'var(--rs-bg-panel)',
          borderColor: 'var(--rs-border-default)',
          boxShadow: 'var(--rs-shadow-elevated)',
        }}
      >
        {/* Left Editorial Brand Panel */}
        <div
          className="rs-hero-surface relative hidden flex-col justify-between p-8 lg:flex border-0 border-r"
          style={{ borderColor: 'var(--rs-border-default)' }}
        >
          <div>
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl text-sm font-bold"
                style={{ background: 'var(--rs-brand-badge-bg)', color: 'var(--rs-text-inverse)' }}
              >
                R
              </div>
              <div>
                <div className="font-display text-2xl leading-none" style={{ color: 'var(--rs-text-primary)' }}>
                  RepoSathi
                </div>
                <div className="text-[11px] tracking-wide" style={{ color: 'var(--rs-gold)' }}>
                  One prompt. Every tool.
                </div>
              </div>
            </div>

            <h2
              className="font-display mt-10 text-4xl leading-[1.08]"
              style={{ color: 'var(--rs-text-primary)' }}
            >
              Software intelligence,
              <br />
              <span className="italic" style={{ color: 'var(--rs-accent)' }}>illuminated.</span>
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
              Connect your repositories, inspect real engineering analytics, and craft
              approval-gated workflows inside an isolated workspace built for your account.
            </p>
          </div>

          <div className="flex items-end justify-between gap-4">
            <div className="space-y-2 text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4" style={{ color: 'var(--rs-success)' }} />
                <span>Salted scrypt passwords & isolated accounts</span>
              </div>
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4" style={{ color: 'var(--rs-accent)' }} />
                <span>Read-only defaults & explicit write approvals</span>
              </div>
            </div>
            <LuminaIsometricPreview />
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="flex flex-col justify-center p-6 sm:p-10">
          {showBackButton && (
            <div className="mb-4 flex items-center">
              <button
                type="button"
                onClick={handleBack}
                aria-label="Go back to previous page"
                className="rs-focus-ring group inline-flex h-8 items-center gap-1.5 rounded-xl border border-transparent px-2.5 text-xs font-medium transition-all duration-200 hover:border-[var(--rs-accent-border)] hover:bg-[var(--rs-accent-soft)] cursor-pointer"
                style={{ color: 'var(--rs-text-secondary)' }}
              >
                <ArrowLeft
                  className="h-3.5 w-3.5 transition-transform duration-200 ease-out group-hover:-translate-x-1"
                  aria-hidden="true"
                />
                <span className="transition-colors duration-200 group-hover:text-[var(--rs-accent)]">
                  Back
                </span>
              </button>
            </div>
          )}
          <div className="mb-6">
            <h1 className="font-display text-3xl leading-tight" style={{ color: 'var(--rs-text-primary)' }}>
              {title}
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
              {subtitle}
            </p>
          </div>

          {!backendOnline && (
            <div
              className="mb-4 flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs"
              style={{
                backgroundColor: 'var(--rs-st-needs_review-bg)',
                borderColor: 'var(--rs-st-needs_review-bd)',
                color: 'var(--rs-st-needs_review-fg)',
              }}
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                FastAPI backend is not reachable at <span className="font-mono-code">localhost:8000</span>.
                Start it to create real accounts, verify emails, and sync GitHub repositories.
              </span>
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const navigate = useNavigate();
  const { setSessionFromToken, githubOAuthConfigured } = useAuth();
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
      navigate(res.user.onboarding_completed ? '/overview' : '/onboarding');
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
      window.location.href = res.authorize_url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GitHub OAuth is not configured.');
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your isolated RepoSathi workspace and repository analytics."
      showBackButton
      backFallback="/signup"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
            Email address
          </label>
          <input
            id="login-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="rs-input h-10 w-full rounded-xl border px-3.5 text-sm"
          />
        </div>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="login-password" className="text-xs font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
              Password
            </label>
            <Link to="/forgot-password" className="text-[11px] font-medium hover:underline" style={{ color: 'var(--rs-accent)' }}>
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="login-password"
            value={password}
            onChange={setPassword}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />
        </div>

        {error && (
          <div role="alert" className="rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--rs-st-failed-bg)', borderColor: 'var(--rs-st-failed-bd)', color: 'var(--rs-st-failed-fg)' }}>
            {error}
          </div>
        )}

        <button type="submit" disabled={busy} className="rs-focus-ring rs-btn-primary inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border text-sm font-semibold disabled:opacity-60 cursor-pointer">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Sign In <ArrowRight className="h-4 w-4" /></>}
        </button>

        <LuminaGoldRule />

        <button
          type="button"
          onClick={handleGitHub}
          className="rs-focus-ring rs-btn-secondary inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border text-xs font-semibold cursor-pointer"
        >
          <GitBranch className="h-4 w-4" style={{ color: 'var(--rs-accent)' }} />
          {githubOAuthConfigured ? 'Continue with GitHub' : 'GitHub OAuth (needs backend env)'}
        </button>

        <p className="pt-2 text-center text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
          New to RepoSathi?{' '}
          <Link to="/signup" className="font-semibold hover:underline" style={{ color: 'var(--rs-accent)' }}>
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function SignupPage() {
  const navigate = useNavigate();
  const { setSessionFromToken } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const strength = evaluatePasswordStrength(password);
  const passwordsMismatch = Boolean(confirmPassword) && password !== confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!termsAccepted) {
      setError('Please accept the Terms of Service and Privacy Policy to continue.');
      return;
    }
    setBusy(true);
    try {
      const res = await authApi.signup({ full_name: fullName, email, password });
      await setSessionFromToken(res.access_token, res.user);
      navigate('/verify-email', {
        state: {
          emailDelivery: res.email_delivery,
          devVerifyUrl: res.dev_verify_url,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Register a private RepoSathi account with isolated projects, analytics, and workflows."
      showBackButton
      backFallback="/login"
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="signup-name" className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
            Full name
          </label>
          <input
            id="signup-name"
            type="text"
            required
            minLength={2}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your name"
            className="rs-input h-10 w-full rounded-xl border px-3.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="signup-email" className="mb-1.5 block text-xs font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
            Email address
          </label>
          <input
            id="signup-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="rs-input h-10 w-full rounded-xl border px-3.5 text-sm"
          />
        </div>
        <div>
          <PasswordInput
            id="signup-password"
            label="Password (min 8 characters)"
            value={password}
            onChange={setPassword}
            placeholder="Create a strong password"
            autoComplete="new-password"
            required
            minLength={8}
          />
          {password && (
            <div className="mt-2 space-y-1">
              <div className="flex gap-1" aria-hidden="true">
                {[1, 2, 3, 4].map((seg) => (
                  <div
                    key={seg}
                    className="h-1 flex-1 rounded-full transition-colors duration-200"
                    style={{
                      backgroundColor:
                        seg <= strength.score ? strength.color : 'var(--rs-border-default)',
                    }}
                  />
                ))}
              </div>
              <div className="flex items-center justify-between text-[10.5px]">
                <span style={{ color: 'var(--rs-text-muted)' }}>
                  Use 8+ chars, mixed case, number &amp; symbol
                </span>
                <span className="font-semibold" style={{ color: strength.color }}>
                  {strength.label}
                </span>
              </div>
            </div>
          )}
        </div>

        <PasswordInput
          id="signup-confirm-password"
          label="Confirm password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          placeholder="Re-enter your password"
          autoComplete="new-password"
          required
          minLength={8}
          error={passwordsMismatch ? 'Passwords do not match.' : undefined}
        />

        <label className="flex cursor-pointer items-start gap-2.5 pt-0.5 text-[11px] leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#7555A5] cursor-pointer"
            required
          />
          <span>
            I agree to RepoSathi&apos;s workspace terms and understand repository writes always require my explicit approval.
          </span>
        </label>

        {error && (
          <div role="alert" className="rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--rs-st-failed-bg)', borderColor: 'var(--rs-st-failed-bd)', color: 'var(--rs-st-failed-fg)' }}>
            {error}
          </div>
        )}

        <button type="submit" disabled={busy || passwordsMismatch} className="rs-focus-ring rs-btn-primary inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border text-sm font-semibold disabled:opacity-60 cursor-pointer">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Create Account <ArrowRight className="h-4 w-4" /></>}
        </button>

        <p className="pt-1 text-center text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold hover:underline" style={{ color: 'var(--rs-accent)' }}>
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [devResetUrl, setDevResetUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await authApi.forgotPassword(email);
      setMessage(res.message);
      setDevResetUrl(res.dev_reset_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setBusy(true);
    try {
      await authApi.resetPassword(token, newPassword);
      setMessage('Password updated and previous sessions revoked. Redirecting to sign in...');
      window.setTimeout(() => navigate('/login'), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title={token ? 'Set a new password' : 'Recover password'}
      subtitle={
        token
          ? 'Choose a new password (8+ characters). All old sessions will be revoked.'
          : 'Enter your account email to prepare a single-use password reset link.'
      }
      showBackButton
      backFallback="/login"
    >
      {token ? (
        <form onSubmit={handleReset} className="space-y-4">
          <PasswordInput
            id="reset-new-password"
            label="New password (min 8 characters)"
            value={newPassword}
            onChange={setNewPassword}
            placeholder="New password (min 8 chars)"
            autoComplete="new-password"
            required
            minLength={8}
          />
          {error && <div role="alert" className="rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--rs-st-failed-bg)', borderColor: 'var(--rs-st-failed-bd)', color: 'var(--rs-st-failed-fg)' }}>{error}</div>}
          {message && <div className="rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--rs-st-verified-bg)', borderColor: 'var(--rs-st-verified-bd)', color: 'var(--rs-success)' }}>{message}</div>}
          <button type="submit" disabled={busy} className="rs-focus-ring rs-btn-primary h-10 w-full rounded-xl border text-sm font-semibold cursor-pointer">
            {busy ? 'Updating...' : 'Reset Password'}
          </button>
        </form>
      ) : (
        <form onSubmit={handleRequest} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="rs-input h-10 w-full rounded-xl border px-3.5 text-sm"
          />
          {error && <div role="alert" className="rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--rs-st-failed-bg)', borderColor: 'var(--rs-st-failed-bd)', color: 'var(--rs-st-failed-fg)' }}>{error}</div>}
          {message && (
            <div className="space-y-2 rounded-xl border px-3 py-2.5 text-xs" style={{ backgroundColor: 'var(--rs-st-verified-bg)', borderColor: 'var(--rs-st-verified-bd)', color: 'var(--rs-success)' }}>
              <p>{message}</p>
              {devResetUrl && (
                <a href={devResetUrl} className="block underline font-mono-code break-all text-[10px]">
                  Dev outbox reset link: {devResetUrl}
                </a>
              )}
            </div>
          )}
          <button type="submit" disabled={busy} className="rs-focus-ring rs-btn-primary h-10 w-full rounded-xl border text-sm font-semibold cursor-pointer">
            {busy ? 'Sending...' : 'Send Reset Link'}
          </button>
          <p className="text-center text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
            <Link to="/login" className="font-semibold hover:underline" style={{ color: 'var(--rs-accent)' }}>Back to sign in</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const navigate = useNavigate();
  const { user, refreshSession } = useAuth();
  const [status, setStatus] = useState<'idle' | 'verifying' | 'done' | 'error'>(token ? 'verifying' : 'idle');
  const [message, setMessage] = useState('');
  const [devUrl, setDevUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    authApi
      .verifyEmail(token)
      .then(async () => {
        if (!active) return;
        setStatus('done');
        setMessage('Your email has been verified.');
        await refreshSession();
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(err instanceof Error ? err.message : 'Verification failed.');
      });
    return () => {
      active = false;
    };
  }, [token, refreshSession]);

  const handleResend = async () => {
    try {
      const res = await authApi.resendVerification();
      setMessage('A fresh verification email was prepared.');
      if (res.dev_verify_url) setDevUrl(res.dev_verify_url);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Sign in first to resend verification.');
    }
  };

  return (
    <AuthShell
      title="Verify your email"
      subtitle="Confirm ownership of your email address to complete account setup."
    >
      <div className="space-y-4">
        <div
          className="flex items-start gap-3 rounded-2xl border p-4 text-xs leading-relaxed"
          style={{
            backgroundColor: status === 'done' ? 'var(--rs-st-verified-bg)' : status === 'error' ? 'var(--rs-st-failed-bg)' : 'var(--rs-bg-raised)',
            borderColor: status === 'done' ? 'var(--rs-st-verified-bd)' : status === 'error' ? 'var(--rs-st-failed-bd)' : 'var(--rs-border-default)',
            color: status === 'done' ? 'var(--rs-success)' : status === 'error' ? 'var(--rs-st-failed-fg)' : 'var(--rs-text-secondary)',
          }}
        >
          {status === 'done' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          ) : (
            <MailCheck className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--rs-accent)' }} />
          )}
          <div>
            {status === 'verifying' && 'Checking your verification token...'}
            {status === 'done' && message}
            {status === 'error' && message}
            {status === 'idle' && (
              <>
                {user?.email_verified
                  ? 'Your email is already verified.'
                  : 'Check your inbox (or dev outbox when SMTP is unset) for the verification link.'}
              </>
            )}
          </div>
        </div>

        {devUrl && (
          <a href={devUrl} className="block rounded-xl border px-3 py-2 font-mono-code text-[10px] break-all underline" style={{ borderColor: 'var(--rs-gold-border)', color: 'var(--rs-gold)' }}>
            Dev outbox link: {devUrl}
          </a>
        )}

        <div className="flex flex-wrap gap-2">
          {!user?.email_verified && status !== 'done' && (
            <button type="button" onClick={handleResend} className="rs-focus-ring rs-btn-secondary h-9 flex-1 rounded-xl border px-3 text-xs font-semibold cursor-pointer">
              Resend Verification
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate(user ? '/onboarding' : '/login')}
            className="rs-focus-ring rs-btn-primary h-9 flex-1 rounded-xl border px-3 text-xs font-semibold cursor-pointer"
          >
            {user ? 'Continue to Onboarding' : 'Go to Sign In'}
          </button>
        </div>
      </div>
    </AuthShell>
  );
}

export function AuthCallbackPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setSessionFromToken } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const code = searchParams.get('code');
    if (!code) {
      setError('Missing OAuth authorization code.');
      return;
    }
    authApi
      .githubCallback(code)
      .then(async (res) => {
        await setSessionFromToken(res.access_token);
        navigate('/onboarding');
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'GitHub OAuth callback failed.');
      });
  }, [searchParams, setSessionFromToken, navigate]);

  return (
    <AuthShell title="GitHub Authorization" subtitle="Completing secure OAuth token exchange with the backend.">
      {error ? (
        <div className="space-y-3">
          <div className="rounded-xl border p-3 text-xs" style={{ backgroundColor: 'var(--rs-st-failed-bg)', borderColor: 'var(--rs-st-failed-bd)', color: 'var(--rs-st-failed-fg)' }}>
            {error}
          </div>
          <Link to="/login" className="rs-btn-secondary inline-flex h-9 items-center rounded-xl border px-4 text-xs font-semibold">
            Back to Sign In
          </Link>
        </div>
      ) : (
        <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--rs-text-secondary)' }}>
          <Loader2 className="h-4 w-4 animate-spin" style={{ color: 'var(--rs-accent)' }} />
          Exchanging code with GitHub...
        </div>
      )}
    </AuthShell>
  );
}

export function OnboardingPage() {
  const navigate = useNavigate();
  const { user, refreshSession } = useAuth();
  const [repoTarget, setRepoTarget] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!repoTarget.trim()) return;
    setError(null);
    setBusy(true);
    try {
      const res = await authApi.importPublicRepo(repoTarget.trim());
      setStatus(`Imported ${res.imported} real repository record(s) from GitHub.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleFinish = async () => {
    setBusy(true);
    try {
      await authApi.completeOnboarding();
      await refreshSession();
      navigate('/overview');
    } catch {
      navigate('/overview');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Set up your workspace"
      subtitle={`Signed in as ${user?.email ?? 'account'}. Connect a real GitHub repository now or skip to explore.`}
    >
      <div className="space-y-4">
        <form onSubmit={handleImport} className="space-y-3">
          <label htmlFor="onboard-repo" className="block text-xs font-medium" style={{ color: 'var(--rs-text-secondary)' }}>
            Import public GitHub repository or username (real REST API)
          </label>
          <div className="flex gap-2">
            <input
              id="onboard-repo"
              type="text"
              value={repoTarget}
              onChange={(e) => setRepoTarget(e.target.value)}
              placeholder="e.g. tiangolo/fastapi"
              className="rs-input h-10 flex-1 rounded-xl border px-3 text-sm"
            />
            <button type="submit" disabled={busy || !repoTarget.trim()} className="rs-btn-accent-soft h-10 rounded-xl border px-4 text-xs font-semibold disabled:opacity-50 cursor-pointer">
              Import
            </button>
          </div>
          {status && <div className="rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--rs-st-verified-bg)', borderColor: 'var(--rs-st-verified-bd)', color: 'var(--rs-success)' }}>{status}</div>}
          {error && <div className="rounded-xl border px-3 py-2 text-xs" style={{ backgroundColor: 'var(--rs-st-failed-bg)', borderColor: 'var(--rs-st-failed-bd)', color: 'var(--rs-st-failed-fg)' }}>{error}</div>}
        </form>

        <LuminaGoldRule />

        <button type="button" onClick={handleFinish} disabled={busy} className="rs-focus-ring rs-btn-primary inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border text-sm font-semibold cursor-pointer">
          Enter Workspace <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </AuthShell>
  );
}
