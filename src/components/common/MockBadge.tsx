import { FlaskConical } from 'lucide-react';

export function MockBadge({ label = 'Mock Sandbox' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">
      <FlaskConical className="h-3 w-3" />
      {label}
    </span>
  );
}
