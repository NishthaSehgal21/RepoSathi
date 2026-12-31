import { withSupabase } from 'npm:@supabase/server@1';

const GITHUB_API = 'https://api.github.com';
const USERNAME_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

function ghHeaders(): Record<string, string> {
  const h: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'RepoSathi-Supabase/1.0',
  };
  const pat = Deno.env.get('GITHUB_PUBLIC_TOKEN');
  if (pat) h.Authorization = `Bearer ${pat}`;
  return h;
}

function normalizeTarget(raw: string): string {
  let cleaned = raw.trim().replace(/^https?:\/\/(?:www\.)?github\.com\//i, '');
  cleaned = cleaned.split('?')[0].split('#')[0].replace(/^\/+|\/+$/g, '');
  if (cleaned.endsWith('.git')) cleaned = cleaned.slice(0, -4);
  return cleaned;
}

function ghErrorResponse(status: number): Response {
  if (status === 404) {
    return Response.json({ error: 'GitHub repository or user not found.' }, { status: 404 });
  }
  if (status === 403 || status === 429) {
    return Response.json(
      { error: 'GitHub API rate limit reached. Retry shortly or configure GITHUB_PUBLIC_TOKEN.' },
      { status: 429 }
    );
  }
  return Response.json({ error: `GitHub API returned HTTP ${status}.` }, { status: 502 });
}

async function fetchSnapshot(fullName: string, windowDays: number) {
  const sinceDt = new Date(Date.now() - windowDays * 86400_000);
  const sinceIso = sinceDt.toISOString();
  const headers = ghHeaders();

  const [repoRes, commitsRes, langsRes, prsRes, issuesRes] = await Promise.all([
    fetch(`${GITHUB_API}/repos/${fullName}`, { headers }),
    fetch(`${GITHUB_API}/repos/${fullName}/commits?since=${encodeURIComponent(sinceIso)}&per_page=100`, { headers }),
    fetch(`${GITHUB_API}/repos/${fullName}/languages`, { headers }),
    fetch(`${GITHUB_API}/repos/${fullName}/pulls?state=all&per_page=60&sort=updated&direction=desc`, { headers }),
    fetch(`${GITHUB_API}/repos/${fullName}/issues?state=all&per_page=60&sort=updated&direction=desc`, { headers }),
  ]);

  if (!repoRes.ok) return { errorStatus: repoRes.status as number };
  const repo = await repoRes.json();
  const commits = commitsRes.ok ? ((await commitsRes.json()) as unknown[]) : [];
  const languages = langsRes.ok ? ((await langsRes.json()) as Record<string, number>) : {};
  const prs = prsRes.ok ? ((await prsRes.json()) as Array<Record<string, unknown>>) : [];
  const rawIssues = issuesRes.ok ? ((await issuesRes.json()) as Array<Record<string, unknown>>) : [];
  const issues = Array.isArray(rawIssues) ? rawIssues.filter((i) => !('pull_request' in i)) : [];

  const dailyCommits: Record<string, number> = {};
  const dailyPrs: Record<string, number> = {};
  const dailyIssues: Record<string, number> = {};

  for (let i = 1; i <= windowDays; i++) {
    const day = new Date(sinceDt.getTime() + i * 86400_000).toISOString().slice(0, 10);
    dailyCommits[day] = 0;
    dailyPrs[day] = 0;
    dailyIssues[day] = 0;
  }

  const rawCommits = Array.isArray(commits)
    ? (commits as Array<{
        sha?: string;
        html_url?: string;
        commit?: {
          message?: string;
          author?: { name?: string; date?: string };
        };
      }>)
    : [];

  for (const c of rawCommits) {
    const dateStr = (c?.commit?.author?.date ?? '').slice(0, 10);
    if (dateStr in dailyCommits) dailyCommits[dateStr] += 1;
  }

  const latestCommitSha =
    rawCommits.length > 0 && rawCommits[0].sha
      ? rawCommits[0].sha.slice(0, 7)
      : null;

  const recentCommits = rawCommits.slice(0, 10).map((c) => ({
    sha: (c.sha ?? '').slice(0, 7),
    message: (c.commit?.message ?? '').split('\n')[0].slice(0, 140),
    author: c.commit?.author?.name ?? 'Unknown',
    date: c.commit?.author?.date ?? null,
    url: c.html_url ?? null,
  }));

  let openPrs = 0;
  let mergedPrs = 0;
  let closedPrs = 0;
  for (const pr of Array.isArray(prs) ? prs : []) {
    if (pr.merged_at) mergedPrs += 1;
    else if (pr.state === 'open') openPrs += 1;
    else closedPrs += 1;
    const day = String(pr.created_at ?? '').slice(0, 10);
    if (day in dailyPrs) dailyPrs[day] += 1;
  }

  let openIssues = 0;
  let closedIssues = 0;
  for (const iss of issues) {
    if (iss.state === 'open') openIssues += 1;
    else closedIssues += 1;
    const day = String(iss.created_at ?? '').slice(0, 10);
    if (day in dailyIssues) dailyIssues[day] += 1;
  }

  const langEntries = Object.entries(languages && typeof languages === 'object' ? languages : {});
  const primaryLanguage =
    langEntries.length > 0
      ? langEntries.sort((a, b) => Number(b[1]) - Number(a[1]))[0][0]
      : (repo.language ?? null);

  const description = String(repo.description ?? '').trim();
  const hasDescription = description.length > 0;
  const hasLicense = Boolean(repo.license);
  const recentActivity = Array.isArray(commits) && commits.length > 0;
  let score = 40;
  if (hasDescription) score += 15;
  if (hasLicense) score += 15;
  if (recentActivity) score += 20;
  if (openIssues <= 20) score += 10;

  return {
    snapshot: {
      full_name: fullName,
      default_branch: repo.default_branch ?? 'main',
      description,
      primary_language: primaryLanguage,
      stars_count: Number(repo.stargazers_count ?? 0),
      forks_count: Number(repo.forks_count ?? 0),
      open_issues_count: openIssues,
      closed_issues_count: closedIssues,
      open_prs_count: openPrs,
      merged_prs_count: mergedPrs,
      closed_prs_count: closedPrs,
      commits_count: rawCommits.length,
      latest_commit_sha: latestCommitSha,
      recent_commits: recentCommits,
      languages: languages && typeof languages === 'object' ? languages : {},
      daily_series: Object.keys(dailyCommits)
        .sort()
        .map((date) => ({
          date,
          commits: dailyCommits[date],
          prs: dailyPrs[date],
          issues: dailyIssues[date],
        })),
      health: {
        score: Math.min(100, score),
        has_description: hasDescription,
        has_license: hasLicense,
        recent_activity: recentActivity,
        pushed_at: repo.pushed_at ?? null,
      },
    },
  };
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed.' }, { status: 405 });
    }
    const userId = ctx.userClaims?.id ?? ctx.jwtClaims?.sub;
    if (!userId) {
      return Response.json({ error: 'Authentication required.' }, { status: 401 });
    }

    let body: { action?: string; target?: string; project_id?: string; window_days?: number };
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'Invalid JSON payload.' }, { status: 400 });
    }

    const windowDays = Math.min(90, Math.max(7, Number(body.window_days ?? 30) || 30));
    const { data: wsRows, error: wsErr } = await ctx.supabase
      .from('workspaces')
      .select('id')
      .order('created_at', { ascending: true })
      .limit(1);
    if (wsErr || !wsRows?.[0]) {
      return Response.json({ error: 'Workspace not found for user.' }, { status: 400 });
    }
    const workspaceId = wsRows[0].id as string;

    if (body.action === 'import') {
      const raw = normalizeTarget(String(body.target ?? ''));
      if (!raw) return Response.json({ error: 'Enter a GitHub owner/repo or username.' }, { status: 400 });

      if (REPO_RE.test(raw)) {
        const result = await fetchSnapshot(raw, windowDays);
        if ('errorStatus' in result) return ghErrorResponse(result.errorStatus);
        const snap = result.snapshot;
        const [owner, name] = raw.split('/', 2);
        const nowIso = new Date().toISOString();

        const { data: projectRow, error: projErr } = await ctx.supabase
          .from('projects')
          .upsert(
            {
              user_id: userId,
              workspace_id: workspaceId,
              name,
              full_name: raw,
              owner,
              default_branch: snap.default_branch,
              language: snap.primary_language,
              visibility: 'public',
              description: snap.description,
              html_url: `https://github.com/${raw}`,
              stars_count: snap.stars_count,
              forks_count: snap.forks_count,
              open_issues_count: snap.open_issues_count,
              source: 'github_public',
              last_synced_at: nowIso,
            },
            { onConflict: 'user_id,full_name' }
          )
          .select('id')
          .single();
        if (projErr || !projectRow) {
          return Response.json({ error: projErr?.message ?? 'Failed to save repository.' }, { status: 500 });
        }

        await ctx.supabase.from('repo_snapshots').upsert(
          { user_id: userId, project_id: projectRow.id, window_days: windowDays, payload: snap, fetched_at: nowIso },
          { onConflict: 'user_id,project_id,window_days' }
        );
        await ctx.supabase.from('activity_events').insert({
          user_id: userId,
          workspace_id: workspaceId,
          project_name: raw,
          application: 'GitHub',
          event_type: 'sync',
          title: `Imported ${raw}`,
          detail: `Fetched ${windowDays}-day commit, PR, issue, and language metrics from GitHub REST API.`,
          status: 'verified',
        });

        return Response.json({ imported: 1, project_id: projectRow.id });
      }

      if (!USERNAME_RE.test(raw)) {
        return Response.json({ error: 'Invalid GitHub repository or username format.' }, { status: 400 });
      }
      const listRes = await fetch(`${GITHUB_API}/users/${encodeURIComponent(raw)}/repos?sort=updated&per_page=12`, { headers: ghHeaders() });
      if (!listRes.ok) return ghErrorResponse(listRes.status);
      const repos = (await listRes.json()) as Array<Record<string, unknown>>;
      const rows = (Array.isArray(repos) ? repos : []).map((r) => ({
        user_id: userId,
        workspace_id: workspaceId,
        name: String(r.name ?? ''),
        full_name: String(r.full_name ?? ''),
        owner: String((r.owner as { login?: string })?.login ?? raw),
        default_branch: String(r.default_branch ?? 'main'),
        language: (r.language as string | null) ?? null,
        visibility: r.private ? 'private' : 'public',
        description: String(r.description ?? ''),
        html_url: (r.html_url as string | null) ?? null,
        stars_count: Number(r.stargazers_count ?? 0),
        forks_count: Number(r.forks_count ?? 0),
        open_issues_count: Number(r.open_issues_count ?? 0),
        source: 'github_public',
      }));
      if (rows.length > 0) {
        const { error: upErr } = await ctx.supabase.from('projects').upsert(rows, { onConflict: 'user_id,full_name' });
        if (upErr) return Response.json({ error: upErr.message }, { status: 500 });
      }
      return Response.json({ imported: rows.length });
    }

    if (body.action === 'sync') {
      const projectId = String(body.project_id ?? '').trim();
      if (!projectId) return Response.json({ error: 'project_id is required.' }, { status: 400 });
      const { data: proj, error: pErr } = await ctx.supabase
        .from('projects')
        .select('id, full_name, workspace_id')
        .eq('id', projectId)
        .single();
      if (pErr || !proj) return Response.json({ error: 'Repository not found.' }, { status: 404 });

      const result = await fetchSnapshot(proj.full_name, windowDays);
      if ('errorStatus' in result) return ghErrorResponse(result.errorStatus);
      const snap = result.snapshot;
      const nowIso = new Date().toISOString();
      await ctx.supabase.from('repo_snapshots').upsert(
        { user_id: userId, project_id: proj.id, window_days: windowDays, payload: snap, fetched_at: nowIso },
        { onConflict: 'user_id,project_id,window_days' }
      );
      await ctx.supabase.from('projects').update({
        default_branch: snap.default_branch,
        language: snap.primary_language,
        description: snap.description,
        stars_count: snap.stars_count,
        forks_count: snap.forks_count,
        open_issues_count: snap.open_issues_count,
        last_synced_at: nowIso,
      }).eq('id', proj.id);
      return Response.json({ synced: true, snapshot: snap });
    }

    return Response.json({ error: 'Unknown action.' }, { status: 400 });
  }),
};
