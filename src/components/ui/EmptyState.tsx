import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center"
      style={{
        backgroundColor: 'var(--rs-bg-panel)',
        borderColor: 'var(--rs-border-strong)',
      }}
    >
      <div
        className="flex h-10 w-10 items-center justify-center rounded-xl border"
        style={{
          backgroundColor: 'var(--rs-accent-soft)',
          borderColor: 'var(--rs-accent-border)',
          color: 'var(--rs-accent)',
        }}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3
        className="mt-3 text-sm font-semibold"
        style={{ color: 'var(--rs-text-primary)' }}
      >
        {title}
      </h3>
      <p
        className="mt-1 max-w-sm text-xs leading-relaxed"
        style={{ color: 'var(--rs-text-secondary)' }}
      >
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
