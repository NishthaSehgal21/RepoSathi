// Supabase-native data & auth client for RepoSathi.
// Replaces the legacy FastAPI + SQLite backend completely.
// Uses only the browser-safe publishable key; all rows are isolated by Postgres RLS.

import {
  isSupabaseConfigured,
  supabase,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_URL,
} from './supabaseClient';
import type { WorkflowPlan, WorkflowStep } from '../types/domain';

export class ApiError extends Error {
  public readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

export interface BackendUser {
  id: string;
  email: string;
  full_name: string;
  email_verified: boolean;
  onboarding_completed: boolean;
  github_connected: boolean;
  github_username: string | null;
  avatar_url?: string | null;
  workspace?: { id: string; name: string; slug?: string } | null;
}

export interface BackendSettings {
  theme: 'light' | 'dark';
  ai_response_detail?: string;
  ai_response_style?: string;
  explain_code_depth?: string;
  context_scope?: string;
  preferred_ai_mode?: string;
}

export interface BackendProject {
  id: string;
  name: string;
  full_name: string;
  owner: string;
  default_branch: string;
  language: string | null;
  visibility: string;
  description: string | null;
  html_url: string | null;
  stars_count: number;
  open_issues_count: number;
  source: string;
  last_synced_at: number | null;
}

export interface AnalyticsResponse {
  data_status: 'live' | 'no_github_data' | 'sync_required';
  github_connected: boolean;
  github_username: string | null;
  window_days: number;
  selected_project_id: string | null;
  repositories_count: number;
  summary: {
    commits: number;
    open_prs: number;
    merged_prs: number;
    closed_prs: number;
    open_issues: number;
    closed_issues: number;
    stars: number;
    forks: number;
  } | null;
  daily_series: Array<{ date: string; commits: number; prs: number; issues: number }>;
  heatmap: Array<{ date: string; count: number }>;
  languages: Array<{ language: string; bytes: number; share: number }>;
  repository_health: Array<{
    project_id: string;
    full_name: string;
    score: number;
    has_description: boolean;
    has_license: boolean;
    recent_activity: boolean;
    pushed_at: string | null;
  }>;
  workflow_health: Record<string, number>;
  ai_usage: null;
  last_synced_at: number | null;
}

export interface RepoIntelligenceResponse {
  full_name: string;
  branch: string;
  nodes: Array<{ path: string; type: 'dir' | 'file'; size: number }>;
  analyzed_files: string[];
  imports_by_file: Record<string, string[]>;
  edges: Array<{ source: string; target: string; specifier: string }>;
}

export interface BackendProjectSnapshot {
  window_days: number;
  fetched_at: number | null;
  full_name: string;
  default_branch: string;
  description: string;
  primary_language: string | null;
  stars_count: number;
  forks_count: number;
  open_issues_count: number;
  closed_issues_count: number;
  open_prs_count: number;
  merged_prs_count: number;
  closed_prs_count: number;
  commits_count: number;
  latest_commit_sha: string | null;
  recent_commits: Array<{
    sha: string;
    message: string;
    author: string;
    date: string | null;
    url: string | null;
  }>;
  languages: Record<string, number>;
  daily_series: Array<{ date: string; commits: number; prs: number; issues: number }>;
  health: {
    score: number;
    has_description: boolean;
    has_license: boolean;
    recent_activity: boolean;
    pushed_at: string | null;
  };
}

const GH_TOKEN_SESSION_KEY = 'reposathi_gh_provider_token';

export function getGithubProviderToken(): string | null {
  try {
    return window.sessionStorage.getItem(GH_TOKEN_SESSION_KEY);
  } catch {
    return null;
  }
}

export function setGithubProviderToken(token: string | null | undefined): void {
  try {
    if (token) window.sessionStorage.setItem(GH_TOKEN_SESSION_KEY, token);
  } catch {
    // Ignore storage errors
  }
}

export function clearGithubProviderToken(): void {
  try {
    window.sessionStorage.removeItem(GH_TOKEN_SESSION_KEY);
  } catch {
    // Ignore storage errors
  }
}

function assertConfigured(): void {
  if (!isSupabaseConfigured) {
    throw new ApiError(
      503,
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env.local.'
    );
  }
}

async function requireUserId(): Promise<string> {
  assertConfigured();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new ApiError(401, 'Authentication required.');
  }
  return data.user.id;
}

