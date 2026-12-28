import {
  GitBranch,
  Layers,
  BookOpen,
  Workflow,
  MessageSquare,
  Rocket,
  Cpu,
} from 'lucide-react';
import type { AppConnectorId } from '../../types/workspace';

export function AppBadge({ app }: { app: AppConnectorId | 'workspace' }) {
  const meta: Record<
    AppConnectorId | 'workspace',
    { label: string; icon: typeof GitBranch; cls: string }
  > = {
    github: {
      label: 'GitHub',
      icon: GitBranch,
      cls: 'bg-slate-800 text-slate-200 border-slate-700',
    },
    linear: {
      label: 'Linear',
      icon: Layers,
      cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
    },
    docs: {
      label: 'Docs',
      icon: BookOpen,
      cls: 'bg-slate-800/70 text-slate-400 border-slate-700/70',
    },
    ci: {
      label: 'CI/CD',
      icon: Workflow,
      cls: 'bg-slate-800/70 text-slate-400 border-slate-700/70',
    },
    slack: {
      label: 'Slack',
      icon: MessageSquare,
      cls: 'bg-slate-800/70 text-slate-400 border-slate-700/70',
    },
    deploy: {
      label: 'Deploy',
      icon: Rocket,
      cls: 'bg-slate-800/70 text-slate-400 border-slate-700/70',
    },
    workspace: {
      label: 'Workspace',
      icon: Cpu,
      cls: 'bg-teal-500/15 text-teal-300 border-teal-400/30',
    },
  };

  const info = meta[app];
  const Icon = info.icon;
  return (
    <span className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium ${info.cls}`}>
      <Icon className="h-3 w-3" />
      {info.label}
    </span>
  );
}
