// Purposeful, architectural 3D spatial visuals for Lavender Lumina — Spatial Edition.
// Multi-depth preserve-3d software previews reflecting real RepoSathi capabilities:
// Repository Intelligence, Analytics Velocity, Workflows, and Approval Safeguards.

export function LuminaIsometricPreview() {
  return (
    <div
      aria-hidden="true"
      className="rs-spatial-stage pointer-events-none relative hidden h-56 w-[340px] shrink-0 select-none lg:block"
    >
      {/* Level 0 — Deep ambient radial lighting orbs */}
      <div
        className="absolute -top-6 -right-4 h-48 w-48 rounded-full blur-3xl transition-transform duration-300 ease-out"
        style={{
          background: 'radial-gradient(circle, var(--rs-accent-secondary) 0%, transparent 72%)',
          opacity: 0.62,
          transform:
            'translate3d(calc(var(--rs-px, 0px) * -1.1), calc(var(--rs-py, 0px) * -1.1), -30px)',
        }}
      />
      <div
        className="absolute -bottom-5 left-2 h-32 w-32 rounded-full blur-2xl transition-transform duration-300 ease-out"
        style={{
          background: 'radial-gradient(circle, var(--rs-gold-light) 0%, transparent 74%)',
          opacity: 0.42,
          transform:
            'translate3d(calc(var(--rs-px, 0px) * 0.85), calc(var(--rs-py, 0px) * 0.85), -24px)',
        }}
      />

      {/* Layer 1 (Back) — Repository Intelligence Tree Plane */}
      <div
        className="rs-glass-card rs-no-tilt absolute top-2 right-2 h-36 w-52 rounded-2xl p-3.5 transition-transform duration-300 ease-out"
        style={{
          boxShadow: 'var(--rs-depth-3)',
          transform:
            'perspective(1100px) rotateX(10deg) rotateY(-17deg) translate3d(calc(var(--rs-px, 0px) * -0.55), calc(var(--rs-py, 0px) * -0.45), -8px)',
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--rs-gold)' }} />
            <span className="font-mono-code text-[9px] font-semibold uppercase tracking-wider" style={{ color: 'var(--rs-text-muted)' }}>
              repo-tree
            </span>
          </div>
          <span className="h-1.5 w-6 rounded-full" style={{ backgroundColor: 'var(--rs-accent-soft)' }} />
        </div>
        <div className="mt-3 space-y-2">
          <div className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-[3px]" style={{ backgroundColor: 'var(--rs-accent)' }} />
            <span className="h-2 w-24 rounded-full" style={{ backgroundColor: 'var(--rs-border-strong)' }} />
          </div>
          <div className="ml-3 flex items-center gap-1.5 border-l pl-2" style={{ borderColor: 'var(--rs-border-default)' }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--rs-gold)' }} />
            <span className="font-mono-code text-[8.5px]" style={{ color: 'var(--rs-accent)' }}>cookieConfig.ts</span>
          </div>
          <div className="ml-3 flex items-center gap-1.5 border-l pl-2" style={{ borderColor: 'var(--rs-border-default)' }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--rs-accent-secondary)' }} />
            <span className="h-1.5 w-20 rounded-full" style={{ backgroundColor: 'var(--rs-accent-soft)' }} />
          </div>
          <div className="ml-3 flex items-center gap-1.5 border-l pl-2" style={{ borderColor: 'var(--rs-border-default)' }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--rs-success)' }} />
            <span className="h-1.5 w-14 rounded-full" style={{ backgroundColor: 'var(--rs-gold-soft)' }} />
          </div>
        </div>
      </div>

      {/* Layer 2 (Center Hero Plane) — Dimensional Analytics Velocity Card */}
      <div
        className="rs-glass-card rs-no-tilt rs-iso-float absolute bottom-5 left-2 h-32 w-56 rounded-2xl p-3.5 transition-transform duration-300 ease-out"
        style={{
          borderColor: 'var(--rs-gold-border)',
          boxShadow: 'var(--rs-depth-4)',
          marginLeft: 'calc(var(--rs-px, 0px) * 0.45)',
          marginBottom: 'calc(var(--rs-py, 0px) * -0.4)',
        }}
      >
        <div className="flex items-center justify-between">
          <span className="text-[9.5px] font-semibold tracking-wider uppercase" style={{ color: 'var(--rs-accent)' }}>
            Velocity · Live Schema
          </span>
          <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[8.5px] font-semibold" style={{ backgroundColor: 'var(--rs-st-verified-bg)', color: 'var(--rs-success)' }}>
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--rs-success)' }} />
            Ready
          </span>
        </div>
        <svg viewBox="0 0 180 54" className="mt-2 h-13 w-full">
          <defs>
            <linearGradient id="rsIsoGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--rs-accent)" stopOpacity="0.38" />
              <stop offset="100%" stopColor="var(--rs-accent)" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <line x1="0" y1="46" x2="180" y2="46" stroke="var(--rs-border-subtle)" strokeWidth="1" />
          <path
            d="M2 46 L30 33 L64 38 L98 18 L134 25 L178 9 L178 46 L2 46 Z"
            fill="url(#rsIsoGrad)"
          />
          <path
            d="M2 46 L30 33 L64 38 L98 18 L134 25 L178 9"
            fill="none"
            stroke="var(--rs-accent)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="98" cy="18" r="3.4" fill="var(--rs-bg-panel)" stroke="var(--rs-gold)" strokeWidth="2" />
          <circle cx="178" cy="9" r="3" fill="var(--rs-gold)" />
        </svg>
        <div className="mt-1 h-px w-full" style={{ background: 'var(--rs-composer-sheen)' }} />
      </div>

      {/* Layer 3 (Foreground Floating Pill) — Approval Safeguard */}
      <div
        className="rs-glass-card rs-no-tilt absolute right-0 bottom-0 flex items-center gap-2 rounded-xl border px-3 py-1.5 transition-transform duration-300 ease-out"
        style={{
          borderColor: 'var(--rs-gold-border)',
          boxShadow: 'var(--rs-depth-3)',
          transform:
            'translate3d(calc(var(--rs-px, 0px) * 0.95), calc(var(--rs-py, 0px) * 0.75), 40px)',
        }}
      >
        <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--rs-gold)' }} />
        <span className="text-[10px] font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
          Approval-Gated Writes
        </span>
      </div>
    </div>
  );
}

export function LuminaGoldRule() {
  return (
    <div aria-hidden="true" className="pointer-events-none flex items-center gap-2 py-0.5">
      <span
        className="h-px flex-1"
        style={{ background: 'linear-gradient(90deg, transparent, var(--rs-gold-border), transparent)' }}
      />
      <span className="h-1 w-1 rotate-45" style={{ backgroundColor: 'var(--rs-gold)' }} />
      <span
        className="h-px flex-1"
        style={{ background: 'linear-gradient(90deg, transparent, var(--rs-gold-border), transparent)' }}
      />
    </div>
  );
}
