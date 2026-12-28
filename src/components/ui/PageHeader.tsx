import type { ReactNode } from 'react';
import { DemoBadge } from './DemoBadge';

interface PageHeaderProps {
  title: string;
  description: string;
  demoLabel?: string;
  actions?: ReactNode;
}

export function PageHeader({
  title,
  description,
  demoLabel = 'DEMO Data',
  actions,
}: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2
            className="text-xl font-semibold tracking-tight"
            style={{ color: 'var(--rs-text-primary)' }}
          >
            {title}
          </h2>
          {demoLabel && <DemoBadge label={demoLabel} />}
        </div>
        <p
          className="max-w-2xl text-[13px] leading-relaxed"
          style={{ color: 'var(--rs-text-secondary)' }}
        >
          {description}
        </p>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
