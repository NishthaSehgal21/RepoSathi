import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { OrbitDecoration } from '../craft/CraftDecorations';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div
      className="relative overflow-hidden flex flex-col items-center justify-center rounded-2xl border border-dashed px-6 py-10 text-center rs-paper-texture"
      style={{
        backgroundColor: 'var(--rs-bg-panel)',
        borderColor: 'var(--rs-gold-border)',
      }}
    >
      <OrbitDecoration className="pointer-events-none absolute -top-6 -right-6 h-28 w-28 opacity-40" />
      <div
        className="relative z-10 flex h-11 w-11 items-center justify-center rounded-xl border"
        style={{
          background: 'var(--rs-brand-badge-bg)',
          borderColor: 'var(--rs-gold-border)',
          color: 'var(--rs-accent)',
        }}
      >
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h3
        className="font-display relative z-10 mt-3 text-base font-semibold"
        style={{ color: 'var(--rs-text-primary)' }}
      >
        {title}
      </h3>
      <p
        className="relative z-10 mt-1 max-w-sm text-xs leading-relaxed"
        style={{ color: 'var(--rs-text-secondary)' }}
      >
        {description}
      </p>
      {action && <div className="relative z-10 mt-4">{action}</div>}
    </div>
  );
}
