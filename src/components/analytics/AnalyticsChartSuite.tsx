import { useState } from 'react';
import { BarChart3, Download, LineChart, TrendingUp } from 'lucide-react';

export type ChartMode = 'area' | 'bar' | 'multiline';

export interface DailySeriesPoint {
  date: string;
  commits: number;
  prs: number;
  issues: number;
}

interface PrimaryAnalyticsChartProps {
  data: DailySeriesPoint[];
  mode: ChartMode;
  onChangeMode: (mode: ChartMode) => void;
  title: string;
  subtitle: string;
  isLive: boolean;
  onExportCsv?: () => void;
}

function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cx = (prev.x + curr.x) / 2;
    d += ` C ${cx} ${prev.y}, ${cx} ${curr.y}, ${curr.x} ${curr.y}`;
  }
  return d;
}

export function PrimaryAnalyticsChart({
  data,
  mode,
  onChangeMode,
  title,
  subtitle,
  isLive,
  onExportCsv,
}: PrimaryAnalyticsChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 720;
  const H = 240;
  const padL = 36;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxVal = Math.max(
    1,
    ...data.map((d) =>
      mode === 'multiline'
        ? Math.max(d.commits, d.prs, d.issues)
        : d.commits + d.prs + d.issues
    )
  );

  const xAt = (i: number) =>
    data.length <= 1 ? padL + plotW / 2 : padL + (i / (data.length - 1)) * plotW;
  const yAt = (val: number) => padT + plotH - (val / maxVal) * plotH;

  const commitPts = data.map((d, i) => ({ x: xAt(i), y: yAt(d.commits) }));
  const prPts = data.map((d, i) => ({ x: xAt(i), y: yAt(d.prs) }));
  const issuePts = data.map((d, i) => ({ x: xAt(i), y: yAt(d.issues) }));
  const totalPts = data.map((d, i) => ({
    x: xAt(i),
    y: yAt(d.commits + d.prs + d.issues),
  }));

  const areaPath =
    totalPts.length > 0
      ? `${buildSmoothPath(totalPts)} L ${totalPts[totalPts.length - 1].x} ${padT + plotH} L ${totalPts[0].x} ${padT + plotH} Z`
      : '';

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;
  const labelStep = Math.max(1, Math.ceil(data.length / 8));
  const barW = Math.max(4, Math.min(22, plotW / Math.max(1, data.length) - 4));

  return (
    <section
      className="rs-surface-card rs-depth-layered rs-no-tilt rounded-2xl p-5"
      aria-label={title}
    >
      {/* Header & Single-Mode Switcher */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
              {title}
            </h3>
            <span
              className="rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{
                backgroundColor: isLive ? 'var(--rs-st-verified-bg)' : 'var(--rs-demo-bg)',
                borderColor: isLive ? 'var(--rs-st-verified-bd)' : 'var(--rs-demo-bd)',
                color: isLive ? 'var(--rs-success)' : 'var(--rs-demo-fg)',
              }}
            >
              {isLive ? 'Live GitHub' : 'No live data'}
            </span>
          </div>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--rs-text-secondary)' }}>
            {subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Chart visualization mode"
            className="inline-flex rounded-xl border p-0.5"
            style={{
              backgroundColor: 'var(--rs-bg-raised)',
              borderColor: 'var(--rs-border-default)',
            }}
          >
            {(
              [
                { id: 'area' as const, label: 'Area', icon: TrendingUp },
                { id: 'bar' as const, label: 'Bar', icon: BarChart3 },
                { id: 'multiline' as const, label: 'Multi-Line', icon: LineChart },
              ]
            ).map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onChangeMode(item.id)}
                  className="rs-focus-ring inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium transition-all cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--rs-bg-panel)' : 'transparent',
                    borderColor: active ? 'var(--rs-accent-border)' : 'transparent',
                    color: active ? 'var(--rs-accent)' : 'var(--rs-text-secondary)',
                    boxShadow: active ? 'var(--rs-shadow-panel)' : 'none',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {onExportCsv && data.length > 0 && (
            <button
              type="button"
              onClick={onExportCsv}
              className="rs-focus-ring rs-btn-secondary inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-medium cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              CSV
            </button>
          )}
        </div>
      </div>

      {/* Empty Data Guard — Never Fabricate */}
      {data.length === 0 ? (
        <div
          className="mt-5 flex h-56 flex-col items-center justify-center rounded-xl border border-dashed px-6 text-center"
          style={{
            backgroundColor: 'var(--rs-bg-raised)',
            borderColor: 'var(--rs-border-strong)',
          }}
        >
          <TrendingUp className="h-7 w-7 opacity-50" style={{ color: 'var(--rs-accent)' }} />
          <p className="mt-2.5 text-sm font-medium" style={{ color: 'var(--rs-text-primary)' }}>
            No synced repository metrics yet
          </p>
          <p className="mt-1 max-w-md text-xs" style={{ color: 'var(--rs-text-muted)' }}>
            Import and sync a real GitHub repository from Projects or Connections to populate
            commits, pull requests, issues, and language analytics. No synthetic statistics are invented.
          </p>
        </div>
      ) : (
        <div className="rs-depth-recessed relative mt-4 rounded-xl border p-3" style={{ borderColor: 'var(--rs-border-subtle)' }}>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="h-60 w-full overflow-visible"
            onMouseLeave={() => setHoverIdx(null)}
            role="img"
            aria-label={`${title} (${mode} chart)`}
          >
            <defs>
              <linearGradient id="rsLuminaAreaFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--rs-accent)" stopOpacity="0.30" />
                <stop offset="65%" stopColor="var(--rs-accent-secondary)" stopOpacity="0.10" />
                <stop offset="100%" stopColor="var(--rs-accent)" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Y Grid & Labels */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = padT + plotH - t * plotH;
              const val = Math.round(t * maxVal);
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={W - padR}
                    y2={y}
                    stroke="var(--rs-border-subtle)"
                    strokeWidth="1"
                    strokeDasharray={t === 0 ? undefined : '3 5'}
                  />
                  <text
                    x={padL - 8}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--rs-text-muted)"
                    className="tabular-nums-ui"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {/* MODE 1 — Smooth Gradient Area */}
            {mode === 'area' && (
              <g key="mode-area">
                <path d={areaPath} fill="url(#rsLuminaAreaFill)" />
                <path
                  d={buildSmoothPath(totalPts)}
                  fill="none"
                  stroke="var(--rs-accent)"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  className="rs-chart-line"
                />
                {hoverIdx !== null && totalPts[hoverIdx] && (
                  <>
                    <line
                      x1={totalPts[hoverIdx].x}
                      y1={padT}
                      x2={totalPts[hoverIdx].x}
                      y2={padT + plotH}
                      stroke="var(--rs-gold-border)"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={totalPts[hoverIdx].x}
                      cy={totalPts[hoverIdx].y}
                      r="5"
                      fill="var(--rs-bg-panel)"
                      stroke="var(--rs-gold)"
                      strokeWidth="2.2"
                    />
                  </>
                )}
              </g>
            )}

            {/* MODE 2 — Rounded Bar */}
            {mode === 'bar' && (
              <g key="mode-bar">
                {data.map((d, i) => {
                  const total = d.commits + d.prs + d.issues;
                  const h = (total / maxVal) * plotH;
                  const x = xAt(i) - barW / 2;
                  const y = padT + plotH - h;
                  const active = hoverIdx === i;
                  return (
                    <rect
                      key={d.date}
                      x={x}
                      y={y}
                      width={barW}
                      height={Math.max(2, h)}
                      rx={Math.min(5, barW / 2)}
                      fill={active ? 'var(--rs-gold)' : 'var(--rs-accent)'}
                      opacity={active ? 1 : 0.85}
                      style={{ transition: 'fill 160ms ease, opacity 160ms ease, height 300ms ease' }}
                    />
                  );
                })}
              </g>
            )}

            {/* MODE 3 — Multi-Line Trend */}
            {mode === 'multiline' && (
              <g key="mode-multi">
                <path
                  d={buildSmoothPath(commitPts)}
                  fill="none"
                  stroke="var(--rs-accent)"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  className="rs-chart-line"
                />
                <path
                  d={buildSmoothPath(prPts)}
                  fill="none"
                  stroke="var(--rs-gold)"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  className="rs-chart-line"
                />
                <path
                  d={buildSmoothPath(issuePts)}
                  fill="none"
                  stroke="var(--rs-info)"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeDasharray="4 3"
                  className="rs-chart-line"
                />
                {hoverIdx !== null && commitPts[hoverIdx] && (
                  <line
                    x1={commitPts[hoverIdx].x}
                    y1={padT}
                    x2={commitPts[hoverIdx].x}
                    y2={padT + plotH}
                    stroke="var(--rs-border-strong)"
                    strokeDasharray="3 3"
                  />
                )}
              </g>
            )}

            {/* X Axis Labels & Invisible Hover Hit Columns */}
            {data.map((d, i) => {
              const x = xAt(i);
              const hitW = plotW / Math.max(1, data.length);
              return (
                <g key={`hit-${d.date}`}>
                  {i % labelStep === 0 && (
                    <text
                      x={x}
                      y={H - 10}
                      textAnchor="middle"
                      fontSize="10"
                      fill="var(--rs-text-muted)"
                      className="tabular-nums-ui"
                    >
                      {d.date.slice(5)}
                    </text>
                  )}
                  <rect
                    x={x - hitW / 2}
                    y={padT}
                    width={Math.max(8, hitW)}
                    height={plotH}
                    fill="transparent"
                    onMouseEnter={() => setHoverIdx(i)}
                  />
                </g>
              );
            })}
          </svg>

          {/* Interactive Floating Tooltip (Level 3) */}
          {hovered && (
            <div
              className="rs-depth-floating pointer-events-none absolute top-3 right-4 rounded-xl border px-3 py-2 text-[11px] backdrop-blur-md"
              style={{
                backgroundColor: 'var(--rs-bg-glass)',
                borderColor: 'var(--rs-gold-border)',
              }}
            >
              <div className="font-mono-code font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
                {hovered.date}
              </div>
              <div className="tabular-nums-ui mt-1 flex gap-3" style={{ color: 'var(--rs-text-secondary)' }}>
                <span>Commits: <strong style={{ color: 'var(--rs-accent)' }}>{hovered.commits}</strong></span>
                <span>PRs: <strong style={{ color: 'var(--rs-gold)' }}>{hovered.prs}</strong></span>
                <span>Issues: <strong style={{ color: 'var(--rs-info)' }}>{hovered.issues}</strong></span>
              </div>
            </div>
          )}

          {/* Legend */}
          <div
            className="mt-2 flex flex-wrap items-center gap-4 border-t pt-3 text-[11px]"
            style={{ borderColor: 'var(--rs-border-subtle)', color: 'var(--rs-text-secondary)' }}
          >
            {mode === 'multiline' ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--rs-accent)' }} />
                  Commits
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--rs-gold)' }} />
                  Pull Requests
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--rs-info)' }} />
                  Issues
                </span>
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--rs-accent)' }} />
                Total daily activity (commits + PRs + issues)
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