function toEpochSeconds(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? null : Math.floor(ms / 1000);
}

async function buildBackendUser(): Promise<{
  user: BackendUser;
  settings: BackendSettings;
} | null> {
  if (!isSupabaseConfigured) return null;
  const { data: authData } = await supabase.auth.getUser();
  const au = authData.user;
  if (!au) return null;

  const [profRes, wsRes, ghRes, setRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', au.id).maybeSingle(),
    supabase
      .from('workspaces')
      .select('id, name, slug')
      .eq('owner_user_id', au.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
    supabase
      .from('github_connections')
      .select('github_username, scopes')
      .eq('user_id', au.id)
      .maybeSingle(),
    supabase.from('user_settings').select('*').eq('user_id', au.id).maybeSingle(),
  ]);

  const prof = profRes.data;
  const user: BackendUser = {
    id: au.id,
    email: prof?.email || au.email || '',
    full_name:
      prof?.full_name ||
      (au.user_metadata?.full_name as string | undefined) ||
      (au.email?.split('@')[0] ?? 'Developer'),
    email_verified: Boolean(au.email_confirmed_at),
    onboarding_completed: Boolean(prof?.onboarding_completed),
    github_connected: Boolean(ghRes.data?.github_username),
    github_username: ghRes.data?.github_username ?? prof?.github_username ?? null,
    avatar_url: prof?.avatar_url ?? (au.user_metadata?.avatar_url as string | null) ?? null,
    workspace: wsRes.data ?? null,
  };

  const settings: BackendSettings = setRes.data
    ? {
        theme: setRes.data.theme === 'dark' ? 'dark' : 'light',
        ai_response_detail: setRes.data.ai_response_detail,
        ai_response_style: setRes.data.ai_response_style,
        explain_code_depth: setRes.data.explain_code_depth,
        context_scope: setRes.data.context_scope,
        preferred_ai_mode: setRes.data.preferred_ai_mode,
      }
    : { theme: 'light' };

  return { user, settings };
}

async function invokeFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
  assertConfigured();
  const { data, error } = await supabase.functions.invoke<T>(name, { body });
  if (error) {
    let msg = error.message;
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) {
        const json = (await ctx.json()) as { error?: string };
        if (json?.error) msg = json.error;
      }
    } catch {
      // Keep original message
    }
    throw new ApiError(502, msg);
  }
  return data as T;
}

