import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Check,
  ChevronDown,
  Code2,
  Columns2,
  Copy,
  ExternalLink,
  FileCode2,
  FilePlus2,
  FolderOpen,
  GitBranch,
  Globe,
  ImagePlus,
  Loader2,
  MessageSquare,
  PanelLeft,
  PanelRight,
  Paperclip,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings2,
  Square,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildModelSettings,
  BUILDER_PROVIDERS,
  getActiveModelLabel,
  loadAISettings,
  loadConfiguredModels,
  parseCodeBlocks,
  sendBuilderChat,
  type AttachedFileContext,
  type BuilderProviderId,
  type ChatImageAttachment,
  type ConfiguredAIModel,
  type LocalAISettings,
} from '../services/aiProviders';
import {
  createConversationObject,
  deleteRemoteConversation,
  fetchRemoteConversations,
  insertRemoteMessage,
  loadLocalConversations,
  makeMessageObject,
  saveLocalConversations,
  upsertRemoteConversation,
  type BuildChatMessage,
  type BuildConversation,
} from '../services/buildChatStore';
import {
  isLocalFolderSupported,
  pickLocalDirectory,
  readLocalFileText,
  scanLocalDirectory,
  writeLocalFileByPath,
  writeLocalFileText,
  type LocalFileEntry,
} from '../services/localFolderBridge';
import { authApi, type BackendProject } from '../services/authApi';
import {
  loadGithubFileTree,
  loadGithubRepoContext,
  loadLocalFolderContext,
} from '../services/repoContextLoader';
import type { ActiveRepoContext } from '../components/shell/AppShell';
import type { ActiveLocalProject } from '../App';
import { useAuth } from '../context/AuthContext';
import { MarkdownText } from '../components/ui/MarkdownText';
import { CodeBlockText } from '../components/ui/CodeBlockText';

interface HomePageProps {
  repoContext: ActiveRepoContext;
  projects: BackendProject[];
  localProject: ActiveLocalProject | null;
  onLocalProjectChange: (next: ActiveLocalProject | null) => void;
  initialPrompt?: string;
  onClearInitialPrompt?: () => void;
  onToast: (msg: string) => void;
}

type WorkbenchTab = 'files' | 'run' | 'preview';

type MentionedRepo =
  | {
      kind: 'github';
      key: string;
      projectId: string;
      name: string;
      fullName: string;
      status: 'loading' | 'ready' | 'error';
      loadedCount?: number;
      totalFiles?: number;
      error?: string;
    }
  | {
      kind: 'local';
      key: string;
      name: string;
      status: 'loading' | 'ready' | 'error';
      loadedCount?: number;
      totalFiles?: number;
      error?: string;
    };

interface MentionedGithubFile {
  projectId: string;
  repoName: string;
  fullName: string;
  path: string;
}

function getTrailingAtQuery(text: string): string | null {
  const m = text.match(/(?:^|\s)@([^\s@]*)$/);
  return m ? m[1] : null;
}

function replaceTrailingAtToken(text: string, replacement: string): string {
  return text.replace(/(^|\s)@[^\s@]*$/, `$1${replacement} `);
}

function parseDualLane(modelName?: string | null): { lane: 1 | 2 | null; label: string } {
  const raw = (modelName ?? '').trim();
  if (raw.startsWith('[AI 1] ')) return { lane: 1, label: raw.slice(7) };
  if (raw.startsWith('[AI 2] ')) return { lane: 2, label: raw.slice(7) };
  return { lane: null, label: raw };
}

interface DualModelOption {
  key: string;
  label: string;
  providerId: BuilderProviderId;
  modelEntry?: ConfiguredAIModel;
}

const MAX_CHAT_IMAGES = 4;
const MAX_IMAGE_DIM = 1280;

function compressImageFile(file: File): Promise<ChatImageAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.onload = () => {
      const rawUrl = String(reader.result ?? '');
      const img = new Image();
      img.onerror = () => reject(new Error(`Unsupported image file: ${file.name}`));
      img.onload = () => {
        const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(img.width || 1, img.height || 1));
        const width = Math.max(1, Math.round((img.width || 1) * scale));
        const height = Math.max(1, Math.round((img.height || 1) * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ name: file.name || 'image.png', mimeType: file.type || 'image/png', dataUrl: rawUrl });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const keepPng = file.type === 'image/png' && file.size <= 350_000;
        const mimeType = keepPng ? 'image/png' : 'image/jpeg';
        const dataUrl = keepPng
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', 0.82);
        resolve({
          name: file.name || (keepPng ? 'screenshot.png' : 'photo.jpg'),
          mimeType,
          dataUrl,
        });
      };
      img.src = rawUrl;
    };
    reader.readAsDataURL(file);
  });
}

function formatShortTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return 'now';
  const m = Math.floor(diffSec / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

function splitMessageSegments(content: string): Array<
  | { type: 'text'; text: string }
  | { type: 'code'; language: string; filePath: string | null; code: string }
> {
  const segments: Array<
    | { type: 'text'; text: string }
    | { type: 'code'; language: string; filePath: string | null; code: string }
  > = [];
  const regex = /```([^\n`]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(content)) !== null) {
    if (m.index > lastIndex) {
      segments.push({ type: 'text', text: content.slice(lastIndex, m.index) });
    }
    const parsed = parseCodeBlocks(m[0])[0];
    segments.push({
      type: 'code',
      language: parsed?.language || '',
      filePath: parsed?.filePath || null,
      code: m[2],
    });
    lastIndex = m.index + m[0].length;
  }
  if (lastIndex < content.length) {
    segments.push({ type: 'text', text: content.slice(lastIndex) });
  }
  return segments;
}

