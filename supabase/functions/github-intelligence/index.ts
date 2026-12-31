import { withSupabase } from 'npm:@supabase/server@1';

const GITHUB_API = 'https://api.github.com';
const IMPORT_PATTERNS = [
  /^\s*import\s+(?:.+?\s+from\s+)?['"]([^'"]+)['"]/gm,
  /^\s*from\s+(\.{0,2}[\w./]+)\s+import\s+/gm,
  /require\(\s*['"]([^'"]+)['"]\s*\)/g,
];

function ghHeaders(raw = false): Record<string, string> {
  const h: Record<string, string> = {
    Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
    'User-Agent': 'RepoSathi-Supabase/1.0',
  };
  const pat = Deno.env.get('GITHUB_PUBLIC_TOKEN');
  if (pat) h.Authorization = `Bearer ${pat}`;
  return h;
}

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    if (req.method !== 'POST') return Response.json({ error: 'Method not allowed.' }, { status: 405 });
    const userId = ctx.userClaims?.id ?? ctx.jwtClaims?.sub;
    if (!userId) return Response.json({ error: 'Authentication required.' }, { status: 401 });

    let body: { project_id?: string; path?: string };
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: 'Invalid JSON payload.' }, { status: 400 });
    }
    const projectId = String(body.project_id ?? '').trim();
    if (!projectId) return Response.json({ error: 'project_id is required.' }, { status: 400 });

    const { data: proj, error: pErr } = await ctx.supabase
      .from('projects')
      .select('full_name, default_branch')
      .eq('id', projectId)
      .single();
    if (pErr || !proj) return Response.json({ error: 'Repository not found.' }, { status: 404 });

    // Optional single-file read mode for the Projects -> Files IDE viewer
    if (body.path && typeof body.path === 'string') {
      const relPath = body.path.replace(/^\/+/, '');
      if (!relPath || relPath.includes('..')) {
        return Response.json({ error: 'Invalid file path.' }, { status: 400 });
      }
      const encoded = relPath.split('/').map(encodeURIComponent).join('/');
      const fileRes = await fetch(
        `${GITHUB_API}/repos/${proj.full_name}/contents/${encoded}?ref=${encodeURIComponent(proj.default_branch)}`,
        { headers: ghHeaders(true) }
      );
      if (!fileRes.ok) {
        return Response.json(
          {
            error:
              fileRes.status === 404
                ? 'File not found in repository.'
                : fileRes.status === 403 || fileRes.status === 429
                  ? 'GitHub API rate limit reached.'
                  : `GitHub API returned HTTP ${fileRes.status}.`,
          },
          { status: fileRes.status === 404 ? 404 : fileRes.status === 403 || fileRes.status === 429 ? 429 : 502 }
        );
      }
      const content = (await fileRes.text()).slice(0, 200_000);
      return Response.json({
        full_name: proj.full_name,
        branch: proj.default_branch,
        path: relPath,
        content,
      });
    }

    const treeRes = await fetch(
      `${GITHUB_API}/repos/${proj.full_name}/git/trees/${encodeURIComponent(proj.default_branch)}?recursive=1`,
      { headers: ghHeaders(false) }
    );
    if (!treeRes.ok) {
      return Response.json(
        { error: treeRes.status === 404 ? 'Repository tree not found.' : `GitHub API returned HTTP ${treeRes.status}.` },
        { status: treeRes.status === 404 ? 404 : treeRes.status === 403 || treeRes.status === 429 ? 429 : 502 }
      );
    }

    const rawTree = ((await treeRes.json()) as { tree?: Array<{ path: string; type: string; size?: number }> }).tree ?? [];
    const nodes = rawTree.slice(0, 400).map((item) => ({
      path: item.path,
      type: item.type === 'tree' ? ('dir' as const) : ('file' as const),
      size: Number(item.size ?? 0),
    }));
    const codeFiles = nodes
      .filter((n) => n.type === 'file' && /\.(?:ts|tsx|js|jsx|py)$/.test(n.path) && n.size < 40000)
      .slice(0, 20)
      .map((n) => n.path);

    const fileSet = new Set(nodes.filter((n) => n.type === 'file').map((n) => n.path));
    const importsByFile: Record<string, string[]> = {};
    const edges: Array<{ source: string; target: string; specifier: string }> = [];

    for (let i = 0; i < codeFiles.length; i += 6) {
      const batch = codeFiles.slice(i, i + 6);
      const results = await Promise.all(
        batch.map(async (path) => {
          const encoded = path.split('/').map(encodeURIComponent).join('/');
          const r = await fetch(
            `${GITHUB_API}/repos/${proj.full_name}/contents/${encoded}?ref=${encodeURIComponent(proj.default_branch)}`,
            { headers: ghHeaders(true) }
          );
          if (!r.ok) return { path, text: null as string | null };
          return { path, text: await r.text() };
        })
      );
      for (const { path, text } of results) {
        if (text === null) continue;
        const found: string[] = [];
        for (const pattern of IMPORT_PATTERNS) {
          pattern.lastIndex = 0;
          let m: RegExpExecArray | null;
          while ((m = pattern.exec(text)) !== null) {
            if (!found.includes(m[1])) found.push(m[1]);
          }
        }
        importsByFile[path] = found.slice(0, 25);
        const baseDir = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
        for (const imp of found) {
          if (!imp.startsWith('.')) continue;
          const parts = `${baseDir}/${imp}`.split('/').filter((p) => p && p !== '.');
          const resolved: string[] = [];
          for (const part of parts) {
            if (part === '..') resolved.pop();
            else resolved.push(part);
          }
          const stem = resolved.join('/');
          const hit = [stem, `${stem}.ts`, `${stem}.tsx`, `${stem}.js`, `${stem}.jsx`, `${stem}.py`, `${stem}/index.ts`, `${stem}/index.tsx`].find((c) => fileSet.has(c));
          if (hit) edges.push({ source: path, target: hit, specifier: imp });
        }
      }
    }

    return Response.json({
      full_name: proj.full_name,
      branch: proj.default_branch,
      nodes,
      analyzed_files: codeFiles,
      imports_by_file: importsByFile,
      edges,
    });
  }),
};
