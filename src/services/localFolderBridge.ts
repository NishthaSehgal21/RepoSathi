// Real local folder access via the browser File System Access API (Chrome / Edge).
// Never reads or writes anything without explicit user folder selection.

export interface LocalFileEntry {
  path: string;
  name: string;
  kind: 'file' | 'dir';
  handle: FileSystemFileHandle | FileSystemDirectoryHandle;
}

const SKIP_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  '.next',
  '.venv',
  '__pycache__',
  '.cache',
]);

const MAX_FILES = 350;

export function isLocalFolderSupported(): boolean {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window;
}

export async function pickLocalDirectory(): Promise<{
  name: string;
  handle: FileSystemDirectoryHandle;
}> {
  if (!isLocalFolderSupported()) {
    throw new Error(
      'Direct local folder editing requires Chrome or Edge (File System Access API).'
    );
  }
  const picker = (
    window as unknown as {
      showDirectoryPicker: (opts?: { mode?: string }) => Promise<FileSystemDirectoryHandle>;
    }
  ).showDirectoryPicker;
  const handle = await picker({ mode: 'readwrite' });
  return { name: handle.name, handle };
}

export async function scanLocalDirectory(
  root: FileSystemDirectoryHandle
): Promise<LocalFileEntry[]> {
  const entries: LocalFileEntry[] = [];

  async function walk(dir: FileSystemDirectoryHandle, prefix: string, depth: number) {
    if (entries.length >= MAX_FILES || depth > 5) return;
    const iter = (
      dir as unknown as {
        values: () => AsyncIterable<FileSystemFileHandle | FileSystemDirectoryHandle>;
      }
    ).values();
    const level: Array<FileSystemFileHandle | FileSystemDirectoryHandle> = [];
    for await (const item of iter) {
      level.push(item);
    }
    level.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'directory' ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    for (const item of level) {
      if (entries.length >= MAX_FILES) return;
      if (item.kind === 'directory') {
        if (SKIP_DIRS.has(item.name)) continue;
        const rel = prefix ? `${prefix}/${item.name}` : item.name;
        entries.push({ path: rel, name: item.name, kind: 'dir', handle: item });
        await walk(item, rel, depth + 1);
      } else {
        const rel = prefix ? `${prefix}/${item.name}` : item.name;
        entries.push({ path: rel, name: item.name, kind: 'file', handle: item });
      }
    }
  }

  await walk(root, '', 0);
  return entries;
}

export async function readLocalFileText(handle: FileSystemFileHandle): Promise<string> {
  const file = await handle.getFile();
  if (file.size > 500_000) {
    throw new Error(`File too large to open in editor (${Math.round(file.size / 1024)} KB).`);
  }
  return await file.text();
}

export async function writeLocalFileText(
  handle: FileSystemFileHandle,
  content: string
): Promise<void> {
  const writable = await (
    handle as unknown as {
      createWritable: () => Promise<{ write: (data: string) => Promise<void>; close: () => Promise<void> }>;
    }
  ).createWritable();
  await writable.write(content);
  await writable.close();
}

export async function writeLocalFileByPath(
  root: FileSystemDirectoryHandle,
  relPath: string,
  content: string
): Promise<FileSystemFileHandle> {
  const parts = relPath
    .replace(/\\/g, '/')
    .split('/')
    .map((p) => p.trim())
    .filter((p) => p && p !== '.');
  if (parts.length === 0 || parts.some((p) => p === '..')) {
    throw new Error('Invalid relative file path.');
  }
  let dir = root;
  for (let i = 0; i < parts.length - 1; i++) {
    dir = await dir.getDirectoryHandle(parts[i], { create: true });
  }
  const fileHandle = await dir.getFileHandle(parts[parts.length - 1], { create: true });
  await writeLocalFileText(fileHandle, content);
  return fileHandle;
}
