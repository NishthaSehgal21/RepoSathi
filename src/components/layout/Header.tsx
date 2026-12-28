import { Download, RotateCcw, Sparkles, GitBranch } from 'lucide-react';
import { AI_MODES_META } from '../../data/seedData';
import type { AIModeId, WorkspaceState } from '../../types/workspace';
import { MockBadge } from '../common/MockBadge';

interface HeaderProps {
  state: WorkspaceState;
  onChangeAIMode: (mode: AIModeId) => void;
  onQuickExportMarkdown: () => void;
  onResetDemo: () => void;
}

export function Header({
  state,
  onChangeAIMode,
  onQuickExportMarkdown,
  onResetDemo,
}: HeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#1e354c] bg-[#0b1623] px-4">
      {/* Left: Brand & Project Selector */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-400/35 bg-teal-400/10 text-teal-300 shadow-[0_0_20px_rgba(45,212,191,0.12)]">
            <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" className="opacity-35" />
              <path d="M7 12h10M12 7l5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight text-white">RepoSathi</span>
              <MockBadge label="Mock Prototype" />
            </div>
            <p className="hidden text-[10px] text-slate-400 sm:block">
              Connect your developer tools. Control them from one prompt.
            </p>
          </div>
        </div>

        <div className="mx-1 hidden h-6 w-px bg-[#1e354c] md:block" />

        <div className="hidden items-center gap-2 rounded-lg border border-[#1e354c] bg-[#0f1f30] px-2.5 py-1 md:flex">
          <GitBranch className="h-3.5 w-3.5 text-teal-400" />
          <span className="font-mono-tech text-xs text-slate-200">{state.selectedProject.repo}</span>
          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono-tech text-[10px] text-teal-300">
            @{state.selectedProject.commitSha}
          </span>
        </div>
      </div>

      {/* Right: AI Mode & Actions */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-lg border border-[#1e354c] bg-[#0f1f30] px-2 py-1">
          <Sparkles className="h-3.5 w-3.5 text-teal-400" />
          <label htmlFor="ai-mode-select" className="sr-only">AI Mode</label>
          <select
            id="ai-mode-select"
            value={state.aiMode}
            onChange={(e) => onChangeAIMode(e.target.value as AIModeId)}
            className="bg-transparent text-xs font-medium text-slate-200 focus:outline-none cursor-pointer"
          >
            {AI_MODES_META.map((mode) => (
              <option key={mode.id} value={mode.id} className="bg-[#0d1a28] text-slate-100">
                {mode.shortLabel}
                {mode.availability === 'later' ? ' (later)' : mode.availability === 'config_preview' ? ' (preview)' : ''}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={onQuickExportMarkdown}
          className="inline-flex items-center gap-1.5 rounded-lg border border-teal-400/35 bg-teal-500/10 px-2.5 py-1.5 text-xs font-medium text-teal-200 transition hover:bg-teal-500/20 cursor-pointer"
          title="Download Markdown summary with source versions and receipts"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Export MD</span>
        </button>

        <button
          onClick={onResetDemo}
          className="inline-flex items-center gap-1 rounded-lg border border-[#1e354c] bg-[#0f1f30] px-2 py-1.5 text-xs text-slate-300 transition hover:border-slate-500 hover:text-white cursor-pointer"
          title="Reset sandbox demo state to default"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
}
