// Reusable Midnight Craft Universe decorative components.
// All decorative SVGs are strictly aria-hidden and pointer-events-none so
// they never block clicks, selections, or typing.

import type { ReactNode } from 'react';

export function HandDrawnStar({
  className = 'h-4 w-4',
  color = 'var(--rs-gold)',
}: {
  className?: string;
  color?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none shrink-0 ${className}`}
    >
      <path
        d="M12 2.2c.4 5.2 2.5 7.4 7.8 9.8-5.3 2.4-7.4 4.6-7.8 9.8-.4-5.2-2.5-7.4-7.8-9.8 5.3-2.4 7.4-4.6 7.8-9.8Z"
        fill={color}
        opacity="0.92"
      />
    </svg>
  );
}

export function CrescentIllustration({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none shrink-0 ${className}`}
    >
      <path
        d="M31.5 7.5A17.5 17.5 0 1 0 40.5 31a13.5 13.5 0 1 1-9-23.5Z"
        fill="var(--rs-gold)"
        fillOpacity="0.88"
        stroke="var(--rs-gold)"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M35 12c.3 2.3 1.2 3.2 3.5 3.5-2.3.3-3.2 1.2-3.5 3.5-.3-2.3-1.2-3.2-3.5-3.5 2.3-.3 3.2-1.2 3.5-3.5Z"
        fill="var(--rs-accent)"
      />
      <circle cx="40" cy="22" r="1.4" fill="var(--rs-blush)" />
    </svg>
  );
}

export function OrbitDecoration({ className = 'h-24 w-24' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none shrink-0 ${className}`}
    >
      <ellipse
        cx="60"
        cy="60"
        rx="48"
        ry="20"
        transform="rotate(-24 60 60)"
        stroke="var(--rs-gold)"
        strokeOpacity="0.45"
        strokeWidth="1"
        strokeDasharray="3 4"
      />
      <circle
        cx="60"
        cy="60"
        r="18"
        stroke="var(--rs-accent)"
        strokeOpacity="0.4"
        strokeWidth="1.1"
        fill="var(--rs-accent-soft)"
      />
      <circle cx="101" cy="41" r="3" fill="var(--rs-gold)" />
      <circle cx="24" cy="79" r="2" fill="var(--rs-blush)" />
      <path
        d="M60 12c.4 3 1.5 4.1 4.5 4.5-3 .4-4.1 1.5-4.5 4.5-.4-3-1.5-4.1-4.5-4.5 3-.4 4.1-1.5 4.5-4.5Z"
        fill="var(--rs-gold)"
        opacity="0.85"
      />
    </svg>
  );
}

export function ConstellationLines({ className = 'w-full h-12' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 260 48"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    >
      <path
        d="M12 34 L62 14 L124 28 L188 10 L248 26"
        stroke="var(--rs-gold)"
        strokeOpacity="0.42"
        strokeWidth="1"
        strokeDasharray="3 4"
      />
      <circle cx="12" cy="34" r="2.2" fill="var(--rs-gold)" />
      <circle cx="62" cy="14" r="3" fill="var(--rs-accent)" />
      <circle cx="124" cy="28" r="2.4" fill="var(--rs-blush)" />
      <circle cx="188" cy="10" r="3" fill="var(--rs-gold)" />
      <circle cx="248" cy="26" r="2" fill="var(--rs-accent)" />
    </svg>
  );
}

export function OrnamentalDivider({ label }: { label?: string }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none flex items-center gap-3 py-1"
    >
      <span
        className="h-px flex-1"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, var(--rs-gold-border) 100%)',
        }}
      />
      <HandDrawnStar className="h-3 w-3" />
      {label && (
        <span
          className="font-display text-[11px] italic tracking-wide"
          style={{ color: 'var(--rs-gold)' }}
        >
          {label}
        </span>
      )}
      <span
        className="h-px flex-1"
        style={{
          background:
            'linear-gradient(90deg, var(--rs-gold-border) 0%, transparent 100%)',
        }}
      />
    </div>
  );
}

export function GoldenCornerDetail({
  position = 'top-right',
}: {
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
}) {
  const posClass =
    position === 'top-left'
      ? 'top-1.5 left-1.5'
      : position === 'top-right'
      ? 'top-1.5 right-1.5 rotate-90'
      : position === 'bottom-right'
      ? 'bottom-1.5 right-1.5 rotate-180'
      : 'bottom-1.5 left-1.5 -rotate-90';

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none absolute h-5 w-5 opacity-75 ${posClass}`}
    >
      <path
        d="M2 22V8a6 6 0 0 1 6-6h14"
        stroke="var(--rs-gold)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="8" cy="8" r="1.6" fill="var(--rs-gold)" />
    </svg>
  );
}

