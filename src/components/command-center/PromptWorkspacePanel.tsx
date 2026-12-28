import {
  RotateCcw,
  Sparkles,
  Loader2,
  GitBranch,
  Layers,
  Info,
  ShieldCheck,
  Filter,
  ChevronDown,
  Check,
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
import { WorkflowStepCard } from './WorkflowStepCard';

interface PromptWorkspacePanelProps {
  prompt: string;
  onChangePrompt: (value: string) => void;
  onClearPrompt: () => void;
  projects: ProjectOption[];
  activeProjectId: string;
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
  prompt,
  onChangePrompt,
  onClearPrompt,
  projects,
  activeProjectId,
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
}: PromptWorkspacePanelProps) {
  const canSubmit = prompt.trim().length > 0 && !isGenerating;
  const visibleSteps = workflow
    ? statusFilter === 'all'
      ? workflow.steps
      : workflow.steps.filter((s) => s.status === statusFilter)
    : [];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canSubmit) {
      e.preventDefault();
      onGeneratePlan();
    }
  };

  const verifiedCount =
    workflow?.steps.filter((s) => s.status === 'verified').length ?? 0;
  const failedCount =
    workflow?.steps.filter((s) => s.status === 'failed').length ?? 0;
  const waitingCount =
    workflow?.steps.filter((s) => s.status === 'waiting_approval').length ?? 0;

  return (
    <section
      aria-label="Universal Prompt Workspace"
      className="flex h-full min-w-0 flex-col gap-6 overflow-y-auto p-4 sm:p-6"
      style={{ backgroundColor: 'var(--rs-bg-canvas)' }}
    >
      {/* Workspace Header */}
      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2
            className="text-lg font-semibold tracking-tight"
            style={{ color: 'var(--rs-text-primary)' }}
          >
            Command Center
          </h2>
          <span
            className="rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{
              backgroundColor: 'var(--rs-demo-bg)',
              borderColor: 'var(--rs-demo-bd)',
              color: 'var(--rs-demo-fg)',
            }}
          >
            DEMO Prototype
          </span>
        </div>
        <p className="max-w-2xl text-[13px] leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
          Connect your developer tools. Control them from one prompt. Generate an editable,
          permission-controlled plan — no external action executes without approval.
        </p>
      </header>

      {/* Universal Prompt Composer — Visual Focal Point */}
      <div
        className="relative overflow-hidden rounded-2xl border p-4 sm:p-5"
        style={{
          background: 'var(--rs-composer-bg)',
          borderColor: 'var(--rs-border-default)',
          boxShadow: 'var(--rs-shadow-card)',
        }}
      >
        {/* Whisper-thin lavender accent sheen along top border */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px"
          style={{ background: 'var(--rs-composer-sheen)' }}
        />

        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="command-prompt-composer"
            className="flex items-center gap-2 text-xs font-semibold"
            style={{ color: 'var(--rs-text-primary)' }}
          >
            <Sparkles className="h-3.5 w-3.5" style={{ color: 'var(--rs-accent)' }} aria-hidden="true" />
            Natural-language prompt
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
          id="command-prompt-composer"
          value={prompt}
          onChange={(e) => onChangePrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={4}
          placeholder="Describe what you want to investigate, plan, review, or draft across your project..."
          className="rs-input w-full resize-y rounded-xl border p-3.5 text-[13.5px] leading-relaxed"
        />

        {/* Consistent-Height Context Selectors */}
        <div className="mt-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="composer-project"
              className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider"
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
              className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider"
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
              className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider"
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

        {/* Target Applications & Primary Submit Row */}
        <div
          className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t pt-3.5"
          style={{ borderColor: 'var(--rs-border-subtle)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--rs-text-muted)' }}
            >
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
              onClick={onClearPrompt}
              disabled={!prompt && !isGenerating}
              className="rs-focus-ring rs-btn-secondary inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium disabled:opacity-45 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear
            </button>
            <button
              type="button"
              onClick={onGeneratePlan}
              disabled={!canSubmit}
              className="rs-focus-ring rs-btn-primary inline-flex h-9 items-center gap-1.5 rounded-lg border px-4 text-xs font-semibold disabled:opacity-50 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Generate Plan
                </>
              )}
            </button>
          </div>
        </div>

        {/* Safeguard & Honest Usage Note */}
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
            role="alert"
            className="mt-3 rounded-lg border px-3 py-2 text-xs"
            style={{
              backgroundColor: 'var(--rs-st-failed-bg)',
              borderColor: 'var(--rs-st-failed-bd)',
              color: 'var(--rs-st-failed-fg)',
            }}
          >
            {planError}
          </div>
        )}
      </div>

      {/* Exact 4 Reusable Task Recipes */}
      <section aria-label="Reusable task recipes">
        <h3
          className="mb-2.5 text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--rs-text-muted)' }}
        >
          Reusable Task Recipes
        </h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {TASK_RECIPES.map((recipe) => {
            const active = activeRecipeId === recipe.id;
            return (
              <button
                key={recipe.id}
                type="button"
                data-selected={active ? 'true' : 'false'}
                onClick={() => onSelectRecipe(recipe)}
                className="rs-focus-ring rs-card-interactive rounded-xl border p-3.5 text-left cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--rs-bg-selected)' : 'var(--rs-bg-panel)',
                  borderColor: active ? 'var(--rs-accent-border)' : 'var(--rs-border-default)',
                  boxShadow: active ? 'var(--rs-shadow-selected)' : 'var(--rs-shadow-card)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-xs font-semibold"
                    style={{ color: 'var(--rs-text-primary)' }}
                  >
                    {recipe.title}
                  </span>
                  {active && (
                    <span
                      className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full"
                      style={{
                        backgroundColor: 'var(--rs-accent)',
                        color: 'var(--rs-text-inverse)',
                      }}
                      aria-hidden="true"
                    >
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                  )}
                </div>
                <p
                  className="mt-1.5 text-[11px] leading-relaxed"
                  style={{ color: 'var(--rs-text-secondary)' }}
                >
                  {recipe.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Workflow Plan Section */}
      <section aria-label="Workflow plan preview" className="space-y-3 pb-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3
              className="text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--rs-text-muted)' }}
            >
              Workflow Plan {workflow ? `· ${workflow.title}` : ''}
            </h3>
            {workflow && (
              <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] tabular-nums-ui">
                <span style={{ color: 'var(--rs-success)' }}>
                  {verifiedCount} verified
                </span>
                {failedCount > 0 && (
                  <span style={{ color: 'var(--rs-error)' }}>
                    {failedCount} failed
                  </span>
                )}
                {waitingCount > 0 && (
                  <span style={{ color: 'var(--rs-accent)' }}>
                    {waitingCount} awaiting approval
                  </span>
                )}
                <span style={{ color: 'var(--rs-text-muted)' }}>
                  {workflow.steps.length} total steps
                </span>
              </div>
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
              onChange={(e) =>
                onChangeStatusFilter(e.target.value as 'all' | WorkflowStepStatus)
              }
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

        {!workflow ? (
          <div
            className="rounded-xl border border-dashed p-8 text-center text-xs"
            style={{
              backgroundColor: 'var(--rs-bg-panel)',
              borderColor: 'var(--rs-border-strong)',
              color: 'var(--rs-text-muted)',
            }}
          >
            No workflow plan yet. Enter a prompt or select a task recipe, then click{' '}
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
          <div className="space-y-2.5">
            {visibleSteps.map((step) => (
              <WorkflowStepCard
                key={step.id}
                step={step}
                selected={step.id === selectedStepId}
                onSelect={() => onSelectStep(step.id)}
                onRetryStep={onRetryStep}
              />
            ))}
          </div>
        )}
      </section>
    </section>
  );
}
