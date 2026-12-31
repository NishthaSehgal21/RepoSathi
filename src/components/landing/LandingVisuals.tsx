// Pure React + SVG cinematic visuals for the public RepoSathi landing page.
// Zero fake stats, zero heavy WebGL deps, GPU-composited transforms, reduced-motion safe.

import { useMemo } from 'react';

const ORBIT_RINGS = [
  {
    id: 'r1',
    r: 238,
    text: 'REPOSATHI  ·  MULTI-AI WORKSPACE  ·  LOCAL OLLAMA  ·  DUAL AI PARALLEL  ·  GITHUB SYNC  ·  ',
    cls: 'lp-orbit-cw',
    opacity: 0.92,
    size: 13.5,
  },
  {
    id: 'r2',
    r: 196,
    text: 'MENTION @REPO  ·  FILE TREE + KEY CODE  ·  ZERO SECRETS IN DB  ·  NVIDIA + GEMINI  ·  ',
    cls: 'lp-orbit-ccw',
    opacity: 0.68,
    size: 12,
  },
  {
    id: 'r3',
    r: 156,
    text: 'READ + EDIT + COMMIT  ·  DARK & LIGHT MODE  ·  LOCAL RUNNER BRIDGE  ·  CORS PROXY  ·  ',
    cls: 'lp-orbit-cw',
    opacity: 0.46,
    size: 10.5,
  },
  {
    id: 'r4',
    r: 118,
    text: 'QWEN2.5-CODER  ·  NEMOTRON VL  ·  GEMINI HYDROGEN  ·  MARKDOWN PROSE  ·  ',
    cls: 'lp-orbit-fast',
    opacity: 0.34,
    size: 9.5,
  },
  {
    id: 'r5',
    r: 82,
    text: 'LOCAL FIRST  ·  YOUR KEYS  ·  YOUR CODE  ·  OPEN CONTEXT  ·  ',
    cls: 'lp-orbit-ccw',
    opacity: 0.24,
    size: 8.5,
  },
];

export function OrbitalTypeStage() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#181818]">
      {/* Low-key lighting & depth-of-field atmospheric vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 52% 48%, rgba(255,255,255,0.08) 0%, rgba(35,35,35,0.5) 45%, rgba(12,12,12,0.96) 100%)',
        }}
      />

      {/* Out-of-focus background typographic depth halo */}
      <svg
        viewBox="0 0 600 600"
        aria-hidden="true"
        className="pointer-events-none absolute h-[118%] w-[118%] scale-105 opacity-20 blur-[5px]"
      >
        <circle cx="300" cy="300" r="245" fill="none" stroke="#f1eee7" strokeWidth="1" strokeDasharray="3 12" />
        <circle cx="300" cy="300" r="185" fill="none" stroke="#f1eee7" strokeWidth="0.8" />
        <circle cx="300" cy="300" r="125" fill="none" stroke="#f1eee7" strokeWidth="0.7" />
      </svg>

      {/* Main crisp concentric rotating orbital typography */}
      <svg
        viewBox="0 0 560 560"
        role="img"
        aria-label="Orbital typography illustrating RepoSathi capabilities"
        className="relative z-10 h-[92%] max-h-[680px] w-[92%] max-w-[680px]"
      >
        <defs>
          {ORBIT_RINGS.map((ring) => (
            <path
              key={ring.id}
              id={`lp-path-${ring.id}`}
              d={`M 280,280 m -${ring.r},0 a ${ring.r},${ring.r} 0 1,1 ${ring.r * 2},0 a ${ring.r},${ring.r} 0 1,1 -${ring.r * 2},0`}
            />
          ))}
        </defs>

        {ORBIT_RINGS.map((ring) => (
          <g key={ring.id} className={ring.cls} style={{ opacity: ring.opacity }}>
            <text
              fill="#f1eee7"
              fontFamily="JetBrains Mono, ui-monospace, monospace"
              fontSize={ring.size}
              letterSpacing="1.6"
            >
              <textPath href={`#lp-path-${ring.id}`} startOffset="0%">
                {ring.text}
                {ring.text}
              </textPath>
            </text>
          </g>
        ))}

        {/* Inner dark core badge */}
        <circle cx="280" cy="280" r="46" fill="#111111" stroke="rgba(241,238,231,0.22)" strokeWidth="1" />
        <path
          d="M270 272l-9 8 9 8M290 272l9 8-9 8M283 268l-6 24"
          stroke="#f1eee7"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>

      {/* Bottom edge caption inside scene */}
      <div className="pointer-events-none absolute right-5 bottom-5 left-5 z-20 flex items-center justify-between font-mono-code text-[10px] tracking-[0.14em] text-[#f1eee7]/55 uppercase">
        <span>01 / LOCAL + CLOUD ORCHESTRATION</span>
        <span>SCROLL ↓</span>
      </div>
    </div>
  );
}

