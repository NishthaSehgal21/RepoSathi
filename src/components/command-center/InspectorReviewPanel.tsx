import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Eye,
  Lock,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Info,
  Save,
  X,
} from 'lucide-react';
import {
  getValidStepActions,
  type StepActionId,
  type WorkflowStep,
} from '../../types/domain';
import { WorkflowStatusBadge } from './WorkflowStatusBadge';

interface InspectorReviewPanelProps {
  step: WorkflowStep | null;
  downstreamCount: number;
  preservedCount: number;
  onSaveEdit: (stepId: string, instruction: string, reason: string) => void;
  onRetryStep: (stepId: string) => void;
  onApproveStep: (stepId: string) => void;
  onRestorePrevious: (stepId: string) => void;
}

const ACTION_META: Record<
  StepActionId,
  { label: string; icon: typeof Edit3 }
> = {
  edit: { label: 'Edit', icon: Edit3 },
  inspect_result: { label: 'Inspect Result', icon: Eye },
  retry_step: { label: 'Retry This Step', icon: RefreshCw },
  review_action: { label: 'Review Action', icon: ShieldCheck },
  approve: { label: 'Approve', icon: CheckCircle2 },
  restore_previous: { label: 'Restore Previous Result', icon: RotateCcw },
};

export function InspectorReviewPanel({
  step,
  downstreamCount,
  preservedCount,
  onSaveEdit,
  onRetryStep,
  onApproveStep,
  onRestorePrevious,
}: InspectorReviewPanelProps) {
  const [subMode, setSubMode] = useState<'overview' | 'edit' | 'result' | 'review'>('overview');
  const [draftInstruction, setDraftInstruction] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');

  useEffect(() => {
    setSubMode('overview');
    setDraftInstruction(step?.instruction ?? '');
    setCorrectionReason('');
  }, [step?.id, step?.instruction]);

  if (!step) {
    return (
      <aside
        aria-label="Inspector and Review"
        className="flex h-full items-center justify-center p-6 text-center text-xs leading-relaxed"
        style={{
          backgroundColor: 'var(--rs-bg-panel)',
          color: 'var(--rs-text-muted)',
        }}
      >
        Select any workflow step to inspect parameters, permissions, evidence, and valid actions.
      </aside>
    );
  }

  const validActions = getValidStepActions(step);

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
    <aside
      aria-label="Inspector and Review"
      className="flex h-full flex-col overflow-hidden"
      style={{ backgroundColor: 'var(--rs-bg-panel)' }}
    >
      {/* Inspector Header */}
      <div
        className="shrink-0 border-b p-4"
        style={{ borderColor: 'var(--rs-border-subtle)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <span
            className="tabular-nums-ui text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--rs-accent)' }}
          >
            Step {step.order} · Inspector
          </span>
          <WorkflowStatusBadge status={step.status} compact />
        </div>
        <h3
          className="mt-2 text-sm font-semibold tracking-tight"
          style={{ color: 'var(--rs-text-primary)' }}
        >
          {step.title}
        </h3>
        <p
          className="mt-1 text-xs leading-relaxed"
          style={{ color: 'var(--rs-text-secondary)' }}
        >
          {step.description}
        </p>

        {/* Valid Contextual Actions with Clear Hierarchy */}
        <div className="mt-3.5 flex flex-wrap gap-1.5">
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
      </div>

      {/* Scrollable Inspector Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
        {/* Inline Edit Drawer */}
        {subMode === 'edit' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveEdit(step.id, draftInstruction, correctionReason);
              setSubMode('overview');
            }}
            className="space-y-3 rounded-xl border p-3.5"
            style={{
              backgroundColor: 'var(--rs-bg-raised)',
              borderColor: 'var(--rs-accent-border)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                Edit Step Instruction
              </span>
              <button
                type="button"
                onClick={() => setSubMode('overview')}
                aria-label="Cancel edit"
                className="rs-focus-ring rs-icon-btn rounded-md border p-1 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <div>
              <label
                htmlFor="inspector-edit-instruction"
                className="mb-1 block text-[11px] font-medium"
                style={{ color: 'var(--rs-text-secondary)' }}
              >
                Instruction
              </label>
              <textarea
                id="inspector-edit-instruction"
                rows={4}
                value={draftInstruction}
                onChange={(e) => setDraftInstruction(e.target.value)}
                className="rs-input w-full rounded-lg border p-2.5 text-xs leading-relaxed"
              />
            </div>
            <div>
              <label
                htmlFor="inspector-edit-reason"
                className="mb-1 block text-[11px] font-medium"
                style={{ color: 'var(--rs-text-secondary)' }}
              >
                Reason for edit (optional)
              </label>
              <input
                id="inspector-edit-reason"
                type="text"
                value={correctionReason}
                onChange={(e) => setCorrectionReason(e.target.value)}
                placeholder="e.g. Narrow scope to OAuth callback files"
                className="rs-input h-8 w-full rounded-lg border px-2.5 text-xs"
              />
            </div>
            <p className="tabular-nums-ui text-[10px] leading-snug" style={{ color: 'var(--rs-text-muted)' }}>
              Creates revision v{step.revision + 1}, preserves {preservedCount} unrelated step(s), and marks {downstreamCount} downstream step(s) stale.
            </p>
            <button
              type="submit"
              className="rs-focus-ring rs-btn-primary inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-semibold cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" /> Save Revision
            </button>
          </form>
        )}

        {/* Inspect Result Drawer */}
        {subMode === 'result' && (
          <div
            className="space-y-2.5 rounded-xl border p-3.5"
            style={{
              backgroundColor: 'var(--rs-bg-raised)',
              borderColor: 'var(--rs-border-strong)',
            }}
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                Step Result Detail (DEMO)
              </span>
              <button
                type="button"
                onClick={() => setSubMode('overview')}
                aria-label="Close result view"
                className="rs-focus-ring rs-icon-btn rounded-md border p-1 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <pre
              className="font-mono-code max-h-56 overflow-auto whitespace-pre-wrap rounded-lg border p-3 text-[11px] leading-relaxed"
              style={{
                backgroundColor: 'var(--rs-bg-input)',
                borderColor: 'var(--rs-border-subtle)',
                color: 'var(--rs-text-secondary)',
              }}
            >
              {step.resultDetail}
            </pre>
          </div>
        )}

        {/* Review Action Drawer */}
        {subMode === 'review' && (
          <div
            className="space-y-2.5 rounded-xl border p-3.5"
            style={{
              backgroundColor: 'var(--rs-st-waiting_approval-bg)',
              borderColor: 'var(--rs-st-waiting_approval-bd)',
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="inline-flex items-center gap-1.5 font-semibold"
                style={{ color: 'var(--rs-st-waiting_approval-fg)' }}
              >
                <ShieldCheck className="h-4 w-4" />
                Action Review Safeguard
              </span>
              <button
                type="button"
                onClick={() => setSubMode('overview')}
                aria-label="Close review view"
                className="rs-focus-ring rs-icon-btn rounded-md border p-1 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
              Target: <strong style={{ color: 'var(--rs-text-primary)' }}>{step.targetRecord}</strong>
              <br />
              Operation: <span className="font-mono-code" style={{ color: 'var(--rs-accent)' }}>{step.operationType}</span>
            </p>
            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--rs-text-secondary)' }}>
              Approving in this prototype marks the step verified locally only. No real GitHub or Issue Tracker write occurs.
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

        {/* Target & Operation Card */}
        <section
          className="rounded-xl border p-3.5"
          style={{
            backgroundColor: 'var(--rs-bg-raised)',
            borderColor: 'var(--rs-border-subtle)',
          }}
        >
          <h4
            className="mb-2.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--rs-text-muted)' }}
          >
            Target & Operation
          </h4>
          <dl className="space-y-2 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <dt style={{ color: 'var(--rs-text-muted)' }}>Application</dt>
              <dd className="font-medium capitalize" style={{ color: 'var(--rs-text-primary)' }}>
                {step.app.replace('_', ' ')}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt style={{ color: 'var(--rs-text-muted)' }}>Target record</dt>
              <dd
                className="font-mono-code max-w-[190px] truncate text-right"
                style={{ color: 'var(--rs-text-primary)' }}
              >
                {step.targetRecord}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt style={{ color: 'var(--rs-text-muted)' }}>Operation</dt>
              <dd className="font-mono-code" style={{ color: 'var(--rs-accent)' }}>
                {step.operationType}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt style={{ color: 'var(--rs-text-muted)' }}>Approval state</dt>
              <dd className="capitalize" style={{ color: 'var(--rs-text-primary)' }}>
                {step.approvalState.replace('_', ' ')}
              </dd>
            </div>
          </dl>
        </section>

        {/* Required Permissions */}
        <section>
          <h4
            className="mb-2 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--rs-text-muted)' }}
          >
            Required Permissions
          </h4>
          <div className="flex flex-wrap gap-1.5">
            {step.requiredPermissions.map((perm) => (
              <span
                key={perm}
                className="font-mono-code inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[10px]"
                style={{
                  backgroundColor: 'var(--rs-bg-input)',
                  borderColor: 'var(--rs-border-default)',
                  color: 'var(--rs-text-secondary)',
                }}
              >
                <Lock className="h-2.5 w-2.5" style={{ color: 'var(--rs-accent)' }} />
                {perm}
              </span>
            ))}
          </div>
        </section>

        {/* Inputs & Parameters */}
        <section>
          <h4
            className="mb-2 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--rs-text-muted)' }}
          >
            Inputs & Parameters
          </h4>
          <pre
            className="font-mono-code overflow-x-auto rounded-xl border p-3 text-[10px] leading-relaxed"
            style={{
              backgroundColor: 'var(--rs-bg-input)',
              borderColor: 'var(--rs-border-subtle)',
              color: 'var(--rs-text-secondary)',
            }}
          >
            {JSON.stringify(step.parameters, null, 2)}
          </pre>
        </section>

        {/* Dependencies */}
        <section>
          <h4
            className="mb-2 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--rs-text-muted)' }}
          >
            Dependencies
          </h4>
          <p
            className="rounded-lg border px-3 py-2 text-[11px]"
            style={{
              backgroundColor: 'var(--rs-bg-input)',
              borderColor: 'var(--rs-border-subtle)',
              color: 'var(--rs-text-secondary)',
            }}
          >
            {step.dependencyIds.length > 0
              ? `Requires: ${step.dependencyIds.map((id) => `Step ${id.replace('step-', '')}`).join(', ')}`
              : 'No upstream dependencies (independent).'}
          </p>
        </section>

        {/* Source Evidence & References */}
        <section>
          <h4
            className="mb-2 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--rs-text-muted)' }}
          >
            Source Evidence & References
          </h4>
          {step.sourceEvidence.length === 0 ? (
            <p className="text-[11px]" style={{ color: 'var(--rs-text-muted)' }}>
              No source references captured yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {step.sourceEvidence.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-lg border p-2.5 text-[11px]"
                  style={{
                    backgroundColor: 'var(--rs-bg-input)',
                    borderColor: 'var(--rs-border-subtle)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium" style={{ color: 'var(--rs-text-primary)' }}>
                      {ev.label}
                    </span>
                    {ev.refVersion && (
                      <span
                        className="font-mono-code text-[10px]"
                        style={{ color: 'var(--rs-accent)' }}
                      >
                        {ev.refVersion}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 leading-snug" style={{ color: 'var(--rs-text-muted)' }}>
                    {ev.note}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Usage / Cost — ONLY display values when actually available */}
        <section
          className="rounded-xl border p-3"
          style={{
            backgroundColor: 'var(--rs-bg-input)',
            borderColor: 'var(--rs-border-subtle)',
          }}
        >
          <h4
            className="mb-1 text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--rs-text-muted)' }}
          >
            Usage / Cost
          </h4>
          {step.usage ? (
            <div
              className="font-mono-code space-y-1 text-[11px]"
              style={{ color: 'var(--rs-text-secondary)' }}
            >
              {step.usage.inputTokens !== undefined && <div>Input: {step.usage.inputTokens} tok</div>}
              {step.usage.outputTokens !== undefined && <div>Output: {step.usage.outputTokens} tok</div>}
              {step.usage.estimatedCostUsd !== undefined && (
                <div>Cost: ${step.usage.estimatedCostUsd.toFixed(4)}</div>
              )}
            </div>
          ) : (
            <p
              className="flex items-start gap-1.5 text-[11px] leading-snug"
              style={{ color: 'var(--rs-text-muted)' }}
            >
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Unavailable in DEMO mode. Token usage and cost appear only when reported by a connected AI provider.
            </p>
          )}
        </section>

        {/* Saved Revisions */}
        {step.previousRevisions.length > 0 && (
          <section>
            <h4
              className="mb-2 text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--rs-text-muted)' }}
            >
              Saved Revisions ({step.previousRevisions.length})
            </h4>
            <ul className="space-y-1.5">
              {[...step.previousRevisions].reverse().map((rev) => (
                <li
                  key={rev.revision}
                  className="rounded-lg border p-2.5 text-[11px]"
                  style={{
                    backgroundColor: 'var(--rs-bg-input)',
                    borderColor: 'var(--rs-border-subtle)',
                  }}
                >
                  <div
                    className="tabular-nums-ui font-mono-code text-[10px]"
                    style={{ color: 'var(--rs-accent)' }}
                  >
                    v{rev.revision} · {rev.status.replace('_', ' ')}
                  </div>
                  <p className="mt-0.5 line-clamp-2" style={{ color: 'var(--rs-text-secondary)' }}>
                    {rev.resultSummary}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </aside>
  );
}
