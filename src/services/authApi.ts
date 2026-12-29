// Real HTTP client for the RepoSathi FastAPI backend.
// Stores the signed session token in localStorage for Bearer header alongside HttpOnly cookie.

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1';

const TOKEN_STORAGE_KEY = 'reposathi_auth_token';

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else window.localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export class ApiError extends Error {
  public readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}

export async function backendFetch<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown } = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    credentials: 'include',
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`;
    try {
      const json = (await res.json()) as { detail?: string };
      if (json?.detail) detail = json.detail;
    } catch {
      // Keep status text
    }
    throw new ApiError(res.status, detail);
  }
  return (await res.json()) as T;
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

export const authApi = {
  health: () =>
    backendFetch<{
      status: string;
      github_oauth_configured: boolean;
      smtp_configured: boolean;
    }>('/health'),
  signup: (payload: { full_name: string; email: string; password: string }) =>
    backendFetch<{
      access_token: string;
      user: BackendUser;
      email_delivery: string;
      dev_verify_url: string | null;
    }>('/auth/signup', { method: 'POST', body: payload }),
  login: (payload: { email: string; password: string }) =>
    backendFetch<{ access_token: string; user: BackendUser }>('/auth/login', {
      method: 'POST',
      body: payload,
    }),
  logout: () => backendFetch<{ status: string }>('/auth/logout', { method: 'POST' }),
  me: () =>
    backendFetch<{
      user: BackendUser;
      settings: BackendSettings;
      capabilities: { github_oauth_configured: boolean; smtp_configured: boolean };
    }>('/auth/me'),
  verifyEmail: (token: string) =>
    backendFetch<{ verified: boolean }>('/auth/verify-email', {
      method: 'POST',
      body: { token },
    }),
  resendVerification: () =>
    backendFetch<{ sent?: boolean; dev_verify_url?: string | null }>(
      '/auth/resend-verification',
      { method: 'POST' }
    ),
  forgotPassword: (email: string) =>
    backendFetch<{
      message: string;
      smtp_configured: boolean;
      dev_reset_url: string | null;
    }>('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (token: string, new_password: string) =>
    backendFetch<{ reset: boolean }>('/auth/reset-password', {
      method: 'POST',
      body: { token, new_password },
    }),
  githubStart: () =>
    backendFetch<{ authorize_url: string; state: string }>('/auth/github/start'),
  githubCallback: (code: string) =>
    backendFetch<{ access_token: string; github_username: string }>(
      '/auth/github/callback',
      { method: 'POST', body: { code } }
    ),
  completeOnboarding: () =>
    backendFetch<{ onboarding_completed: boolean }>('/onboarding/complete', {
      method: 'POST',
    }),
  listProjects: () => backendFetch<{ projects: BackendProject[] }>('/projects'),
  importPublicRepo: (target: string) =>
    backendFetch<{ imported: number; project_id?: string }>('/projects/import-public', {
      method: 'POST',
      body: { target },
    }),
  syncProject: (projectId: string, days: number) =>
    backendFetch<{ synced: boolean }>(`/projects/${projectId}/sync?days=${days}`, {
      method: 'POST',
    }),
  projectIntelligence: (projectId: string) =>
    backendFetch<RepoIntelligenceResponse>(`/projects/${projectId}/intelligence`),
  analytics: (days: number, projectId?: string) =>
    backendFetch<AnalyticsResponse>(
      `/analytics?days=${days}${projectId ? `&project_id=${encodeURIComponent(projectId)}` : ''}`
    ),
  listConnections: () =>
    backendFetch<{
      connections: Array<{
        id: string;
        name: string;
        status: string;
        account_identity: string | null;
        scopes: string[];
        oauth_configured: boolean;
      }>;
    }>('/connections'),
  disconnectGithub: () =>
    backendFetch<{ status: string }>('/connections/github', { method: 'DELETE' }),
  listActivity: () =>
    backendFetch<{
      events: Array<{
        id: string;
        project_name: string | null;
        workflow_id: string | null;
        application: string;
        event_type: string;
        title: string;
        detail: string;
        status: string;
        created_at: number;
      }>;
    }>('/activity'),
  saveSettings: (payload: Partial<BackendSettings>) =>
    backendFetch<{ settings: BackendSettings }>('/settings', {
      method: 'PATCH',
      body: payload,
    }),
};
