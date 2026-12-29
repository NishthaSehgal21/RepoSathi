import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  CheckCircle2,
  ChevronDown,
  Edit3,
  Eye,
  FileCode2,
  FolderGit2,
  GitBranch,
  GitPullRequest,
  Info,
  Lock,
  PanelRightClose,
  PanelRightOpen,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getValidStepActions,
  type IntegrationAppId,
  type ProjectOption,
  type StepActionId,
  type WorkflowPlan,
  type WorkflowStep,
} from '../../types/domain';
import { LuminaGoldRule } from '../lumina/LuminaVisuals';
import type { CommandStageId } from './StagePipelineBar';
import { WorkflowStatusBadge } from './WorkflowStatusBadge';

export interface PlanApprovalState {
  status: 'pending_review' | 'approved_local' | 'changes_requested';
  note?: string;
  decidedAt?: string;
}

export const PLAN_REVIEW_CHECKLIST_ITEMS = [
  'Reviewed repository context, branch, and attached files.',
  'Checked operation risk categories and external write gates.',
  'Inspected generated plan steps and any pending issues.',
  'Understood local approval does not execute actions or save to backend.',
] as const;

interface InspectorReviewPanelProps {
  activeStage: CommandStageId;
  onSelectStage: (stage: CommandStageId) => void;
  activeProject: ProjectOption;
  activeBranch: string;
  aiModeLabel: string;
  selectedApps: Array<Exclude<IntegrationAppId, 'workspace'>>;
  workflow: WorkflowPlan | null;
  planApproval: PlanApprovalState;
  reviewChecklist: boolean[];
  onToggleChecklistItem: (index: number) => void;
  onApprovePlan: () => void;
  onRequestPlanChanges: (note: string) => void;
  step: WorkflowStep | null;
  onSelectStep: (stepId: string) => void;
  downstreamCount: number;
  preservedCount: number;
  selectedFilePaths: string[];
  onRemoveFile: (path: string) => void;
  isGenerating: boolean;
  onSaveEdit: (stepId: string, instruction: string, reason: string) => void;
  onRetryStep: (stepId: string) => void;
  onApproveStep: (stepId: string) => void;
  onRestorePrevious: (stepId: string) => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  isDrawer?: boolean;
  onCloseDrawer?: () => void;
}

const ACTION_META: Record<StepActionId, { label: string; icon: typeof Edit3 }> = {
  edit: { label: 'Edit', icon: Edit3 },
  inspect_result: { label: 'Inspect Result', icon: Eye },
  retry_step: { label: 'Retry This Step', icon: RefreshCw },
  review_action: { label: 'Review Action', icon: ShieldCheck },
  approve: { label: 'Approve', icon: CheckCircle2 },
  restore_previous: { label: 'Restore Previous Result', icon: RotateCcw },
};

const STAGE_META: Record<
  CommandStageId,
  { title: string; eyebrow: string; icon: typeof FolderGit2 }
> = {
  repo_analysis: {
    title: 'Repository Analysis',
    eyebrow: 'Stage 1 · Context',
    icon: FolderGit2,
  },
  impact_assessment: {
    title: 'Impact Assessment',
    eyebrow: 'Stage 2 · Risk & Deps',
    icon: GitPullRequest,
  },
  plan_generation: {
    title: 'Plan Generation',
    eyebrow: 'Stage 3 · Blueprint',
    icon: Sparkles,
  },
  review_approval: {
    title: 'Review & Approval',
    eyebrow: 'Stage 4 · Safeguards',
    icon: ShieldCheck,
  },
  execution: {
    title: 'Execution & Steps',
    eyebrow: 'Stage 5 · Step Detail',
    icon: PlayCircle,
  },
};

function deriveRisk(step: WorkflowStep): {
  level: 'Low' | 'Medium' | 'High';
  segments: 1 | 2 | 3;
  color: string;
  bg: string;
  bd: string;
  basis: string;
} {
  if (step.operationCategory === 'external_write') {
    return {
      level: 'High',
      segments: 3,
      color: 'var(--rs-error)',
      bg: 'var(--rs-st-failed-bg)',
      bd: 'var(--rs-st-failed-bd)',
      basis: 'External write — requires explicit user approval.',
    };
  }
  if (step.operationCategory === 'draft') {
    return {
      level: 'Medium',
      segments: 2,
      color: 'var(--rs-warning)',
      bg: 'var(--rs-st-needs_review-bg)',
      bd: 'var(--rs-st-needs_review-bd)',
      basis: 'Local draft only — review output before downstream writes.',
    };
  }
  return {
    level: 'Low',
    segments: 1,
    color: 'var(--rs-success)',
    bg: 'var(--rs-st-verified-bg)',
    bd: 'var(--rs-st-verified-bd)',
    basis: 'Read-only inspection — no external mutation.',
  };
}

