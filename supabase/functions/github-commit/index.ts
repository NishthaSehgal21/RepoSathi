import { withSupabase } from 'npm:@supabase/server@1';

const GITHUB_API = 'https://api.github.com';

function utf8ToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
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

    let body: {
      project_id?: string;
      path?: string;
      content?: string;
      message?: string;
      branch?: string;
      github_token?: string;
    };
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'Invalid JSON payload.' }, { status: 400 });
    }

    const projectId = String(body.project_id ?? '').trim();
    const relPath = String(body.path ?? '').trim().replace(/^\/+/, '');
    const message = String(body.message ?? '').trim();
    const content = typeof body.content === 'string' ? body.content : null;
    const githubToken = String(body.github_token ?? '').trim();

    if (!projectId) return Response.json({ error: 'project_id is required.' }, { status: 400 });
    if (!relPath || relPath.includes('..')) {
      return Response.json({ error: 'Invalid file path.' }, { status: 400 });
    }
    if (content === null) return Response.json({ error: 'content is required.' }, { status: 400 });
    if (!message) return Response.json({ error: 'Commit message is required.' }, { status: 400 });
    if (!githubToken) {
      return Response.json(
        { error: 'GitHub write session expired. Click "Enable editing" to reconnect GitHub with repo access.' },
        { status: 401 }
      );
    }

    const { data: proj, error: pErr } = await ctx.supabase
      .from('projects')
      .select('id, full_name, default_branch, workspace_id')
      .eq('id', projectId)
      .single();
    if (pErr || !proj) {
      return Response.json({ error: 'Repository not found.' }, { status: 404 });
    }

    const branch = String(body.branch ?? '').trim() || proj.default_branch;
    const encoded = relPath.split('/').map(encodeURIComponent).join('/');
    const headers: Record<string, string> = {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${githubToken}`,
      'Content-Type': 'application/json',
      'User-Agent': 'RepoSathi-Supabase/1.0',
    };

    // Fetch existing file SHA (required by GitHub to prevent blind overwrites)
    let existingSha: string | undefined;
    const getRes = await fetch(
      `${GITHUB_API}/repos/${proj.full_name}/contents/${encoded}?ref=${encodeURIComponent(branch)}`,
      { headers }
    );
    if (getRes.ok) {
      const existing = (await getRes.json()) as { sha?: string };
      existingSha = existing.sha;
    } else if (getRes.status === 401) {
      return Response.json(
        { error: 'GitHub token rejected or expired. Reconnect GitHub with repo access.' },
        { status: 401 }
      );
    } else if (getRes.status !== 404) {
      return Response.json(
        { error: `Could not read current file metadata (GitHub HTTP ${getRes.status}).` },
        { status: 502 }
      );
    }

    const putPayload: Record<string, string> = {
      message: message.slice(0, 200),
      content: utf8ToBase64(content),
      branch,
    };
    if (existingSha) putPayload.sha = existingSha;

    const putRes = await fetch(`${GITHUB_API}/repos/${proj.full_name}/contents/${encoded}`, {
      method: 'PUT',
      headers,
      body: JSON.stringify(putPayload),
    });

    if (!putRes.ok) {
      const errJson = (await putRes.json().catch(() => ({}))) as { message?: string };
      const detail = errJson.message || `GitHub HTTP ${putRes.status}`;
      if (putRes.status === 403) {
        return Response.json(
          { error: `Permission denied: ${detail}. Reconnect GitHub with repo scope (or check branch protection).` },
          { status: 403 }
        );
      }
      if (putRes.status === 409) {
        return Response.json(
          { error: 'Conflict: file changed on GitHub. Refresh the file and try committing again.' },
          { status: 409 }
        );
      }
      return Response.json({ error: detail }, { status: putRes.status >= 400 && putRes.status < 500 ? putRes.status : 502 });
    }

    const result = (await putRes.json()) as {
      commit?: { sha?: string; html_url?: string };
    };
    const shortSha = (result.commit?.sha ?? '').slice(0, 7);

    await ctx.supabase.from('activity_events').insert({
      user_id: userId,
      workspace_id: proj.workspace_id,
      project_name: proj.full_name,
      application: 'GitHub',
      event_type: 'commit',
      title: `Committed ${relPath}${shortSha ? ` (${shortSha})` : ''}`,
      detail: `${branch}: ${message.slice(0, 140)}`,
      status: 'verified',
    });

    return Response.json({
      committed: true,
      sha: shortSha || null,
      full_sha: result.commit?.sha ?? null,
      url: result.commit?.html_url ?? null,
      branch,
      path: relPath,
    });
  }),
};