export function ContributionHeatmap({
  data,
}: {
  data: Array<{ date: string; count: number }>;
}) {
  const maxCount = Math.max(1, ...data.map((d) => d.count));

  const cellColor = (count: number) => {
    if (count === 0) return 'var(--rs-bg-elevated)';
    const ratio = count / maxCount;
    if (ratio < 0.34) return 'rgba(117, 85, 165, 0.28)';
    if (ratio < 0.67) return 'rgba(117, 85, 165, 0.58)';
    return 'var(--rs-accent)';
  };

  if (data.length === 0) {
    return (
      <div
        className="rounded-xl border border-dashed p-6 text-center text-xs"
        style={{ backgroundColor: 'var(--rs-bg-raised)', borderColor: 'var(--rs-border-default)', color: 'var(--rs-text-muted)' }}
      >
        Sync a GitHub repository to render the contribution heatmap.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {data.map((d) => (
          <div
            key={d.date}
            title={`${d.date}: ${d.count} contribution event(s)`}
            className="rs-heatmap-cell h-4 w-4 rounded-[4px] border"
            style={{
              backgroundColor: cellColor(d.count),
              borderColor: d.count > 0 ? 'var(--rs-accent-border)' : 'var(--rs-border-subtle)',
            }}
          />
        ))}
      </div>
      <div className="flex items-center justify-end gap-1.5 text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
        <span>Less</span>
        {[0, 0.25, 0.55, 1].map((r) => (
          <span
            key={r}
            className="h-3 w-3 rounded-[3px] border"
            style={{
              backgroundColor: r === 0 ? 'var(--rs-bg-elevated)' : r < 0.4 ? 'rgba(117,85,165,0.28)' : r < 0.7 ? 'rgba(117,85,165,0.58)' : 'var(--rs-accent)',
              borderColor: 'var(--rs-border-subtle)',
            }}
          />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
