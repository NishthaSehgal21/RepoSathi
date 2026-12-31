// On-demand, read-only repository context loader for @ mentions in RepoSathi chat.
// Strictly reads real files (GitHub repos or user-opened local folders) and skips secrets/binaries.

import { authApi } from './authApi';
import { readLocalFileText, type LocalFileEntry } from './localFolderBridge';
import type { AttachedFileContext } from './aiProviders';

const MAX_TREE_PATHS = 250;
const MAX_PRIORITY_FILES = 8;
const MAX_FILE_CHARS = 7_000;
const MAX_TOTAL_CHARS = 36_000;

const IGNORED_SEGMENT_RE =
  /(?:^|\/)(?:node_modules|\.git|dist|build|\.next|\.vercel|__pycache__|\.venv|venv|coverage|\.cache|target|out)(?:\/|$)/i;

const SECRET_FILE_RE =
  /(?:^|\/)(?:\.env(?:\.[^/]*)?|.*\.(?:pem|key|p12|pfx|keystore)|secrets?\.[^/]*|credentials?\.[^/]*)$/i;

const LOCK_OR_BINARY_RE =
  /(?:package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb|poetry\.lock|uv\.lock|composer\.lock|Cargo\.lock|\.(?:png|jpe?g|gif|webp|ico|svg|mp4|webm|mp3|wav|zip|tar|gz|pdf|woff2?|ttf|otf|eot|exe|dll|so|dylib|pyc|class|jar|sqlite3?|db|lock|map|min\.js|min\.css))$/i;

export function isTextSourcePath(filePath: string): boolean {
  const clean = filePath.replace(/^\/+/, '');
  if (!clean) return false;
  if (IGNORED_SEGMENT_RE.test(clean)) return false;
  if (SECRET_FILE_RE.test(clean)) return false;
  if (LOCK_OR_BINARY_RE.test(clean)) return false;
  return true;
}

function scorePriorityPath(p: string): number {
  const lower = p.toLowerCase();
  const base = lower.split('/').pop() ?? lower;
  const depth = p.split('/').length;

  if (base === 'readme.md') return 0;
  if (base === 'package.json' || base === 'pyproject.toml' || base === 'cargo.toml' || base === 'go.mod') {
    return depth === 1 ? 1 : 5;
  }
  if (base === 'requirements.txt') return depth === 1 ? 2 : 6;
  if (
    base === 'app.tsx' ||
    base === 'app.jsx' ||
    base === 'app.ts' ||
    base === 'app.js' ||
    base === 'app.py' ||
    base === 'main.tsx' ||
    base === 'main.ts' ||
    base === 'main.py' ||
    base === 'server.py' ||
    base === 'server.ts' ||
    base === 'server.js' ||
    base === 'index.tsx' ||
    base === 'index.ts' ||
    base === 'index.js' ||
    base === 'index.html'
  ) {
    return 10 + depth;
  }
  if (base.startsWith('vite.config.') || base === 'tsconfig.json' || base === 'next.config.js' || base === 'next.config.ts') {
    return 18 + depth;
  }
  if (/\.(?:tsx?|jsx?|py|go|rs|java|kt|sql)$/i.test(lower)) {
    return 30 + depth * 5 + Math.min(20, Math.floor(p.length / 8));
  }
  if (/\.(?:md|json|yaml|yml|toml|css|html)$/i.test(lower)) {
    return 60 + depth * 5;
  }
  return 100 + depth * 5;
}

export function pickPriorityFiles(paths: string[], maxFiles = MAX_PRIORITY_FILES): string[] {
  return paths
    .filter(isTextSourcePath)
    .sort((a, b) => scorePriorityPath(a) - scorePriorityPath(b))
    .slice(0, maxFiles);
}

function formatTreeEntry(label: string, allPaths: string[]): AttachedFileContext {
  const shown = allPaths.slice(0, MAX_TREE_PATHS);
  const extra = allPaths.length > shown.length ? `\n... (+${allPaths.length - shown.length} more files)` : '';
  return {
    path: `REPO_STRUCTURE:${label}`,
    content: shown.join('\n') + extra,
  };
}

export interface LoadedRepoContext {
  files: AttachedFileContext[];
  loadedCount: number;
  totalFiles: number;
}

export async function loadGithubFileTree(projectId: string): Promise<string[]> {
  const intel = await authApi.projectIntelligence(projectId);
  return intel.nodes
    .filter((n) => n.type === 'file' && isTextSourcePath(n.path))
    .map((n) => n.path)
    .sort((a, b) => a.localeCompare(b));
}

export async function loadGithubRepoContext(
  projectId: string,
  fullName: string
): Promise<LoadedRepoContext> {
  const intel = await authApi.projectIntelligence(projectId);
  const allFilePaths = intel.nodes.filter((n) => n.type === 'file').map((n) => n.path);
  const priority = pickPriorityFiles(allFilePaths, MAX_PRIORITY_FILES);

  const files: AttachedFileContext[] = [formatTreeEntry(fullName, allFilePaths)];
  let totalChars = files[0].content.length;

  const settled = await Promise.allSettled(
    priority.map((p) => authApi.readProjectFile(projectId, p))
  );

  let loadedCount = 0;
  for (const res of settled) {
    if (res.status !== 'fulfilled') continue;
    if (totalChars >= MAX_TOTAL_CHARS) break;
    const budget = Math.min(MAX_FILE_CHARS, MAX_TOTAL_CHARS - totalChars);
    const trimmed = res.value.content.slice(0, budget);
    if (!trimmed.trim()) continue;
    files.push({
      path: `${fullName}/${res.value.path}`,
      content: trimmed,
    });
    totalChars += trimmed.length;
    loadedCount += 1;
  }

  return {
    files,
    loadedCount,
    totalFiles: allFilePaths.length,
  };
}

export async function loadLocalFolderContext(
  folderName: string,
  entries: LocalFileEntry[]
): Promise<LoadedRepoContext> {
  const fileEntries = entries.filter((e) => e.kind === 'file');
  const allFilePaths = fileEntries.map((e) => e.path);
  const priority = pickPriorityFiles(allFilePaths, MAX_PRIORITY_FILES);

  const files: AttachedFileContext[] = [formatTreeEntry(`${folderName} (local)`, allFilePaths)];
  let totalChars = files[0].content.length;
  let loadedCount = 0;

  for (const relPath of priority) {
    if (totalChars >= MAX_TOTAL_CHARS) break;
    const entry = fileEntries.find((e) => e.path === relPath);
    if (!entry) continue;
    try {
      const content = await readLocalFileText(entry.handle as FileSystemFileHandle);
      const budget = Math.min(MAX_FILE_CHARS, MAX_TOTAL_CHARS - totalChars);
      const trimmed = content.slice(0, budget);
      if (!trimmed.trim()) continue;
      files.push({ path: `${folderName}/${relPath}`, content: trimmed });
      totalChars += trimmed.length;
      loadedCount += 1;
    } catch {
      // Skip unreadable file
    }
  }

  return {
    files,
    loadedCount,
    totalFiles: allFilePaths.length,
  };
}