// Deterministic pixel-block dissolve divider bridging #f1eee7 <-> #141414 (matches video transition).
export function MosaicDivider({ from, to }: { from: 'light' | 'dark'; to: 'light' | 'dark' }) {
  const fromBg = from === 'light' ? '#f1eee7' : '#141414';
  const toBg = to === 'light' ? '#f1eee7' : '#141414';
  const glyphColor = from === 'light' ? '#141414' : '#f1eee7';

  const cells = useMemo(() => {
    const cols = 48;
    const rows = 5;
    const chars = ['.', ':', '#', '/', '<', '>', '+', '-', '0', '1', '@'];
    const items: Array<{ x: number; y: number; filled: boolean; ch?: string; op: number }> = [];
    for (let r = 0; r < rows; r++) {
      const ratio = (r + 0.5) / rows;
      for (let c = 0; c < cols; c++) {
        // Deterministic pseudo-random wave
        const hash = Math.abs(Math.sin(c * 12.9898 + r * 78.233) * 43758.5453) % 1;
        const threshold = ratio * 0.92 + Math.sin(c * 0.35) * 0.14;
        if (hash < threshold) {
          items.push({ x: c, y: r, filled: true, op: 1 });
        } else if (hash < threshold + 0.28) {
          items.push({
            x: c,
            y: r,
            filled: false,
            ch: chars[(c * 7 + r * 3) % chars.length],
            op: 0.45,
          });
        }
      }
    }
    return items;
  }, []);

  return (
    <div
      aria-hidden="true"
      className="relative h-24 w-full overflow-hidden select-none sm:h-28"
      style={{ backgroundColor: fromBg }}
    >
      <svg
        viewBox="0 0 960 100"
        preserveAspectRatio="none"
        className="h-full w-full block"
      >
        {cells.map((cell, idx) =>
          cell.filled ? (
            <rect
              key={idx}
              x={cell.x * 20}
              y={cell.y * 20}
              width="20.5"
              height="20.5"
              fill={toBg}
            />
          ) : (
            <text
              key={idx}
              x={cell.x * 20 + 6}
              y={cell.y * 20 + 14}
              fill={glyphColor}
              fillOpacity={cell.op}
              fontFamily="JetBrains Mono, ui-monospace, monospace"
              fontSize="11"
            >
              {cell.ch}
            </text>
          )
        )}
      </svg>
    </div>
  );
}

const ASCII_RING_LINES = [
  '             . : : : - - - = = = = - - - : : : .             ',
  '         . : - = # @ @ R E P O S A T H I @ # = - : .         ',
  '       : - = # @ . . . . . . . . . . . . . . @ # = - :       ',
  '     : = # @ . .   . : - = + + = - : .   . . @ # = :         ',
  '    - # @ . .  : = # @ D U A L · A I @ # = :  . . @ # -      ',
  '   = @ . .  : # @ .   . . : : : . .   . @ # :  . . @ =       ',
  '  - # . .  = @ .   : + < / > + :   . @ =  . . # -            ',
  '  # @ . .  # .   - @ L O C A L @ -   . #  . . @ #            ',
  '  # @ . .  # .   - @ O L L A M A @ - . #  . . @ #            ',
  '  - # . .  = @ .   : + G I T + :   . @ =  . . # -            ',
  '   = @ . .  : # @ .   . . : : : . .   . @ # :  . . @ =       ',
  '    - # @ . .  : = # @ C O N T E X T @ # = :  . . @ # -      ',
  '     : = # @ . .   . : - = + + = - : .   . . @ # = :         ',
  '       : - = # @ . . . . . . . . . . . . . . @ # = - :       ',
  '         . : - = # @ @ Z E R O · L E A K @ # = - : .         ',
  '             . : : : - - - = = = = - - - : : : .             ',
];

