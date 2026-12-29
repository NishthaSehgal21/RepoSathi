// Original layered vector illustrations crafted for RepoSathi — Midnight Craft Universe.
// Pure vector artwork: razor sharp at any DPI, theme-aware via CSS tokens, zero external assets,
// strictly aria-hidden and pointer-events-none so interactions are never blocked.

/** Lavender botanical sprig used around scroll corners and sidebar footer */
export function LavenderSprig({ className = 'h-24 w-16' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 120"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none shrink-0 select-none ${className}`}
    >
      <path d="M40 116 C38 86, 36 56, 34 18" stroke="var(--rs-accent)" strokeOpacity="0.65" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M42 114 C48 88, 56 66, 62 34" stroke="var(--rs-gold)" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
      <path d="M36 112 C28 90, 20 72, 16 46" stroke="var(--rs-blush)" strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round" />
      {/* Buds along center stem */}
      {[20, 28, 36, 44, 52, 60].map((y, i) => (
        <g key={y}>
          <ellipse cx={34 - (i % 2 === 0 ? 4 : -4)} cy={y} rx="4.2" ry="2.6" transform={`rotate(${i % 2 === 0 ? -32 : 32} ${34 - (i % 2 === 0 ? 4 : -4)} ${y})`} fill="var(--rs-accent)" fillOpacity={0.78 - i * 0.06} />
          <ellipse cx={35 + (i % 2 === 0 ? 3 : -3)} cy={y + 3} rx="3.5" ry="2.2" transform={`rotate(${i % 2 === 0 ? 28 : -28} ${35 + (i % 2 === 0 ? 3 : -3)} ${y + 3})`} fill="var(--rs-blush)" fillOpacity={0.62 - i * 0.05} />
        </g>
      ))}
      {/* Right sprig buds */}
      {[36, 44, 52, 60].map((y, i) => (
        <ellipse key={`r${y}`} cx={60 - i * 2} cy={y} rx="3.8" ry="2.3" transform={`rotate(-25 ${60 - i * 2} ${y})`} fill="var(--rs-accent)" fillOpacity="0.55" />
      ))}
      {/* Left sprig buds */}
      {[48, 56, 64].map((y, i) => (
        <ellipse key={`l${y}`} cx={18 + i * 2} cy={y} rx="3.5" ry="2.1" transform={`rotate(24 ${18 + i * 2} ${y})`} fill="var(--rs-blush)" fillOpacity="0.52" />
      ))}
      {/* Leaves */}
      <path d="M39 98 C28 92, 24 84, 22 76 C30 82, 36 90, 39 98Z" fill="var(--rs-teal)" fillOpacity="0.45" />
      <path d="M41 96 C50 89, 55 82, 58 74 C50 80, 44 88, 41 96Z" fill="var(--rs-teal)" fillOpacity="0.38" />
    </svg>
  );
}

/** Glowing celestial lantern jar resting on stacked vintage books */
export function StarLanternIllustration({ className = 'h-32 w-28' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 130 150"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none shrink-0 select-none ${className}`}
    >
      <defs>
        <radialGradient id="rsJarGlow" cx="50%" cy="48%" r="52%">
          <stop offset="0%" stopColor="var(--rs-gold)" stopOpacity="0.55" />
          <stop offset="55%" stopColor="var(--rs-blush)" stopOpacity="0.18" />
          <stop offset="100%" stopColor="var(--rs-accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rsJarGlass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--rs-accent)" stopOpacity="0.34" />
          <stop offset="50%" stopColor="var(--rs-surface-paper, var(--rs-bg-panel))" stopOpacity="0.22" />
          <stop offset="100%" stopColor="var(--rs-gold)" stopOpacity="0.28" />
        </linearGradient>
      </defs>
      {/* Ambient aura */}
      <circle cx="66" cy="70" r="54" fill="url(#rsJarGlow)" />
      {/* Stacked books */}
      <rect x="18" y="122" width="94" height="14" rx="4" fill="var(--rs-bg-elevated)" stroke="var(--rs-gold)" strokeOpacity="0.55" strokeWidth="1.2" />
      <rect x="26" y="110" width="80" height="12" rx="3" fill="var(--rs-accent-soft)" stroke="var(--rs-accent-border)" strokeWidth="1" />
      <line x1="26" y1="129" x2="104" y2="129" stroke="var(--rs-gold)" strokeOpacity="0.45" strokeWidth="1" />
      {/* Jar handle & lid */}
      <path d="M48 34 C48 16, 84 16, 84 34" stroke="var(--rs-gold)" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      <rect x="48" y="34" width="36" height="9" rx="3" fill="var(--rs-gold)" fillOpacity="0.72" stroke="var(--rs-gold)" strokeWidth="1" />
      {/* Glass jar body */}
      <rect x="40" y="43" width="52" height="67" rx="14" fill="url(#rsJarGlass)" stroke="var(--rs-gold)" strokeOpacity="0.75" strokeWidth="1.4" />
      {/* Inner reflection */}
      <path d="M49 56 C49 52, 52 50, 56 50" stroke="var(--rs-text-primary)" strokeOpacity="0.55" strokeWidth="1.5" strokeLinecap="round" />
      {/* Glowing star inside jar */}
      <path
        d="M66 56 C67 68, 72 73, 84 74 C72 75, 67 80, 66 92 C65 80, 60 75, 48 74 C60 73, 65 68, 66 56Z"
        fill="var(--rs-gold)"
      />
      <circle cx="56" cy="61" r="1.8" fill="var(--rs-text-primary)" opacity="0.85" />
      <circle cx="78" cy="87" r="1.6" fill="var(--rs-blush)" opacity="0.9" />
      <circle cx="76" cy="60" r="1.4" fill="var(--rs-accent)" opacity="0.85" />
      {/* Floating sparkles above */}
      <path d="M98 30 c.3 3 1.2 3.9 4.2 4.2 -3 .3 -3.9 1.2 -4.2 4.2 -.3 -3 -1.2 -3.9 -4.2 -4.2 3 -.3 3.9 -1.2 4.2 -4.2Z" fill="var(--rs-gold)" opacity="0.9" />
      <circle cx="30" cy="40" r="2" fill="var(--rs-accent)" opacity="0.85" />
    </svg>
  );
}

