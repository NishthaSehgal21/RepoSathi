import type { StepStatus, WorkflowStep } from '../../types/workspace';
import { StatusBadge } from '../common/StatusBadge';

interface DependencyGraphProps {
  steps: WorkflowStep[];
  selectedStepId: string;
  onSelectStep: (stepId: string) => void;
}

const NODE_POSITIONS: Record<string, { x: number; y: number }> = {
  'step-1': { x: 24, y: 26 },
  'step-2': { x: 24, y: 146 },
  'step-3': { x: 265, y: 86 },
  'step-4': { x: 505, y: 86 },
  'step-5': { x: 745, y: 86 },
};

const NODE_W = 195;
const NODE_H = 88;

function edgeColor(fromStatus: StepStatus, toStatus: StepStatus): string {
  if (toStatus === 'stale') return '#fb923c';
  if (fromStatus === 'failed') return '#f43f5e';
  if (fromStatus === 'verified') return '#2dd4bf';
  return '#334155';
}

export function DependencyGraph({
  steps,
  selectedStepId,
  onSelectStep,
}: DependencyGraphProps) {
  const byId = new Map(steps.map((s) => [s.id, s]));

  return (
    <div className="overflow-x-auto rounded-xl border border-[#1e354c] bg-[#0a1420] p-4 grid-backdrop">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>
          Directed step dependency graph — click any node to inspect, edit, or selectively retry.
        </span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-teal-400" /> verified</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-400" /> stale downstream</span>
          <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-400" /> failed</span>
        </div>
      </div>

      <div className="relative h-[265px] w-[965px]">
        {/* SVG Edges */}
        <svg className="pointer-events-none absolute inset-0 h-full w-full">
          {steps.flatMap((step) =>
            step.dependencyIds.map((depId) => {
              const fromPos = NODE_POSITIONS[depId];
              const toPos = NODE_POSITIONS[step.id];
              const fromStep = byId.get(depId);
              if (!fromPos || !toPos || !fromStep) return null;

              const x1 = fromPos.x + NODE_W;
              const y1 = fromPos.y + NODE_H / 2;
              const x2 = toPos.x;
              const y2 = toPos.y + NODE_H / 2;
              const mx = (x1 + x2) / 2;
              const stroke = edgeColor(fromStep.status, step.status);

              return (
                <g key={`${depId}-${step.id}`}>
                  <path
                    d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke={stroke}
                    strokeWidth="2"
                    strokeDasharray={step.status === 'stale' ? '6 4' : undefined}
                  />
                  <circle cx={x2} cy={y2} r="3.5" fill={stroke} />
                </g>
              );
            })
          )}
        </svg>

        {/* Interactive Nodes */}
        {steps.map((step) => {
          const pos = NODE_POSITIONS[step.id] ?? { x: 20, y: 20 };
          const selected = step.id === selectedStepId;
          return (
            <button
              key={step.id}
              onClick={() => onSelectStep(step.id)}
              style={{ left: pos.x, top: pos.y, width: NODE_W, height: NODE_H }}
              className={`absolute flex flex-col justify-between rounded-xl border p-2.5 text-left transition cursor-pointer ${
                selected
                  ? 'border-teal-400 bg-[#12263a] shadow-[0_0_24px_rgba(45,212,191,0.16)]'
                  : 'border-[#1e354c] bg-[#0e1b29] hover:border-slate-500'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono-tech text-[10px] text-slate-400">
                  #{step.order} · {step.app}
                </span>
                <StatusBadge status={step.status} compact />
              </div>
              <div className="truncate text-xs font-semibold text-white">{step.title}</div>
              <div className="flex items-center justify-between font-mono-tech text-[10px] text-slate-400">
                <span>v{step.currentRevision}</span>
                <span className="truncate">{step.sourceVersion ?? step.typedOperation}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
