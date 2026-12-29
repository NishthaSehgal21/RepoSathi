import { useRef } from 'react';
import {
  Check,
  ChevronDown,
  FileCode2,
  Filter,
  GitBranch,
  Info,
  Layers,
  Loader2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AI_MODES, TASK_RECIPES } from '../../data/demoWorkspaceData';
import type {
  AIModeId,
  IntegrationAppId,
  IssueTaskOption,
  ProjectOption,
  RecipeId,
  TaskRecipeDefinition,
  WorkflowPlan,
  WorkflowStepStatus,
} from '../../types/domain';
import { LuminaGoldRule } from '../lumina/LuminaVisuals';
import { StagePipelineBar, type CommandStageId } from './StagePipelineBar';
import { WorkflowStepCard } from './WorkflowStepCard';

interface PromptWorkspacePanelProps {
  activeStage: CommandStageId;
  onSelectStage: (stage: CommandStageId) => void;
  prompt: string;
  onChangePrompt: (value: string) => void;
  onClearPrompt: () => void;
  projects: ProjectOption[];
  activeProjectId: string;
  activeBranch: string;
  selectedFilePaths: string[];
  onRemoveFile: (path: string) => void;
  onChangeProject: (id: string) => void;
  issues: IssueTaskOption[];
  activeIssueId: string;
  onChangeIssue: (id: string) => void;
  selectedApps: Array<Exclude<IntegrationAppId, 'workspace'>>;
  onToggleApp: (app: Exclude<IntegrationAppId, 'workspace'>) => void;
  aiMode: AIModeId;
  onChangeAIMode: (mode: AIModeId) => void;
  onSelectRecipe: (recipe: TaskRecipeDefinition) => void;
  activeRecipeId?: RecipeId;
  onGeneratePlan: () => void;
  isGenerating: boolean;
  planError: string | null;
  workflow: WorkflowPlan | null;
  selectedStepId: string | null;
  onSelectStep: (stepId: string) => void;
  onRetryStep: (stepId: string) => void;
  statusFilter: 'all' | WorkflowStepStatus;
  onChangeStatusFilter: (filter: 'all' | WorkflowStepStatus) => void;
  planSectionRef?: React.RefObject<HTMLElement | null>;
  lastGeneratedAt?: string | null;
}

const ALL_STATUS_OPTIONS: Array<{ value: 'all' | WorkflowStepStatus; label: string }> = [
  { value: 'all', label: 'All statuses' },
  { value: 'draft', label: 'Draft' },
  { value: 'pending', label: 'Pending' },
  { value: 'running', label: 'Running' },
  { value: 'needs_review', label: 'Needs Review' },
  { value: 'waiting_approval', label: 'Waiting Approval' },
  { value: 'verified', label: 'Verified' },
  { value: 'failed', label: 'Failed' },
  { value: 'blocked', label: 'Blocked' },
  { value: 'stale', label: 'Stale' },
];

