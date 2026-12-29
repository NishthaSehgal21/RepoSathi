import {
  AlertTriangle,
  Cpu,
  GitBranch,
  Layers,
  Link2,
  Lock,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { getValidStepActions, type WorkflowStep } from '../../types/domain';
import { WorkflowStatusBadge } from './WorkflowStatusBadge';

interface WorkflowStepCardProps {
  step: WorkflowStep;
  selected: boolean;
  onSelect: () => void;
  onRetryStep: (stepId: string) => void;
}

const APP_LABEL = {
  github: { name: 'GitHub', icon: GitBranch },
  issue_tracker: { name: 'Issue Tracker', icon: Layers },
  workspace: { name: 'Workspace', icon: Cpu },
};

export function WorkflowStepCard({
  step,
  selected,
  onSelect,
  onRetryStep,
}: WorkflowStepCardProps) {
  const appMeta = APP_LABEL[step.app];
  const AppIcon = appMeta.icon;
  const validActions = getValidStepActions(step);
  const canQuickRetry = validActions.includes('retry_step');
  const isProtectedWrite =
    step.operationCategory === 'external_write' &&
    step.status === 'verified' &&
    Boolean(step.hasCompletedExternalWrite);

  return (
    <article
      data-selected={selected ? 'true' : 'false'}
      className="rs-card-interactive relative overflow-hidden rounded-xl border"
      style={{
        backgroundColor: selected ? 'var(--rs-bg-selected)' : 'var(--rs-bg-panel)',
        borderColor: selected
          ? 'var(--rs-accent-border)'
          : step.status === 'failed'
          ? 'var(--rs-st-failed-bd)'
          : step.status === 'stale'
          ? 'var(--rs-st-stale-bd)'
          : 'var(--rs-border-default)',
        boxShadow: selected ? 'var(--rs-shadow-selected)' : 'var(--rs-shadow-card)',
      }}
    >
      {selected && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-0 w-[3.5px]"
          style={{
            background:
              'linear-gradient(180deg, var(--rs-gold-light) 0%, var(--rs-accent) 100%)',
          }}
        />
      )}

      <div
        role="button"
        tabIndex={0}
        onClick={onSelect}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect();
          }
        }}
        aria-pressed={selected}
        aria-label={`Select step ${step.order}: ${step.title}, status ${step.status.replace('_', ' ')}`}
        className="rs-focus-ring rounded-xl p-4 text-left cursor-pointer"
      >
        {/* Header Row */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="tabular-nums-ui flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[10px] font-semibold"
              style={{
                backgroundColor: selected ? 'var(--rs-accent-soft)' : 'var(--rs-bg-raised)',
                borderColor: selected ? 'var(--rs-accent-border)' : 'var(--rs-border-subtle)',
                color: selected ? 'var(--rs-accent-hover)' : 'var(--rs-text-secondary)',
              }}
            >
              {step.order}
            </span>
            <h4
              className="truncate text-[13px] font-semibold tracking-tight"
              style={{ color: 'var(--rs-text-primary)' }}
            >
              {step.title}
            </h4>
          </div>
          <WorkflowStatusBadge status={step.status} compact />
        </div>
        {selected && (
          <div
            className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--rs-gold)' }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--rs-gold)' }} />
            Active in Right Inspector
          </div>
        )}

        {/* App + Operation Row */}
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
          <span
            className="inline-flex h-5 items-center gap-1 rounded-md border px-2 font-medium"
            style={{
              backgroundColor: 'var(--rs-bg-raised)',
              borderColor: 'var(--rs-border-subtle)',
              color: 'var(--rs-text-secondary)',
            }}
          >
            <AppIcon className="h-3 w-3" style={{ color: 'var(--rs-accent)' }} aria-hidden="true" />
            {appMeta.name}
          </span>
          <span
            className="font-mono-code inline-flex h-5 items-center rounded-md border px-2 text-[10px]"
            style={{
              backgroundColor: 'var(--rs-bg-input)',
              borderColor: 'var(--rs-border-subtle)',
              color: 'var(--rs-text-muted)',
            }}
          >
            {step.operationType}
          </span>
          <span className="tabular-nums-ui text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
            v{step.revision} · attempt {step.attempt}
          </span>
        </div>

        {/* Result Summary */}
        <p
          className="mt-2.5 text-xs leading-relaxed"
          style={{ color: 'var(--rs-text-secondary)' }}
        >
          {step.resultSummary}
        </p>

        {/* Restrained Error Banner */}
        {step.status === 'failed' && step.errorMessage && (
          <div
            className="mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] leading-snug"
            style={{
              backgroundColor: 'var(--rs-st-failed-bg)',
              borderColor: 'var(--rs-st-failed-bd)',
              color: 'var(--rs-st-failed-fg)',
            }}
          >
            <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{step.errorMessage}</span>
          </div>
        )}

        {/* Restrained Stale Banner */}
        {step.status === 'stale' && step.staleReason && (
          <div
            className="mt-3 flex items-start gap-2 rounded-lg border px-3 py-2 text-[11px] leading-snug"
            style={{
              backgroundColor: 'var(--rs-st-stale-bg)',
              borderColor: 'var(--rs-st-stale-bd)',
              color: 'var(--rs-st-stale-fg)',
            }}
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{step.staleReason}</span>
          </div>
        )}

        {/* Footer: Dependencies & Inline Selective Retry */}
        <div
          className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-2.5"
          style={{ borderColor: 'var(--rs-border-subtle)' }}
        >
          <div
            className="tabular-nums-ui flex items-center gap-1.5 text-[10px]"
            style={{ color: 'var(--rs-text-muted)' }}
          >
            <Link2 className="h-3 w-3" aria-hidden="true" />
            {step.dependencyIds.length > 0
              ? `Depends on ${step.dependencyIds.map((id) => `#${id.replace('step-', '')}`).join(', ')}`
              : 'Independent step'}
          </div>

          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            {isProtectedWrite && (
              <span
                className="inline-flex items-center gap-1 text-[10px] font-medium"
                style={{ color: 'var(--rs-success)' }}
              >
                <Lock className="h-3 w-3" aria-hidden="true" />
                Write locked (no blind repeat)
              </span>
            )}
            {canQuickRetry && (
              <button
                type="button"
                onClick={() => onRetryStep(step.id)}
                className={`rs-focus-ring inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium cursor-pointer ${
                  step.status === 'failed' ? 'rs-btn-warning' : 'rs-btn-secondary'
                }`}
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Retry step
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
