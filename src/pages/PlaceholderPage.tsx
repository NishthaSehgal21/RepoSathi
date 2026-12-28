import { Link } from 'react-router-dom';
import { ArrowRight, Server } from 'lucide-react';

interface PlaceholderPageProps {
  title: string;
  description: string;
  plannedEndpoints: string[];
  scopeNote: string;
}

export function PlaceholderPage({
  title,
  description,
  plannedEndpoints,
  scopeNote,
}: PlaceholderPageProps) {
  return (
    <div className="h-full overflow-y-auto p-5 sm:p-8">
      <div className="mx-auto max-w-2xl">
        <div
          className="relative overflow-hidden rounded-2xl border p-6 sm:p-8"
          style={{
            background: 'var(--rs-composer-bg)',
            borderColor: 'var(--rs-border-default)',
            boxShadow: 'var(--rs-shadow-card)',
          }}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px"
            style={{ background: 'var(--rs-composer-sheen)' }}
          />

          <span
            className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
            style={{
              backgroundColor: 'var(--rs-demo-bg)',
              borderColor: 'var(--rs-demo-bd)',
              color: 'var(--rs-demo-fg)',
            }}
          >
            Route Placeholder · DEMO Scope
          </span>

          <h2
            className="mt-4 text-xl font-semibold tracking-tight"
            style={{ color: 'var(--rs-text-primary)' }}
          >
            {title}
          </h2>
          <p
            className="mt-2 text-sm leading-relaxed"
            style={{ color: 'var(--rs-text-secondary)' }}
          >
            {description}
          </p>

          <div
            className="mt-6 rounded-xl border p-4"
            style={{
              backgroundColor: 'var(--rs-bg-raised)',
              borderColor: 'var(--rs-border-subtle)',
            }}
          >
            <div
              className="flex items-center gap-2 text-xs font-semibold"
              style={{ color: 'var(--rs-text-primary)' }}
            >
              <Server className="h-3.5 w-3.5" style={{ color: 'var(--rs-accent)' }} />
              Planned FastAPI endpoints
            </div>
            <ul className="mt-3 space-y-1.5">
              {plannedEndpoints.map((ep) => (
                <li
                  key={ep}
                  className="font-mono-code rounded-lg border px-3 py-2 text-[11px]"
                  style={{
                    backgroundColor: 'var(--rs-bg-input)',
                    borderColor: 'var(--rs-border-subtle)',
                    color: 'var(--rs-text-secondary)',
                  }}
                >
                  {ep}
                </li>
              ))}
            </ul>
          </div>

          <p className="mt-5 text-xs leading-relaxed" style={{ color: 'var(--rs-text-muted)' }}>
            {scopeNote}
          </p>

          <Link
            to="/command-center"
            className="rs-focus-ring rs-btn-accent-soft mt-6 inline-flex h-9 items-center gap-2 rounded-lg border px-4 text-xs font-semibold"
          >
            Return to Command Center
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
