import {
  FileEdit,
  Clock,
  Loader2,
  Eye,
  ShieldQuestion,
  CheckCircle2,
  XCircle,
  Ban,
  AlertTriangle,
} from 'lucide-react';
import type { WorkflowStepStatus } from '../../types/domain';

const META: Record<
  WorkflowStepStatus,
  { label: string; icon: typeof Clock; cssKey: string }
> = {
  draft: { label: 'Draft', icon: FileEdit, cssKey: 'draft' },
  pending: { label: 'Pending', icon: Clock, cssKey: 'pending' },
  running: { label: 'Running', icon: Loader2, cssKey: 'running' },
  needs_review: { label: 'Needs Review', icon: Eye, cssKey: 'needs_review' },
  waiting_approval: {
    label: 'Waiting Approval',
    icon: ShieldQuestion,
    cssKey: 'waiting_approval',
  },
  verified: { label: 'Verified', icon: CheckCircle2, cssKey: 'verified' },
  failed: { label: 'Failed', icon: XCircle, cssKey: 'failed' },
  blocked: { label: 'Blocked', icon: Ban, cssKey: 'blocked' },
  stale: { label: 'Stale', icon: AlertTriangle, cssKey: 'stale' },
};

export function WorkflowStatusBadge({
  status,
  compact = false,
}: {
  status: WorkflowStepStatus;
  compact?: boolean;
}) {
  const cfg = META[status];
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium leading-none tracking-[0.01em] ${
        compact ? 'h-5 px-2 text-[10px]' : 'h-6 px-2.5 text-[11px]'
      }`}
      style={{
        backgroundColor: `var(--rs-st-${cfg.cssKey}-bg)`,
        color: `var(--rs-st-${cfg.cssKey}-fg)`,
        borderColor: `var(--rs-st-${cfg.cssKey}-bd)`,
      }}
    >
      <Icon
        className={`${compact ? 'h-2.5 w-2.5' : 'h-3 w-3'} ${
          status === 'running' ? 'animate-spin' : ''
        }`}
        aria-hidden="true"
      />
      <span>{cfg.label}</span>
    </span>
  );
}
