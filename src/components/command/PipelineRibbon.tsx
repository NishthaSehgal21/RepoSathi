import { ArrowRight } from 'lucide-react';
import type { PipelineStage } from '../../types/workspace';

const STAGES: Array<{ id: PipelineStage; num: string; label: string; sub: string }> = [
  { id: 'prompt', num: '01', label: 'PROMPT', sub: 'Developer goal' },
  { id: 'context', num: '02', label: 'CONTEXT', sub: 'Authorized apps' },
  { id: 'plan', num: '03', label: 'PLAN', sub: 'Editable steps' },
  { id: 'check', num: '04', label: 'CHECK', sub: 'Permission + budget' },
  { id: 'execute', num: '05', label: 'EXECUTE', sub: 'App + AI adapters' },
  { id: 'verify', num: '06', label: 'VERIFY', sub: 'Evidence / receipt' },
];

export function PipelineRibbon({ activeStage }: { activeStage: PipelineStage }) {
  const activeIdx = STAGES.findIndex((s) => s.id === activeStage);

  return (
    <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#1e354c] bg-[#0c1826] p-2">
      {STAGES.map((stage, idx) => {
        const isCurrent = stage.id === activeStage;
        const isCompleted = idx < activeIdx;
        return (
          <div key={stage.id} className="flex items-center gap-1 shrink-0">
            <div
              className={`rounded-lg border px-2.5 py-1.5 transition ${
                isCurrent
                  ? 'border-teal-400/50 bg-teal-500/15 text-teal-200 shadow-[0_0_16px_rgba(45,212,191,0.12)]'
                  : isCompleted
                  ? 'border-teal-500/25 bg-[#112233] text-slate-200'
                  : 'border-[#1e354c] bg-[#0f1d2c] text-slate-400'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <span className={`font-mono-tech text-[10px] font-semibold ${isCurrent ? 'text-teal-300' : isCompleted ? 'text-teal-400/80' : 'text-slate-500'}`}>
                  {stage.num}
                </span>
                <span className="text-[11px] font-semibold tracking-wider">{stage.label}</span>
              </div>
              <div className="text-[10px] text-slate-400">{stage.sub}</div>
            </div>
            {idx < STAGES.length - 1 && (
              <ArrowRight className={`h-3.5 w-3.5 shrink-0 ${idx < activeIdx ? 'text-teal-400/60' : 'text-slate-600'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}