export function AsciiDepthMatrix({
  activeIndex,
  chapterTag,
  chapterTitle,
}: {
  activeIndex: number;
  chapterTag: string;
  chapterTitle: string;
}) {
  return (
    <div className="relative flex min-h-[340px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#181818] p-6 sm:min-h-[430px]">
      {/* Depth-of-field radial spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(255,255,255,0.08) 0%, rgba(24,24,24,0.4) 45%, rgba(10,10,10,0.92) 100%)',
        }}
      />

      {/* Ambient rotated ASCII matrix layer */}
      <pre
        aria-hidden="true"
        className="relative z-10 select-none font-mono-code text-[8px] leading-[1.55] tracking-[0.06em] text-[#f1eee7]/70 transition-transform duration-700 ease-out sm:text-[10px]"
        style={{
          transform: `rotate(${(activeIndex - 2) * 3.5}deg) scale(${1 + activeIndex * 0.025})`,
        }}
      >
        {ASCII_RING_LINES.join('\n')}
      </pre>

      {/* Active chapter readout in scene */}
      <div className="absolute right-5 bottom-5 left-5 z-20 flex flex-wrap items-end justify-between gap-2 border-t border-white/10 pt-3">
        <div>
          <div className="font-mono-code text-[10px] tracking-[0.14em] text-[#e4e4e7] uppercase">
            {chapterTag}
          </div>
          <div className="mt-0.5 text-sm font-medium text-[#f1eee7]">
            {chapterTitle}
          </div>
        </div>
        <span className="font-mono-code text-[10.5px] text-[#f1eee7]/45">
          {String(activeIndex + 1).padStart(2, '0')} / 06
        </span>
      </div>
    </div>
  );
}

const ARCH_LAYERS = [
  {
    code: 'LAYER 01',
    title: 'Browser Workspace',
    detail: 'Home Dual AI · @Repo picker · Photo paste · Local Folder Editor · Light & Dark UI',
    tag: 'localStorage keys',
    accent: '#f1eee7',
  },
  {
    code: 'LAYER 02',
    title: 'Provider & Proxy Layer',
    detail: 'Ollama (127.0.0.1:11434) · Gemini Interactions · NVIDIA/OpenAI CORS Edge Proxy',
    tag: 'Stateless · 0 logs',
    accent: '#10b981',
  },
  {
    code: 'LAYER 03',
    title: 'Persistence & Git',
    detail: 'Supabase Postgres RLS chats · GitHub OAuth sync & commit · Local runner bridge',
    tag: 'Auth-isolated',
    accent: '#f59e0b',
  },
];

export function ExplodedArchView({ progress }: { progress: number }) {
  // progress in [0, 1]: 0 = assembled tight stack, 1 = exploded 3D architectural view
  const spread = Math.max(0, Math.min(1, progress));
  return (
    <div
      className="relative flex min-h-[330px] items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#141414] px-5 py-12 sm:min-h-[390px]"
      style={{ perspective: '1200px' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(255,255,255,0.06) 0%, rgba(20,20,20,0.85) 70%)',
        }}
      />

      <div
        className="relative w-full max-w-[460px]"
        style={{
          height: `${240 + spread * 56}px`,
          transformStyle: 'preserve-3d',
        }}
      >
        {ARCH_LAYERS.map((layer, idx) => {
          const offsetIndex = idx - 1; // -1, 0, +1
          const yShift = offsetIndex * (42 + spread * 66);
          const zShift = -idx * (10 + spread * 18);
          const rotX = 18 + spread * 28;
          const rotZ = -spread * 3.5;

          return (
            <div
              key={layer.code}
              className="absolute top-1/2 left-0 w-full rounded-xl border border-white/15 bg-[#1d1d1f]/95 p-4 shadow-[0_24px_50px_rgba(0,0,0,0.55)] transition-transform duration-150 ease-out"
              style={{
                transform: `translateY(calc(-50% + ${yShift}px)) translateZ(${zShift}px) rotateX(${rotX}deg) rotateZ(${rotZ}deg)`,
                zIndex: ARCH_LAYERS.length - idx,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: layer.accent }}
                  />
                  <span className="font-mono-code text-[10px] font-semibold tracking-[0.12em] text-[#f1eee7]/70 uppercase">
                    {layer.code}
                  </span>
                </div>
                <span className="rounded border border-white/10 bg-white/5 px-2 py-0.5 font-mono-code text-[10px] text-[#f1eee7]/70">
                  {layer.tag}
                </span>
              </div>
              <div className="mt-1.5 text-[15px] font-semibold text-[#f1eee7]">
                {layer.title}
              </div>
              <div className="mt-1 text-[11.5px] leading-snug text-[#f1eee7]/60">
                {layer.detail}
              </div>
            </div>
          );
        })}
      </div>

      <div className="pointer-events-none absolute right-5 bottom-4 left-5 flex items-center justify-between font-mono-code text-[10px] tracking-[0.14em] text-[#f1eee7]/45 uppercase">
        <span>EXPLODED ARCHITECTURE</span>
        <span>{Math.round(spread * 100)}% SEPARATED</span>
      </div>
    </div>
  );
}