function AccordionSection({
  title,
  count,
  open,
  onToggle,
  children,
}: {
  title: string;
  count?: number;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t pt-3" style={{ borderColor: 'var(--rs-border-subtle)' }}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="rs-focus-ring flex w-full items-center justify-between gap-2 rounded-md py-0.5 text-left cursor-pointer"
      >
        <span
          className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--rs-text-muted)' }}
        >
          {title}
          {count !== undefined && (
            <span
              className="tabular-nums-ui rounded-full px-1.5 py-0.2 text-[9.5px]"
              style={{
                backgroundColor: 'var(--rs-bg-elevated)',
                color: 'var(--rs-text-secondary)',
              }}
            >
              {count}
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          style={{ color: 'var(--rs-text-muted)' }}
        />
      </button>
      <div className="rs-accordion-body" data-open={open ? 'true' : 'false'}>
        <div className="rs-accordion-inner pt-2.5">{children}</div>
      </div>
    </section>
  );
}

export function InspectorReviewPanel({
  activeStage,
  onSelectStage,
  activeProject,
  activeBranch,
  aiModeLabel,
  selectedApps,
  workflow,
  planApproval,
  reviewChecklist,
  onToggleChecklistItem,
  onApprovePlan,
  onRequestPlanChanges,
  step,
  onSelectStep,
  downstreamCount,
  preservedCount,
  selectedFilePaths,
  onRemoveFile,
  isGenerating,
  onSaveEdit,
  onRetryStep,
  onApproveStep,
  onRestorePrevious,
  collapsed = false,
  onToggleCollapse,
  isDrawer = false,
  onCloseDrawer,
}: InspectorReviewPanelProps) {
  const [subMode, setSubMode] = useState<'overview' | 'edit' | 'result' | 'review'>('overview');
  const [draftInstruction, setDraftInstruction] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [confirmApproveOpen, setConfirmApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState('');
  const [openSections, setOpenSections] = useState({
    files: true,
    deps: true,
    checklist: true,
    params: false,
    evidence: true,
  });

  useEffect(() => {
    setSubMode('overview');
    setDraftInstruction(step?.instruction ?? '');
    setCorrectionReason('');
    setConfirmApproveOpen(false);
    setRejectOpen(false);
  }, [step?.id, step?.instruction, activeStage]);

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const stageMeta = STAGE_META[activeStage];
  const StageIcon = stageMeta.icon;

  // Collapsed desktop edge rail
  if (collapsed && !isDrawer) {
    return (
      <aside
        aria-label="Stage Inspector (collapsed)"
        className="flex h-full w-full flex-col items-center justify-between py-3"
        style={{ backgroundColor: 'var(--rs-bg-panel)' }}
      >
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Expand Stage Inspector"
            title="Expand Stage Inspector"
            className="rs-focus-ring rs-icon-btn flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer"
          >
            <PanelRightOpen className="h-3.5 w-3.5" />
          </button>
          <span
            className="flex h-7 w-7 items-center justify-center rounded-lg"
            style={{ backgroundColor: 'var(--rs-accent-soft)', color: 'var(--rs-accent)' }}
            title={`Active stage: ${stageMeta.title}`}
          >
            <StageIcon className="h-3.5 w-3.5" />
          </span>
        </div>

        <span
          className="select-none text-[10px] font-semibold uppercase tracking-[0.22em]"
          style={{
            color: 'var(--rs-text-muted)',
            writingMode: 'vertical-rl',
          }}
        >
          Inspector
        </span>

        <span
          className="h-2 w-2 rounded-full"
          style={{
            backgroundColor:
              step?.status === 'failed'
                ? 'var(--rs-error)'
                : step?.status === 'verified'
                  ? 'var(--rs-success)'
                  : 'var(--rs-gold)',
          }}
          aria-hidden="true"
        />
      </aside>
    );
  }

  const steps = workflow?.steps ?? [];
  const verifiedCount = steps.filter((s) => s.status === 'verified').length;
  const failedCount = steps.filter((s) => s.status === 'failed').length;
  const readCount = steps.filter((s) => s.operationCategory === 'read').length;
  const draftCount = steps.filter((s) => s.operationCategory === 'draft').length;
  const writeCount = steps.filter((s) => s.operationCategory === 'external_write').length;
  const depStepsCount = steps.filter((s) => s.dependencyIds.length > 0).length;

  const progressPct =
    steps.length > 0 ? Math.round((verifiedCount / steps.length) * 100) : 0;

  return (
    <aside
      aria-label="Dynamic Stage Inspector"
      className="rs-panel-ambient flex h-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--rs-bg-panel)' }}
    >
      {/* Persistent Top Inspector Header */}
      <div
        className="flex h-12 shrink-0 items-center justify-between gap-2 border-b px-4"
        style={{ borderColor: 'var(--rs-border-subtle)' }}
      >
        <div className="flex min-w-0 items-center gap-2">
          <StageIcon className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-gold)' }} />
          <span
            className="truncate text-[10px] font-semibold uppercase tracking-[0.14em]"
            style={{ color: 'var(--rs-gold)' }}
          >
            {stageMeta.eyebrow}
          </span>
        </div>
        {isDrawer ? (
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Close Stage Inspector drawer"
            className="rs-focus-ring rs-icon-btn flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse Stage Inspector"
              title="Collapse Stage Inspector"
              className="rs-focus-ring rs-icon-btn flex h-7 w-7 items-center justify-center rounded-lg border cursor-pointer"
            >
              <PanelRightClose className="h-3.5 w-3.5" />
            </button>
          )
        )}
      </div>

      {/* Compact Bidirectional Stage Switcher Strip */}
      <div
        role="tablist"
        aria-label="Inspector stages"
        className="grid shrink-0 grid-cols-5 gap-1 border-b px-2.5 py-2"
        style={{
          backgroundColor: 'var(--rs-bg-raised)',
          borderColor: 'var(--rs-border-subtle)',
        }}
      >
        {(Object.keys(STAGE_META) as CommandStageId[]).map((id) => {
          const meta = STAGE_META[id];
          const Icon = meta.icon;
          const active = activeStage === id;
          return (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={active}
              title={meta.title}
              aria-label={meta.title}
              onClick={() => onSelectStage(id)}
              className="rs-focus-ring relative flex h-8 flex-col items-center justify-center rounded-lg border transition-all duration-150 cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--rs-bg-panel)' : 'transparent',
                borderColor: active ? 'var(--rs-gold-border)' : 'transparent',
                color: active ? 'var(--rs-accent)' : 'var(--rs-text-muted)',
                boxShadow: active ? 'var(--rs-shadow-panel)' : 'none',
              }}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {active && (
                <span
                  aria-hidden="true"
                  className="mt-0.5 h-[2px] w-4 rounded-full"
                  style={{ background: 'linear-gradient(90deg, var(--rs-gold-light), var(--rs-accent))' }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Stage-Specific Body with Smooth Transition */}
      <div
        key={`${activeStage}-${step?.id ?? 'none'}`}
        className="rs-page-enter rs-cc-scroll flex-1 space-y-4 overflow-y-auto p-4 text-xs"
      >
        {/* Stage Title Banner */}
        <div className="border-b pb-3" style={{ borderColor: 'var(--rs-border-subtle)' }}>
          <h3
            className="font-display text-2xl leading-tight"
            style={{ color: 'var(--rs-text-primary)' }}
          >
            {activeStage === 'execution' && step ? step.title : stageMeta.title}
          </h3>
          <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
            Selecting a stage inspects its real state only — it never executes or approves external actions.
          </p>
        </div>

        {/* STAGE 1 — REPOSITORY ANALYSIS */}
        {activeStage === 'repo_analysis' && (
          <div className="space-y-4">
            <dl
              className="rs-depth-recessed space-y-2.5 rounded-xl border p-3.5 text-[11.5px]"
              style={{ borderColor: 'var(--rs-border-subtle)' }}
            >
              <div className="flex justify-between gap-2">
                <dt style={{ color: 'var(--rs-text-muted)' }}>Repository</dt>
                <dd className="font-mono-code font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                  {activeProject.repository}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt style={{ color: 'var(--rs-text-muted)' }}>Selected branch</dt>
                <dd className="font-mono-code" style={{ color: 'var(--rs-accent)' }}>
                  {activeBranch}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt style={{ color: 'var(--rs-text-muted)' }}>Sample commit ref</dt>
                <dd className="font-mono-code" style={{ color: 'var(--rs-text-primary)' }}>
                  {activeProject.lastCommitRef}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt style={{ color: 'var(--rs-text-muted)' }}>Language</dt>
                <dd style={{ color: 'var(--rs-text-primary)' }}>{activeProject.language}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt style={{ color: 'var(--rs-text-muted)' }}>Analysis status</dt>
                <dd className="font-medium" style={{ color: 'var(--rs-warning)' }}>
                  DEMO metadata only
                </dd>
              </div>
            </dl>

            <section>
              <h4 className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                Context Summary
              </h4>
              <p className="rounded-xl border p-3 leading-relaxed" style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-subtle)', color: 'var(--rs-text-secondary)' }}>
                {activeProject.contextSummary}
              </p>
            </section>

            <section>
              <div className="mb-2 flex items-center justify-between">
                <h4 className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                  Attached Files ({selectedFilePaths.length})
                </h4>
              </div>
              {selectedFilePaths.length === 0 ? (
                <p className="rounded-xl border border-dashed p-3.5 text-center text-[11px]" style={{ borderColor: 'var(--rs-border-default)', color: 'var(--rs-text-muted)' }}>
                  No files attached yet. Click files in the Repository Explorer to include them.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {selectedFilePaths.map((path) => (
                    <li
                      key={path}
                      className="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5"
                      style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-subtle)' }}
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <FileCode2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-accent)' }} />
                        <span className="font-mono-code truncate text-[11px]" style={{ color: 'var(--rs-text-primary)' }}>
                          {path}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveFile(path)}
                        aria-label={`Remove ${path}`}
                        className="opacity-70 hover:opacity-100 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <div className="flex items-start gap-2 rounded-xl border p-3 text-[11px]" style={{ backgroundColor: 'var(--rs-demo-bg)', borderColor: 'var(--rs-demo-bd)', color: 'var(--rs-demo-fg)' }}>
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>GitHub is not connected in this prototype; no live repository files were scanned.</span>
            </div>
          </div>
        )}

        {/* STAGE 2 — IMPACT ASSESSMENT */}
        {activeStage === 'impact_assessment' && (
          <div className="space-y-4">
            {!workflow ? (
              <div className="rounded-xl border border-dashed p-6 text-center text-[11px]" style={{ borderColor: 'var(--rs-border-default)', color: 'var(--rs-text-muted)' }}>
                Generate a plan first to inspect real operation risk categories and dependency impact.
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2 tabular-nums-ui">
                  {[
                    { label: 'Low (Read)', count: readCount, color: 'var(--rs-success)', bg: 'var(--rs-st-verified-bg)', bd: 'var(--rs-st-verified-bd)' },
                    { label: 'Med (Draft)', count: draftCount, color: 'var(--rs-warning)', bg: 'var(--rs-st-needs_review-bg)', bd: 'var(--rs-st-needs_review-bd)' },
                    { label: 'High (Write)', count: writeCount, color: 'var(--rs-error)', bg: 'var(--rs-st-failed-bg)', bd: 'var(--rs-st-failed-bd)' },
                  ].map((b) => (
                    <div key={b.label} className="rounded-xl border p-2.5 text-center" style={{ backgroundColor: b.bg, borderColor: b.bd }}>
                      <div className="font-display text-2xl leading-none" style={{ color: b.color }}>{b.count}</div>
                      <div className="mt-1 text-[10px] font-medium" style={{ color: 'var(--rs-text-secondary)' }}>{b.label}</div>
                    </div>
                  ))}
                </div>

                <dl className="rs-depth-recessed space-y-2 rounded-xl border p-3.5 text-[11px]" style={{ borderColor: 'var(--rs-border-subtle)' }}>
                  <div className="flex justify-between">
                    <dt style={{ color: 'var(--rs-text-muted)' }}>Dependent steps</dt>
                    <dd className="tabular-nums-ui font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                      {depStepsCount} of {steps.length}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt style={{ color: 'var(--rs-text-muted)' }}>Attached context files</dt>
                    <dd className="tabular-nums-ui font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                      {selectedFilePaths.length}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt style={{ color: 'var(--rs-text-muted)' }}>Write approval gates</dt>
                    <dd className="tabular-nums-ui font-semibold" style={{ color: writeCount > 0 ? 'var(--rs-error)' : 'var(--rs-success)' }}>
                      {writeCount}
                    </dd>
                  </div>
                </dl>

                <section>
                  <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                    Change & Risk Basis (Deterministic)
                  </h4>
                  <ul className="space-y-1.5">
                    {steps.map((s) => {
                      const r = deriveRisk(s);
                      return (
                        <li key={s.id}>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectStep(s.id);
                              onSelectStage('execution');
                            }}
                            className="rs-focus-ring flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors cursor-pointer"
                            style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-subtle)' }}
                          >
                            <span className="min-w-0">
                              <span className="block truncate text-[11px] font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                                {s.order}. {s.title}
                              </span>
                              <span className="font-mono-code text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                                {s.operationType}
                              </span>
                            </span>
                            <span className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: r.bg, borderColor: r.bd, color: r.color }}>
                              {r.level}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              </>
            )}
          </div>
        )}

        {/* STAGE 3 — PLAN GENERATION */}
        {activeStage === 'plan_generation' && (
          <div className="space-y-4">
            <dl className="rs-depth-recessed space-y-2 rounded-xl border p-3.5 text-[11px]" style={{ borderColor: 'var(--rs-border-subtle)' }}>
              <div className="flex justify-between gap-2">
                <dt style={{ color: 'var(--rs-text-muted)' }}>Status</dt>
                <dd className="font-semibold" style={{ color: isGenerating ? 'var(--rs-accent)' : workflow ? 'var(--rs-success)' : 'var(--rs-text-muted)' }}>
                  {isGenerating ? 'Generating DEMO plan...' : workflow ? 'Plan ready' : 'No plan generated'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt style={{ color: 'var(--rs-text-muted)' }}>AI Mode</dt>
                <dd className="text-right" style={{ color: 'var(--rs-text-primary)' }}>{aiModeLabel}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt style={{ color: 'var(--rs-text-muted)' }}>Target apps</dt>
                <dd className="capitalize" style={{ color: 'var(--rs-text-primary)' }}>
                  {selectedApps.length > 0 ? selectedApps.map((a) => a.replace('_', ' ')).join(', ') : 'Workspace only'}
                </dd>
              </div>
              {workflow && (
                <div className="flex justify-between gap-2">
                  <dt style={{ color: 'var(--rs-text-muted)' }}>Plan ID</dt>
                  <dd className="font-mono-code text-[10px]" style={{ color: 'var(--rs-gold)' }}>{workflow.id}</dd>
                </div>
              )}
            </dl>

            {workflow && (
              <section>
                <h4 className="mb-2 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                  Plan Steps ({steps.length}) · Click to inspect
                </h4>
                <ul className="space-y-1.5">
                  {steps.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectStep(s.id);
                          onSelectStage('execution');
                        }}
                        className="rs-focus-ring flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left cursor-pointer"
                        style={{
                          backgroundColor: step?.id === s.id ? 'var(--rs-bg-selected)' : 'var(--rs-bg-raised)',
                          borderColor: step?.id === s.id ? 'var(--rs-accent-border)' : 'var(--rs-border-subtle)',
                        }}
                      >
                        <span className="truncate text-[11px] font-medium" style={{ color: 'var(--rs-text-primary)' }}>
                          {s.order}. {s.title}
                        </span>
                        <WorkflowStatusBadge status={s.status} compact />
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        {/* STAGE 4 — REVIEW & APPROVAL (Strict Manual Approval Mechanism) */}
        {activeStage === 'review_approval' && (() => {
          const allChecked =
            reviewChecklist.length === PLAN_REVIEW_CHECKLIST_ITEMS.length &&
            reviewChecklist.every(Boolean);
          const checkedCount = reviewChecklist.filter(Boolean).length;
          const pendingIssues = steps.filter(
            (s) =>
              s.status === 'failed' ||
              s.status === 'stale' ||
              s.status === 'blocked' ||
              s.status === 'needs_review' ||
              s.status === 'waiting_approval'
          );
          const isPlanApproved = planApproval.status === 'approved_local';
          const isChangesRequested = planApproval.status === 'changes_requested';
          const allStepsVerified = steps.length > 0 && verifiedCount === steps.length;

          return (
            <div className="space-y-4">
              {/* 1. Verification Status (strictly SEPARATE from Approval) */}
              <section
                className="rs-depth-recessed rounded-xl border p-3.5"
                style={{ borderColor: 'var(--rs-border-subtle)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                    Verification Status
                  </span>
                  <span
                    className="rounded-full border px-2 py-0.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor: allStepsVerified ? 'var(--rs-st-verified-bg)' : 'var(--rs-st-pending-bg)',
                      borderColor: allStepsVerified ? 'var(--rs-st-verified-bd)' : 'var(--rs-st-pending-bd)',
                      color: allStepsVerified ? 'var(--rs-success)' : 'var(--rs-text-secondary)',
                    }}
                  >
                    {workflow ? `${verifiedCount}/${steps.length} Verified` : 'No Plan'}
                  </span>
                </div>
                <p className="mt-1.5 text-[10.5px] leading-snug" style={{ color: 'var(--rs-text-muted)' }}>
                  Verification and Approval are separate states. Verifying steps <strong style={{ color: 'var(--rs-text-primary)' }}>never</strong> automatically approves the plan.
                </p>
              </section>

              {/* 2. Interactive Review Checklist (required before Approve) */}
              <section className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                    Review Checklist (Required)
                  </h4>
                  <span
                    className="tabular-nums-ui text-[10px] font-semibold"
                    style={{ color: allChecked ? 'var(--rs-success)' : 'var(--rs-gold)' }}
                  >
                    {checkedCount}/{PLAN_REVIEW_CHECKLIST_ITEMS.length} reviewed
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {PLAN_REVIEW_CHECKLIST_ITEMS.map((label, idx) => {
                    const checked = Boolean(reviewChecklist[idx]);
                    return (
                      <li key={label}>
                        <label
                          className="flex cursor-pointer items-start gap-2.5 rounded-xl border p-2.5 text-[11px] leading-snug transition-colors"
                          style={{
                            backgroundColor: checked ? 'var(--rs-accent-soft)' : 'var(--rs-bg-raised)',
                            borderColor: checked ? 'var(--rs-accent-border)' : 'var(--rs-border-subtle)',
                            color: checked ? 'var(--rs-text-primary)' : 'var(--rs-text-secondary)',
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => onToggleChecklistItem(idx)}
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[#7555A5] cursor-pointer"
                          />
                          <span>{label}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {/* 3. Pending Issues */}
              <section className="space-y-2">
                <h4 className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                  Pending Issues ({pendingIssues.length})
                </h4>
                {pendingIssues.length === 0 ? (
                  <p className="rounded-xl border border-dashed p-3 text-center text-[11px]" style={{ borderColor: 'var(--rs-border-default)', color: 'var(--rs-text-muted)' }}>
                    No failed, stale, blocked, or pending review steps.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {pendingIssues.map((item) => (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectStep(item.id);
                            onSelectStage('execution');
                          }}
                          className="rs-focus-ring flex w-full items-start justify-between gap-2 rounded-xl border p-2.5 text-left transition-colors cursor-pointer"
                          style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-subtle)' }}
                        >
                          <div className="min-w-0">
                            <div className="truncate text-[11px] font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                              Step {item.order}: {item.title}
                            </div>
                            <div className="mt-0.5 truncate text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                              {item.staleReason || item.errorMessage || item.operationType}
                            </div>
                          </div>
                          <WorkflowStatusBadge status={item.status} compact />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <LuminaGoldRule />

              {/* 4. Approval Summary (actual current state) */}
              <section
                className="rounded-xl border p-3.5 space-y-1.5"
                style={{
                  backgroundColor: isPlanApproved
                    ? 'var(--rs-st-verified-bg)'
                    : isChangesRequested
                      ? 'var(--rs-st-failed-bg)'
                      : 'var(--rs-gold-soft)',
                  borderColor: isPlanApproved
                    ? 'var(--rs-st-verified-bd)'
                    : isChangesRequested
                      ? 'var(--rs-st-failed-bd)'
                      : 'var(--rs-gold-border)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-secondary)' }}>
                    Approval Summary
                  </span>
                  <span
                    className="text-[11px] font-bold"
                    style={{
                      color: isPlanApproved
                        ? 'var(--rs-success)'
                        : isChangesRequested
                          ? 'var(--rs-error)'
                          : 'var(--rs-gold)',
                    }}
                  >
                    {isPlanApproved
                      ? 'Approved Locally (DEMO)'
                      : isChangesRequested
                        ? 'Changes Requested'
                        : 'Not Approved Yet'}
                  </span>
                </div>
                {planApproval.decidedAt && (
                  <div className="tabular-nums-ui text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                    Updated locally at {planApproval.decidedAt}
                  </div>
                )}
                {planApproval.note && (
                  <p className="rounded-lg border px-2.5 py-1.5 text-[11px]" style={{ backgroundColor: 'var(--rs-bg-panel)', borderColor: 'var(--rs-border-subtle)', color: 'var(--rs-text-secondary)' }}>
                    Note: {planApproval.note}
                  </p>
                )}
                <p className="text-[10.5px] leading-snug" style={{ color: 'var(--rs-text-secondary)' }}>
                  Frontend-only state — not saved to a backend API. Approving does <strong>not</strong> execute any plan step or external action.
                </p>
              </section>

              {/* 5. Explicit Approve & Reject / Request Changes Actions */}
              {!confirmApproveOpen && !rejectOpen && (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={!workflow || !allChecked || isPlanApproved}
                      onClick={() => {
                        setRejectOpen(false);
                        setConfirmApproveOpen(true);
                      }}
                      className="rs-focus-ring rs-btn-primary inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold disabled:opacity-45 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isPlanApproved ? 'Approved (DEMO)' : 'Approve'}
                    </button>
                    <button
                      type="button"
                      disabled={!workflow}
                      onClick={() => {
                        setConfirmApproveOpen(false);
                        setRejectOpen(true);
                      }}
                      className="rs-focus-ring rs-btn-warning inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 text-xs font-semibold disabled:opacity-45 cursor-pointer"
                    >
                      <AlertTriangle className="h-3.5 w-3.5" />
                      Reject / Request Changes
                    </button>
                  </div>
                  {workflow && !allChecked && !isPlanApproved && (
                    <p className="text-[10.5px]" style={{ color: 'var(--rs-text-muted)' }}>
                      Check all {PLAN_REVIEW_CHECKLIST_ITEMS.length} review checklist items to enable Approve.
                    </p>
                  )}
                </div>
              )}

              {/* Confirmation Dialog before Approving */}
              {confirmApproveOpen && (
                <div
                  role="alertdialog"
                  aria-label="Confirm local plan approval"
                  className="rs-reveal space-y-2.5 rounded-xl border p-3.5"
                  style={{
                    backgroundColor: 'var(--rs-bg-raised)',
                    borderColor: 'var(--rs-gold-border)',
                  }}
                >
                  <div className="text-xs font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    Confirm manual approval?
                  </div>
                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                    This marks the plan as <strong>Approved Locally (DEMO)</strong> inside the browser only. It will <strong>not</strong> execute any step, contact GitHub/Issue Tracker, or persist to the backend.
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onApprovePlan();
                        setConfirmApproveOpen(false);
                      }}
                      className="rs-focus-ring rs-btn-primary inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg border px-3 text-xs font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmApproveOpen(false)}
                      className="rs-focus-ring rs-btn-secondary h-8 rounded-lg border px-3 text-xs font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Reject / Request Changes Form */}
              {rejectOpen && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onRequestPlanChanges(rejectNote);
                    setRejectNote('');
                    setRejectOpen(false);
                  }}
                  className="rs-reveal space-y-2.5 rounded-xl border p-3.5"
                  style={{
                    backgroundColor: 'var(--rs-st-failed-bg)',
                    borderColor: 'var(--rs-st-failed-bd)',
                  }}
                >
                  <label htmlFor="plan-reject-note" className="block text-xs font-semibold" style={{ color: 'var(--rs-st-failed-fg)' }}>
                    Reject / Request Changes (optional note)
                  </label>
                  <textarea
                    id="plan-reject-note"
                    rows={3}
                    value={rejectNote}
                    onChange={(e) => setRejectNote(e.target.value)}
                    placeholder="Describe what should be updated before approval..."
                    className="rs-input w-full rounded-lg border p-2.5 text-xs"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="rs-focus-ring rs-btn-warning h-8 flex-1 rounded-lg border px-3 text-xs font-semibold cursor-pointer"
                    >
                      Submit Request
                    </button>
                    <button
                      type="button"
                      onClick={() => setRejectOpen(false)}
                      className="rs-focus-ring rs-btn-secondary h-8 rounded-lg border px-3 text-xs font-medium cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {/* Honest Backend Notice */}
              <p className="flex items-start gap-1.5 text-[10px] leading-snug" style={{ color: 'var(--rs-text-muted)' }}>
                <Info className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
                No backend approval API is connected. Decisions live strictly in this browser tab session.
              </p>
            </div>
          );
        })()}

        {/* STAGE 5 — EXECUTION & SELECTED STEP INSPECTOR */}
        {activeStage === 'execution' && (
          <div className="space-y-4">
            {/* Real Execution Progress Summary */}
            {workflow && (
              <div className="rs-depth-recessed rounded-xl border p-3.5" style={{ borderColor: 'var(--rs-border-subtle)' }}>
                <div className="flex items-center justify-between text-[11px] tabular-nums-ui">
                  <span className="font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                    Execution Progress
                  </span>
                  <span style={{ color: 'var(--rs-accent)' }}>
                    {verifiedCount}/{steps.length} verified ({progressPct}%)
                  </span>
                </div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: 'var(--rs-bg-elevated)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${progressPct}%`,
                      background: 'linear-gradient(90deg, var(--rs-accent), var(--rs-success))',
                    }}
                  />
                </div>
                {failedCount > 0 && (
                  <p className="mt-2 text-[10.5px]" style={{ color: 'var(--rs-error)' }}>
                    {failedCount} step(s) failed. Use selective retry — verified steps stay preserved.
                  </p>
                )}
              </div>
            )}

            {!step ? (
              <div className="rounded-xl border border-dashed p-6 text-center text-[11px]" style={{ borderColor: 'var(--rs-border-default)', color: 'var(--rs-text-muted)' }}>
                Click any workflow step in the central workspace to inspect parameters, logs, risk, and valid actions.
              </div>
            ) : (
              (() => {
                const validActions = getValidStepActions(step);
                const risk = deriveRisk(step);
                const affectedItems = [
                  ...step.sourceEvidence.map((ev) => ({ key: `ev-${ev.id}`, label: ev.label, origin: 'Evidence' })),
                  ...selectedFilePaths.map((p) => ({ key: `ctx-${p}`, label: p, origin: 'Context' })),
                ];
                const checklist = [
                  {
                    label: step.operationCategory === 'external_write' ? 'Explicit approval required' : 'No external write executed',
                    ok: step.operationCategory !== 'external_write' || step.approvalState === 'approved',
                  },
                  { label: 'Source evidence attached', ok: step.sourceEvidence.length > 0 },
                  { label: 'No active error state', ok: step.status !== 'failed' },
                  { label: 'Rollback revision available', ok: step.previousRevisions.length > 0 },
                ];

                const handleActionClick = (action: StepActionId) => {
                  switch (action) {
                    case 'edit':
                      setSubMode('edit');
                      break;
                    case 'inspect_result':
                      setSubMode('result');
                      break;
                    case 'review_action':
                      setSubMode('review');
                      break;
                    case 'retry_step':
                      onRetryStep(step.id);
                      setSubMode('overview');
                      break;
                    case 'approve':
                      onApproveStep(step.id);
                      setSubMode('overview');
                      break;
                    case 'restore_previous':
                      onRestorePrevious(step.id);
                      setSubMode('overview');
                      break;
                  }
                };

                const getButtonClass = (action: StepActionId): string => {
                  if (action === 'approve') return 'rs-btn-primary';
                  if (action === 'retry_step' && step.status === 'failed') return 'rs-btn-warning';
                  if (action === 'review_action') return 'rs-btn-accent-soft';
                  return 'rs-btn-secondary';
                };

                return (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono-code text-[10.5px]" style={{ color: 'var(--rs-accent)' }}>
                        Step {step.order} · {step.operationType}
                      </span>
                      <WorkflowStatusBadge status={step.status} compact />
                    </div>

                    <p className="text-xs leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
                      {step.description}
                    </p>

                    {/* Valid Contextual Actions */}
                    <div className="flex flex-wrap gap-1.5">
                      {validActions.map((action) => {
                        const meta = ACTION_META[action];
                        const Icon = meta.icon;
                        return (
                          <button
                            key={action}
                            type="button"
                            onClick={() => handleActionClick(action)}
                            className={`rs-focus-ring inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium cursor-pointer ${getButtonClass(
                              action
                            )}`}
                          >
                            <Icon className="h-3 w-3" aria-hidden="true" />
                            {meta.label}
                          </button>
                        );
                      })}
                    </div>

                    {subMode === 'edit' && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          onSaveEdit(step.id, draftInstruction, correctionReason);
                          setSubMode('overview');
                        }}
                        className="rs-reveal space-y-3 rounded-xl border p-3.5"
                        style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-accent-border)' }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                            Edit Step Instruction
                          </span>
                          <button type="button" onClick={() => setSubMode('overview')} aria-label="Cancel edit" className="rs-focus-ring rs-icon-btn rounded-md border p-1 cursor-pointer">
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        <textarea
                          rows={4}
                          value={draftInstruction}
                          onChange={(e) => setDraftInstruction(e.target.value)}
                          className="rs-input w-full rounded-lg border p-2.5 text-xs leading-relaxed"
                        />
                        <input
                          type="text"
                          value={correctionReason}
                          onChange={(e) => setCorrectionReason(e.target.value)}
                          placeholder="Reason for edit (optional)"
                          className="rs-input h-8 w-full rounded-lg border px-2.5 text-xs"
                        />
                        <p className="tabular-nums-ui text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
                          Creates revision v{step.revision + 1}, preserves {preservedCount} unrelated step(s), marks {downstreamCount} downstream stale.
                        </p>
                        <button type="submit" className="rs-focus-ring rs-btn-primary inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer">
                          <Save className="h-3.5 w-3.5" /> Save Revision
                        </button>
                      </form>
                    )}

                    {subMode === 'result' && (
                      <div className="rs-reveal space-y-2 rounded-xl border p-3.5" style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-strong)' }}>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                            Result Detail / Logs (DEMO)
                          </span>
                          <button type="button" onClick={() => setSubMode('overview')} aria-label="Close result view" className="rs-focus-ring rs-icon-btn rounded-md border p-1 cursor-pointer">
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        <pre className="font-mono-code rs-cc-scroll max-h-56 overflow-auto whitespace-pre-wrap rounded-lg border p-3 text-[11px] leading-relaxed" style={{ backgroundColor: 'var(--rs-bg-input)', borderColor: 'var(--rs-border-subtle)', color: 'var(--rs-text-secondary)' }}>
                          {step.resultDetail}
                        </pre>
                      </div>
                    )}

                    {subMode === 'review' && (
                      <div className="rs-reveal space-y-2.5 rounded-xl border p-3.5" style={{ backgroundColor: 'var(--rs-st-waiting_approval-bg)', borderColor: 'var(--rs-st-waiting_approval-bd)' }}>
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 font-semibold" style={{ color: 'var(--rs-st-waiting_approval-fg)' }}>
                            <ShieldCheck className="h-4 w-4" /> Action Review Safeguard
                          </span>
                          <button type="button" onClick={() => setSubMode('overview')} aria-label="Close review view" className="rs-focus-ring rs-icon-btn rounded-md border p-1 cursor-pointer">
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="text-[11px]" style={{ color: 'var(--rs-text-secondary)' }}>
                          Target: <strong style={{ color: 'var(--rs-text-primary)' }}>{step.targetRecord}</strong>
                        </p>
                        {validActions.includes('approve') && (
                          <button
                            type="button"
                            onClick={() => {
                              onApproveStep(step.id);
                              setSubMode('overview');
                            }}
                            className="rs-focus-ring rs-btn-primary inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve (DEMO Local)
                          </button>
                        )}
                      </div>
                    )}

                    {/* Risk Level Card */}
                    <section className="rounded-xl border p-3.5" style={{ backgroundColor: risk.bg, borderColor: risk.bd }}>
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: risk.color }}>
                          Risk Level
                        </span>
                        <span className="text-xs font-bold" style={{ color: risk.color }}>
                          {risk.level} Risk
                        </span>
                      </div>
                      <div className="mt-2 flex gap-1.5" aria-hidden="true">
                        {[1, 2, 3].map((seg) => (
                          <div
                            key={seg}
                            className="h-1.5 flex-1 rounded-full"
                            style={{ backgroundColor: seg <= risk.segments ? risk.color : 'var(--rs-bg-panel)', opacity: seg <= risk.segments ? 1 : 0.45 }}
                          />
                        ))}
                      </div>
                      <p className="mt-2 text-[11px]" style={{ color: 'var(--rs-text-secondary)' }}>{risk.basis}</p>
                    </section>

                    <LuminaGoldRule />

                    <AccordionSection
                      title="Affected Files & Context"
                      count={affectedItems.length}
                      open={openSections.files}
                      onToggle={() => toggleSection('files')}
                    >
                      {affectedItems.length === 0 ? (
                        <p className="text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>No affected files attached yet.</p>
                      ) : (
                        <ul className="space-y-1.5">
                          {affectedItems.map((item) => (
                            <li key={item.key} className="flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px]" style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-subtle)' }}>
                              <span className="font-mono-code truncate" style={{ color: 'var(--rs-text-primary)' }}>{item.label}</span>
                              <span className="shrink-0 rounded px-1.5 py-0.5 text-[9.5px]" style={{ backgroundColor: 'var(--rs-bg-panel)', color: 'var(--rs-text-muted)' }}>{item.origin}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </AccordionSection>

                    <AccordionSection
                      title="Dependency Impact"
                      open={openSections.deps}
                      onToggle={() => toggleSection('deps')}
                    >
                      <div className="flex flex-col items-center gap-1.5 rounded-xl border p-3 text-[11px]" style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-subtle)' }}>
                        <div className="flex w-full justify-between">
                          <span style={{ color: 'var(--rs-text-muted)' }}>Upstream</span>
                          <span className="font-mono-code" style={{ color: 'var(--rs-text-primary)' }}>
                            {step.dependencyIds.length > 0 ? step.dependencyIds.map((id) => `Step ${id.replace('step-', '')}`).join(', ') : 'None'}
                          </span>
                        </div>
                        <ArrowDown className="h-3 w-3" style={{ color: 'var(--rs-gold)' }} />
                        <div className="flex w-full justify-between rounded-lg border px-2 py-1" style={{ backgroundColor: 'var(--rs-accent-soft)', borderColor: 'var(--rs-accent-border)' }}>
                          <span className="font-semibold" style={{ color: 'var(--rs-accent)' }}>Current</span>
                          <span className="font-mono-code font-semibold" style={{ color: 'var(--rs-text-primary)' }}>Step {step.order} (v{step.revision})</span>
                        </div>
                        <ArrowDown className="h-3 w-3" style={{ color: 'var(--rs-gold)' }} />
                        <div className="flex w-full justify-between">
                          <span style={{ color: 'var(--rs-text-muted)' }}>Downstream</span>
                          <span className="tabular-nums-ui" style={{ color: 'var(--rs-text-primary)' }}>{downstreamCount} dependent · {preservedCount} preserved</span>
                        </div>
                      </div>
                    </AccordionSection>

                    <AccordionSection
                      title="Review Checklist"
                      open={openSections.checklist}
                      onToggle={() => toggleSection('checklist')}
                    >
                      <ul className="space-y-1.5">
                        {checklist.map((item) => (
                          <li key={item.label} className="flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px]" style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-subtle)' }}>
                            {item.ok ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-success)' }} />
                            ) : (
                              <AlertTriangle className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-warning)' }} />
                            )}
                            <span style={{ color: item.ok ? 'var(--rs-text-primary)' : 'var(--rs-text-secondary)' }}>{item.label}</span>
                          </li>
                        ))}
                      </ul>
                    </AccordionSection>

                    <AccordionSection
                      title="Permissions & Parameters"
                      open={openSections.params}
                      onToggle={() => toggleSection('params')}
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                          {step.requiredPermissions.map((perm) => (
                            <span key={perm} className="font-mono-code inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px]" style={{ backgroundColor: 'var(--rs-bg-input)', borderColor: 'var(--rs-border-default)', color: 'var(--rs-text-secondary)' }}>
                              <Lock className="h-2.5 w-2.5" style={{ color: 'var(--rs-accent)' }} />
                              {perm}
                            </span>
                          ))}
                        </div>
                        <pre className="font-mono-code rs-cc-scroll overflow-x-auto rounded-xl border p-2.5 text-[10px]" style={{ backgroundColor: 'var(--rs-bg-input)', borderColor: 'var(--rs-border-subtle)', color: 'var(--rs-text-secondary)' }}>
                          {JSON.stringify(step.parameters, null, 2)}
                        </pre>
                      </div>
                    </AccordionSection>

                    <section className="rounded-xl border p-3" style={{ backgroundColor: 'var(--rs-bg-input)', borderColor: 'var(--rs-border-subtle)' }}>
                      <h4 className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
                        <GitBranch className="h-3 w-3" style={{ color: 'var(--rs-gold)' }} /> Usage / Cost
                      </h4>
                      {step.usage ? (
                        <div className="font-mono-code space-y-1 text-[11px]" style={{ color: 'var(--rs-text-secondary)' }}>
                          {step.usage.inputTokens !== undefined && <div>Input: {step.usage.inputTokens} tok</div>}
                          {step.usage.outputTokens !== undefined && <div>Output: {step.usage.outputTokens} tok</div>}
                          {step.usage.estimatedCostUsd !== undefined && <div>Cost: ${step.usage.estimatedCostUsd.toFixed(4)}</div>}
                        </div>
                      ) : (
                        <p className="flex items-start gap-1.5 text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
                          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                          Unavailable in DEMO mode.
                        </p>
                      )}
                    </section>

                    {step.previousRevisions.length > 0 && (
                      <AccordionSection
                        title="Saved Revisions"
                        count={step.previousRevisions.length}
                        open={openSections.evidence}
                        onToggle={() => toggleSection('evidence')}
                      >
                        <ul className="space-y-1.5">
                          {[...step.previousRevisions].reverse().map((rev) => (
                            <li key={rev.revision} className="rounded-lg border p-2.5 text-[11px]" style={{ backgroundColor: 'var(--rs-bg-input)', borderColor: 'var(--rs-border-subtle)' }}>
                              <div className="font-mono-code text-[10px]" style={{ color: 'var(--rs-accent)' }}>
                                v{rev.revision} · {rev.status.replace('_', ' ')}
                              </div>
                              <p className="mt-0.5 line-clamp-2" style={{ color: 'var(--rs-text-secondary)' }}>{rev.resultSummary}</p>
                            </li>
                          ))}
                        </ul>
                      </AccordionSection>
                    )}
                  </div>
                );
              })()
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