export function PromptWorkspacePanel({
  activeStage,
  onSelectStage,
  prompt,
  onChangePrompt,
  onClearPrompt,
  projects,
  activeProjectId,
  activeBranch,
  selectedFilePaths,
  onRemoveFile,
  onChangeProject,
  issues,
  activeIssueId,
  onChangeIssue,
  selectedApps,
  onToggleApp,
  aiMode,
  onChangeAIMode,
  onSelectRecipe,
  activeRecipeId,
  onGeneratePlan,
  isGenerating,
  planError,
  workflow,
  selectedStepId,
  onSelectStep,
  onRetryStep,
  statusFilter,
  onChangeStatusFilter,
  planSectionRef,
  lastGeneratedAt,
}: PromptWorkspacePanelProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? projects[0];
  const visibleSteps = workflow
    ? statusFilter === 'all'
      ? workflow.steps
      : workflow.steps.filter((s) => s.status === statusFilter)
    : [];

  const triggerGenerate = () => {
    if (isGenerating) return;
    if (!prompt.trim()) {
      onGeneratePlan();
      textareaRef.current?.focus();
      return;
    }
    onGeneratePlan();
  };

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    triggerGenerate();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      triggerGenerate();
    }
  };

  const totalSteps = workflow?.steps.length ?? 0;
  const verifiedCount =
    workflow?.steps.filter((s) => s.status === 'verified').length ?? 0;
  const failedCount =
    workflow?.steps.filter((s) => s.status === 'failed').length ?? 0;
  const waitingCount =
    workflow?.steps.filter((s) => s.status === 'waiting_approval').length ?? 0;
  const progressPct = totalSteps > 0 ? Math.round((verifiedCount / totalSteps) * 100) : 0;

  return (
    /* Block scroll container ensures textarea never collapses or clips */
    <section
      aria-label="Universal Prompt Workspace"
      className="rs-celestial-canvas rs-cc-scroll h-full min-w-0 overflow-y-auto px-4 py-5 sm:px-7 sm:py-6"
    >
      <div className="mx-auto max-w-4xl space-y-6 pb-10">
        {/* Editorial Studio Header */}
        <header className="rs-reveal space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono-code text-[10.5px] font-medium"
                style={{
                  backgroundColor: 'var(--rs-bg-panel)',
                  borderColor: 'var(--rs-border-default)',
                  color: 'var(--rs-text-primary)',
                }}
              >
                <GitBranch className="h-3 w-3" style={{ color: 'var(--rs-accent)' }} />
                {activeProject?.repository}
                <span style={{ color: 'var(--rs-gold)' }}>· {activeBranch}</span>
              </span>
              <span
                className="rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                style={{
                  backgroundColor: 'var(--rs-demo-bg)',
                  borderColor: 'var(--rs-demo-bd)',
                  color: 'var(--rs-demo-fg)',
                }}
              >
                DEMO Prototype
              </span>
            </div>
            <span
              className="text-[10px] font-semibold uppercase tracking-[0.16em]"
              style={{ color: 'var(--rs-gold)' }}
            >
              Plan · Review · Approve
            </span>
          </div>

          <h2
            className="font-display text-3xl leading-[1.06] tracking-tight sm:text-[38px]"
            style={{ color: 'var(--rs-text-primary)' }}
          >
            Command Center
          </h2>
          <p className="max-w-2xl text-[13px] leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
            One prompt across your connected developer tools. Click any stage below or any workflow step to inspect its details in the right panel — no external writes run automatically.
          </p>
        </header>

        {/* Interactive Clickable Execution Stage Pipeline */}
        <div className="rs-reveal">
          <StagePipelineBar
            activeStage={activeStage}
            onSelectStage={onSelectStage}
            selectedFileCount={selectedFilePaths.length}
            workflow={workflow}
            isGenerating={isGenerating}
          />
        </div>

        {/* Layered Illuminated Task Composer */}
        <div className="rs-composer-glow rs-reveal-delay-1">
          <form
            onSubmit={handleFormSubmit}
            noValidate
            className="rs-depth-layered relative z-10 rounded-2xl border p-4 sm:p-5"
            style={{
              background: 'var(--rs-composer-bg)',
              borderColor: 'var(--rs-border-strong)',
            }}
          >
            {/* Antique-gold to lavender top hairline sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-5 top-0 h-[1.5px] rounded-full"
              style={{ background: 'var(--rs-composer-sheen)' }}
            />

            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="command-prompt-composer"
                className="flex items-center gap-2 text-xs font-semibold cursor-pointer"
                style={{ color: 'var(--rs-text-primary)' }}
              >
                <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--rs-gold)' }} aria-hidden="true" />
                Task Prompt Composer
              </label>
              <span
                className="rounded-md border px-2 py-0.5 font-mono-code text-[10px]"
                style={{
                  backgroundColor: 'var(--rs-bg-raised)',
                  borderColor: 'var(--rs-border-subtle)',
                  color: 'var(--rs-text-muted)',
                }}
              >
                Ctrl / Cmd + Enter
              </span>
            </div>

            <textarea
              ref={textareaRef}
              id="command-prompt-composer"
              name="prompt"
              value={prompt}
              onChange={(e) => onChangePrompt(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={4}
              autoComplete="off"
              spellCheck
              aria-invalid={Boolean(planError)}
              aria-describedby={planError ? 'command-prompt-error' : undefined}
              placeholder="Describe what you want to investigate, plan, review, or draft across your repository..."
              className="rs-input relative z-10 min-h-[120px] w-full resize-y rounded-xl border p-3.5 text-[13.5px] leading-relaxed"
            />

            {/* Attached Files Context Strip */}
            {selectedFilePaths.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                  Context:
                </span>
                {selectedFilePaths.map((path) => (
                  <span
                    key={path}
                    className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono-code text-[10px]"
                    style={{
                      backgroundColor: 'var(--rs-accent-soft)',
                      borderColor: 'var(--rs-accent-border)',
                      color: 'var(--rs-accent)',
                    }}
                  >
                    <FileCode2 className="h-2.5 w-2.5" />
                    {path}
                    <button
                      type="button"
                      onClick={() => onRemoveFile(path)}
                      aria-label={`Remove ${path}`}
                      className="ml-0.5 opacity-70 hover:opacity-100 cursor-pointer"
                    >
                      <X className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Context-Aware Prompt Suggestions (derived from real active project, issue & files) */}
            {(() => {
              const activeIssue = issues.find((i) => i.id === activeIssueId);
              const firstFile = selectedFilePaths[0];
              const suggestions: Array<{ label: string; text: string }> = [];
              if (firstFile) {
                suggestions.push({
                  label: `Analyze ${firstFile.split('/').pop()}`,
                  text: `Inspect ${firstFile} on branch ${activeBranch} in ${activeProject?.repository ?? 'this repository'}, explain risks, and propose focused tests. Do not execute any write without approval.`,
                });
              }
              if (activeIssue) {
                suggestions.push({
                  label: `Investigate ${activeIssue.key}`,
                  text: `Investigate ${activeIssue.key} ("${activeIssue.title}") against ${activeProject?.repository ?? 'the repository'} on ${activeBranch}, draft root-cause notes, and prepare an approval-gated update.`,
                });
              }
              suggestions.push({
                label: `Audit ${activeBranch} docs`,
                text: `Compare recent changes in ${activeProject?.repository ?? 'this repository'} (${activeBranch}) against documentation and prepare an editable update preview.`,
              });
              return (
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                    Suggestions:
                  </span>
                  {suggestions.slice(0, 3).map((sug) => (
                    <button
                      key={sug.label}
                      type="button"
                      onClick={() => {
                        onChangePrompt(sug.text);
                        textareaRef.current?.focus();
                      }}
                      className="rs-focus-ring rs-btn-secondary inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-[10.5px] font-medium cursor-pointer"
                    >
                      <Sparkles className="h-2.5 w-2.5" style={{ color: 'var(--rs-gold)' }} aria-hidden="true" />
                      {sug.label}
                    </button>
                  ))}
                </div>
              );
            })()}

            {/* Consistent-Height Context Selectors */}
            <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label
                  htmlFor="composer-project"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--rs-text-muted)' }}
                >
                  Project
                </label>
                <div className="relative">
                  <select
                    id="composer-project"
                    value={activeProjectId}
                    onChange={(e) => onChangeProject(e.target.value)}
                    className="rs-input h-9 w-full appearance-none rounded-lg border pr-8 pl-3 text-xs font-medium cursor-pointer"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2"
                    style={{ color: 'var(--rs-text-muted)' }}
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="composer-issue"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--rs-text-muted)' }}
                >
                  Issue / Task (DEMO)
                </label>
                <div className="relative">
                  <select
                    id="composer-issue"
                    value={activeIssueId}
                    onChange={(e) => onChangeIssue(e.target.value)}
                    className="rs-input h-9 w-full appearance-none rounded-lg border pr-8 pl-3 text-xs font-medium cursor-pointer"
                  >
                    <option value="">None selected</option>
                    {issues.map((iss) => (
                      <option key={iss.id} value={iss.id}>
                        {iss.key} — {iss.title}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2"
                    style={{ color: 'var(--rs-text-muted)' }}
                    aria-hidden="true"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 lg:col-span-1">
                <label
                  htmlFor="composer-ai-mode"
                  className="mb-1 block text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--rs-text-muted)' }}
                >
                  AI Mode
                </label>
                <div className="relative">
                  <select
                    id="composer-ai-mode"
                    value={aiMode}
                    onChange={(e) => onChangeAIMode(e.target.value as AIModeId)}
                    className="rs-input h-9 w-full appearance-none rounded-lg border pr-8 pl-3 text-xs font-medium cursor-pointer"
                  >
                    {AI_MODES.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2"
                    style={{ color: 'var(--rs-text-muted)' }}
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>

            {/* Target Applications & Primary Gold-Accented Submit */}
            <div
              className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3.5"
              style={{ borderColor: 'var(--rs-border-subtle)' }}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                  Target apps
                </span>
                {(
                  [
                    { id: 'github' as const, label: 'GitHub', icon: GitBranch },
                    { id: 'issue_tracker' as const, label: 'Issue Tracker', icon: Layers },
                  ]
                ).map(({ id, label, icon: Icon }) => {
                  const active = selectedApps.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onToggleApp(id)}
                      aria-pressed={active}
                      className={`rs-focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium cursor-pointer ${
                        active ? 'rs-btn-accent-soft' : 'rs-btn-secondary'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearPrompt();
                    textareaRef.current?.focus();
                  }}
                  disabled={!prompt && !isGenerating}
                  className="rs-focus-ring rs-btn-secondary inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-medium disabled:opacity-45 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear
                </button>
                <button
                  type="submit"
                  disabled={isGenerating}
                  className="rs-focus-ring rs-btn-primary rs-btn-gold-ring inline-flex h-9 items-center gap-1.5 rounded-xl border px-4.5 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--rs-gold-light)' }} aria-hidden="true" />
                      Generate Plan
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Honest Safeguard & Usage Note */}
            <div
              className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px]"
              style={{ color: 'var(--rs-text-muted)' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-success)' }} />
                Generates an editable DEMO plan only. No external actions execute.
              </span>
              {workflow?.budgetAvailable && workflow.budgetSummary?.capUsd !== undefined ? (
                <span className="tabular-nums-ui font-mono-code">
                  Budget: ${workflow.budgetSummary.spentUsd ?? 0} / ${workflow.budgetSummary.capUsd}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Info className="h-3 w-3 shrink-0" aria-hidden="true" />
                  Usage/billing unavailable (no live provider)
                </span>
              )}
            </div>

            {planError && (
              <div
                id="command-prompt-error"
                role="alert"
                className="mt-3 rounded-xl border px-3 py-2 text-xs"
                style={{
                  backgroundColor: 'var(--rs-st-failed-bg)',
                  borderColor: 'var(--rs-st-failed-bd)',
                  color: 'var(--rs-st-failed-fg)',
                }}
              >
                {planError}
              </div>
            )}
          </form>
        </div>

        {/* Reusable Task Recipes (Editorial Suggestions) */}
        <section aria-label="Reusable task recipes" className="rs-reveal-delay-2">
          <div className="mb-3 flex items-center gap-3">
            <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--rs-text-muted)' }}>
              Prompt Templates &amp; Recipes
            </h3>
            <div className="flex-1"><LuminaGoldRule /></div>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {TASK_RECIPES.map((recipe) => {
              const active = activeRecipeId === recipe.id;
              return (
                <button
                  key={recipe.id}
                  type="button"
                  data-selected={active ? 'true' : 'false'}
                  onClick={() => onSelectRecipe(recipe)}
                  className="rs-focus-ring rs-card-interactive group rounded-xl border p-3.5 text-left cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--rs-bg-selected)' : 'var(--rs-bg-panel)',
                    borderColor: active ? 'var(--rs-gold-border)' : 'var(--rs-border-default)',
                    boxShadow: active ? 'var(--rs-shadow-selected)' : 'var(--rs-shadow-card)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                      {recipe.title}
                    </span>
                    {active ? (
                      <span
                        className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full"
                        style={{ backgroundColor: 'var(--rs-accent)', color: 'var(--rs-text-inverse)' }}
                        aria-hidden="true"
                      >
                        <Check className="h-3 w-3" strokeWidth={2.5} />
                      </span>
                    ) : (
                      <span
                        className="h-1.5 w-1.5 rounded-full opacity-0 transition-opacity group-hover:opacity-100"
                        style={{ backgroundColor: 'var(--rs-gold)' }}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                    {recipe.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Workflow Plan Preview & Real Execution Progress */}
        <section
          ref={planSectionRef}
          aria-label="Workflow plan preview"
          className="rs-reveal-delay-3 space-y-3"
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={{ color: 'var(--rs-text-muted)' }}>
                Generated Plan {workflow ? `· ${workflow.title}` : ''}
              </h3>
              {workflow && (
                <>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] tabular-nums-ui">
                    <button
                      type="button"
                      onClick={() => onSelectStage('execution')}
                      className="rs-focus-ring rounded-md px-1.5 py-0.5 font-medium hover:underline cursor-pointer"
                      style={{ color: 'var(--rs-success)' }}
                    >
                      {verifiedCount} verified
                    </button>
                    {failedCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onSelectStage('execution')}
                        className="rs-focus-ring rounded-md px-1.5 py-0.5 font-medium hover:underline cursor-pointer"
                        style={{ color: 'var(--rs-error)' }}
                      >
                        {failedCount} failed
                      </button>
                    )}
                    {waitingCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onSelectStage('review_approval')}
                        className="rs-focus-ring rounded-md px-1.5 py-0.5 font-medium hover:underline cursor-pointer"
                        style={{ color: 'var(--rs-accent)' }}
                      >
                        {waitingCount} awaiting approval
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectStage('plan_generation')}
                      className="rs-focus-ring rounded-md px-1.5 py-0.5 hover:underline cursor-pointer"
                      style={{ color: 'var(--rs-text-muted)' }}
                    >
                      {totalSteps} total steps
                    </button>
                    {lastGeneratedAt && (
                      <span className="font-mono-code text-[10px]" style={{ color: 'var(--rs-gold)' }}>
                        · {lastGeneratedAt} ({workflow.id})
                      </span>
                    )}
                  </div>
                  {/* Real computed progress bar */}
                  <div
                    className="mt-2 h-1.5 w-full max-w-md overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--rs-bg-elevated)' }}
                    role="progressbar"
                    aria-valuenow={progressPct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Verified steps progress"
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500 ease-out"
                      style={{
                        width: `${progressPct}%`,
                        background: 'linear-gradient(90deg, var(--rs-accent) 0%, var(--rs-success) 100%)',
                      }}
                    />
                  </div>
                </>
              )}
            </div>

            <div className="relative flex items-center">
              <Filter
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5"
                style={{ color: 'var(--rs-text-muted)' }}
                aria-hidden="true"
              />
              <label htmlFor="step-status-filter" className="sr-only">
                Filter steps by status
              </label>
              <select
                id="step-status-filter"
                value={statusFilter}
                onChange={(e) => onChangeStatusFilter(e.target.value as 'all' | WorkflowStepStatus)}
                className="rs-input h-8 appearance-none rounded-lg border pr-7 pl-8 text-xs font-medium cursor-pointer"
              >
                {ALL_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2 h-3.5 w-3.5"
                style={{ color: 'var(--rs-text-muted)' }}
                aria-hidden="true"
              />
            </div>
          </div>

          {isGenerating ? (
            <div className="space-y-2.5" aria-busy="true" aria-label="Generating DEMO workflow plan">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="rounded-xl border p-4"
                  style={{
                    backgroundColor: 'var(--rs-bg-panel)',
                    borderColor: 'var(--rs-border-default)',
                  }}
                >
                  <div className="rs-skeleton h-4 w-48 rounded" />
                  <div className="rs-skeleton mt-2.5 h-3 w-full rounded" />
                  <div className="rs-skeleton mt-2 h-3 w-2/3 rounded" />
                </div>
              ))}
            </div>
          ) : !workflow ? (
            <div
              className="rounded-2xl border border-dashed p-10 text-center text-xs"
              style={{
                backgroundColor: 'var(--rs-bg-panel)',
                borderColor: 'var(--rs-border-strong)',
                color: 'var(--rs-text-muted)',
              }}
            >
              No workflow plan yet. Enter a prompt or select a recipe above, then click{' '}
              <strong style={{ color: 'var(--rs-text-primary)' }}>Generate Plan</strong>.
            </div>
          ) : visibleSteps.length === 0 ? (
            <div
              className="rounded-xl border border-dashed p-6 text-center text-xs"
              style={{
                backgroundColor: 'var(--rs-bg-panel)',
                borderColor: 'var(--rs-border-strong)',
                color: 'var(--rs-text-muted)',
              }}
            >
              No steps match status &ldquo;{statusFilter.replace('_', ' ')}&rdquo;.
            </div>
          ) : (
            <div className="relative space-y-2.5 pl-3">
              {/* Vertical sequence connector line */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-4 bottom-4 left-0 w-[1.5px]"
                style={{
                  background:
                    'linear-gradient(180deg, var(--rs-accent-border) 0%, var(--rs-gold-border) 50%, var(--rs-border-default) 100%)',
                }}
              />
              {visibleSteps.map((step) => (
                <WorkflowStepCard
                  key={`${workflow.id}-${step.id}`}
                  step={step}
                  selected={step.id === selectedStepId}
                  onSelect={() => onSelectStep(step.id)}
                  onRetryStep={onRetryStep}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </section>
  );
}
