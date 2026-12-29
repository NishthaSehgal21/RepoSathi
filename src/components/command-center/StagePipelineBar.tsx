import {
  CheckCircle2,
  ChevronRight,
  FolderGit2,
  GitPullRequest,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  AlertTriangle,
  Loader2,
  XCircle,
} from 'lucide-react';
import type { WorkflowPlan } from '../../types/domain';

export type CommandStageId =
  | 'repo_analysis'
  | 'impact_assessment'
  | 'plan_generation'
  | 'review_approval'
  | 'execution';

interface StagePipelineBarProps {
  activeStage: CommandStageId;
  onSelectStage: (stage: CommandStageId) => void;
  selectedFileCount: number;
  workflow: WorkflowPlan | null;
  isGenerating: boolean;
}

interface StageDescriptor {
  id: CommandStageId;
  label: string;
  shortLabel: string;
  meta: string;
  tone: 'neutral' | 'active' | 'success' | 'warning' | 'error';
  icon: typeof FolderGit2;
  spinning?: boolean;
}

const TONE_COLOR: Record<StageDescriptor['tone'], string> = {
  neutral: 'var(--rs-text-muted)',
  active: 'var(--rs-accent)',
  success: 'var(--rs-success)',
  warning: 'var(--rs-warning)',
  error: 'var(--rs-error)',
};

export function StagePipelineBar({
  activeStage,
  onSelectStage,
  selectedFileCount,
  workflow,
  isGenerating,
}: StagePipelineBarProps) {
  const steps = workflow?.steps ?? [];
  const total = steps.length;
  const verified = steps.filter((s) => s.status === 'verified').length;
  const failed = steps.filter((s) => s.status === 'failed').length;
  const running = steps.filter((s) => s.status === 'running').length;
  const needsReviewOrApproval = steps.filter(
    (s) =>
      s.status === 'waiting_approval' ||
      s.status === 'needs_review' ||
      s.status === 'stale'
  ).length;
  const highRiskCount = steps.filter(
    (s) => s.operationCategory === 'external_write'
  ).length;

  const stages: StageDescriptor[] = [
    {
      id: 'repo_analysis',
      label: 'Repository Analysis',
      shortLabel: 'Analysis',
      meta:
        selectedFileCount > 0
          ? `${selectedFileCount} file${selectedFileCount === 1 ? '' : 's'} attached`
          : 'DEMO metadata',
      tone: selectedFileCount > 0 ? 'success' : 'neutral',
      icon: FolderGit2,
    },
    {
      id: 'impact_assessment',
      label: 'Impact Assessment',
      shortLabel: 'Impact',
      meta:
        total === 0
          ? 'No plan yet'
          : highRiskCount > 0
            ? `${highRiskCount} write gate${highRiskCount === 1 ? '' : 's'}`
            : 'Read / draft only',
      tone: total === 0 ? 'neutral' : highRiskCount > 0 ? 'warning' : 'success',
      icon: GitPullRequest,
    },
    {
      id: 'plan_generation',
      label: 'Plan Generation',
      shortLabel: 'Plan',
      meta: isGenerating
        ? 'Generating...'
        : total > 0
          ? `${total} step${total === 1 ? '' : 's'} ready`
          : 'Awaiting prompt',
      tone: isGenerating ? 'active' : total > 0 ? 'active' : 'neutral',
      icon: isGenerating ? Loader2 : Sparkles,
      spinning: isGenerating,
    },
    {
      id: 'review_approval',
      label: 'Review & Approval',
      shortLabel: 'Review',
      meta:
        total === 0
          ? 'Idle'
          : needsReviewOrApproval > 0
            ? `${needsReviewOrApproval} pending`
            : 'No pending reviews',
      tone:
        total === 0
          ? 'neutral'
          : needsReviewOrApproval > 0
            ? 'warning'
            : 'success',
      icon: needsReviewOrApproval > 0 ? AlertTriangle : ShieldCheck,
    },
    {
      id: 'execution',
      label: 'Execution & Steps',
      shortLabel: 'Execution',
      meta:
        total === 0
          ? 'Not started'
          : failed > 0
            ? `${failed} failed · ${verified}/${total}`
            : running > 0
              ? `Running · ${verified}/${total}`
              : `${verified}/${total} verified`,
      tone:
        total === 0
          ? 'neutral'
          : failed > 0
            ? 'error'
            : running > 0
              ? 'active'
              : verified === total
                ? 'success'
                : 'neutral',
      icon:
        failed > 0
          ? XCircle
          : running > 0
            ? Loader2
            : verified === total && total > 0
              ? CheckCircle2
              : PlayCircle,
      spinning: running > 0,
    },
  ];

  return (
    <div
      role="tablist"
      aria-label="Command Center pipeline stages"
      className="rs-depth-recessed flex items-center gap-1 overflow-x-auto rounded-2xl border p-1.5 rs-cc-scroll"
      style={{ borderColor: 'var(--rs-border-default)' }}
    >
      {stages.map((stage, idx) => {
        const Icon = stage.icon;
        const active = activeStage === stage.id;
        return (
          <div key={stage.id} className="flex shrink-0 items-center gap-1">
            <button
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => onSelectStage(stage.id)}
              className="rs-focus-ring group relative flex min-w-[126px] items-center gap-2 rounded-xl border px-3 py-2 text-left transition-all duration-200 cursor-pointer"
              style={{
                backgroundColor: active ? 'var(--rs-bg-panel)' : 'transparent',
                borderColor: active ? 'var(--rs-accent-border)' : 'transparent',
                boxShadow: active ? 'var(--rs-shadow-selected)' : 'none',
              }}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3 bottom-0 left-3 h-[2px] rounded-full"
                  style={{
                    background:
                      'linear-gradient(90deg, var(--rs-gold-light), var(--rs-accent))',
                  }}
                />
              )}
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-transform duration-150 group-hover:scale-105"
                style={{
                  backgroundColor: active
                    ? 'var(--rs-accent-soft)'
                    : 'var(--rs-bg-panel)',
                  borderColor: active
                    ? 'var(--rs-gold-border)'
                    : 'var(--rs-border-subtle)',
                  color: TONE_COLOR[stage.tone],
                }}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${stage.spinning ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              </span>
              <span className="min-w-0 leading-tight">
                <span
                  className="block truncate text-[11.5px] font-semibold"
                  style={{
                    color: active
                      ? 'var(--rs-text-primary)'
                      : 'var(--rs-text-secondary)',
                  }}
                >
                  <span className="hidden sm:inline">{stage.label}</span>
                  <span className="sm:hidden">{stage.shortLabel}</span>
                </span>
                <span
                  className="tabular-nums-ui mt-0.5 block truncate text-[10px]"
                  style={{
                    color: active ? TONE_COLOR[stage.tone] : 'var(--rs-text-muted)',
                  }}
                >
                  {stage.meta}
                </span>
              </span>
            </button>

            {idx < stages.length - 1 && (
              <ChevronRight
                className="h-3.5 w-3.5 shrink-0 opacity-45"
                style={{ color: 'var(--rs-text-muted)' }}
                aria-hidden="true"
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