export function HomePage({
  repoContext,
  projects,
  localProject,
  onLocalProjectChange,
  initialPrompt,
  onClearInitialPrompt,
  onToast,
}: HomePageProps) {
  const { user, backendOnline } = useAuth();

  // Slide panels
  const [chatsOpen, setChatsOpen] = useState(true);
  const [workbenchOpen, setWorkbenchOpen] = useState(false);
  const [workbenchTab, setWorkbenchTab] = useState<WorkbenchTab>('files');

  // AI settings & real added models registry (synced on focus & dropdown open)
  const [aiSettings, setAiSettings] = useState<LocalAISettings>(() => loadAISettings());
  const [configuredModels, setConfiguredModels] = useState<ConfiguredAIModel[]>(() =>
    loadConfiguredModels()
  );
  const [selectedModelId, setSelectedModelId] = useState<string | null>(() => {
    const enabled = loadConfiguredModels().filter((m) => (m.enabled ?? true) && m.providerId !== 'local_ollama');
    const def = enabled.find((m) => m.isDefault);
    return def?.id ?? null;
  });
  useEffect(() => {
    const sync = () => {
      setAiSettings(loadAISettings());
      setConfiguredModels(loadConfiguredModels());
    };
    window.addEventListener('focus', sync);
    return () => window.removeEventListener('focus', sync);
  }, []);

  // Multi-project conversation history
  const [conversations, setConversations] = useState<BuildConversation[]>(() =>
    loadLocalConversations()
  );
  const [activeChatId, setActiveChatId] = useState<string | null>(() => {
    const list = loadLocalConversations();
    return list[0]?.id ?? null;
  });
  const [chatSearch, setChatSearch] = useState('');
  const [chatProjectFilter, setChatProjectFilter] = useState<string>('all');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  // Per-chat drafts & UI states
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [pendingProvider, setPendingProvider] = useState<BuilderProviderId>('local_ollama');
  const [pendingProjectLabel, setPendingProjectLabel] = useState<string>(
    repoContext.isLive ? repoContext.fullName : 'Local workspace'
  );
  const [pendingProjectId, setPendingProjectId] = useState<string | null>(
    repoContext.projectId
  );
  const [sending, setSending] = useState(false);
  const [loadingContextLabel, setLoadingContextLabel] = useState<string | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [providerMenuOpen, setProviderMenuOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [attachedPaths, setAttachedPaths] = useState<string[]>([]);
  const [attachedImages, setAttachedImages] = useState<ChatImageAttachment[]>([]);
  const [draggingImage, setDraggingImage] = useState(false);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Dual AI mode: assign different tasks to 2 AIs inside the same chat in parallel
  const [dualMode, setDualMode] = useState(false);
  const [dualDraft1, setDualDraft1] = useState('');
  const [dualDraft2, setDualDraft2] = useState('');
  const [dualSlot1Key, setDualSlot1Key] = useState<string>('local_ollama');
  const [dualSlot2Key, setDualSlot2Key] = useState<string>('');
  const [dualSending1, setDualSending1] = useState(false);
  const [dualSending2, setDualSending2] = useState(false);
  const [dualError1, setDualError1] = useState<string | null>(null);
  const [dualError2, setDualError2] = useState<string | null>(null);
  const [mentionTarget, setMentionTarget] = useState<'single' | 'dual1' | 'dual2'>('single');

  // @ mention repo / file picker state (read-only real context attached straight to chat)
  const [mentionedRepos, setMentionedRepos] = useState<MentionedRepo[]>([]);
  const [mentionedRepoFiles, setMentionedRepoFiles] = useState<MentionedGithubFile[]>([]);
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState('');
  const [mentionMode, setMentionMode] = useState<'root' | 'files'>('root');
  const [mentionActiveProject, setMentionActiveProject] = useState<BackendProject | null>(null);
  const [mentionFileTree, setMentionFileTree] = useState<string[]>([]);
  const [mentionTreeLoading, setMentionTreeLoading] = useState(false);
  const [mentionTreeError, setMentionTreeError] = useState<string | null>(null);
  const [mentionFileFilter, setMentionFileFilter] = useState('');
  const [mentionHighlightIdx, setMentionHighlightIdx] = useState(0);

  const repoContextCacheRef = useRef<Map<string, AttachedFileContext[]>>(new Map());
  const repoFileCacheRef = useRef<Map<string, string>>(new Map());
  const composerControlsRef = useRef<HTMLDivElement>(null);
  const composerFormRef = useRef<HTMLFormElement>(null);
  const composerTextareaRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Local Folder Editor (real File System Access API, lifted to App so Projects sees it)
  const dirHandle = localProject?.handle ?? null;
  const dirName = localProject?.name ?? null;
  const dirEntries = localProject?.entries ?? [];
  const [fileFilter, setFileFilter] = useState('');
  const [openFilePath, setOpenFilePath] = useState<string | null>(null);
  const [openFileHandle, setOpenFileHandle] = useState<FileSystemFileHandle | null>(null);
  const [editorText, setEditorText] = useState('');
  const [savedEditorText, setSavedEditorText] = useState('');
  const [newFileName, setNewFileName] = useState('');
  const [newFileOpen, setNewFileOpen] = useState(false);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [savingFile, setSavingFile] = useState(false);

  // Local Runner bridge (scripts/local-runner.mjs on 127.0.0.1:4177)
  const [runnerUrl, setRunnerUrl] = useState('http://127.0.0.1:4177');
  const [runnerToken, setRunnerToken] = useState('');
  const [runnerConnected, setRunnerConnected] = useState(false);
  const [runnerCwd, setRunnerCwd] = useState('');
  const [runnerCmd, setRunnerCmd] = useState('npm run dev');
  const [runnerRunning, setRunnerRunning] = useState(false);
  const [runnerOutput, setRunnerOutput] = useState('');
  const [runnerError, setRunnerError] = useState<string | null>(null);

  // Local Preview iframe
  const [previewUrlInput, setPreviewUrlInput] = useState('http://localhost:3000');
  const [previewUrl, setPreviewUrl] = useState('');
  const [previewNonce, setPreviewNonce] = useState(0);

  // Save conversations locally on change
  useEffect(() => {
    saveLocalConversations(conversations);
  }, [conversations]);

  // Load remote Supabase conversations when signed in
  useEffect(() => {
    if (!user || !backendOnline) return;
    let alive = true;
    fetchRemoteConversations()
      .then((remote) => {
        if (!alive || remote.length === 0) return;
        setConversations((prev) => {
          const map = new Map<string, BuildConversation>();
          for (const c of prev) map.set(c.id, c);
          for (const r of remote) map.set(r.id, r);
          return Array.from(map.values()).sort(
            (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
          );
        });
        setActiveChatId((prev) => prev ?? remote[0]?.id ?? null);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [user, backendOnline]);

  // Close composer popovers on outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (composerControlsRef.current && !composerControlsRef.current.contains(target)) {
        setProviderMenuOpen(false);
        setAttachMenuOpen(false);
      }
      if (composerFormRef.current && !composerFormRef.current.contains(target)) {
        setMentionOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  const activeChat = useMemo(
    () => conversations.find((c) => c.id === activeChatId) ?? null,
    [conversations, activeChatId]
  );

  // Keep draft synced when coming from Projects ("Ask about this project" / next steps)
  useEffect(() => {
    if (!initialPrompt) return;
    const key = activeChat?.id ?? '__new__';
    setDrafts((prev) => ({ ...prev, [key]: initialPrompt }));
    if (repoContext.isLive) {
      setPendingProjectId(repoContext.projectId);
      setPendingProjectLabel(repoContext.fullName);
    }
    onClearInitialPrompt?.();
  }, [initialPrompt, activeChat?.id, repoContext.isLive, repoContext.projectId, repoContext.fullName, onClearInitialPrompt]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat?.messages.length, sending]);

  // Poll local runner when connected
  useEffect(() => {
    if (!runnerConnected || !runnerToken.trim()) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const res = await fetch(`${runnerUrl.replace(/\/+$/, '')}/api/status`, {
          headers: { 'X-RepoSathi-Token': runnerToken.trim() },
        });
        if (!res.ok) {
          if (res.status === 401) {
            setRunnerConnected(false);
            setRunnerError('Pairing token rejected. Copy the token printed by npm run runner.');
          }
          return;
        }
        const data = (await res.json()) as {
          running: boolean;
          output: string;
        };
        if (cancelled) return;
        setRunnerRunning(Boolean(data.running));
        setRunnerOutput(data.output || '');
      } catch {
        if (!cancelled) {
          setRunnerConnected(false);
        }
      }
    };
    void poll();
    const timer = window.setInterval(poll, 700);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [runnerConnected, runnerToken, runnerUrl]);

  const enabledCloudModels = useMemo(
    () =>
      configuredModels.filter(
        (m) => (m.enabled ?? true) && m.providerId !== 'local_ollama' && m.providerId !== 'manual_chatbot'
      ),
    [configuredModels]
  );

  const dualModelOptions = useMemo<DualModelOption[]>(() => {
    const opts: DualModelOption[] = [];
    if (aiSettings.ollamaEnabled !== false) {
      opts.push({
        key: 'local_ollama',
        label: `Local Ollama (${aiSettings.ollamaModel || 'Ollama'})`,
        providerId: 'local_ollama',
      });
    }
    for (const m of enabledCloudModels) {
      opts.push({
        key: `mdl:${m.id}`,
        label: `${m.displayName} · ${m.modelId}`,
        providerId: m.providerId,
        modelEntry: m,
      });
    }
    opts.push({
      key: 'manual_chatbot',
      label: 'Manual copy / paste',
      providerId: 'manual_chatbot',
    });
    return opts;
  }, [aiSettings.ollamaEnabled, aiSettings.ollamaModel, enabledCloudModels]);

  const resolvedSlot1 = useMemo(
    () => dualModelOptions.find((o) => o.key === dualSlot1Key) ?? dualModelOptions[0],
    [dualModelOptions, dualSlot1Key]
  );
  const resolvedSlot2 = useMemo(
    () =>
      dualModelOptions.find((o) => o.key === dualSlot2Key) ??
      dualModelOptions[1] ??
      dualModelOptions[0],
    [dualModelOptions, dualSlot2Key]
  );

  const resolveFreshDualTarget = (slotKey: string) => {
    const freshSettings = loadAISettings();
    const freshModels = loadConfiguredModels();
    if (slotKey === 'local_ollama') {
      return {
        providerId: 'local_ollama' as BuilderProviderId,
        settings: freshSettings,
        modelOverride: freshSettings.ollamaModel || undefined,
        displayLabel: `Local Ollama (${freshSettings.ollamaModel || 'Ollama'})`,
      };
    }
    if (slotKey === 'manual_chatbot') {
      return {
        providerId: 'manual_chatbot' as BuilderProviderId,
        settings: freshSettings,
        modelOverride: undefined,
        displayLabel: 'Manual copy / paste',
      };
    }
    const id = slotKey.startsWith('mdl:') ? slotKey.slice(4) : '';
    const entry = freshModels.find((m) => (m.enabled ?? true) && m.id === id);
    if (entry) {
      return {
        providerId: entry.providerId,
        settings: buildModelSettings(entry, freshSettings),
        modelOverride: entry.modelId,
        displayLabel: `${entry.displayName} · ${entry.modelId}`,
      };
    }
    return {
      providerId: 'local_ollama' as BuilderProviderId,
      settings: freshSettings,
      modelOverride: freshSettings.ollamaModel || undefined,
      displayLabel: `Local Ollama (${freshSettings.ollamaModel || 'Ollama'})`,
    };
  };
  const activeConfiguredModel = useMemo(
    () =>
      enabledCloudModels.find((m) => m.id === selectedModelId) ??
      enabledCloudModels.find((m) => m.isDefault && m.providerId === (activeChat?.providerId ?? pendingProvider)) ??
      enabledCloudModels.find((m) => m.providerId === (activeChat?.providerId ?? pendingProvider)) ??
      null,
    [enabledCloudModels, selectedModelId, activeChat?.providerId, pendingProvider]
  );
  const currentProvider: BuilderProviderId = activeChat?.providerId ?? pendingProvider;
  const currentModelLabel =
    currentProvider !== 'local_ollama' && currentProvider !== 'manual_chatbot' && activeConfiguredModel
      ? `${activeConfiguredModel.displayName} · ${activeConfiguredModel.modelId}`
      : getActiveModelLabel(currentProvider, aiSettings);
  const currentDraftKey = activeChat?.id ?? '__new__';
  const currentDraft = drafts[currentDraftKey] ?? '';
  const currentProjectLabel = activeChat?.projectLabel ?? (dirName || pendingProjectLabel);
  const isDirty = openFilePath !== null && editorText !== savedEditorText;

  const projectFilterOptions = useMemo(() => {
    const labels = new Set<string>();
    if (dirName) labels.add(dirName);
    for (const p of projects) labels.add(p.full_name);
    for (const c of conversations) labels.add(c.projectLabel);
    return Array.from(labels).sort();
  }, [dirName, projects, conversations]);

  const filteredConversations = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    return conversations.filter((c) => {
      if (chatProjectFilter !== 'all' && c.projectLabel !== chatProjectFilter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.projectLabel.toLowerCase().includes(q) ||
        c.modelName.toLowerCase().includes(q)
      );
    });
  }, [conversations, chatSearch, chatProjectFilter]);

  const filteredLocalFiles = useMemo(() => {
    const q = fileFilter.trim().toLowerCase();
    return dirEntries.filter(
      (e) => e.kind === 'file' && (!q || e.path.toLowerCase().includes(q))
    );
  }, [dirEntries, fileFilter]);

  const handleNewChat = (projectOverride?: { id: string | null; label: string }) => {
    const projLabel =
      projectOverride?.label ??
      dirName ??
      (repoContext.isLive ? repoContext.fullName : 'Local workspace');
    const projId = projectOverride?.id ?? (dirName ? null : repoContext.projectId);
    const conv = createConversationObject({
      projectId: projId,
      projectLabel: projLabel,
      providerId: currentProvider,
      modelName: getActiveModelLabel(currentProvider, aiSettings),
    });
    setConversations((prev) => [conv, ...prev]);
    setActiveChatId(conv.id);
    setSendError(null);
    if (user && backendOnline) {
      void upsertRemoteConversation(conv).catch(() => {});
    }
  };

  const handleChangeProvider = (nextProvider: BuilderProviderId, modelEntry?: ConfiguredAIModel) => {
    const freshSettings = loadAISettings();
    setAiSettings(freshSettings);
    const nextModel = modelEntry
      ? `${modelEntry.displayName} · ${modelEntry.modelId}`
      : getActiveModelLabel(nextProvider, freshSettings);
    setSelectedModelId(modelEntry?.id ?? null);
    setProviderMenuOpen(false);
    if (!activeChat) {
      setPendingProvider(nextProvider);
      return;
    }
    const updated: BuildConversation = {
      ...activeChat,
      providerId: nextProvider,
      modelName: nextModel,
      updatedAt: new Date().toISOString(),
    };
    setConversations((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    if (user && backendOnline) {
      void upsertRemoteConversation(updated).catch(() => {});
    }
  };

  const handleChangeChatProject = (label: string, id: string | null) => {
    if (!activeChat) {
      setPendingProjectLabel(label);
      setPendingProjectId(id);
      return;
    }
    const updated: BuildConversation = {
      ...activeChat,
      projectId: id,
      projectLabel: label,
      updatedAt: new Date().toISOString(),
    };
    setConversations((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
    if (user && backendOnline) {
      void upsertRemoteConversation(updated).catch(() => {});
    }
  };

  const handleDeleteChat = (id: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      if (activeChatId === id) {
        setActiveChatId(next[0]?.id ?? null);
      }
      return next;
    });
    if (user && backendOnline) {
      void deleteRemoteConversation(id).catch(() => {});
    }
    onToast('Deleted conversation.');
  };

  const commitRename = (id: string) => {
    const trimmed = renameDraft.trim();
    setRenamingId(null);
    if (!trimmed) return;
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const updated = { ...c, title: trimmed, updatedAt: new Date().toISOString() };
        if (user && backendOnline) void upsertRemoteConversation(updated).catch(() => {});
        return updated;
      })
    );
  };

  const closeMentionMenu = () => {
    setMentionOpen(false);
    setMentionMode('root');
    setMentionActiveProject(null);
    setMentionFileFilter('');
    setMentionTreeError(null);
    setMentionHighlightIdx(0);
  };

  const replaceActiveMentionToken = (replacement: string) => {
    if (mentionTarget === 'dual1') {
      setDualDraft1((prev) => replaceTrailingAtToken(prev, replacement));
    } else if (mentionTarget === 'dual2') {
      setDualDraft2((prev) => replaceTrailingAtToken(prev, replacement));
    } else {
      setDrafts((prev) => ({
        ...prev,
        [currentDraftKey]: replaceTrailingAtToken(prev[currentDraftKey] ?? '', replacement),
      }));
    }
  };

  const attachGithubRepoMention = async (p: BackendProject, fromTyping: boolean) => {
    const key = `gh:${p.id}`;
    if (fromTyping) {
      replaceActiveMentionToken(`@${p.name}`);
    }
    closeMentionMenu();
    if (mentionTarget === 'single') composerTextareaRef.current?.focus();

    setMentionedRepos((prev) => {
      if (prev.some((r) => r.key === key)) return prev;
      return [
        ...prev,
        {
          kind: 'github',
          key,
          projectId: p.id,
          name: p.name,
          fullName: p.full_name,
          status: 'loading',
        },
      ];
    });

    if (repoContextCacheRef.current.has(key)) {
      const cached = repoContextCacheRef.current.get(key) ?? [];
      setMentionedRepos((prev) =>
        prev.map((r) =>
          r.key === key
            ? { ...r, status: 'ready', loadedCount: Math.max(0, cached.length - 1) }
            : r
        )
      );
      return;
    }

    try {
      const loaded = await loadGithubRepoContext(p.id, p.full_name);
      repoContextCacheRef.current.set(key, loaded.files);
      setMentionedRepos((prev) =>
        prev.map((r) =>
          r.key === key
            ? {
                ...r,
                status: 'ready',
                loadedCount: loaded.loadedCount,
                totalFiles: loaded.totalFiles,
              }
            : r
        )
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load repository files.';
      setMentionedRepos((prev) =>
        prev.map((r) => (r.key === key ? { ...r, status: 'error', error: msg } : r))
      );
    }
  };

  const attachLocalFolderMention = async (fromTyping: boolean) => {
    if (!dirName) return;
    const key = `local:${dirName}`;
    if (fromTyping) {
      replaceActiveMentionToken(`@${dirName}`);
    }
    closeMentionMenu();
    if (mentionTarget === 'single') composerTextareaRef.current?.focus();

    setMentionedRepos((prev) => {
      if (prev.some((r) => r.key === key)) return prev;
      return [...prev, { kind: 'local', key, name: dirName, status: 'loading' }];
    });

    try {
      const loaded = await loadLocalFolderContext(dirName, dirEntries);
      repoContextCacheRef.current.set(key, loaded.files);
      setMentionedRepos((prev) =>
        prev.map((r) =>
          r.key === key
            ? {
                ...r,
                status: 'ready',
                loadedCount: loaded.loadedCount,
                totalFiles: loaded.totalFiles,
              }
            : r
        )
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to read local folder.';
      setMentionedRepos((prev) =>
        prev.map((r) => (r.key === key ? { ...r, status: 'error', error: msg } : r))
      );
    }
  };

  const openMentionFilesForProject = async (p: BackendProject) => {
    setMentionMode('files');
    setMentionActiveProject(p);
    setMentionFileFilter('');
    setMentionFileTree([]);
    setMentionTreeError(null);
    setMentionTreeLoading(true);
    try {
      const tree = await loadGithubFileTree(p.id);
      setMentionFileTree(tree);
    } catch (err) {
      setMentionTreeError(err instanceof Error ? err.message : 'Could not load file tree.');
    } finally {
      setMentionTreeLoading(false);
    }
  };

  const toggleMentionGithubFile = (p: BackendProject, filePath: string) => {
    setMentionedRepoFiles((prev) => {
      const exists = prev.some((f) => f.projectId === p.id && f.path === filePath);
      if (exists) {
        return prev.filter((f) => !(f.projectId === p.id && f.path === filePath));
      }
      return [
        ...prev,
        { projectId: p.id, repoName: p.name, fullName: p.full_name, path: filePath },
      ];
    });
  };

  const filteredMentionOptions = useMemo(() => {
    const q = mentionQuery.trim().toLowerCase();
    const items: Array<
      | { kind: 'local'; name: string }
      | { kind: 'github'; project: BackendProject }
    > = [];
    if (dirName && (!q || dirName.toLowerCase().includes(q) || 'local'.includes(q))) {
      items.push({ kind: 'local', name: dirName });
    }
    for (const p of projects) {
      if (
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.full_name.toLowerCase().includes(q)
      ) {
        items.push({ kind: 'github', project: p });
      }
    }
    return items;
  }, [dirName, projects, mentionQuery]);

  const gatherAttachedFiles = async (): Promise<AttachedFileContext[]> => {
    const out: AttachedFileContext[] = [];
    const seen = new Set<string>();
    const pushUnique = (item: AttachedFileContext) => {
      if (seen.has(item.path)) return;
      seen.add(item.path);
      out.push(item);
    };

    // 1. Mentioned full repos (tree + key source files)
    for (const repo of mentionedRepos) {
      const cached = repoContextCacheRef.current.get(repo.key);
      if (cached) {
        cached.forEach(pushUnique);
        continue;
      }
      if (repo.kind === 'github') {
        setLoadingContextLabel(`Reading @${repo.name} files...`);
        try {
          const loaded = await loadGithubRepoContext(repo.projectId, repo.fullName);
          repoContextCacheRef.current.set(repo.key, loaded.files);
          loaded.files.forEach(pushUnique);
        } catch {
          // Skip failed repo context cleanly
        }
      } else if (repo.kind === 'local' && dirName) {
        setLoadingContextLabel(`Reading @${repo.name} folder...`);
        try {
          const loaded = await loadLocalFolderContext(dirName, dirEntries);
          repoContextCacheRef.current.set(repo.key, loaded.files);
          loaded.files.forEach(pushUnique);
        } catch {
          // Skip failed local folder
        }
      }
    }

    // 2. Mentioned specific GitHub repo files
    for (const mf of mentionedRepoFiles) {
      const cacheKey = `${mf.projectId}:${mf.path}`;
      let content = repoFileCacheRef.current.get(cacheKey);
      if (content === undefined) {
        setLoadingContextLabel(`Reading @${mf.repoName}/${mf.path}...`);
        try {
          const fileRes = await authApi.readProjectFile(mf.projectId, mf.path);
          content = fileRes.content;
          repoFileCacheRef.current.set(cacheKey, content);
        } catch {
          continue;
        }
      }
      pushUnique({ path: `${mf.fullName}/${mf.path}`, content });
    }

    // 3. Local attached files from paperclip
    for (const p of attachedPaths) {
      if (p === openFilePath && openFileHandle) {
        pushUnique({ path: p, content: editorText });
        continue;
      }
      const entry = dirEntries.find((e) => e.kind === 'file' && e.path === p);
      if (entry && entry.kind === 'file') {
        try {
          const text = await readLocalFileText(entry.handle as FileSystemFileHandle);
          pushUnique({ path: p, content: text });
        } catch {
          // Skip unreadable file
        }
      }
    }

    setLoadingContextLabel(null);
    return out;
  };

  const handleAddImageFiles = async (files: FileList | File[]) => {
    const incoming = Array.from(files).filter((f) => f.type.startsWith('image/'));
    if (incoming.length === 0) {
      setSendError('Only image files (PNG, JPG, WebP, GIF) can be inserted as photos.');
      return;
    }
    const remaining = MAX_CHAT_IMAGES - attachedImages.length;
    if (remaining <= 0) {
      setSendError(`You can attach up to ${MAX_CHAT_IMAGES} images per message.`);
      return;
    }
    setSendError(null);
    const slice = incoming.slice(0, remaining);
    try {
      const processed = await Promise.all(slice.map(compressImageFile));
      setAttachedImages((prev) => [...prev, ...processed].slice(0, MAX_CHAT_IMAGES));
      if (incoming.length > remaining) {
        onToast(`Attached ${remaining} image(s) (max ${MAX_CHAT_IMAGES} per message).`);
      }
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'Could not load image.');
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const rawText = currentDraft.trim();
    if ((!rawText && attachedImages.length === 0) || sending) return;
    const text = rawText || 'Please analyze the attached image.';
    const imagesToSend = attachedImages;
    setSendError(null);

    let targetChat = activeChat;
    if (!targetChat) {
      targetChat = createConversationObject({
        projectId: dirName ? null : pendingProjectId,
        projectLabel: dirName || pendingProjectLabel || 'Local workspace',
        providerId: currentProvider,
        modelName: getActiveModelLabel(currentProvider, aiSettings),
        title: text.slice(0, 42) + (text.length > 42 ? '…' : ''),
      });
    } else if (targetChat.messages.length === 0 && targetChat.title === 'New build chat') {
      targetChat = {
        ...targetChat,
        title: text.slice(0, 42) + (text.length > 42 ? '…' : ''),
      };
    }

    const userMsg = makeMessageObject({
      role: 'user',
      content: text,
      attachedFiles: [
        ...attachedPaths,
        ...imagesToSend.map((img) => img.name),
      ],
      images: imagesToSend,
    });

    const convWithUser: BuildConversation = {
      ...targetChat,
      providerId: currentProvider,
      modelName: getActiveModelLabel(currentProvider, aiSettings),
      updatedAt: userMsg.createdAt,
      messages: [...targetChat.messages, userMsg],
    };

    setConversations((prev) => {
      const exists = prev.some((c) => c.id === convWithUser.id);
      const next = exists
        ? prev.map((c) => (c.id === convWithUser.id ? convWithUser : c))
        : [convWithUser, ...prev];
      return next.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    });
    setActiveChatId(convWithUser.id);
    setDrafts((prev) => ({ ...prev, [currentDraftKey]: '', [convWithUser.id]: '' }));

    if (user && backendOnline) {
      void upsertRemoteConversation(convWithUser)
        .then(() => insertRemoteMessage(convWithUser.id, userMsg))
        .catch(() => {});
    }

    setSending(true);
    try {
      const freshSettings = loadAISettings();
      const freshModels = loadConfiguredModels();
      const targetModel =
        currentProvider !== 'local_ollama' && currentProvider !== 'manual_chatbot'
          ? freshModels.find(
              (m) =>
                (m.enabled ?? true) &&
                m.id === selectedModelId &&
                m.providerId === currentProvider
            ) ??
            freshModels.find(
              (m) => (m.enabled ?? true) && m.isDefault && m.providerId === currentProvider
            ) ??
            freshModels.find((m) => (m.enabled ?? true) && m.providerId === currentProvider)
          : null;
      const fileContexts = await gatherAttachedFiles();
      const reply = await sendBuilderChat({
        providerId: currentProvider,
        settings: targetModel ? buildModelSettings(targetModel, freshSettings) : freshSettings,
        projectLabel: convWithUser.projectLabel,
        messages: convWithUser.messages.map((m) => ({
          role: m.role,
          content: m.content,
          images: m.images,
        })),
        attachedFiles: fileContexts,
        modelOverride: targetModel?.modelId,
      });
      const assistantMsg = makeMessageObject({
        role: 'assistant',
        content: reply.content,
        providerId: currentProvider,
        modelName: reply.modelName,
      });
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== convWithUser.id) return c;
          const updated: BuildConversation = {
            ...c,
            modelName: reply.modelName,
            updatedAt: assistantMsg.createdAt,
            messages: [...c.messages, assistantMsg],
          };
          if (user && backendOnline) {
            void upsertRemoteConversation(updated)
              .then(() => insertRemoteMessage(updated.id, assistantMsg))
              .catch(() => {});
          }
          return updated;
        })
      );
      setAttachedPaths([]);
      setAttachedImages([]);
    } catch (err) {
      setSendError(err instanceof Error ? err.message : 'AI request failed.');
    } finally {
      setLoadingContextLabel(null);
      setSending(false);
    }
  };

  const handleDualSend = async (slots: Array<1 | 2>) => {
    const tasks: Array<{ lane: 1 | 2; text: string; slotKey: string }> = [];
    for (const lane of slots) {
      if ((lane === 1 && dualSending1) || (lane === 2 && dualSending2)) continue;
      const raw = (lane === 1 ? dualDraft1 : dualDraft2).trim();
      if (!raw && attachedImages.length === 0) continue;
      tasks.push({
        lane,
        text: raw || 'Please analyze the attached image.',
        slotKey: lane === 1 ? resolvedSlot1.key : resolvedSlot2.key,
      });
    }
    if (tasks.length === 0) return;

    const imagesToSend = attachedImages;
    setSendError(null);
    if (tasks.some((t) => t.lane === 1)) setDualError1(null);
    if (tasks.some((t) => t.lane === 2)) setDualError2(null);

    const targets = tasks.map((t) => ({ ...t, resolved: resolveFreshDualTarget(t.slotKey) }));

    let targetChat = activeChat;
    if (!targetChat) {
      targetChat = createConversationObject({
        projectId: dirName ? null : pendingProjectId,
        projectLabel: dirName || pendingProjectLabel || 'Local workspace',
        providerId: targets[0].resolved.providerId,
        modelName: 'Dual AI',
        title: tasks[0].text.slice(0, 42) + (tasks[0].text.length > 42 ? '…' : ''),
      });
    } else if (targetChat.messages.length === 0 && targetChat.title === 'New build chat') {
      targetChat = {
        ...targetChat,
        title: tasks[0].text.slice(0, 42) + (tasks[0].text.length > 42 ? '…' : ''),
      };
    }

    const userMsgs = targets.map((t) =>
      makeMessageObject({
        role: 'user',
        content: t.text,
        providerId: t.resolved.providerId,
        modelName: `[AI ${t.lane}] ${t.resolved.displayLabel}`,
        attachedFiles: [...attachedPaths, ...imagesToSend.map((img) => img.name)],
        images: imagesToSend,
      })
    );

    const convWithUsers: BuildConversation = {
      ...targetChat,
      updatedAt: userMsgs[userMsgs.length - 1].createdAt,
      messages: [...targetChat.messages, ...userMsgs],
    };

    setConversations((prev) => {
      const exists = prev.some((c) => c.id === convWithUsers.id);
      const next = exists
        ? prev.map((c) => (c.id === convWithUsers.id ? convWithUsers : c))
        : [convWithUsers, ...prev];
      return next.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
    });
    setActiveChatId(convWithUsers.id);
    if (tasks.some((t) => t.lane === 1)) setDualDraft1('');
    if (tasks.some((t) => t.lane === 2)) setDualDraft2('');
    setAttachedPaths([]);
    setAttachedImages([]);

    if (user && backendOnline) {
      void upsertRemoteConversation(convWithUsers)
        .then(async () => {
          for (const um of userMsgs) await insertRemoteMessage(convWithUsers.id, um);
        })
        .catch(() => {});
    }

    if (tasks.some((t) => t.lane === 1)) setDualSending1(true);
    if (tasks.some((t) => t.lane === 2)) setDualSending2(true);

    const fileContexts = await gatherAttachedFiles();
    const baseHistory = targetChat.messages.map((m) => ({
      role: m.role,
      content: m.content,
      images: m.images,
    }));

    await Promise.allSettled(
      targets.map(async (t, idx) => {
        try {
          const reply = await sendBuilderChat({
            providerId: t.resolved.providerId,
            settings: t.resolved.settings,
            projectLabel: convWithUsers.projectLabel,
            messages: [
              ...baseHistory,
              { role: 'user', content: t.text, images: imagesToSend },
            ],
            attachedFiles: fileContexts,
            modelOverride: t.resolved.modelOverride,
          });
          const assistantMsg = makeMessageObject({
            role: 'assistant',
            content: reply.content,
            providerId: t.resolved.providerId,
            modelName: `[AI ${t.lane}] ${reply.modelName}`,
          });
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== convWithUsers.id) return c;
              const updated: BuildConversation = {
                ...c,
                updatedAt: assistantMsg.createdAt,
                messages: [...c.messages, assistantMsg],
              };
              if (user && backendOnline) {
                void upsertRemoteConversation(updated)
                  .then(() => insertRemoteMessage(updated.id, assistantMsg))
                  .catch(() => {});
              }
              return updated;
            })
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : `AI ${t.lane} request failed.`;
          if (t.lane === 1) setDualError1(msg);
          else setDualError2(msg);
          void idx;
        } finally {
          if (t.lane === 1) setDualSending1(false);
          else setDualSending2(false);
        }
      })
    );
    setLoadingContextLabel(null);
  };

  // Local folder actions
  const handleOpenFolder = async () => {
    setEditorError(null);
    try {
      const { name, handle } = await pickLocalDirectory();
      const entries = await scanLocalDirectory(handle);
      onLocalProjectChange({
        name,
        handle,
        entries,
        lastRefreshedAt: Math.floor(Date.now() / 1000),
      });
      setOpenFilePath(null);
      setOpenFileHandle(null);
      setEditorText('');
      setSavedEditorText('');
      setWorkbenchOpen(true);
      setWorkbenchTab('files');
      onToast(`Opened local folder: ${name}`);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setEditorError(err instanceof Error ? err.message : 'Failed to open folder.');
    }
  };

  const handleRefreshFolder = async () => {
    if (!dirHandle || !dirName) return;
    try {
      const entries = await scanLocalDirectory(dirHandle);
      onLocalProjectChange({
        name: dirName,
        handle: dirHandle,
        entries,
        lastRefreshedAt: Math.floor(Date.now() / 1000),
      });
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Refresh failed.');
    }
  };

  const handleSelectFile = async (entry: LocalFileEntry) => {
    if (entry.kind !== 'file') return;
    setEditorError(null);
    try {
      const content = await readLocalFileText(entry.handle as FileSystemFileHandle);
      setOpenFilePath(entry.path);
      setOpenFileHandle(entry.handle as FileSystemFileHandle);
      setEditorText(content);
      setSavedEditorText(content);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Unable to read file.');
    }
  };

  const handleSaveFile = useCallback(async () => {
    if (!openFileHandle || !openFilePath) return;
    setSavingFile(true);
    setEditorError(null);
    try {
      await writeLocalFileText(openFileHandle, editorText);
      setSavedEditorText(editorText);
      onToast(`Saved ${openFilePath}`);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Failed to save file.');
    } finally {
      setSavingFile(false);
    }
  }, [openFileHandle, openFilePath, editorText, onToast]);

  const handleCreateFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirHandle || !newFileName.trim()) return;
    setEditorError(null);
    try {
      const rel = newFileName.trim().replace(/^\/+/, '');
      const fh = await writeLocalFileByPath(dirHandle, rel, '');
      const refreshed = await scanLocalDirectory(dirHandle);
      if (dirName) {
        onLocalProjectChange({
          name: dirName,
          handle: dirHandle,
          entries: refreshed,
          lastRefreshedAt: Math.floor(Date.now() / 1000),
        });
      }
      setOpenFilePath(rel);
      setOpenFileHandle(fh);
      setEditorText('');
      setSavedEditorText('');
      setNewFileName('');
      setNewFileOpen(false);
      onToast(`Created ${rel}`);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Failed to create file.');
    }
  };

  const handleApplyCode = async (code: string, suggestedPath: string | null) => {
    if (!dirHandle) {
      setEditorError('Open a local folder in the Files panel first to apply code.');
      setWorkbenchOpen(true);
      setWorkbenchTab('files');
      return;
    }
    const targetPath = suggestedPath || openFilePath;
    if (!targetPath) {
      setEditorError('Select a file in the editor or include a file path in the code block.');
      setWorkbenchOpen(true);
      setWorkbenchTab('files');
      return;
    }
    try {
      const fh = await writeLocalFileByPath(dirHandle, targetPath, code);
      setOpenFilePath(targetPath);
      setOpenFileHandle(fh);
      setEditorText(code);
      setSavedEditorText(code);
      setWorkbenchOpen(true);
      setWorkbenchTab('files');
      void handleRefreshFolder();
      onToast(`Applied code to ${targetPath}`);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Failed to write file.');
    }
  };

  // Local runner actions
  const handleConnectRunner = async () => {
    setRunnerError(null);
    if (!runnerToken.trim()) {
      setRunnerError('Paste the pairing token printed when you run `npm run runner`.');
      return;
    }
    try {
      const res = await fetch(`${runnerUrl.replace(/\/+$/, '')}/api/status`, {
        headers: { 'X-RepoSathi-Token': runnerToken.trim() },
      });
      if (!res.ok) {
        setRunnerError(
          res.status === 401
            ? 'Invalid pairing token.'
            : `Runner returned HTTP ${res.status}.`
        );
        return;
      }
      const data = (await res.json()) as { running: boolean; output: string };
      setRunnerConnected(true);
      setRunnerRunning(Boolean(data.running));
      setRunnerOutput(data.output || '');
      onToast('Connected to local runner.');
    } catch {
      setRunnerError('Could not reach local runner. Start it with: npm run runner');
    }
  };

  const handleRunCommand = async () => {
    setRunnerError(null);
    if (!runnerCwd.trim()) {
      setRunnerError('Enter the full local folder path (e.g. C:\\projects\\my-app).');
      return;
    }
    try {
      const res = await fetch(`${runnerUrl.replace(/\/+$/, '')}/api/run`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-RepoSathi-Token': runnerToken.trim(),
        },
        body: JSON.stringify({ command: runnerCmd, cwd: runnerCwd }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setRunnerError(data.error || `Run failed (HTTP ${res.status}).`);
        return;
      }
      setRunnerRunning(true);
    } catch {
      setRunnerError('Lost connection to local runner.');
      setRunnerConnected(false);
    }
  };

  const handleStopCommand = async () => {
    try {
      await fetch(`${runnerUrl.replace(/\/+$/, '')}/api/stop`, {
        method: 'POST',
        headers: { 'X-RepoSathi-Token': runnerToken.trim() },
      });
    } catch {
      // Ignore
    }
  };

  const activeProviderMeta =
    BUILDER_PROVIDERS.find((p) => p.id === currentProvider) ?? BUILDER_PROVIDERS[0];

  return (
    <div className="flex h-full min-h-0 w-full overflow-hidden bg-white">
      {/* Slide-out Left Conversations Drawer (switch across projects simultaneously) */}
      <aside
        className={`flex shrink-0 flex-col border-r border-slate-200 bg-[#f6f8fc] transition-[width,opacity] duration-200 overflow-hidden ${
          chatsOpen ? 'w-[264px] opacity-100' : 'w-0 border-r-0 opacity-0'
        }`}
      >
        <div className="flex w-[264px] flex-1 flex-col min-h-0">
          <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2.5">
            <span className="text-[12.5px] font-semibold text-slate-900">Build chats</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleNewChat()}
                className="inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11.5px] font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--rs-blue)' }}
              >
                <Plus className="h-3.5 w-3.5" /> New
              </button>
              <button
                type="button"
                onClick={() => setChatsOpen(false)}
                title="Hide chats panel"
                aria-label="Hide chats panel"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2 border-b border-slate-200 p-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={chatSearch}
                onChange={(e) => setChatSearch(e.target.value)}
                placeholder="Search chats..."
                className="h-8 w-full rounded-md border border-slate-200 bg-white pr-2 pl-7 text-xs focus:border-[#111111] focus:outline-none"
              />
            </div>
            <select
              value={chatProjectFilter}
              onChange={(e) => setChatProjectFilter(e.target.value)}
              aria-label="Filter chats by project"
              className="h-8 w-full rounded-md border border-slate-200 bg-white px-2 text-[11.5px] text-slate-700 focus:border-[#111111] focus:outline-none"
            >
              <option value="all">All projects ({conversations.length})</option>
              {projectFilterOptions.map((label) => (
                <option key={label} value={label}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredConversations.length === 0 ? (
              <div className="px-2 py-8 text-center text-[11.5px] text-slate-500">
                No conversations yet. Start typing to create a build chat.
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const active = conv.id === activeChat?.id;
                const providerShort =
                  BUILDER_PROVIDERS.find((p) => p.id === conv.providerId)?.shortLabel ??
                  conv.providerId;
                return (
                  <div
                    key={conv.id}
                    className="group relative rounded-lg px-2.5 py-2 transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--rs-blue-soft)' : 'transparent',
                      border: active ? '1px solid #a1a1aa66' : '1px solid transparent',
                    }}
                  >
                    {renamingId === conv.id ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitRename(conv.id);
                        }}
                      >
                        <input
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onBlur={() => commitRename(conv.id)}
                          className="h-6 w-full rounded border border-[#111111] bg-white px-1.5 text-xs focus:outline-none"
                        />
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setActiveChatId(conv.id);
                          setSendError(null);
                        }}
                        className="w-full text-left cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2 pr-8">
                          <span className="truncate text-[12.5px] font-semibold text-slate-900">
                            {conv.title}
                          </span>
                          <span className="shrink-0 text-[10.5px] text-slate-400">
                            {formatShortTime(conv.updatedAt)}
                          </span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-slate-500">
                          <span className="max-w-[115px] truncate rounded bg-white/90 px-1.5 py-0.5 font-mono-code border border-slate-200/80">
                            {conv.projectLabel}
                          </span>
                          <span className="truncate">{providerShort}</span>
                        </div>
                      </button>
                    )}

                    {renamingId !== conv.id && (
                      <div className="absolute top-1.5 right-1.5 hidden items-center gap-0.5 rounded bg-white/90 p-0.5 shadow-sm group-hover:flex">
                        <button
                          type="button"
                          onClick={() => {
                            setRenamingId(conv.id);
                            setRenameDraft(conv.title);
                          }}
                          aria-label="Rename chat"
                          className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteChat(conv.id)}
                          aria-label="Delete chat"
                          className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </aside>

      {/* Center Build Chat Workspace */}
      <div className="flex min-w-0 flex-1 flex-col bg-[#f8fafd]">
        {/* Workspace Toolbar */}
        <div className="flex h-11 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-3">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setChatsOpen((v) => !v)}
              title={chatsOpen ? 'Hide chats panel' : 'Show chats panel'}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <PanelLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Chats</span>
            </button>

            <span className="h-4 w-px bg-slate-200" />

            <select
              value={currentProjectLabel}
              onChange={(e) => {
                const label = e.target.value;
                const found = projects.find((p) => p.full_name === label);
                handleChangeChatProject(label, found?.id ?? null);
              }}
              aria-label="Active project for this chat"
              className="h-7 max-w-[190px] truncate rounded-md border border-slate-200 bg-slate-50 px-2 font-mono-code text-[11.5px] text-slate-800 focus:border-[#111111] focus:outline-none"
            >
              <option value="Local workspace">Local workspace</option>
              {dirName && <option value={dirName}>{dirName} (local)</option>}
              {projects.map((p) => (
                <option key={p.id} value={p.full_name}>
                  {p.full_name}
                </option>
              ))}
            </select>

            {activeChat && (
              <span className="hidden truncate text-[12px] font-medium text-slate-500 md:inline">
                {activeChat.title}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setAiSettings(loadAISettings());
                setConfiguredModels(loadConfiguredModels());
                setDualMode((v) => !v);
              }}
              title="Run 2 different AIs with separate tasks in the same chat"
              className="inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11.5px] font-medium transition-colors cursor-pointer"
              style={{
                backgroundColor: dualMode ? 'var(--rs-blue-soft)' : 'var(--rs-bg-surface)',
                borderColor: dualMode ? '#a1a1aa' : 'var(--rs-border)',
                color: dualMode ? 'var(--rs-blue-ink)' : 'var(--rs-text-secondary)',
              }}
            >
              <Columns2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Dual AI</span>
            </button>
            <button
              type="button"
              onClick={() => setWorkbenchOpen((v) => !v)}
              title={workbenchOpen ? 'Hide editor and runner' : 'Show editor and runner'}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <PanelRight className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Workbench</span>
            </button>
          </div>
        </div>

        {/* Message Stream */}
        <div className="rs-dot-grid flex-1 overflow-y-auto px-4 py-6 sm:px-7">
          <div
            className={`mx-auto space-y-5 ${
              dualMode || activeChat?.messages.some((m) => parseDualLane(m.modelName).lane !== null)
                ? 'max-w-[1060px]'
                : 'max-w-[780px]'
            }`}
          >
            {!activeChat || activeChat.messages.length === 0 ? (
              <div className="py-12">
                <div
                  className="font-mono-code text-[11.5px] font-semibold tracking-[0.06em]"
                  style={{ color: 'var(--rs-blue)' }}
                >
                  $ BUILD WORKSPACE
                </div>
                <h1 className="mt-2 text-[28px] font-bold tracking-[-0.025em] text-slate-900 sm:text-[34px]">
                  Build projects in one place.
                </h1>
                <p className="mt-1.5 text-[14.5px] text-slate-600">
                  Switch between AIs mid-chat, keep separate threads per project, edit local files directly, and run commands via your local runner.
                </p>

                <div className="mt-6 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => void handleOpenFolder()}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <FolderOpen className="h-4 w-4 text-[#111111]" />
                    Open local folder
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkbenchOpen(true);
                      setWorkbenchTab('run');
                    }}
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <Terminal className="h-4 w-4 text-[#111111]" />
                    Run locally
                  </button>
                  <Link
                    to="/ai-models"
                    className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    <Settings2 className="h-4 w-4 text-[#111111]" />
                    Configure AIs
                  </Link>
                </div>
              </div>
            ) : (
              (() => {
                const renderBubble = (msg: BuildChatMessage) => {
                  const isUser = msg.role === 'user';
                  const { lane, label } = parseDualLane(msg.modelName);
                  return (
                    <div
                      key={msg.id}
                      className={`flex min-w-0 ${isUser && lane === null ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`min-w-0 rounded-xl ${
                          isUser
                            ? `${
                                lane !== null ? 'w-full' : 'max-w-[88%]'
                              } border border-[#d4d4d8] bg-[#f4f4f5] px-4 py-2.5 text-[14px] leading-[1.6] text-slate-900`
                            : 'w-full border border-slate-200/90 bg-white px-5 py-4 text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.03)]'
                        }`}
                      >
                        <div className="mb-2 flex flex-wrap items-center gap-2 text-[11.5px] text-slate-500">
                          {lane !== null && (
                            <span
                              className="rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide"
                              style={
                                lane === 1
                                  ? { backgroundColor: 'rgba(113,113,122,0.16)', color: 'var(--rs-blue-ink)' }
                                  : { backgroundColor: 'rgba(16,185,129,0.16)', color: '#059669' }
                              }
                            >
                              AI {lane}
                            </span>
                          )}
                          <span className="font-semibold text-slate-700">
                            {isUser
                              ? lane !== null
                                ? `You → ${label}`
                                : 'You'
                              : label || activeProviderMeta.shortLabel}
                          </span>
                          {msg.attachedFiles.length > 0 && (
                            <span className="font-mono-code text-[10.5px] text-slate-400">
                              · {msg.attachedFiles.join(', ')}
                            </span>
                          )}
                        </div>

                        <div className="space-y-3">
                          {msg.images && msg.images.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {msg.images.map((img, ii) => (
                                <button
                                  key={`${msg.id}-img-${ii}`}
                                  type="button"
                                  onClick={() => setLightboxSrc(img.dataUrl)}
                                  className="overflow-hidden rounded-lg border border-zinc-300/80 bg-white hover:opacity-90 cursor-zoom-in"
                                  title={`Preview ${img.name}`}
                                >
                                  <img
                                    src={img.dataUrl}
                                    alt={img.name}
                                    className="h-28 max-w-[180px] object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          )}
                          {(() => {
                            let nextOrderedNum = 1;
                            return splitMessageSegments(msg.content).map((seg, idx) => {
                              if (seg.type === 'text') {
                                const cleaned = seg.text.trim();
                                if (!cleaned) return null;
                                if (isUser) {
                                  return (
                                    <div key={idx} className="whitespace-pre-wrap leading-[1.6]">
                                      {cleaned}
                                    </div>
                                  );
                                }
                                const startsOrdered = /^\s*(\d+)[.)]\s+/.exec(cleaned);
                                const explicitNum = startsOrdered ? Number(startsOrdered[1]) : null;
                                const listStart =
                                  explicitNum !== null
                                    ? explicitNum === 1 && nextOrderedNum > 1
                                      ? nextOrderedNum
                                      : explicitNum
                                    : undefined;
                                if (explicitNum !== null) {
                                  const count = cleaned
                                    .split('\n')
                                    .filter((l) => /^\s*\d+[.)]\s+/.test(l)).length;
                                  nextOrderedNum = (listStart ?? explicitNum) + Math.max(1, count);
                                }
                                return (
                                  <MarkdownText
                                    key={idx}
                                    content={cleaned}
                                    orderedListStart={listStart}
                                  />
                                );
                              }
                              const key = `${msg.id}-${idx}`;
                              return (
                                <div
                                  key={key}
                                  className="overflow-hidden rounded-lg border border-[#262626] bg-[#070707] text-[#f5f5f5]"
                                >
                                  <div className="flex items-center justify-between gap-2 border-b border-[#262626] bg-[#111111] px-3 py-1.5 text-[11px]">
                                    <span className="font-mono-code text-[#a3a3a3]">
                                      {seg.filePath || seg.language || 'code'}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      {!isUser && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleApplyCode(seg.code, seg.filePath)
                                          }
                                          className="inline-flex items-center gap-1 rounded bg-[#fafafa] px-2 py-0.5 text-[10.5px] font-semibold text-[#0a0a0a] hover:bg-[#e5e5e5] cursor-pointer"
                                        >
                                          <Code2 className="h-3 w-3" />
                                          Apply{seg.filePath ? ` to ${seg.filePath}` : ''}
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await navigator.clipboard.writeText(seg.code).catch(() => {});
                                          setCopiedKey(key);
                                          window.setTimeout(() => setCopiedKey(null), 1500);
                                        }}
                                        className="inline-flex items-center gap-1 rounded border border-[#333333] bg-[#1c1c1c] px-2 py-0.5 text-[10.5px] text-[#e5e5e5] hover:bg-[#2a2a2a] cursor-pointer"
                                      >
                                        {copiedKey === key ? (
                                          <Check className="h-3 w-3 text-[#fafafa]" />
                                        ) : (
                                          <Copy className="h-3 w-3" />
                                        )}
                                        {copiedKey === key ? 'Copied' : 'Copy'}
                                      </button>
                                    </div>
                                  </div>
                                  <pre className="max-h-72 overflow-auto bg-[#070707] p-3.5">
                                    <CodeBlockText code={seg.code} language={seg.language} />
                                  </pre>
                                </div>
                              );
                            });
                          })()}
                        </div>
                      </div>
                    </div>
                  );
                };

                const nodes: ReactElement[] = [];
                const msgs = activeChat.messages;
                let i = 0;
                while (i < msgs.length) {
                  const cur = msgs[i];
                  const next = msgs[i + 1];
                  const curLane = parseDualLane(cur.modelName).lane;
                  const nextLane = next ? parseDualLane(next.modelName).lane : null;
                  if (
                    next &&
                    cur.role === next.role &&
                    curLane !== null &&
                    nextLane !== null &&
                    curLane !== nextLane
                  ) {
                    const ordered = curLane === 1 ? [cur, next] : [next, cur];
                    nodes.push(
                      <div key={`pair-${cur.id}-${next.id}`} className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        {ordered.map((m) => renderBubble(m))}
                      </div>
                    );
                    i += 2;
                  } else {
                    nodes.push(renderBubble(cur));
                    i += 1;
                  }
                }
                return nodes;
              })()
            )}

            {(sending || dualSending1 || dualSending2) && (
              <div className="flex flex-wrap gap-2">
                {sending && (
                  <div className="flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#111111]" />
                    {loadingContextLabel ?? `Waiting for ${activeProviderMeta.shortLabel} (${currentModelLabel})...`}
                  </div>
                )}
                {dualSending1 && (
                  <div className="flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#111111]" />
                    {loadingContextLabel ?? `AI 1 working (${resolvedSlot1.label})...`}
                  </div>
                )}
                {dualSending2 && (
                  <div className="flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
                    {loadingContextLabel ?? `AI 2 working (${resolvedSlot2.label})...`}
                  </div>
                )}
              </div>
            )}

            {(dualError1 || dualError2) && (
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {dualError1 && (
                  <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <strong>AI 1 error:</strong> {dualError1}
                  </div>
                )}
                {dualError2 && (
                  <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <strong>AI 2 error:</strong> {dualError2}
                  </div>
                )}
              </div>
            )}

            {sendError && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
                {sendError}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>

        {/* Composer */}
        <div className="shrink-0 border-t border-slate-200 bg-white p-3">
          <form
            ref={composerFormRef}
            onSubmit={handleSend}
            onDragOver={(e) => {
              if (e.dataTransfer.types.includes('Files')) {
                e.preventDefault();
                setDraggingImage(true);
              }
            }}
            onDragLeave={() => setDraggingImage(false)}
            onDrop={(e) => {
              if (!e.dataTransfer.files || e.dataTransfer.files.length === 0) return;
              e.preventDefault();
              setDraggingImage(false);
              void handleAddImageFiles(e.dataTransfer.files);
            }}
            className={`rs-prompt-card relative mx-auto rounded-xl p-2.5 transition-shadow ${
              dualMode ? 'max-w-[1060px]' : 'max-w-[780px]'
            } ${
              draggingImage ? 'ring-2 ring-dashed ring-[#111111] bg-[#f4f4f5]' : ''
            }`}
          >
            {/* @ Repo / File mention popover */}
            {mentionOpen && (
              <div className="absolute right-0 bottom-full left-0 z-40 mb-2 max-w-[440px] rounded-xl border border-slate-200 bg-white shadow-xl">
                {mentionMode === 'root' ? (
                  <div className="p-1.5">
                    <div className="flex items-center justify-between px-2 py-1">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Mention a repo or folder
                      </span>
                      <button
                        type="button"
                        onClick={closeMentionMenu}
                        className="rounded p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label="Close mention menu"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="relative mb-1 px-1">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={mentionQuery}
                        onChange={(e) => {
                          setMentionQuery(e.target.value);
                          setMentionHighlightIdx(0);
                        }}
                        placeholder="Filter repos..."
                        className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pr-2 pl-8 text-[12px] text-slate-900 placeholder:text-slate-400 focus:border-[#111111] focus:bg-white focus:outline-none"
                      />
                    </div>
                    {filteredMentionOptions.length === 0 ? (
                      <div className="px-2.5 py-3 text-xs text-slate-500">
                        {projects.length === 0 && !dirName ? (
                          <Link
                            to="/projects"
                            className="font-semibold text-[#111111] hover:underline"
                          >
                            Connect a repository in Projects →
                          </Link>
                        ) : (
                          'No matching repos.'
                        )}
                      </div>
                    ) : (
                      <div className="max-h-60 overflow-y-auto">
                        {filteredMentionOptions.map((opt, idx) => {
                          const highlighted = idx === mentionHighlightIdx;
                          if (opt.kind === 'local') {
                            return (
                              <button
                                key={`local:${opt.name}`}
                                type="button"
                                onMouseEnter={() => setMentionHighlightIdx(idx)}
                                onClick={() =>
                                  void attachLocalFolderMention(
                                    getTrailingAtQuery(
                                      mentionTarget === 'dual1'
                                        ? dualDraft1
                                        : mentionTarget === 'dual2'
                                          ? dualDraft2
                                          : currentDraft
                                    ) !== null
                                  )
                                }
                                className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left cursor-pointer"
                                style={{ backgroundColor: highlighted ? 'var(--rs-blue-soft)' : 'transparent' }}
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <FolderOpen className="h-4 w-4 shrink-0 text-[#111111]" />
                                  <div className="min-w-0">
                                    <div className="truncate text-xs font-semibold text-slate-900">
                                      @{opt.name}
                                    </div>
                                    <div className="text-[10.5px] text-slate-500">
                                      Local folder · tree + key files
                                    </div>
                                  </div>
                                </div>
                              </button>
                            );
                          }
                          const p = opt.project;
                          return (
                            <div
                              key={p.id}
                              onMouseEnter={() => setMentionHighlightIdx(idx)}
                              className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5"
                              style={{ backgroundColor: highlighted ? 'var(--rs-blue-soft)' : 'transparent' }}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  void attachGithubRepoMention(
                                    p,
                                    getTrailingAtQuery(
                                      mentionTarget === 'dual1'
                                        ? dualDraft1
                                        : mentionTarget === 'dual2'
                                          ? dualDraft2
                                          : currentDraft
                                    ) !== null
                                  )
                                }
                                className="flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                              >
                                <GitBranch className="h-4 w-4 shrink-0 text-slate-600" />
                                <div className="min-w-0">
                                  <div className="truncate text-xs font-semibold text-slate-900">
                                    @{p.name}
                                  </div>
                                  <div className="truncate text-[10.5px] text-slate-500">
                                    {p.full_name}
                                    {p.language ? ` · ${p.language}` : ''}
                                  </div>
                                </div>
                              </button>
                              <button
                                type="button"
                                onClick={() => void openMentionFilesForProject(p)}
                                className="shrink-0 rounded-md border border-slate-200 bg-white px-2 py-1 text-[10.5px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                Files →
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-1.5">
                    <div className="flex items-center justify-between px-2 py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setMentionMode('root');
                          setMentionActiveProject(null);
                          setMentionFileFilter('');
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#111111] hover:underline cursor-pointer"
                      >
                        <ArrowLeft className="h-3 w-3" /> Back · @{mentionActiveProject?.name}
                      </button>
                      <button
                        type="button"
                        onClick={closeMentionMenu}
                        className="rounded p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label="Close file picker"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <div className="relative mb-1 px-1">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        autoFocus
                        value={mentionFileFilter}
                        onChange={(e) => setMentionFileFilter(e.target.value)}
                        placeholder="Search files in repo..."
                        className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pr-2 pl-8 font-mono-code text-[11.5px] text-slate-900 placeholder:text-slate-400 focus:border-[#111111] focus:bg-white focus:outline-none"
                      />
                    </div>
                    {mentionTreeLoading ? (
                      <div className="flex items-center gap-2 px-3 py-4 text-xs text-slate-500">
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#111111]" /> Loading files...
                      </div>
                    ) : mentionTreeError ? (
                      <div className="px-3 py-3 text-xs text-red-600">{mentionTreeError}</div>
                    ) : (
                      <div className="max-h-56 overflow-y-auto">
                        {mentionActiveProject &&
                          mentionFileTree
                            .filter((fp) =>
                              !mentionFileFilter.trim()
                                ? true
                                : fp.toLowerCase().includes(mentionFileFilter.trim().toLowerCase())
                            )
                            .slice(0, 80)
                            .map((fp) => {
                              const checked = mentionedRepoFiles.some(
                                (f) => f.projectId === mentionActiveProject.id && f.path === fp
                              );
                              return (
                                <button
                                  key={fp}
                                  type="button"
                                  onClick={() => toggleMentionGithubFile(mentionActiveProject, fp)}
                                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 font-mono-code text-[11px] text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                  <span className="truncate">{fp}</span>
                                  {checked && <Check className="h-3.5 w-3.5 shrink-0 text-[#111111]" />}
                                </button>
                              );
                            })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {(mentionedRepos.length > 0 ||
              mentionedRepoFiles.length > 0 ||
              attachedPaths.length > 0 ||
              attachedImages.length > 0) && (
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                {attachedImages.map((img, idx) => (
                  <div
                    key={`${img.name}-${idx}`}
                    className="group relative h-[52px] w-[52px] overflow-hidden rounded-lg border border-slate-200 bg-slate-50"
                    title={img.name}
                  >
                    <img
                      src={img.dataUrl}
                      alt={img.name}
                      onClick={() => setLightboxSrc(img.dataUrl)}
                      className="h-full w-full object-cover cursor-zoom-in"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${img.name}`}
                      onClick={() =>
                        setAttachedImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-0.5 right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-slate-900/75 text-white hover:bg-slate-900 cursor-pointer"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
                {mentionedRepos.map((repo) => (
                  <button
                    key={repo.key}
                    type="button"
                    title={repo.error || `Attached ${repo.kind === 'github' ? repo.fullName : repo.name} context — click to remove`}
                    onClick={() =>
                      setMentionedRepos((prev) => prev.filter((r) => r.key !== repo.key))
                    }
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                      repo.status === 'error'
                        ? 'border-red-200 bg-red-50 text-red-700'
                        : 'border-[#d4d4d8] bg-[#f4f4f5] text-[#111111] hover:bg-[#e4e4e7]'
                    }`}
                  >
                    {repo.status === 'loading' ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : repo.kind === 'local' ? (
                      <FolderOpen className="h-3 w-3" />
                    ) : (
                      <GitBranch className="h-3 w-3" />
                    )}
                    <span>@{repo.name}</span>
                    {repo.status === 'ready' && typeof repo.loadedCount === 'number' && (
                      <span className="text-[10px] opacity-75">· {repo.loadedCount} files</span>
                    )}
                    {repo.status === 'error' && (
                      <span className="text-[10px]">· failed</span>
                    )}
                    <X className="h-3 w-3 opacity-70" />
                  </button>
                ))}
                {mentionedRepoFiles.map((mf) => (
                  <button
                    key={`${mf.projectId}:${mf.path}`}
                    type="button"
                    onClick={() =>
                      setMentionedRepoFiles((prev) =>
                        prev.filter((f) => !(f.projectId === mf.projectId && f.path === mf.path))
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-md border border-[#d4d4d8] bg-[#f4f4f5] px-2 py-0.5 font-mono-code text-[10.5px] text-[#111111] hover:bg-[#e4e4e7] cursor-pointer"
                  >
                    <FileCode2 className="h-3 w-3 shrink-0" />
                    <span className="max-w-[220px] truncate">
                      @{mf.repoName}/{mf.path}
                    </span>
                    <X className="h-3 w-3 opacity-70" />
                  </button>
                ))}
                {attachedPaths.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setAttachedPaths((prev) => prev.filter((x) => x !== p))}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono-code text-[10.5px] text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    {p} <X className="h-3 w-3" />
                  </button>
                ))}
              </div>
            )}

            {dualMode ? (
              <div className="mb-2 grid grid-cols-1 gap-3 md:grid-cols-2">
                {/* AI 1 task card */}
                <div className="flex flex-col gap-2 rounded-xl border border-slate-200 border-t-2 border-t-[#111111] bg-white p-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-bold tracking-wide"
                      style={{ backgroundColor: 'rgba(113,113,122,0.16)', color: 'var(--rs-blue-ink)' }}
                    >
                      AI 1
                    </span>
                    <select
                      aria-label="Choose AI 1 model"
                      value={resolvedSlot1.key}
                      onFocus={() => {
                        setAiSettings(loadAISettings());
                        setConfiguredModels(loadConfiguredModels());
                      }}
                      onChange={(e) => setDualSlot1Key(e.target.value)}
                      className="h-8 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[12px] font-medium text-slate-800 focus:border-[#111111] focus:bg-white focus:outline-none"
                    >
                      {dualModelOptions.map((o) => (
                        <option key={o.key} value={o.key}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    value={dualDraft1}
                    onPaste={(e) => {
                      const items = Array.from(e.clipboardData?.items ?? []);
                      const imgs = items
                        .filter((it) => it.type.startsWith('image/'))
                        .map((it) => it.getAsFile())
                        .filter((f): f is File => Boolean(f));
                      if (imgs.length > 0) {
                        e.preventDefault();
                        void handleAddImageFiles(imgs);
                      }
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDualDraft1(val);
                      const atQ = getTrailingAtQuery(val);
                      if (atQ !== null) {
                        setMentionTarget('dual1');
                        setMentionQuery(atQ);
                        setMentionMode('root');
                        setMentionOpen(true);
                        setMentionHighlightIdx(0);
                      } else if (mentionOpen && mentionMode === 'root') {
                        closeMentionMenu();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleDualSend([1]);
                      }
                    }}
                    rows={3}
                    placeholder="Task for AI 1... (e.g. Write code or fix bug — type @ for repo)"
                    className="min-h-[76px] w-full resize-y rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13.5px] leading-[1.55] text-slate-900 placeholder:text-slate-400 focus:border-[#111111] focus:bg-white focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400">Enter to send · Shift+Enter newline</span>
                    <button
                      type="button"
                      disabled={dualSending1 || (!dualDraft1.trim() && attachedImages.length === 0)}
                      onClick={() => void handleDualSend([1])}
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-[#111111] px-3 text-[11.5px] font-semibold text-white hover:bg-[#27272a] disabled:opacity-45 cursor-pointer"
                    >
                      {dualSending1 ? <Loader2 className="h-3 w-3 animate-spin" /> : <ArrowRight className="h-3 w-3" />}
                      Send
                    </button>
                  </div>
                </div>

                {/* AI 2 task card */}
                <div className="flex flex-col gap-2 rounded-xl border border-slate-200 border-t-2 border-t-emerald-500 bg-white p-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-bold tracking-wide"
                      style={{ backgroundColor: 'rgba(16,185,129,0.16)', color: '#059669' }}
                    >
                      AI 2
                    </span>
                    <select
                      aria-label="Choose AI 2 model"
                      value={resolvedSlot2.key}
                      onFocus={() => {
                        setAiSettings(loadAISettings());
                        setConfiguredModels(loadConfiguredModels());
                      }}
                      onChange={(e) => setDualSlot2Key(e.target.value)}
                      className="h-8 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[12px] font-medium text-slate-800 focus:border-emerald-500 focus:bg-white focus:outline-none"
                    >
                      {dualModelOptions.map((o) => (
                        <option key={o.key} value={o.key}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    value={dualDraft2}
                    onPaste={(e) => {
                      const items = Array.from(e.clipboardData?.items ?? []);
                      const imgs = items
                        .filter((it) => it.type.startsWith('image/'))
                        .map((it) => it.getAsFile())
                        .filter((f): f is File => Boolean(f));
                      if (imgs.length > 0) {
                        e.preventDefault();
                        void handleAddImageFiles(imgs);
                      }
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDualDraft2(val);
                      const atQ = getTrailingAtQuery(val);
                      if (atQ !== null) {
                        setMentionTarget('dual2');
                        setMentionQuery(atQ);
                        setMentionMode('root');
                        setMentionOpen(true);
                        setMentionHighlightIdx(0);
                      } else if (mentionOpen && mentionMode === 'root') {
                        closeMentionMenu();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        void handleDualSend([2]);
                      }
                    }}
                    rows={3}
                    placeholder="Different task for AI 2... (e.g. Write tests or review — type @ for repo)"
                    className="min-h-[76px] w-full resize-y rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13.5px] leading-[1.55] text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400">Enter to send · Shift+Enter newline</span>
                    <button
                      type="button"
                      disabled={dualSending2 || (!dualDraft2.trim() && attachedImages.length === 0)}
                      onClick={() => void handleDualSend([2])}
                      className="inline-flex h-7 items-center gap-1 rounded-lg bg-emerald-600 px-3 text-[11.5px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-45 cursor-pointer"
                    >
                      {dualSending2 ? <Loader2 className="h-3 w-3 animate-spin" /> : <ArrowRight className="h-3 w-3" />}
                      Send
                    </button>
                  </div>
                </div>
              </div>
            ) : (
            <textarea
              ref={composerTextareaRef}
              value={currentDraft}
              onPaste={(e) => {
                const items = Array.from(e.clipboardData?.items ?? []);
                const imageFiles = items
                  .filter((it) => it.type.startsWith('image/'))
                  .map((it) => it.getAsFile())
                  .filter((f): f is File => Boolean(f));
                if (imageFiles.length > 0) {
                  e.preventDefault();
                  void handleAddImageFiles(imageFiles);
                }
              }}
              onChange={(e) => {
                const nextVal = e.target.value;
                setDrafts((prev) => ({ ...prev, [currentDraftKey]: nextVal }));
                const atQ = getTrailingAtQuery(nextVal);
                if (atQ !== null) {
                  setMentionTarget('single');
                  setMentionQuery(atQ);
                  setMentionMode('root');
                  setMentionOpen(true);
                  setMentionHighlightIdx(0);
                  setAttachMenuOpen(false);
                  setProviderMenuOpen(false);
                } else if (mentionOpen && mentionMode === 'root') {
                  closeMentionMenu();
                }
              }}
              onKeyDown={(e) => {
                if (mentionOpen && mentionMode === 'root' && filteredMentionOptions.length > 0) {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setMentionHighlightIdx((i) => (i + 1) % filteredMentionOptions.length);
                    return;
                  }
                  if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setMentionHighlightIdx(
                      (i) => (i - 1 + filteredMentionOptions.length) % filteredMentionOptions.length
                    );
                    return;
                  }
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    const picked = filteredMentionOptions[mentionHighlightIdx] ?? filteredMentionOptions[0];
                    if (picked.kind === 'local') {
                      void attachLocalFolderMention(getTrailingAtQuery(currentDraft) !== null);
                    } else {
                      void attachGithubRepoMention(
                        picked.project,
                        getTrailingAtQuery(currentDraft) !== null
                      );
                    }
                    return;
                  }
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    closeMentionMenu();
                    return;
                  }
                }
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void handleSend();
                }
              }}
              rows={2}
              placeholder="Describe what to build, edit, or fix... (type @ to mention a repo)"
              className="w-full resize-none bg-transparent px-1 text-[13.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            )}

            <div ref={composerControlsRef} className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                {/* Mention repo / file button */}
                <button
                  type="button"
                  title="Mention a GitHub repo or folder (@)"
                  aria-label="Mention repository"
                  onClick={() => {
                    setMentionMode('root');
                    setMentionQuery('');
                    setMentionHighlightIdx(0);
                    setMentionOpen((v) => !v);
                    setAttachMenuOpen(false);
                    setProviderMenuOpen(false);
                  }}
                  className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-[11.5px] font-semibold transition-colors cursor-pointer ${
                    mentionOpen
                      ? 'border-[#a1a1aa] bg-[#f4f4f5] text-[#111111]'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <AtSign className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Repo</span>
                </button>

                {/* Attach photo / screenshot */}
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      void handleAddImageFiles(e.target.files);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  title="Attach photo or screenshot (or paste with Ctrl+V)"
                  aria-label="Attach photo"
                  onClick={() => imageInputRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <ImagePlus className="h-3.5 w-3.5 text-[#111111]" />
                  <span className="hidden sm:inline">Photo</span>
                </button>

                {/* Attach local file */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setAttachMenuOpen((v) => !v);
                      setProviderMenuOpen(false);
                    }}
                    aria-label="Attach local file"
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  >
                    <Paperclip className="h-4 w-4" />
                  </button>
                  {attachMenuOpen && (
                    <div className="absolute bottom-full left-0 z-30 mb-2 w-60 rounded-lg border border-slate-200 bg-white p-1.5 shadow-lg">
                      <div className="px-2 py-1 text-[11px] font-medium text-slate-400">
                        Attach local file content
                      </div>
                      {dirEntries.filter((e) => e.kind === 'file').length === 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAttachMenuOpen(false);
                            void handleOpenFolder();
                          }}
                          className="w-full rounded px-2 py-2 text-left text-xs text-[#111111] hover:bg-slate-50 cursor-pointer"
                        >
                          Open local folder to attach files...
                        </button>
                      ) : (
                        <div className="max-h-52 overflow-y-auto">
                          {dirEntries
                            .filter((e) => e.kind === 'file')
                            .slice(0, 40)
                            .map((f) => {
                              const active = attachedPaths.includes(f.path);
                              return (
                                <button
                                  key={f.path}
                                  type="button"
                                  onClick={() =>
                                    setAttachedPaths((prev) =>
                                      prev.includes(f.path)
                                        ? prev.filter((x) => x !== f.path)
                                        : [...prev, f.path]
                                    )
                                  }
                                  className="flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 font-mono-code text-[11px] text-slate-700 hover:bg-slate-50 cursor-pointer"
                                >
                                  <span className="truncate">{f.path}</span>
                                  {active && <Check className="h-3 w-3 shrink-0 text-[#111111]" />}
                                </button>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Multi-AI Provider Selector (hidden in Dual AI mode where each slot has its own picker) */}
                {!dualMode && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => {
                      setAiSettings(loadAISettings());
                      setConfiguredModels(loadConfiguredModels());
                      setProviderMenuOpen((v) => !v);
                      setAttachMenuOpen(false);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[12px] font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-[#111111]" />
                    <span className="max-w-[200px] truncate">
                      {currentProvider !== 'local_ollama' &&
                      currentProvider !== 'manual_chatbot' &&
                      activeConfiguredModel
                        ? currentModelLabel
                        : `${activeProviderMeta.shortLabel} · ${currentModelLabel}`}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                  </button>
                  {providerMenuOpen && (
                    <div className="absolute bottom-full left-0 z-30 mb-2 w-72 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                      {aiSettings.ollamaEnabled !== false && (
                        <button
                          type="button"
                          onClick={() => handleChangeProvider('local_ollama')}
                          className="flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 cursor-pointer"
                        >
                          <div>
                            <div className="text-xs font-semibold text-slate-900">
                              Local Ollama (Free)
                            </div>
                            <div className="mt-0.5 font-mono-code text-[10.5px] text-slate-500">
                              {aiSettings.ollamaModel || 'Ollama server'}
                            </div>
                          </div>
                          {currentProvider === 'local_ollama' && (
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#111111]" />
                          )}
                        </button>
                      )}
                      {enabledCloudModels.map((m) => {
                        const active =
                          currentProvider === m.providerId && activeConfiguredModel?.id === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => handleChangeProvider(m.providerId, m)}
                            className="flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="truncate text-xs font-semibold text-slate-900">
                                {m.displayName}
                              </div>
                              <div className="mt-0.5 truncate font-mono-code text-[10.5px] text-slate-500">
                                {m.modelId}
                              </div>
                            </div>
                            {active && (
                              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#111111]" />
                            )}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => handleChangeProvider('manual_chatbot')}
                        className="flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-900">
                            Manual copy / paste
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">copy / paste</div>
                        </div>
                        {currentProvider === 'manual_chatbot' && (
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#111111]" />
                        )}
                      </button>
                      <div className="mt-1 border-t border-slate-100 pt-1">
                        <Link
                          to="/ai-models"
                          className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11.5px] font-semibold text-[#111111] hover:bg-slate-50"
                        >
                          Manage AI models & API keys
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
                )}
              </div>

              {dualMode ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={!dualDraft1.trim()}
                    onClick={() => setDualDraft2(dualDraft1)}
                    title="Copy AI 1 task to AI 2"
                    className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-[11.5px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-45 cursor-pointer"
                  >
                    Same task
                  </button>
                  <button
                    type="button"
                    disabled={
                      (dualSending1 && dualSending2) ||
                      (!dualDraft1.trim() && !dualDraft2.trim() && attachedImages.length === 0)
                    }
                    onClick={() => void handleDualSend([1, 2])}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12px] font-semibold text-white disabled:opacity-45 cursor-pointer"
                    style={{ backgroundColor: 'var(--rs-blue)' }}
                  >
                    {dualSending1 || dualSending2 ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Columns2 className="h-3.5 w-3.5" />
                    )}
                    Send both
                  </button>
                </div>
              ) : (
              <button
                type="submit"
                disabled={sending || (!currentDraft.trim() && attachedImages.length === 0)}
                aria-label="Send build instruction"
                className="flex h-8 w-9 shrink-0 items-center justify-center rounded-lg text-white disabled:opacity-45 cursor-pointer"
                style={{ backgroundColor: 'var(--rs-blue)' }}
              >
                {sending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
                )}
              </button>
              )}
            </div>
          </form>
        </div>
      </div>

      {/* Slide-out Right Workbench (Files & Editor | Run locally | Preview) */}
      <aside
        className={`flex shrink-0 flex-col border-l border-slate-200 bg-white transition-[width,opacity] duration-200 overflow-hidden ${
          workbenchOpen ? 'w-[380px] xl:w-[440px] opacity-100' : 'w-0 border-l-0 opacity-0'
        }`}
      >
        <div className="flex w-[380px] xl:w-[440px] flex-1 flex-col min-h-0">
          {/* Tabs + Hide button */}
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-slate-200 px-2">
            <div className="flex h-full items-center gap-1">
              {[
                { id: 'files' as const, label: 'Files', icon: FileCode2 },
                { id: 'run' as const, label: 'Run', icon: Terminal },
                { id: 'preview' as const, label: 'Preview', icon: Globe },
              ].map(({ id, label, icon: Icon }) => {
                const active = workbenchTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setWorkbenchTab(id)}
                    className="inline-flex h-full items-center gap-1.5 border-b-2 px-3 text-[12px] font-medium cursor-pointer"
                    style={{
                      borderBottomColor: active ? 'var(--rs-blue)' : 'transparent',
                      color: active ? 'var(--rs-blue-ink)' : 'var(--rs-text-secondary)',
                    }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setWorkbenchOpen(false)}
              title="Hide workbench"
              aria-label="Hide workbench"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11.5px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Hide</span>
            </button>
          </div>

          {workbenchTab === 'files' && (
            <div className="flex flex-1 flex-col min-h-0">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
                <span className="truncate font-mono-code text-[11.5px] font-semibold text-slate-800">
                  {dirName || 'No folder opened'}
                </span>
                <div className="flex items-center gap-1">
                  {dirHandle && (
                    <>
                      <button
                        type="button"
                        onClick={() => setNewFileOpen((v) => !v)}
                        title="New file"
                        className="rounded p-1 text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                      >
                        <FilePlus2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRefreshFolder()}
                        title="Refresh folder"
                        className="rounded p-1 text-slate-600 hover:bg-slate-200/70 cursor-pointer"
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleOpenFolder()}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    <FolderOpen className="h-3 w-3" />
                    {dirHandle ? 'Switch' : 'Open'}
                  </button>
                </div>
              </div>

              {editorError && (
                <div className="border-b border-red-200 bg-red-50 px-3 py-1.5 text-[11px] text-red-700">
                  {editorError}
                </div>
              )}

              {newFileOpen && dirHandle && (
                <form
                  onSubmit={handleCreateFile}
                  className="flex items-center gap-1.5 border-b border-slate-200 bg-white p-2"
                >
                  <input
                    autoFocus
                    type="text"
                    value={newFileName}
                    onChange={(e) => setNewFileName(e.target.value)}
                    placeholder="src/example.ts"
                    className="h-7 flex-1 rounded border border-slate-200 px-2 font-mono-code text-[11px] focus:border-[#111111] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-7 rounded px-2.5 text-[11px] font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--rs-blue)' }}
                  >
                    Create
                  </button>
                </form>
              )}

              {!dirHandle ? (
                <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                  <FolderOpen className="h-7 w-7 text-slate-400" />
                  <p className="mt-2 text-xs font-semibold text-slate-800">
                    Edit local project files directly
                  </p>
                  <p className="mt-1 text-[11.5px] text-slate-500">
                    {isLocalFolderSupported()
                      ? 'Select any folder on your computer to read, edit, save, and attach files to any AI chat.'
                      : 'Direct folder access requires Chrome or Edge.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleOpenFolder()}
                    className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--rs-blue)' }}
                  >
                    Open local folder
                  </button>
                </div>
              ) : (
                <div className="flex flex-1 flex-col min-h-0">
                  <div className="border-b border-slate-200 p-2">
                    <input
                      type="search"
                      value={fileFilter}
                      onChange={(e) => setFileFilter(e.target.value)}
                      placeholder="Filter files..."
                      className="h-7 w-full rounded border border-slate-200 px-2 text-[11px] focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                  <div className="max-h-40 shrink-0 overflow-y-auto border-b border-slate-200 p-1.5 space-y-0.5">
                    {filteredLocalFiles.map((f) => (
                      <button
                        key={f.path}
                        type="button"
                        onClick={() => void handleSelectFile(f)}
                        className="flex h-6 w-full items-center gap-1.5 rounded px-2 text-left font-mono-code text-[11px] hover:bg-slate-100 cursor-pointer"
                        style={{
                          backgroundColor: openFilePath === f.path ? 'var(--rs-blue-soft)' : undefined,
                          color: openFilePath === f.path ? 'var(--rs-blue-ink)' : '#334155',
                        }}
                      >
                        <FileCode2 className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">{f.path}</span>
                      </button>
                    ))}
                  </div>

                  {/* Editor */}
                  <div className="flex flex-1 flex-col min-h-0">
                    <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px]">
                      <span className="truncate font-mono-code text-slate-700">
                        {openFilePath ? `${openFilePath}${isDirty ? ' *' : ''}` : 'Select a file'}
                      </span>
                      {openFilePath && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setAttachedPaths((prev) =>
                                prev.includes(openFilePath) ? prev : [...prev, openFilePath]
                              )
                            }
                            className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            Attach
                          </button>
                          <button
                            type="button"
                            disabled={savingFile || !isDirty}
                            onClick={() => void handleSaveFile()}
                            className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10.5px] font-semibold text-white disabled:opacity-45 cursor-pointer"
                            style={{ backgroundColor: 'var(--rs-blue)' }}
                          >
                            <Save className="h-3 w-3" /> Save
                          </button>
                        </div>
                      )}
                    </div>
                    <textarea
                      value={editorText}
                      onChange={(e) => setEditorText(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                          e.preventDefault();
                          void handleSaveFile();
                        }
                      }}
                      disabled={!openFilePath}
                      spellCheck={false}
                      placeholder="Select a file above to edit..."
                      className="flex-1 resize-none bg-white p-3 font-mono-code text-[11.5px] leading-relaxed text-slate-900 focus:outline-none disabled:bg-slate-50"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {workbenchTab === 'run' && (
            <div className="flex flex-1 flex-col min-h-0 p-3 space-y-3 overflow-y-auto">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11.5px] text-slate-600">
                <div className="font-semibold text-slate-800">Local Runner Bridge</div>
                <p className="mt-1">
                  Browsers cannot run terminal commands directly. Start RepoSathi&apos;s local bridge in your terminal:
                </p>
                <pre className="mt-2 rounded border border-[#262626] bg-[#070707] px-2.5 py-1.5 font-mono-code text-[11px] text-[#f5f5f5]">
                  npm run runner
                </pre>
              </div>

              <div className="space-y-2 text-xs">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Runner URL
                  </label>
                  <input
                    value={runnerUrl}
                    onChange={(e) => setRunnerUrl(e.target.value)}
                    className="h-8 w-full rounded-md border border-slate-200 px-2.5 font-mono-code text-[11.5px] focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Pairing token (printed by runner)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="password"
                      value={runnerToken}
                      onChange={(e) => setRunnerToken(e.target.value)}
                      placeholder="Paste token..."
                      className="h-8 flex-1 rounded-md border border-slate-200 px-2.5 font-mono-code text-[11.5px] focus:border-[#111111] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => void handleConnectRunner()}
                      className="h-8 rounded-md px-3 text-xs font-semibold text-white cursor-pointer"
                      style={{ backgroundColor: runnerConnected ? '#16a34a' : 'var(--rs-blue)' }}
                    >
                      {runnerConnected ? 'Connected' : 'Connect'}
                    </button>
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Project directory path
                  </label>
                  <input
                    value={runnerCwd}
                    onChange={(e) => setRunnerCwd(e.target.value)}
                    placeholder="C:\path\to\your-project"
                    className="h-8 w-full rounded-md border border-slate-200 px-2.5 font-mono-code text-[11.5px] focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-slate-600">
                    Command
                  </label>
                  <div className="mb-1.5 flex flex-wrap gap-1">
                    {[
                      'git status',
                      'git add .',
                      'git commit -m "update"',
                      'git push origin main',
                      'npm run dev',
                    ].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setRunnerCmd(preset)}
                        className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono-code text-[10px] text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      value={runnerCmd}
                      onChange={(e) => setRunnerCmd(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && runnerConnected && !runnerRunning) {
                          e.preventDefault();
                          void handleRunCommand();
                        }
                      }}
                      className="h-8 flex-1 rounded-md border border-slate-200 px-2.5 font-mono-code text-[11.5px] focus:border-[#111111] focus:outline-none"
                    />
                    {runnerRunning ? (
                      <button
                        type="button"
                        onClick={() => void handleStopCommand()}
                        className="inline-flex h-8 items-center gap-1 rounded-md bg-red-600 px-3 text-xs font-semibold text-white cursor-pointer"
                      >
                        <Square className="h-3 w-3" /> Stop
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!runnerConnected}
                        onClick={() => void handleRunCommand()}
                        className="inline-flex h-8 items-center gap-1 rounded-md px-3 text-xs font-semibold text-white disabled:opacity-45 cursor-pointer"
                        style={{ backgroundColor: 'var(--rs-blue)' }}
                      >
                        <Play className="h-3 w-3" /> Run
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {runnerError && (
                <div className="rounded-md border border-red-200 bg-red-50 px-2.5 py-2 text-[11px] text-red-700">
                  {runnerError}
                </div>
              )}

              <pre className="min-h-[160px] flex-1 overflow-auto rounded-lg border border-[#262626] bg-[#070707] p-3 font-mono-code text-[11px] leading-relaxed text-[#f5f5f5] whitespace-pre-wrap">
                {runnerOutput || 'Output will appear here when a command runs.'}
              </pre>
            </div>
          )}

          {workbenchTab === 'preview' && (
            <div className="flex flex-1 flex-col min-h-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setPreviewUrl(previewUrlInput.trim());
                  setPreviewNonce((n) => n + 1);
                }}
                className="flex items-center gap-1.5 border-b border-slate-200 bg-slate-50 p-2"
              >
                <input
                  type="url"
                  value={previewUrlInput}
                  onChange={(e) => setPreviewUrlInput(e.target.value)}
                  placeholder="http://localhost:3000"
                  className="h-7 flex-1 rounded border border-slate-200 bg-white px-2 font-mono-code text-[11px] focus:border-[#111111] focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-7 rounded px-2.5 text-[11px] font-semibold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--rs-blue)' }}
                >
                  Load
                </button>
                {previewUrl && (
                  <a
                    href={previewUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open preview in new tab"
                    className="rounded p-1 text-slate-500 hover:bg-slate-200/70"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </form>
              {previewUrl ? (
                <iframe
                  key={`${previewUrl}-${previewNonce}`}
                  src={previewUrl}
                  title="Local app preview"
                  sandbox="allow-scripts allow-same-origin allow-forms"
                  className="flex-1 w-full border-0 bg-white"
                />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center p-6 text-center text-xs text-slate-500">
                  <Globe className="h-7 w-7 text-slate-400" />
                  <p className="mt-2 font-medium text-slate-800">Local preview</p>
                  <p className="mt-1 text-[11.5px]">
                    Enter your running dev server URL (e.g. <span className="font-mono-code">http://localhost:3000</span>) and click Load.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </aside>

      {lightboxSrc && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxSrc(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="Close image preview"
            className="absolute top-4 right-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-900 shadow hover:bg-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxSrc}
            alt="Full preview"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}
