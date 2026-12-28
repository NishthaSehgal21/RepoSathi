import { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  FileCode2,
  Folder,
  FolderOpen,
  Search,
  Send,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { DEMO_PROJECTS } from '../data/demoWorkspaceData';
import {
  DEMO_REPO_TREE,
  INITIAL_ASSISTANT_MESSAGES,
  type DemoAssistantMessage,
  type RepoTreeNode,
} from '../data/demoScreensData';
import { DemoBadge } from '../components/ui/DemoBadge';

function flattenFiles(nodes: RepoTreeNode[]): RepoTreeNode[] {
  const out: RepoTreeNode[] = [];
  for (const node of nodes) {
    if (node.kind === 'file') out.push(node);
    if (node.children) out.push(...flattenFiles(node.children));
  }
  return out;
}

const SUGGESTED_QUESTIONS = [
  'Explain this repository',
  'Find dependencies',
  'Explain cookieConfig.ts',
  'Understand API routes',
];

export function ProjectAssistantPage() {
  const [projectId, setProjectId] = useState(DEMO_PROJECTS[0].id);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<Set<string>>(
    () => new Set(['dir-src', 'dir-auth', 'dir-routes', 'dir-tests'])
  );
  const allFiles = useMemo(() => flattenFiles(DEMO_REPO_TREE), []);
  const [selectedPath, setSelectedPath] = useState('src/auth/cookieConfig.ts');
  const [centerTab, setCenterTab] = useState<'code' | 'structure' | 'routes'>('code');
  const [mobilePane, setMobilePane] = useState<'explorer' | 'code' | 'assistant'>('code');
  const [messages, setMessages] = useState<DemoAssistantMessage[]>(
    INITIAL_ASSISTANT_MESSAGES
  );
  const [question, setQuestion] = useState('');

  const activeProject =
    DEMO_PROJECTS.find((p) => p.id === projectId) ?? DEMO_PROJECTS[0];
  const selectedFile =
    allFiles.find((f) => f.path === selectedPath) ?? allFiles[0];

  const toggleFolder = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const submitQuestion = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: DemoAssistantMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
      isSample: true,
    };
    const replyMsg: DemoAssistantMessage = {
      id: `a_${Date.now() + 1}`,
      role: 'assistant',
      content: `SAMPLE DEMO RESPONSE (no live AI model called): Previewing context for "${selectedFile.path}". ${selectedFile.summary ?? 'Connect GitHub and a backend AI provider for live codebase answers.'}`,
      citations: [selectedFile.path],
      isSample: true,
    };
    setMessages((prev) => [...prev, userMsg, replyMsg]);
    setQuestion('');
  };

  const renderTree = (nodes: RepoTreeNode[], depth = 0) => {
    const q = search.trim().toLowerCase();
    return nodes.map((node) => {
      if (node.kind === 'folder') {
        const isOpen = expanded.has(node.id);
        const childMatches =
          !q ||
          flattenFiles(node.children ?? []).some((f) =>
            f.path.toLowerCase().includes(q)
          );
        if (!childMatches) return null;

        return (
          <div key={node.id}>
            <button
              type="button"
              onClick={() => toggleFolder(node.id)}
              style={{
                paddingLeft: `${depth * 12 + 8}px`,
                color: 'var(--rs-text-secondary)',
              }}
              className="rs-focus-ring rs-nav-item flex h-7 w-full items-center gap-1.5 rounded-md pr-2 text-left text-xs cursor-pointer"
            >
              {isOpen ? (
                <ChevronDown className="h-3 w-3 shrink-0" />
              ) : (
                <ChevronRight className="h-3 w-3 shrink-0" />
              )}
              {isOpen ? (
                <FolderOpen className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-accent)' }} />
              ) : (
                <Folder className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-text-muted)' }} />
              )}
              <span className="truncate font-medium">{node.name}</span>
            </button>
            {isOpen && node.children && renderTree(node.children, depth + 1)}
          </div>
        );
      }

      if (q && !node.path.toLowerCase().includes(q)) return null;
      const active = node.path === selectedFile.path;
      return (
        <button
          key={node.id}
          type="button"
          onClick={() => {
            setSelectedPath(node.path);
            setMobilePane('code');
          }}
          style={{
            paddingLeft: `${depth * 12 + 22}px`,
            backgroundColor: active ? 'var(--rs-accent-soft)' : 'transparent',
            color: active ? 'var(--rs-text-primary)' : 'var(--rs-text-secondary)',
          }}
          className="rs-focus-ring rs-nav-item flex h-7 w-full items-center gap-1.5 rounded-md pr-2 text-left text-xs cursor-pointer"
        >
          <FileCode2
            className="h-3.5 w-3.5 shrink-0"
            style={{ color: active ? 'var(--rs-accent)' : 'var(--rs-text-muted)' }}
          />
          <span className="font-mono-code truncate text-[11px]">{node.name}</span>
        </button>
      );
    });
  };

  const codeLines = (selectedFile.sampleCode ?? '').split('\n');

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Mobile / Tablet Pane Switcher */}
      <div
        className="flex shrink-0 border-b px-3 py-2 xl:hidden"
        style={{
          backgroundColor: 'var(--rs-bg-panel)',
          borderColor: 'var(--rs-border-subtle)',
        }}
      >
        <div
          role="tablist"
          aria-label="Codebase studio panels"
          className="grid w-full grid-cols-3 gap-1 rounded-lg border p-0.5"
          style={{
            backgroundColor: 'var(--rs-bg-input)',
            borderColor: 'var(--rs-border-default)',
          }}
        >
          {(
            [
              { id: 'explorer', label: 'Explorer' },
              { id: 'code', label: 'Code' },
              { id: 'assistant', label: 'Assistant' },
            ] as const
          ).map((tab) => {
            const active = mobilePane === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setMobilePane(tab.id)}
                className="rs-focus-ring h-8 rounded-md border px-2 text-xs font-medium cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--rs-accent-soft)' : 'transparent',
                  borderColor: active ? 'var(--rs-accent-border)' : 'transparent',
                  color: active ? 'var(--rs-text-primary)' : 'var(--rs-text-secondary)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Three-Zone Codebase Intelligence Studio */}
      <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[260px_minmax(0,1fr)_350px]">
        {/* LEFT — Repository Explorer */}
        <aside
          aria-label="Repository Explorer"
          className={`flex min-h-0 flex-col border-r ${
            mobilePane === 'explorer' ? 'flex' : 'hidden'
          } xl:flex`}
          style={{
            backgroundColor: 'var(--rs-bg-panel)',
            borderColor: 'var(--rs-border-subtle)',
          }}
        >
          <div className="space-y-3 border-b p-3.5" style={{ borderColor: 'var(--rs-border-subtle)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                Repository Explorer
              </span>
              <DemoBadge />
            </div>
            <div className="relative">
              <label htmlFor="studio-project-select" className="sr-only">
                Active project
              </label>
              <select
                id="studio-project-select"
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="rs-input h-8 w-full appearance-none rounded-lg border pr-7 pl-2.5 text-xs font-medium cursor-pointer"
              >
                {DEMO_PROJECTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.repository}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute top-1/2 right-2 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--rs-text-muted)' }}
              />
            </div>

            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
                style={{ color: 'var(--rs-text-muted)' }}
              />
              <label htmlFor="studio-file-search" className="sr-only">
                Search sample files
              </label>
              <input
                id="studio-file-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search sample files..."
                className="rs-input h-8 w-full rounded-lg border pr-2.5 pl-8 text-xs"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-2">{renderTree(DEMO_REPO_TREE)}</div>

          <div
            className="border-t p-3 text-[10px] leading-snug"
            style={{
              borderColor: 'var(--rs-border-subtle)',
              color: 'var(--rs-text-muted)',
            }}
          >
            Sample file tree for <span className="font-mono-code">{activeProject.repository}</span>. GitHub is not connected.
          </div>
        </aside>

        {/* CENTER — Code & Context Workspace */}
        <section
          aria-label="Code and Context Workspace"
          className={`flex min-h-0 min-w-0 flex-col overflow-hidden ${
            mobilePane === 'code' ? 'flex' : 'hidden'
          } xl:flex`}
          style={{ backgroundColor: 'var(--rs-bg-canvas)' }}
        >
          <div
            className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-border-subtle)',
            }}
          >
            <div className="flex min-w-0 items-center gap-2">
              <FileCode2 className="h-4 w-4 shrink-0" style={{ color: 'var(--rs-accent)' }} />
              <span
                className="font-mono-code truncate text-xs font-semibold"
                style={{ color: 'var(--rs-text-primary)' }}
              >
                {selectedFile.path}
              </span>
              <DemoBadge label="Sample File" />
            </div>

            <div className="flex items-center gap-1 rounded-lg border p-0.5" style={{ backgroundColor: 'var(--rs-bg-input)', borderColor: 'var(--rs-border-default)' }}>
              {(
                [
                  { id: 'code', label: 'Code Preview' },
                  { id: 'structure', label: 'Symbols & Deps' },
                  { id: 'routes', label: 'Routes & Docs' },
                ] as const
              ).map((t) => {
                const active = centerTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCenterTab(t.id)}
                    className="rs-focus-ring h-7 rounded-md border px-2.5 text-[11px] font-medium cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--rs-accent-soft)' : 'transparent',
                      borderColor: active ? 'var(--rs-accent-border)' : 'transparent',
                      color: active ? 'var(--rs-text-primary)' : 'var(--rs-text-secondary)',
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            <p className="mb-3 text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
              {selectedFile.summary}
            </p>

            {centerTab === 'code' && (
              <div
                className="overflow-x-auto rounded-xl border"
                style={{
                  backgroundColor: 'var(--rs-bg-sidebar)',
                  borderColor: 'var(--rs-border-default)',
                }}
              >
                <pre className="font-mono-code py-3 text-xs leading-6">
                  {codeLines.map((line, idx) => (
                    <div key={idx} className="flex px-3">
                      <span
                        className="tabular-nums-ui mr-4 w-6 shrink-0 select-none text-right text-[11px]"
                        style={{ color: 'var(--rs-text-muted)' }}
                      >
                        {idx + 1}
                      </span>
                      <code
                        className="whitespace-pre"
                        style={{
                          color: line.trim().startsWith('//')
                            ? 'var(--rs-text-muted)'
                            : line.includes('export ') || line.includes('import ') || line.includes('return ')
                            ? 'var(--rs-accent-hover)'
                            : 'var(--rs-text-primary)',
                        }}
                      >
                        {line || ' '}
                      </code>
                    </div>
                  ))}
                </pre>
              </div>
            )}

            {centerTab === 'structure' && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: 'var(--rs-bg-panel)',
                    borderColor: 'var(--rs-border-default)',
                  }}
                >
                  <h3 className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    Symbols (Sample)
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 font-mono-code text-[11px]" style={{ color: 'var(--rs-text-secondary)' }}>
                    {(selectedFile.symbols ?? []).map((s) => (
                      <li
                        key={s}
                        className="rounded border px-2.5 py-1.5"
                        style={{ backgroundColor: 'var(--rs-bg-input)', borderColor: 'var(--rs-border-subtle)' }}
                      >
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: 'var(--rs-bg-panel)',
                    borderColor: 'var(--rs-border-default)',
                  }}
                >
                  <h3 className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    Imports / Dependencies (Sample)
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 font-mono-code text-[11px]" style={{ color: 'var(--rs-text-secondary)' }}>
                    {(selectedFile.dependencies ?? []).map((d) => (
                      <li
                        key={d}
                        className="rounded border px-2.5 py-1.5"
                        style={{ backgroundColor: 'var(--rs-bg-input)', borderColor: 'var(--rs-border-subtle)' }}
                      >
                        {d}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {centerTab === 'routes' && (
              <div className="space-y-3">
                <div
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: 'var(--rs-bg-panel)',
                    borderColor: 'var(--rs-border-default)',
                  }}
                >
                  <h3 className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    Related API Routes (Sample)
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 font-mono-code text-[11px]" style={{ color: 'var(--rs-accent)' }}>
                    {(selectedFile.routes ?? []).map((r) => (
                      <li
                        key={r}
                        className="rounded border px-2.5 py-1.5"
                        style={{ backgroundColor: 'var(--rs-bg-input)', borderColor: 'var(--rs-border-subtle)' }}
                      >
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
                <div
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: 'var(--rs-bg-panel)',
                    borderColor: 'var(--rs-border-default)',
                  }}
                >
                  <h3 className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    <BookOpen className="h-3.5 w-3.5" style={{ color: 'var(--rs-accent)' }} />
                    Documentation Reference (Sample)
                  </h3>
                  <p className="mt-2 text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
                    {selectedFile.docsRef}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* RIGHT — AI Project Assistant Conversation */}
        <aside
          aria-label="AI Project Assistant Conversation"
          className={`flex min-h-0 flex-col border-l ${
            mobilePane === 'assistant' ? 'flex' : 'hidden'
          } xl:flex`}
          style={{
            backgroundColor: 'var(--rs-bg-panel)',
            borderColor: 'var(--rs-border-subtle)',
          }}
        >
          <div className="border-b p-3.5" style={{ borderColor: 'var(--rs-border-subtle)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--rs-accent)' }} />
                AI Project Assistant
              </span>
              <DemoBadge label="Sample Only" />
            </div>
            <p className="mt-1 text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
              Sample conversation UI. Live codebase answers require backend AI integration.
            </p>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className="rounded-xl border p-3 text-xs leading-relaxed"
                style={{
                  backgroundColor:
                    msg.role === 'user' ? 'var(--rs-bg-raised)' : 'var(--rs-bg-input)',
                  borderColor:
                    msg.role === 'user' ? 'var(--rs-border-default)' : 'var(--rs-accent-border)',
                  color: 'var(--rs-text-primary)',
                }}
              >
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: msg.role === 'assistant' ? 'var(--rs-accent)' : 'var(--rs-text-muted)' }}>
                  {msg.role === 'user' ? 'You' : 'RepoSathi Assistant (Sample)'}
                </div>
                <p style={{ color: 'var(--rs-text-secondary)' }}>{msg.content}</p>
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1">
                    {msg.citations.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setSelectedPath(c);
                          setMobilePane('code');
                        }}
                        className="rs-focus-ring rs-btn-accent-soft font-mono-code rounded border px-1.5 py-0.5 text-[10px] cursor-pointer"
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Suggested questions + Composer */}
          <div className="space-y-2.5 border-t p-3.5" style={{ borderColor: 'var(--rs-border-subtle)' }}>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => submitQuestion(q)}
                  className="rs-focus-ring rs-btn-secondary rounded-full border px-2.5 py-1 text-[10px] font-medium cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitQuestion(question);
              }}
              className="flex items-end gap-2"
            >
              <label htmlFor="studio-question" className="sr-only">
                Ask about the sample repository
              </label>
              <textarea
                id="studio-question"
                rows={2}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about this sample file..."
                className="rs-input flex-1 resize-none rounded-lg border px-2.5 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={!question.trim()}
                aria-label="Send question"
                className="rs-focus-ring rs-btn-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border disabled:opacity-45 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}
