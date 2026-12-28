import {
  CheckCircle2,
  Edit3,
  Eye,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  GitCommitHorizontal,
  Link2,
  AlertTriangle,
  ShieldAlert,
} from 'lucide-react';
import type { WorkflowStep } from '../../types/workspace';
import { AppBadge } from '../common/AppBadge';
import { StatusBadge } from '../common/StatusBadge';

interface StepCardProps {
  step: WorkflowStep;
  selected: boolean;
  onSelect: () => void;
  onInspect: () => void;
  onEdit: () => void;
  onRetry: () => void;
  onReviewAction: () => void;
  onApprove: () => void;
  onRestore: () => void;
  onOpenReconcile: () => void;
}

export function StepCard({
  step,
  selected,
  onSelect,
  onInspect,
  onEdit,
  onRetry,
  onReviewAction,
  onApprove,
  onRestore,
  onOpenReconcile,
}: StepCardProps) {
  const hasPreviousRevision = step.revisions.length > 1;
  const totalTokens =
    (step.tokensActualInput ?? step.tokensEstimatedInput) +
    (step.tokensActualOutput ?? step.tokensEstimatedOutput);

  return (
    <div
      onClick={onSelect}
      className={`group rounded-xl border p-3.5 transition cursor-pointer ${
        selected
          ? 'border-teal-400/60 bg-[#112336] shadow-[0_0_24px_rgba(45,212,191,0.08)]'
          : step.status === 'failed'
          ? 'border-rose-500/40 bg-[#181622] hover:border-rose-400/60'
          : step.status === 'stale'
          ? 'border-orange-500/40 bg-[#171c26] hover:border-orange-400/60'
          : step.status === 'review'
          ? 'border-amber-400/40 bg-[#13202e] hover:border-amber-300/60'
          : 'border-[#1e354c] bg-[#0e1b29] hover:border-[#2c4a68]'
      }`}
    >
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-slate-800 font-mono-tech text-[11px] font-bold text-slate-200">
            {step.order}
          </span>
          <h3 className="text-sm font-semibold text-white">{step.title}</h3>
          <AppBadge app={step.app} />
          <span className="hidden rounded border border-[#1e354c] bg-[#08111b] px-1.5 py-0.5 font-mono-tech text-[10px] text-slate-400 sm:inline">
            {step.typedOperation}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono-tech text-[10px] text-slate-400">
            v{step.currentRevision} · try #{step.attempt}
          </span>
          <StatusBadge status={step.status} compact />
        </div>
      </div>

      {/* Result Summary */}
      <p className="mt-2 text-xs leading-relaxed text-slate-300">
        {step.resultSummary}
      </p>

      {/* Alerts (stale / failed / uncertain outcome) */}
      {step.error && (
        <div className="mt-2 flex items-start gap-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{step.error}</span>
        </div>
      )}
      {step.uncertainOutcome && step.uncertainReason && (
        <div className="mt-2 flex items-start gap-2 rounded-lg border border-fuchsia-500/40 bg-fuchsia-500/10 px-2.5 py-1.5 text-[11px] text-fuchsia-200">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{step.uncertainReason}</span>
        </div>
      )}
      {step.staleReason && (
        <div className="mt-2 flex items-start gap-2 rounded-lg border border-orange-500/35 bg-orange-500/10 px-2.5 py-1.5 text-[11px] text-orange-200">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{step.staleReason}</span>
        </div>
      )}

      {/* Technical Metadata Row */}
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
        <span className="inline-flex items-center gap-1 font-mono-tech">
          <GitCommitHorizontal className="h-3 w-3 text-slate-500" />
          {step.sourceVersion ?? 'no version'}
        </span>
        <span className="inline-flex items-center gap-1 font-mono-tech">
          <Link2 className="h-3 w-3 text-slate-500" />
          {step.dependencyIds.length > 0
            ? `depends: ${step.dependencyIds.map((id) => id.replace('step-', '#')).join(', ')}`
            : 'independent'}
        </span>
        {step.receipt && (
          <span className="inline-flex items-center gap-1 font-mono-tech text-teal-300">
            <CheckCircle2 className="h-3 w-3" />
            receipt: {step.receipt.actionId}
          </span>
        )}
        <span className="font-mono-tech text-slate-500">
          {totalTokens > 0 ? `${totalTokens.toLocaleString()} tok (mock)` : '0 tok (deterministic)'}
        </span>
      </div>

      {/* Exact Card Actions from Strategy Doc p.11 */}
      <div
        className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-[#1e354c]/70 pt-2.5"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onEdit}
          className="inline-flex items-center gap-1 rounded-md border border-[#1e354c] bg-[#0a1521] px-2 py-1 text-[11px] text-slate-300 transition hover:border-slate-500 hover:text-white cursor-pointer"
        >
          <Edit3 className="h-3 w-3" /> Edit
        </button>

        {step.uncertainOutcome ? (
          <button
            onClick={onOpenReconcile}
            className="inline-flex items-center gap-1 rounded-md border border-fuchsia-400/50 bg-fuchsia-500/15 px-2 py-1 text-[11px] font-medium text-fuchsia-200 transition hover:bg-fuchsia-500/25 cursor-pointer"
          >
            <ShieldAlert className="h-3 w-3" /> Reconcile destination
          </button>
        ) : (
          <button
            onClick={onRetry}
            className="inline-flex items-center gap-1 rounded-md border border-[#1e354c] bg-[#0a1521] px-2 py-1 text-[11px] text-slate-300 transition hover:border-teal-400/50 hover:text-teal-200 cursor-pointer"
          >
            <RefreshCw className="h-3 w-3" /> Retry this step
          </button>
        )}

        <button
          onClick={onInspect}
          className="inline-flex items-center gap-1 rounded-md border border-[#1e354c] bg-[#0a1521] px-2 py-1 text-[11px] text-slate-300 transition hover:border-slate-500 hover:text-white cursor-pointer"
        >
          <Eye className="h-3 w-3" /> Inspect result
        </button>

        {step.writePreview && (
          <button
            onClick={onReviewAction}
            className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-200 transition hover:bg-amber-500/20 cursor-pointer"
          >
            <ShieldCheck className="h-3 w-3" /> Review action
          </button>
        )}

        {step.writePreview && (step.status === 'review' || step.status === 'stale') && (
          <button
            onClick={onApprove}
            className="inline-flex items-center gap-1 rounded-md border border-teal-400/50 bg-teal-500/20 px-2.5 py-1 text-[11px] font-semibold text-teal-100 transition hover:bg-teal-500/30 cursor-pointer"
          >
            <CheckCircle2 className="h-3 w-3" /> Approve
          </button>
        )}

        {hasPreviousRevision && (
          <button
            onClick={onRestore}
            className="inline-flex items-center gap-1 rounded-md border border-[#1e354c] bg-[#0a1521] px-2 py-1 text-[11px] text-slate-300 transition hover:border-sky-400/50 hover:text-sky-200 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" /> Restore previous
          </button>
        )}
      </div>
    </div>
  );
}
