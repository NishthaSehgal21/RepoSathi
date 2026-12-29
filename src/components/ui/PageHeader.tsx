import type { ReactNode } from 'react';
import { DemoBadge } from './DemoBadge';
import { HandDrawnStar, OrnamentalDivider } from '../craft/CraftDecorations';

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
    <header className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <HandDrawnStar className="h-4 w-4" />
            <h2
              className="font-display text-2xl font-semibold tracking-tight sm:text-[28px]"
              style={{ color: 'var(--rs-text-primary)' }}
            >
              {title}
            </h2>
            {demoLabel && <DemoBadge label={demoLabel} />}
          </div>
          <p
            className="max-w-2xl text-[13.5px] leading-relaxed"
            style={{ color: 'var(--rs-text-secondary)' }}
          >
            {description}
          </p>
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <OrnamentalDivider />
    </header>
  );
}
