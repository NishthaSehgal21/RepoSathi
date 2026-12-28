import {
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  AlertTriangle,
  XCircle,
  ShieldAlert,
} from 'lucide-react';
import type { StepStatus } from '../../types/workspace';

const STATUS_CONFIG: Record<
  StepStatus,
  { label: string; classes: string; icon: typeof CheckCircle2 }
> = {
  pending: {
    label: 'Pending',
    classes: 'bg-slate-800/80 text-slate-300 border-slate-700/80',
    icon: Clock,
  },
  running: {
    label: 'Running',
    classes: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    icon: Loader2,
  },
  review: {
    label: 'Review',
    classes: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
    icon: Eye,
  },
  verified: {
    label: 'Verified',
    classes: 'bg-teal-500/15 text-teal-300 border-teal-400/35',
    icon: CheckCircle2,
  },
  failed: {
    label: 'Failed',
    classes: 'bg-rose-500/15 text-rose-300 border-rose-400/35',
    icon: XCircle,
  },
  stale: {
    label: 'Stale',
    classes: 'bg-orange-500/15 text-orange-300 border-orange-400/35',
    icon: AlertTriangle,
  },
  blocked: {
    label: 'Blocked',
    classes: 'bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/35',
    icon: ShieldAlert,
  },
};

export function StatusBadge({ status, compact = false }: { status: StepStatus; compact?: boolean }) {
  const cfg = STATUS_CONFIG[status];
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium tracking-wide ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      } ${cfg.classes}`}
    >
      <Icon className={`${compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} ${status === 'running' ? 'animate-spin' : ''}`} />
      <span className="uppercase">{cfg.label}</span>
    </span>
  );
}