/** Atmospheric celestial nightscape backdrop with crescent moon, ringed planet & observatory spire */
export function CelestialSceneBackdrop({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 900 220"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <defs>
        <radialGradient id="rsMoonAura" cx="78%" cy="38%" r="34%">
          <stop offset="0%" stopColor="var(--rs-gold)" stopOpacity="0.42" />
          <stop offset="48%" stopColor="var(--rs-accent)" stopOpacity="0.16" />
          <stop offset="100%" stopColor="var(--rs-bg-panel)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="rsCloudLeft" cx="18%" cy="72%" r="36%">
          <stop offset="0%" stopColor="var(--rs-accent)" stopOpacity="0.28" />
          <stop offset="65%" stopColor="var(--rs-blush)" stopOpacity="0.10" />
          <stop offset="100%" stopColor="var(--rs-bg-panel)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rsHillBack" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--rs-accent)" stopOpacity="0.20" />
          <stop offset="100%" stopColor="var(--rs-bg-canvas)" stopOpacity="0.45" />
        </linearGradient>
      </defs>

      <rect width="900" height="220" fill="url(#rsMoonAura)" />
      <rect width="900" height="220" fill="url(#rsCloudLeft)" />

      {/* Layered cloud hills */}
      <path d="M0 170 Q140 120 290 156 T610 144 T900 158 V220 H0 Z" fill="url(#rsHillBack)" />
      <path d="M0 190 Q180 150 380 182 T760 164 T900 180 V220 H0 Z" fill="var(--rs-bg-sidebar)" fillOpacity="0.55" />

      {/* Subtle observatory spire silhouette on right */}
      <g opacity="0.5" fill="var(--rs-bg-canvas)">
        <rect x="760" y="128" width="26" height="60" rx="2" />
        <path d="M756 130 Q773 98 790 130 Z" />
        <rect x="790" y="142" width="18" height="46" rx="1" />
        <polygon points="790,142 799,116 808,142" />
        <rect x="740" y="148" width="20" height="40" rx="1" />
        <line x1="773" y1="98" x2="773" y2="86" stroke="var(--rs-gold)" strokeWidth="1.2" />
      </g>

      {/* Luminous crescent moon */}
      <g className="rs-float-slow">
        <circle cx="702" cy="78" r="34" fill="var(--rs-gold)" fillOpacity="0.22" />
        <path
          d="M712 48 A30 30 0 1 0 726 101 A23 23 0 1 1 712 48Z"
          fill="var(--rs-gold)"
          fillOpacity="0.88"
        />
      </g>

      {/* Ringed lilac planet */}
      <g opacity="0.82">
        <ellipse
          cx="188"
          cy="66"
          rx="32"
          ry="8.5"
          transform="rotate(-18 188 66)"
          stroke="var(--rs-gold)"
          strokeOpacity="0.58"
          strokeWidth="1.2"
        />
        <circle cx="188" cy="66" r="14" fill="var(--rs-accent)" fillOpacity="0.45" stroke="var(--rs-accent-border)" strokeWidth="1" />
      </g>

      {/* Delicate constellation & stars */}
      <path
        d="M270 46 L340 28 L412 52 L496 30 L580 58"
        stroke="var(--rs-gold)"
        strokeOpacity="0.30"
        strokeWidth="1"
        strokeDasharray="3 5"
      />
      {[
        { x: 270, y: 46, r: 2.2 },
        { x: 340, y: 28, r: 3 },
        { x: 412, y: 52, r: 2.4 },
        { x: 496, y: 30, r: 2.8 },
        { x: 580, y: 58, r: 2 },
        { x: 96, y: 34, r: 2.4 },
        { x: 842, y: 44, r: 2.2 },
        { x: 644, y: 32, r: 1.8 },
      ].map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill={i % 2 === 0 ? 'var(--rs-gold)' : 'var(--rs-accent)'}
          opacity="0.82"
        />
      ))}

      {/* Four-point twinkling stars */}
      {[
        { x: 132, y: 108, s: 8 },
        { x: 618, y: 92, s: 9 },
        { x: 446, y: 28, s: 7 },
        { x: 814, y: 84, s: 7 },
      ].map((st, i) => (
        <path
          key={i}
          className="rs-twinkle"
          style={{ animationDelay: `${i * 0.9}s`, transformOrigin: `${st.x}px ${st.y}px` }}
          d={`M${st.x} ${st.y - st.s} L${st.x + st.s * 0.24} ${st.y - st.s * 0.24} L${st.x + st.s} ${st.y} L${st.x + st.s * 0.24} ${st.y + st.s * 0.24} L${st.x} ${st.y + st.s} L${st.x - st.s * 0.24} ${st.y + st.s * 0.24} L${st.x - st.s} ${st.y} L${st.x - st.s * 0.24} ${st.y - st.s * 0.24} Z`}
          fill="var(--rs-gold)"
        />
      ))}
    </svg>
  );
}

