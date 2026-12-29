import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronDown,
  Clock,
  Code2,
  FileCode2,
  FileText,
  GitBranch,
  GitCommitHorizontal,
  Paperclip,
  Plus,
  Workflow,
} from 'lucide-react';
import { AI_MODES, COMPLETED_SAMPLE_WORKFLOW, TASK_RECIPES } from '../data/demoWorkspaceData';
import type { AIModeId, WorkflowPlan } from '../types/domain';
import {
  DeepSeekMark,
  GitHubMark,
  HeroCircuitArt,
  LinearMark,
  OllamaMark,
} from '../components/ui/BrandIcons';
import type { ActiveRepoContext } from '../components/shell/AppShell';
import { loadLocalWorkflow } from '../services/localWorkspaceStore';
import { authApi } from '../services/authApi';
import { useAuth } from '../context/AuthContext';

interface HomePageProps {
  repoContext: ActiveRepoContext;
  aiMode: AIModeId;
  onChangeAIMode: (mode: AIModeId) => void;
  onRunPrompt: (prompt: string, attachedFiles: string[]) => void;
}

interface RecentWorkflowItem {
  id: string;
  title: string;
  status: 'completed' | 'needs_review';
}

export function HomePage({
  repoContext,
  aiMode,
  onChangeAIMode,
  onRunPrompt,
}: HomePageProps) {
  const navigate = useNavigate();
  const { user, backendOnline } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<string[]>([]);
  const [attachOpen, setAttachOpen] = useState(false);
  const [modelOpen, setModelOpen] = useState(false);
  const [remoteWorkflows, setRemoteWorkflows] = useState<RecentWorkflowItem[]>([]);
  const controlsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (controlsRef.current && !controlsRef.current.contains(e.target as Node)) {
        setAttachOpen(false);
        setModelOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  useEffect(() => {
    if (!user || !backendOnline) {
      setRemoteWorkflows([]);
      return;
    }
    let active = true;
    authApi
      .listWorkflows()
      .then((res) => {
        if (!active) return;
        setRemoteWorkflows(
          res.workflows.slice(0, 2).map((wf) => ({
            id: wf.id,
            title: wf.title,
            status: wf.status === 'verified' ? 'completed' : 'needs_review',
          }))
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, backendOnline]);

  const localWf: WorkflowPlan = loadLocalWorkflow();
  const fallbackWorkflows: RecentWorkflowItem[] = [
    {
      id: COMPLETED_SAMPLE_WORKFLOW.id,
      title: COMPLETED_SAMPLE_WORKFLOW.title,
      status: 'completed',
    },
    {
      id: localWf.id,
      title: localWf.title,
      status: localWf.steps.every((s) => s.status === 'verified')
        ? 'completed'
        : 'needs_review',
    },
  ];
  const recentWorkflows = remoteWorkflows.length > 0 ? remoteWorkflows : fallbackWorkflows;

  const activeModel = AI_MODES.find((m) => m.id === aiMode) ?? AI_MODES[0];

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = prompt.trim();
    if (!trimmed) return;
    onRunPrompt(trimmed, attachedFiles);
    navigate('/workflows');
  };

  const toggleFile = (file: string) => {
    setAttachedFiles((prev) =>
      prev.includes(file) ? prev.filter((f) => f !== file) : [...prev, file]
    );
  };

  return (
    <div className="rs-dot-grid relative flex min-h-full flex-col overflow-x-hidden">
      <HeroCircuitArt />

      <div className="relative z-10 mx-auto flex w-full max-w-[820px] flex-1 flex-col px-5 pt-12 pb-8 sm:px-8 sm:pt-16">
        {/* Eyebrow + Headline */}
        <div>
          <div className="font-mono-code text-[12px] font-semibold tracking-[0.06em]" style={{ color: 'var(--rs-blue)' }}>
            $ {repoContext.isLive ? 'REPOSITORY SYNCED' : 'WORKSPACE READY'}
          </div>
          <h1
            className="mt-3 text-[38px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[48px]"
            style={{ color: 'var(--rs-text)' }}
          >
            Build with context.
          </h1>
          <p className="mt-2.5 text-[17px] leading-snug sm:text-[18px]" style={{ color: '#64748b' }}>
            Understand your code. Automate your workflow.
          </p>
        </div>

        {/* Prompt Input Card */}
        <form onSubmit={handleSubmit} className="rs-prompt-card mt-8 rounded-2xl p-4 sm:p-5">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                handleSubmit();
              }
            }}
            rows={2}
            placeholder="Ask your project anything..."
            className="w-full resize-none bg-transparent text-[15.5px] text-slate-900 placeholder:text-slate-400 focus:outline-none min-h-[58px]"
          />

          {attachedFiles.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {attachedFiles.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => toggleFile(f)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono-code text-[11px] text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <FileText className="h-3 w-3" /> {f} ×
                </button>
              ))}
            </div>
          )}

          <div ref={controlsRef} className="flex items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-2.5">
              {/* Attach file */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setAttachOpen((v) => !v);
                    setModelOpen(false);
                  }}
                  aria-label="Attach repository file"
                  className="rs-focus-ring flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                >
                  <Paperclip className="h-[18px] w-[18px]" />
                </button>
                {attachOpen && (
                  <div
                    className="absolute bottom-full left-0 z-30 mb-2 w-56 rounded-xl border bg-white p-1.5 shadow-lg"
                    style={{ borderColor: 'var(--rs-border)' }}
                  >
                    <div className="px-2 py-1 text-[11px] font-medium text-slate-400">
                      Attach context file
                    </div>
                    {repoContext.recentFiles.map((file) => {
                      const active = attachedFiles.includes(file);
                      return (
                        <button
                          key={file}
                          type="button"
                          onClick={() => toggleFile(file)}
                          className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 font-mono-code text-[11.5px] text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          <span className="truncate">{file}</span>
                          {active && <Check className="h-3.5 w-3.5 text-[#2557e5]" />}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <span className="h-5 w-px bg-slate-200" />

              {/* Model pill selector */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setModelOpen((v) => !v);
                    setAttachOpen(false);
                  }}
                  className="rs-focus-ring inline-flex h-9 items-center gap-2 rounded-lg border bg-white px-3 text-[13px] font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  style={{ borderColor: '#d7dfec' }}
                >
                  <DeepSeekMark className="h-4 w-4 shrink-0" />
                  <span>{activeModel.shortLabel}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {modelOpen && (
                  <div
                    className="absolute bottom-full left-0 z-30 mb-2 w-64 rounded-xl border bg-white p-1.5 shadow-lg"
                    style={{ borderColor: 'var(--rs-border)' }}
                  >
                    {AI_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          onChangeAIMode(m.id);
                          setModelOpen(false);
                        }}
                        className="flex w-full items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50 cursor-pointer"
                      >
                        <div>
                          <div className="text-xs font-medium text-slate-900">{m.label}</div>
                          <div className="mt-0.5 text-[11px] text-slate-500">{m.shortLabel}</div>
                        </div>
                        {m.id === aiMode && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2557e5]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Submit button */}
            <button
              type="submit"
              aria-label="Submit prompt"
              className="rs-focus-ring flex h-9 w-11 items-center justify-center rounded-lg text-white transition-colors cursor-pointer"
              style={{ backgroundColor: 'var(--rs-blue)' }}
              onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--rs-blue-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--rs-blue)')}
            >
              <ArrowRight className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </div>
        </form>

        {/* Quick actions row */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[13.5px] font-medium text-slate-800">
          <button
            type="button"
            onClick={() => {
              setPrompt(TASK_RECIPES[2].defaultPrompt);
            }}
            className="rs-focus-ring inline-flex items-center gap-2 rounded-md px-2 py-1 hover:bg-slate-200/50 cursor-pointer"
          >
            <Code2 className="h-4 w-4 text-slate-600" />
            <span>Explain repository</span>
          </button>

          <span className="hidden h-4 w-px bg-slate-300 sm:block" />

          <button
            type="button"
            onClick={() => {
              setPrompt(TASK_RECIPES[1].defaultPrompt);
            }}
            className="rs-focus-ring inline-flex items-center gap-2 rounded-md px-2 py-1 hover:bg-slate-200/50 cursor-pointer"
          >
            <FileCode2 className="h-4 w-4 text-slate-600" />
            <span>Review changes</span>
          </button>

          <span className="hidden h-4 w-px bg-slate-300 sm:block" />

          <button
            type="button"
            onClick={() => navigate('/workflows')}
            className="rs-focus-ring inline-flex items-center gap-2 rounded-md px-2 py-1 hover:bg-slate-200/50 cursor-pointer"
          >
            <Workflow className="h-4 w-4 text-slate-600" />
            <span>Create workflow</span>
          </button>
        </div>

        {/* Lower two-column split */}
        <section className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-0">
          {/* Left: Current repository */}
          <div className="md:border-r md:border-slate-200 md:pr-10">
            <h2 className="text-[17px] font-bold tracking-[-0.01em] text-slate-900">
              Current repository
            </h2>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px]">
              <GitHubMark className="h-5 w-5 text-slate-900" />
              <span className="rounded-md bg-[#eef2f8] px-2.5 py-1 font-mono-code font-medium text-slate-800">
                {repoContext.fullName}
              </span>
              <span className="h-4 w-px bg-slate-300" />
              <span className="inline-flex items-center gap-1 rounded-md bg-[#eef2f8] px-2 py-1 font-mono-code text-slate-600">
                <GitBranch className="h-3 w-3" /> {repoContext.branch}
              </span>
              <span className="h-4 w-px bg-slate-300" />
              <span className="inline-flex items-center gap-1 rounded-md bg-[#eef2f8] px-2 py-1 font-mono-code text-slate-600">
                <GitCommitHorizontal className="h-3.5 w-3.5" /> {repoContext.commitRef}
              </span>
            </div>

            <div className="mt-5">
              <div className="text-[12.5px] font-medium text-slate-500">Recent files</div>
              <ul className="mt-2.5 space-y-2">
                {repoContext.recentFiles.slice(0, 3).map((file) => (
                  <li key={file} className="flex items-center gap-2.5 font-mono-code text-[13px] text-slate-800">
                    <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="truncate">{file}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              to={repoContext.projectId ? `/projects?explore=${encodeURIComponent(repoContext.projectId)}` : '/projects'}
              className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold hover:underline"
              style={{ color: 'var(--rs-blue)' }}
            >
              Explore repository <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Right: Recent workflows */}
          <div className="md:pl-10">
            <h2 className="text-[17px] font-bold tracking-[-0.01em] text-slate-900">
              Recent workflows
            </h2>

            <div className="mt-4 divide-y divide-slate-200">
              {recentWorkflows.map((wf) => (
                <Link
                  key={wf.id}
                  to="/workflows"
                  className="flex items-center justify-between gap-3 py-3.5 first:pt-1 hover:opacity-80"
                >
                  <span className="flex min-w-0 items-center gap-3 text-[13.5px] font-medium text-slate-900">
                    <Workflow className="h-[18px] w-[18px] shrink-0" style={{ color: 'var(--rs-blue)' }} />
                    <span className="truncate">{wf.title}</span>
                  </span>
                  {wf.status === 'completed' ? (
                    <span
                      className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] font-medium"
                      style={{ backgroundColor: 'var(--rs-blue-soft)', color: 'var(--rs-blue-ink)' }}
                    >
                      <Check className="h-3 w-3" strokeWidth={2.5} /> Completed
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#edf0f5] px-2.5 py-1 text-[11.5px] font-medium text-slate-700">
                      <Clock className="h-3 w-3" /> Needs review
                    </span>
                  )}
                </Link>
              ))}
            </div>

            <Link
              to="/workflows"
              className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold hover:underline"
              style={{ color: 'var(--rs-blue)' }}
            >
              View workflows <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>

        {/* Bottom Connected tools bar */}
        <footer className="mt-auto pt-12">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200 pt-5 text-[13px]">
            <span className="font-medium text-slate-500">Connected tools</span>
            <span className="hidden h-4 w-px bg-slate-300 sm:block" />
            <span className="inline-flex items-center gap-2 font-medium text-slate-800">
              <GitHubMark className="h-[18px] w-[18px]" /> GitHub
            </span>
            <span className="hidden h-4 w-px bg-slate-200 sm:block" />
            <span className="inline-flex items-center gap-2 font-medium text-slate-800">
              <LinearMark className="h-[17px] w-[17px]" /> Linear
            </span>
            <span className="hidden h-4 w-px bg-slate-200 sm:block" />
            <span className="inline-flex items-center gap-2 font-medium text-slate-800">
              <OllamaMark className="h-[18px] w-[18px]" /> Ollama
            </span>
            <span className="hidden h-4 w-px bg-slate-200 sm:block" />
            <Link
              to="/integrations"
              className="inline-flex items-center gap-1 font-semibold hover:underline"
              style={{ color: 'var(--rs-blue)' }}
            >
              <Plus className="h-3.5 w-3.5" /> Connect
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