export const authApi = {
  health: async () => {
    if (!isSupabaseConfigured) {
      return { status: 'offline', github_oauth_configured: false, smtp_configured: false };
    }
    const { error } = await supabase.auth.getSession();
    return {
      status: error ? 'offline' : 'ok',
      github_oauth_configured: true, // Enable GitHub provider in Supabase Dashboard > Auth > Providers
      smtp_configured: true,
    };
  },

  signup: async (payload: { full_name: string; email: string; password: string }) => {
    assertConfigured();
    const { data, error } = await supabase.auth.signUp({
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      options: {
        data: { full_name: payload.full_name.trim() },
        emailRedirectTo: `${window.location.origin}/verify-email`,
      },
    });
    if (error) throw new ApiError(400, error.message);
    const hydrated = data.session ? await buildBackendUser() : null;
    return {
      access_token: data.session?.access_token ?? '',
      user: hydrated?.user ?? {
        id: data.user?.id ?? '',
        email: payload.email.trim().toLowerCase(),
        full_name: payload.full_name.trim(),
        email_verified: Boolean(data.user?.email_confirmed_at),
        onboarding_completed: false,
        github_connected: false,
        github_username: null,
        workspace: null,
      },
      email_delivery: data.session ? 'verified_or_auto_confirm' : 'supabase_auth_email',
      dev_verify_url: null as string | null,
    };
  },

  login: async (payload: { email: string; password: string }) => {
    assertConfigured();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
    });
    if (error || !data.session) {
      throw new ApiError(401, error?.message ?? 'Invalid email or password.');
    }
    const hydrated = await buildBackendUser();
    if (!hydrated) throw new ApiError(401, 'Failed to load profile.');
    return { access_token: data.session.access_token, user: hydrated.user };
  },

  logout: async () => {
    clearGithubProviderToken();
    if (isSupabaseConfigured) {
      await supabase.auth.signOut();
    }
    return { status: 'signed_out' };
  },

  me: async () => {
    const hydrated = await buildBackendUser();
    if (!hydrated) throw new ApiError(401, 'Authentication required.');
    return {
      user: hydrated.user,
      settings: hydrated.settings,
      capabilities: {
        github_oauth_configured: true,
        smtp_configured: true,
      },
    };
  },

  verifyEmail: async (_token: string) => {
    // Supabase automatically verifies via redirect URL token hash / PKCE.
    const { data } = await supabase.auth.getUser();
    return { verified: Boolean(data.user?.email_confirmed_at) };
  },

  resendVerification: async () => {
    assertConfigured();
    const { data } = await supabase.auth.getUser();
    const email = data.user?.email;
    if (!email) throw new ApiError(401, 'Sign in first to resend verification.');
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/verify-email` },
    });
    if (error) throw new ApiError(400, error.message);
    return { sent: true, dev_verify_url: null as string | null };
  },

  forgotPassword: async (email: string) => {
    assertConfigured();
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/forgot-password?mode=reset`,
    });
    if (error) throw new ApiError(400, error.message);
    return {
      message: 'If an account exists for that email, a password reset link was sent.',
      smtp_configured: true,
      dev_reset_url: null as string | null,
    };
  },

  resetPassword: async (_token: string, new_password: string) => {
    assertConfigured();
    const { error } = await supabase.auth.updateUser({ password: new_password });
    if (error) throw new ApiError(400, error.message);
    return { reset: true };
  },

  changePassword: async (_current_password: string, new_password: string) => {
    assertConfigured();
    const { data, error } = await supabase.auth.updateUser({ password: new_password });
    if (error) throw new ApiError(400, error.message);
    const { data: sessionData } = await supabase.auth.getSession();
    if (data.user) {
      await supabase.from('activity_events').insert({
        user_id: data.user.id,
        event_type: 'auth',
        application: 'Workspace',
        title: 'Password updated',
        detail: 'Account password changed via Supabase Auth.',
        status: 'verified',
      });
    }
    return { changed: true, access_token: sessionData.session?.access_token ?? '' };
  },

  googleStart: async () => {
    assertConfigured();
    try {
      const settingsRes = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      });
      if (settingsRes.ok) {
        const settingsJson = (await settingsRes.json()) as {
          external?: { google?: boolean };
        };
        if (settingsJson?.external?.google === false) {
          throw new ApiError(
            400,
            'Google provider is not enabled in Supabase yet. Go to Supabase Dashboard → Authentication → Providers → Google, toggle it ON, and paste your Google OAuth Client ID and Client Secret.'
          );
        }
      }
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        skipBrowserRedirect: true,
      },
    });
    if (error) throw new ApiError(400, error.message);
    window.sessionStorage.setItem('reposathi_oauth_provider', 'google');
    return { authorize_url: data.url ?? '', state: 'supabase_pkce' };
  },

  githubStart: async () => {
    assertConfigured();
    // Pre-check Supabase Auth settings so users see a clear message instead of
    // landing on a raw 400 JSON screen when the GitHub provider is disabled.
    try {
      const settingsRes = await fetch(`${SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: SUPABASE_PUBLISHABLE_KEY },
      });
      if (settingsRes.ok) {
        const settingsJson = (await settingsRes.json()) as {
          external?: { github?: boolean };
        };
        if (settingsJson?.external?.github === false) {
          throw new ApiError(
            400,
            'GitHub provider is not enabled in Supabase yet. Go to Supabase Dashboard → Authentication → Providers → GitHub, toggle it ON, and paste your GitHub OAuth Client ID and Client Secret.'
          );
        }
      }
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
        scopes: 'read:user user:email repo',
        skipBrowserRedirect: true,
      },
    });
    if (error) throw new ApiError(400, error.message);
    window.sessionStorage.setItem('reposathi_oauth_provider', 'github');
    return { authorize_url: data.url ?? '', state: 'supabase_pkce' };
  },

  syncGithubConnection: async () => {
    assertConfigured();
    const { data } = await supabase.auth.getUser();
    const au = data.user;
    if (!au) return false;
    const providers = (au.app_metadata?.providers as string[] | undefined) ?? [];
    const hasGithub =
      providers.includes('github') ||
      au.app_metadata?.provider === 'github' ||
      Boolean(au.identities?.some((i) => i.provider === 'github'));
    if (!hasGithub) return false;
    const ghUser =
      (au.user_metadata?.user_name as string | undefined) ||
      (au.user_metadata?.preferred_username as string | undefined) ||
      null;
    const ghIdentity = au.identities?.find((i) => i.provider === 'github');
    const resolvedName =
      ghUser ||
      ((ghIdentity?.identity_data as Record<string, unknown> | undefined)?.user_name as string | undefined) ||
      ((ghIdentity?.identity_data as Record<string, unknown> | undefined)?.preferred_username as string | undefined);
    if (!resolvedName) return false;
    await supabase.from('github_connections').upsert(
      {
        user_id: au.id,
        github_user_id: ghIdentity?.id ?? null,
        github_username: resolvedName,
        scopes: ['read:user', 'user:email'],
      },
      { onConflict: 'user_id' }
    );
    await supabase.from('profiles').update({ github_username: resolvedName }).eq('id', au.id);
    return true;
  },

  githubCallback: async (code: string, _state: string) => {
    assertConfigured();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error || !data.session) {
      throw new ApiError(400, error?.message ?? 'GitHub OAuth callback failed.');
    }
    const oauthProvider = window.sessionStorage.getItem('reposathi_oauth_provider');
    const isGithubFlow =
      oauthProvider === 'github' ||
      (!oauthProvider && data.user?.app_metadata?.provider === 'github');
    window.sessionStorage.removeItem('reposathi_oauth_provider');
    if (isGithubFlow && data.session.provider_token) {
      setGithubProviderToken(data.session.provider_token);
    }
    await authApi.syncGithubConnection();
    const username =
      (data.user?.user_metadata?.user_name as string | undefined) ??
      (data.user?.user_metadata?.preferred_username as string | undefined) ??
      'github-user';
    return { access_token: data.session.access_token, github_username: username };
  },

  completeOnboarding: async () => {
    const uid = await requireUserId();
    await supabase.from('profiles').update({ onboarding_completed: true }).eq('id', uid);
    return { onboarding_completed: true };
  },

  listProjects: async (): Promise<{ projects: BackendProject[] }> => {
    await requireUserId();
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('last_synced_at', { ascending: false, nullsFirst: false });
    if (error) throw new ApiError(500, error.message);
    return {
      projects: (data ?? []).map((p) => ({
        id: p.id,
        name: p.name,
        full_name: p.full_name,
        owner: p.owner,
        default_branch: p.default_branch,
        language: p.language,
        visibility: p.visibility,
        description: p.description,
        html_url: p.html_url,
        stars_count: p.stars_count,
        open_issues_count: p.open_issues_count,
        source: p.source,
        last_synced_at: toEpochSeconds(p.last_synced_at),
      })),
    };
  },

  importPublicRepo: async (target: string) => {
    return invokeFunction<{ imported: number; project_id?: string }>('github-sync', {
      action: 'import',
      target,
      window_days: 30,
    });
  },

  syncProject: async (projectId: string, days: number) => {
    return invokeFunction<{ synced: boolean }>('github-sync', {
      action: 'sync',
      project_id: projectId,
      window_days: days,
    });
  },

  deleteProject: async (projectId: string) => {
    await requireUserId();
    const { error } = await supabase.from('projects').delete().eq('id', projectId);
    if (error) throw new ApiError(500, error.message);
    return { status: 'deleted' };
  },

  projectIntelligence: async (projectId: string): Promise<RepoIntelligenceResponse> => {
    try {
      return await invokeFunction<RepoIntelligenceResponse>('github-intelligence', {
        project_id: projectId,
      });
    } catch (err) {
      // Fallback for public repos when Supabase's shared egress IP hits GitHub's 60 req/hr limit.
      const { data: proj } = await supabase
        .from('projects')
        .select('full_name, default_branch, visibility')
        .eq('id', projectId)
        .maybeSingle();
      if (!proj || proj.visibility === 'private') throw err;
      const treeRes = await fetch(
        `https://api.github.com/repos/${proj.full_name}/git/trees/${encodeURIComponent(
          proj.default_branch
        )}?recursive=1`,
        { headers: { Accept: 'application/vnd.github+json' } }
      );
      if (!treeRes.ok) throw err;
      const rawTree = ((await treeRes.json()) as {
        tree?: Array<{ path: string; type: string; size?: number }>;
      }).tree ?? [];
      const nodes = rawTree.slice(0, 400).map((item) => ({
        path: item.path,
        type: item.type === 'tree' ? ('dir' as const) : ('file' as const),
        size: Number(item.size ?? 0),
      }));
      const codeFiles = nodes
        .filter((n) => n.type === 'file' && /\.(?:ts|tsx|js|jsx|py)$/.test(n.path) && n.size < 40000)
        .slice(0, 20)
        .map((n) => n.path);
      return {
        full_name: proj.full_name,
        branch: proj.default_branch,
        nodes,
        analyzed_files: codeFiles,
        imports_by_file: {},
        edges: [],
      };
    }
  },

  readProjectFile: async (projectId: string, filePath: string) => {
    const cleanPath = filePath.replace(/^\/+/, '');
    // Prefer raw.githubusercontent.com directly for public repos (no 60 req/hr REST limit).
    const { data: proj } = await supabase
      .from('projects')
      .select('full_name, default_branch, visibility')
      .eq('id', projectId)
      .maybeSingle();
    if (proj && proj.visibility !== 'private') {
      const encoded = cleanPath.split('/').map(encodeURIComponent).join('/');
      const rawRes = await fetch(
        `https://raw.githubusercontent.com/${proj.full_name}/${encodeURIComponent(
          proj.default_branch
        )}/${encoded}`
      );
      if (rawRes.ok) {
        return {
          full_name: proj.full_name,
          branch: proj.default_branch,
          path: cleanPath,
          content: (await rawRes.text()).slice(0, 200_000),
        };
      }
    }
    return invokeFunction<{
      full_name: string;
      branch: string;
      path: string;
      content: string;
    }>('github-intelligence', {
      project_id: projectId,
      path: cleanPath,
    });
  },

  commitProjectFile: async (payload: {
    projectId: string;
    path: string;
    content: string;
    message: string;
    branch?: string;
  }) => {
    const githubToken = getGithubProviderToken();
    if (!githubToken) {
      throw new ApiError(
        401,
        'GitHub write session not active in this tab. Click "Enable editing" to grant repo access.'
      );
    }
    return invokeFunction<{
      committed: boolean;
      sha: string | null;
      full_sha: string | null;
      url: string | null;
      branch: string;
      path: string;
    }>('github-commit', {
      project_id: payload.projectId,
      path: payload.path,
      content: payload.content,
      message: payload.message,
      branch: payload.branch,
      github_token: githubToken,
    });
  },

  getProjectSnapshot: async (
    projectId: string
  ): Promise<BackendProjectSnapshot | null> => {
    await requireUserId();
    const { data, error } = await supabase
      .from('repo_snapshots')
      .select('window_days, fetched_at, payload')
      .eq('project_id', projectId)
      .order('fetched_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return null;
    const p = (data.payload ?? {}) as Partial<BackendProjectSnapshot>;
    return {
      window_days: Number(data.window_days ?? 30),
      fetched_at: toEpochSeconds(data.fetched_at),
      full_name: String(p.full_name ?? ''),
      default_branch: String(p.default_branch ?? 'main'),
      description: String(p.description ?? ''),
      primary_language: p.primary_language ?? null,
      stars_count: Number(p.stars_count ?? 0),
      forks_count: Number(p.forks_count ?? 0),
      open_issues_count: Number(p.open_issues_count ?? 0),
      closed_issues_count: Number(p.closed_issues_count ?? 0),
      open_prs_count: Number(p.open_prs_count ?? 0),
      merged_prs_count: Number(p.merged_prs_count ?? 0),
      closed_prs_count: Number(p.closed_prs_count ?? 0),
      commits_count: Number(p.commits_count ?? 0),
      latest_commit_sha: p.latest_commit_sha ?? null,
      recent_commits: Array.isArray(p.recent_commits) ? p.recent_commits : [],
      languages: (p.languages ?? {}) as Record<string, number>,
      daily_series: Array.isArray(p.daily_series) ? p.daily_series : [],
      health: {
        score: Number(p.health?.score ?? 0),
        has_description: Boolean(p.health?.has_description),
        has_license: Boolean(p.health?.has_license),
        recent_activity: Boolean(p.health?.recent_activity),
        pushed_at: p.health?.pushed_at ?? null,
      },
    };
  },

  analytics: async (days: number, projectId?: string): Promise<AnalyticsResponse> => {
    await requireUserId();
    const [ghRes, projRes, wfRes, snapRes] = await Promise.all([
      supabase.from('github_connections').select('github_username').maybeSingle(),
      projectId
        ? supabase.from('projects').select('id').eq('id', projectId)
        : supabase.from('projects').select('id'),
      supabase.from('workflows').select('status'),
      projectId
        ? supabase
            .from('repo_snapshots')
            .select('project_id, payload, fetched_at')
            .eq('window_days', days)
            .eq('project_id', projectId)
        : supabase
            .from('repo_snapshots')
            .select('project_id, payload, fetched_at')
            .eq('window_days', days),
    ]);

    const wfCounts: Record<string, number> = {
      total: wfRes.data?.length ?? 0,
      draft: 0,
      pending: 0,
      running: 0,
      needs_review: 0,
      waiting_approval: 0,
      verified: 0,
      failed: 0,
      blocked: 0,
      stale: 0,
    };
    for (const row of wfRes.data ?? []) {
      if (row.status in wfCounts) wfCounts[row.status] += 1;
    }

    const snapshots = snapRes.data ?? [];
    if (snapshots.length === 0) {
      return {
        data_status: ghRes.data ? 'sync_required' : 'no_github_data',
        github_connected: Boolean(ghRes.data),
        github_username: ghRes.data?.github_username ?? null,
        window_days: days,
        selected_project_id: projectId ?? null,
        repositories_count: projRes.data?.length ?? 0,
        summary: null,
        daily_series: [],
        heatmap: [],
        languages: [],
        repository_health: [],
        workflow_health: wfCounts,
        ai_usage: null,
        last_synced_at: null,
      };
    }

    const totals = {
      commits: 0,
      open_prs: 0,
      merged_prs: 0,
      closed_prs: 0,
      open_issues: 0,
      closed_issues: 0,
      stars: 0,
      forks: 0,
    };
    const dailyMap = new Map<string, { date: string; commits: number; prs: number; issues: number }>();
    const langBytes: Record<string, number> = {};
    const repoHealth: AnalyticsResponse['repository_health'] = [];
    let latestSync = 0;

    for (const snap of snapshots) {
      const p = snap.payload as Record<string, unknown>;
      latestSync = Math.max(latestSync, toEpochSeconds(snap.fetched_at) ?? 0);
      totals.commits += Number(p.commits_count ?? 0);
      totals.open_prs += Number(p.open_prs_count ?? 0);
      totals.merged_prs += Number(p.merged_prs_count ?? 0);
      totals.closed_prs += Number(p.closed_prs_count ?? 0);
      totals.open_issues += Number(p.open_issues_count ?? 0);
      totals.closed_issues += Number(p.closed_issues_count ?? 0);
      totals.stars += Number(p.stars_count ?? 0);
      totals.forks += Number(p.forks_count ?? 0);

      for (const pt of (p.daily_series as Array<{ date: string; commits: number; prs: number; issues: number }>) ?? []) {
        const b = dailyMap.get(pt.date) ?? { date: pt.date, commits: 0, prs: 0, issues: 0 };
        b.commits += Number(pt.commits ?? 0);
        b.prs += Number(pt.prs ?? 0);
        b.issues += Number(pt.issues ?? 0);
        dailyMap.set(pt.date, b);
      }

      for (const [lang, bytes] of Object.entries((p.languages as Record<string, number>) ?? {})) {
        langBytes[lang] = (langBytes[lang] ?? 0) + Number(bytes ?? 0);
      }

      const h = (p.health as Record<string, unknown>) ?? {};
      repoHealth.push({
        project_id: snap.project_id,
        full_name: String(p.full_name ?? ''),
        score: Number(h.score ?? 0),
        has_description: Boolean(h.has_description),
        has_license: Boolean(h.has_license),
        recent_activity: Boolean(h.recent_activity),
        pushed_at: (h.pushed_at as string | null) ?? null,
      });
    }

    const totalBytes = Object.values(langBytes).reduce((a, b) => a + b, 0) || 1;
    const languages = Object.entries(langBytes)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([language, bytes]) => ({
        language,
        bytes,
        share: Math.round((bytes / totalBytes) * 1000) / 10,
      }));

    const dailySorted = Array.from(dailyMap.keys())
      .sort()
      .map((k) => dailyMap.get(k)!);

    return {
      data_status: 'live',
      github_connected: Boolean(ghRes.data),
      github_username: ghRes.data?.github_username ?? null,
      window_days: days,
      selected_project_id: projectId ?? null,
      repositories_count: projRes.data?.length ?? 0,
      summary: totals,
      daily_series: dailySorted,
      heatmap: dailySorted.map((d) => ({ date: d.date, count: d.commits + d.prs + d.issues })),
      languages,
      repository_health: repoHealth,
      workflow_health: wfCounts,
      ai_usage: null,
      last_synced_at: latestSync || null,
    };
  },

  listConnections: async () => {
    await requireUserId();
    const { data } = await supabase
      .from('github_connections')
      .select('github_username, scopes, connected_at')
      .maybeSingle();
    return {
      connections: [
        {
          id: 'github',
          name: 'GitHub',
          status: data?.github_username ? 'connected' : 'not_connected',
          account_identity: data?.github_username ? `@${data.github_username}` : null,
          scopes: (data?.scopes as string[]) ?? ['read:user', 'user:email'],
          oauth_configured: true,
        },
        {
          id: 'issue_tracker',
          name: 'Issue Tracker (Linear)',
          status: 'not_connected',
          account_identity: null,
          scopes: ['issues:read', 'comments:create (approval gated)'],
          oauth_configured: false,
        },
      ],
    };
  },

  disconnectGithub: async () => {
    const uid = await requireUserId();
    await supabase.from('github_connections').delete().eq('user_id', uid);
    await supabase.from('activity_events').insert({
      user_id: uid,
      application: 'GitHub',
      event_type: 'connection',
      title: 'GitHub disconnected',
      detail: 'Removed GitHub connection record from workspace.',
      status: 'pending',
    });
    return { status: 'disconnected' };
  },

  listActivity: async () => {
    await requireUserId();
    const { data, error } = await supabase
      .from('activity_events')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw new ApiError(500, error.message);
    return {
      events: (data ?? []).map((e) => ({
        id: e.id,
        project_name: e.project_name,
        workflow_id: e.workflow_id,
        application: e.application,
        event_type: e.event_type,
        title: e.title,
        detail: e.detail,
        status: e.status,
        created_at: toEpochSeconds(e.created_at) ?? 0,
      })),
    };
  },

  saveSettings: async (payload: Partial<BackendSettings>) => {
    const uid = await requireUserId();
    const { data, error } = await supabase
      .from('user_settings')
      .upsert({ user_id: uid, ...payload }, { onConflict: 'user_id' })
      .select('*')
      .single();
    if (error) throw new ApiError(500, error.message);
    return { settings: data as BackendSettings };
  },

  listWorkflows: async () => {
    await requireUserId();
    const { data, error } = await supabase
      .from('workflows')
      .select('*, workflow_steps(*)')
      .order('updated_at', { ascending: false });
    if (error) throw new ApiError(500, error.message);
    return {
      workflows: (data ?? []).map((wf) => ({
        id: wf.id as string,
        project_id: (wf.project_id as string | null) ?? null,
        title: wf.title as string,
        prompt: wf.prompt as string,
        status: wf.status as string,
        recipe_id: (wf.recipe_id as string | null) ?? null,
        ai_mode: wf.ai_mode as string,
        steps: Array.isArray(wf.workflow_steps) ? wf.workflow_steps : [],
        created_at: toEpochSeconds(wf.created_at as string) ?? 0,
        updated_at: toEpochSeconds(wf.updated_at as string) ?? 0,
      })),
    };
  },

  createWorkflow: async (payload: {
    title: string;
    prompt: string;
    project_id?: string | null;
    recipe_id?: string | null;
    ai_mode?: string;
    status?: string;
    steps?: unknown[];
  }) => {
    const uid = await requireUserId();
    const { data: wsRows } = await supabase
      .from('workspaces')
      .select('id')
      .eq('owner_user_id', uid)
      .order('created_at', { ascending: true })
      .limit(1);
    const workspaceId = wsRows?.[0]?.id;
    if (!workspaceId) throw new ApiError(400, 'Workspace not found.');

    const { data: wf, error } = await supabase
      .from('workflows')
      .insert({
        user_id: uid,
        workspace_id: workspaceId,
        project_id: payload.project_id ?? null,
        title: payload.title,
        prompt: payload.prompt,
        recipe_id: payload.recipe_id ?? null,
        ai_mode: payload.ai_mode ?? 'manual_chatbot',
        status: payload.status ?? 'draft',
      })
      .select('id, status, created_at')
      .single();
    if (error || !wf) throw new ApiError(500, error?.message ?? 'Failed to save workflow.');

    // Persist normalized workflow_steps rows for selective retry & revisions
    const rawSteps = (payload.steps ?? []) as WorkflowStep[];
    if (rawSteps.length > 0) {
      await supabase.from('workflow_steps').insert(
        rawSteps.map((s) => ({
          workflow_id: wf.id,
          user_id: uid,
          step_key: s.id,
          step_order: s.order,
          title: s.title,
          description: s.description,
          app: s.app,
          operation_type: s.operationType,
          operation_category: s.operationCategory,
          target_record: s.targetRecord,
          required_permissions: s.requiredPermissions,
          parameters: s.parameters,
          dependency_keys: s.dependencyIds,
          status: s.status,
          approval_state: s.approvalState,
          instruction: s.instruction,
          result_summary: s.resultSummary,
          result_detail: s.resultDetail,
          source_evidence: s.sourceEvidence,
          error_message: s.errorMessage ?? null,
          stale_reason: s.staleReason ?? null,
          revision: s.revision,
          attempt: s.attempt,
          idempotency_key: s.idempotencyKey ?? null,
          has_completed_external_write: Boolean(s.hasCompletedExternalWrite),
          uncertain_outcome: Boolean(s.uncertainOutcome),
          uncertain_reason: s.uncertainReason ?? null,
        }))
      );
    }

    await supabase.from('activity_events').insert({
      user_id: uid,
      workspace_id: workspaceId,
      workflow_id: wf.id,
      application: 'Workspace',
      event_type: 'workflow',
      title: `Created workflow: ${payload.title}`,
      detail: `${rawSteps.length} step(s) saved to Supabase Postgres.`,
      status: payload.status ?? 'draft',
    });

    return {
      id: wf.id as string,
      status: wf.status as string,
      created_at: toEpochSeconds(wf.created_at as string) ?? 0,
    };
  },

  updateWorkflow: async (workflowId: string, payload: { status?: string; steps?: WorkflowPlan['steps'] }) => {
    await requireUserId();
    if (payload.status) {
      await supabase.from('workflows').update({ status: payload.status }).eq('id', workflowId);
    }
    return { id: workflowId, status: payload.status ?? 'draft' };
  },

  deleteWorkflow: async (workflowId: string) => {
    await requireUserId();
    const { error } = await supabase.from('workflows').delete().eq('id', workflowId);
    if (error) throw new ApiError(500, error.message);
    return { status: 'deleted' };
  },
};