/** Scenic miniature cover banner for Projects portfolio cards */
export function ProjectCoverArt({
  variant = 0,
}: {
  variant?: number;
}) {
  const palettes = [
    { a: 'var(--rs-accent)', b: 'var(--rs-gold)', c: 'var(--rs-bg-sidebar)' },
    { a: 'var(--rs-blush)', b: 'var(--rs-accent)', c: 'var(--rs-bg-elevated)' },
    { a: 'var(--rs-teal)', b: 'var(--rs-accent)', c: 'var(--rs-bg-sidebar)' },
  ];
  const p = palettes[variant % palettes.length];
  const uid = `rsProjCover${variant}`;

  return (
    <svg
      viewBox="0 0 320 96"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none h-24 w-full select-none"
    >
      <defs>
        <linearGradient id={uid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={p.c} />
          <stop offset="55%" stopColor={p.a} stopOpacity="0.45" />
          <stop offset="100%" stopColor={p.b} stopOpacity="0.32" />
        </linearGradient>
      </defs>
      <rect width="320" height="96" fill={`url(#${uid})`} />
      <path d="M0 72 Q90 42 180 68 T320 56 V96 H0 Z" fill="var(--rs-bg-panel)" fillOpacity="0.42" />
      {variant % 3 === 0 && (
        <path d="M168 18 A20 20 0 1 0 180 54 A15 15 0 1 1 168 18Z" fill="var(--rs-gold)" fillOpacity="0.88" />
      )}
      {variant % 3 === 1 && (
        <g>
          <ellipse cx="164" cy="40" rx="34" ry="8" transform="rotate(-16 164 40)" stroke="var(--rs-gold)" strokeOpacity="0.65" strokeWidth="1.2" />
          <circle cx="164" cy="40" r="14" fill="var(--rs-blush)" fillOpacity="0.58" />
        </g>
      )}
      {variant % 3 === 2 && (
        <g>
          <circle cx="162" cy="40" r="18" stroke="var(--rs-gold)" strokeOpacity="0.58" strokeWidth="1.1" strokeDasharray="3 3" />
          <path d="M162 24 L165 37 L178 40 L165 43 L162 56 L159 43 L146 40 L159 37 Z" fill="var(--rs-gold)" fillOpacity="0.82" />
        </g>
      )}
      <circle cx="52" cy="24" r="2" fill="var(--rs-gold)" opacity="0.8" />
      <circle cx="268" cy="22" r="2.2" fill="var(--rs-text-primary)" opacity="0.7" />
      <circle cx="240" cy="48" r="1.5" fill="var(--rs-gold)" opacity="0.7" />
      <circle cx="88" cy="48" r="1.4" fill="var(--rs-blush)" opacity="0.8" />
    </svg>
  );
}

/** Whimsical observatory telescope spot illustration for empty/preview states */
export function TelescopeIllustration({ className = 'h-24 w-24' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 110 110"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none shrink-0 select-none ${className}`}
    >
      <circle cx="55" cy="52" r="40" fill="var(--rs-accent-soft)" />
      <path d="M55 62 L40 94 M55 62 L70 94 M55 62 L55 96" stroke="var(--rs-gold)" strokeWidth="1.8" strokeLinecap="round" />
      <g transform="rotate(-28 54 50)">
        <rect x="28" y="42" width="54" height="14" rx="5" fill="var(--rs-bg-elevated)" stroke="var(--rs-gold)" strokeWidth="1.5" />
        <rect x="74" y="40" width="12" height="18" rx="3" fill="var(--rs-accent)" fillOpacity="0.72" stroke="var(--rs-gold)" strokeWidth="1.2" />
      </g>
      <path d="M88 20 c.3 3 1.2 3.9 4.2 4.2 -3 .3 -3.9 1.2 -4.2 4.2 -.3 -3 -1.2 -3.9 -4.2 -4.2 3 -.3 3.9 -1.2 4.2 -4.2Z" fill="var(--rs-gold)" />
      <circle cx="24" cy="28" r="2.2" fill="var(--rs-blush)" />
    </svg>
  );
}