export function PaperFoldCorner() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-0 right-0 h-5 w-5 rounded-bl-lg border-b border-l"
      style={{
        background:
          'linear-gradient(225deg, var(--rs-bg-canvas) 45%, var(--rs-gold-soft) 50%, var(--rs-bg-elevated) 100%)',
        borderColor: 'var(--rs-gold-border)',
      }}
    />
  );
}

export function CraftSticker({
  children,
  tilt = 'none',
  tone = 'gold',
}: {
  children: ReactNode;
  tilt?: 'none' | 'left' | 'right';
  tone?: 'gold' | 'lavender' | 'blush' | 'teal';
}) {
  const rotate =
    tilt === 'left' ? '-rotate-2' : tilt === 'right' ? 'rotate-2' : '';

  const colors =
    tone === 'lavender'
      ? {
          bg: 'var(--rs-accent-soft)',
          fg: 'var(--rs-accent-hover)',
          bd: 'var(--rs-accent-border)',
        }
      : tone === 'blush'
      ? {
          bg: 'var(--rs-blush-soft)',
          fg: 'var(--rs-blush)',
          bd: 'var(--rs-blush)',
        }
      : tone === 'teal'
      ? {
          bg: 'var(--rs-st-verified-bg)',
          fg: 'var(--rs-teal)',
          bd: 'var(--rs-st-verified-bd)',
        }
      : {
          bg: 'var(--rs-sticker-bg)',
          fg: 'var(--rs-sticker-fg)',
          bd: 'var(--rs-sticker-bd)',
        };

  return (
    <span
      className={`rs-sticker select-none ${rotate}`}
      style={{
        backgroundColor: colors.bg,
        color: colors.fg,
        borderColor: colors.bd,
      }}
    >
      <HandDrawnStar className="h-2.5 w-2.5" color={colors.fg} />
      {children}
    </span>
  );
}

/**
 * Reusable illustrated hero banner used across all 8 Midnight Craft Universe screens.
 * Decorative image layer is strictly pointer-events-none and aria-hidden.
 */
export function CraftHeroBanner({
  eyebrow,
  title,
  subtitle,
  artworkSrc,
  actions,
  rightArt,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  artworkSrc?: string;
  actions?: ReactNode;
  rightArt?: ReactNode;
}) {
  return (
    <section
      className="rs-paper-stack relative rounded-2xl"
    >
      <div
        className="relative z-10 overflow-hidden rounded-2xl border p-5 sm:p-6"
        style={{
          borderColor: 'var(--rs-gold-border)',
          backgroundColor: 'var(--rs-bg-panel)',
          boxShadow: 'var(--rs-shadow-card)',
        }}
      >
        {artworkSrc && (
          <>
            <img
              src={artworkSrc}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-65 select-none"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ background: 'var(--rs-hero-scrim)' }}
            />
          </>
        )}

        <GoldenCornerDetail position="top-left" />
        <GoldenCornerDetail position="bottom-right" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl space-y-2.5">
            <CraftSticker tilt="left" tone="gold">
              {eyebrow}
            </CraftSticker>
            <h2
              className="font-display text-2xl font-semibold leading-tight sm:text-[30px]"
              style={{ color: 'var(--rs-text-primary)' }}
            >
              {title}
            </h2>
            <p
              className="max-w-xl text-[13.5px] leading-relaxed"
              style={{ color: 'var(--rs-text-secondary)' }}
            >
              {subtitle}
            </p>
            {actions && <div className="flex flex-wrap items-center gap-2.5 pt-1">{actions}</div>}
          </div>

          {rightArt ? (
            <div className="pointer-events-none hidden shrink-0 md:block rs-float-slow">
              {rightArt}
            </div>
          ) : (
            <div className="pointer-events-none hidden shrink-0 md:block rs-float-slow">
              <OrbitDecoration className="h-24 w-24 opacity-90" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
