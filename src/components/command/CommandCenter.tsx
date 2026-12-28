import { useState } from 'react';
import {
  Send,
  LayoutList,
  GitFork,
  Zap,
  AlertOctagon,
  Clock3,
  Webhook,
  CheckCircle2,
} from 'lucide-react';
import type {
  AssistantModule,
  TaskRecipe,
  WorkspaceState,
} from '../../types/workspace';
import { LeftContextPanel } from './LeftContextPanel';
import { PipelineRibbon } from './PipelineRibbon';
import { StepCard } from './StepCard';
import { DependencyGraph } from './DependencyGraph';
import { RightInspector, type InspectorTab } from './RightInspector';

interface CommandCenterProps {
  state: WorkspaceState;
  onSelectModule: (module: AssistantModule) => void;
  onApplyRecipe: (recipe: TaskRecipe) => void;
  onNavigateConnections: () => void;
  onSubmitPrompt: (prompt: string) => void;
  onSelectStep: (stepId: string) => void;
  onQuickRetryStep: (stepId: string) => void;
  onApproveWrite: (stepId: string) => void;
  onRejectWrite: (stepId: string) => void;
  onSelectiveRetry: (
    stepId: string,
    opts: { updatedInstruction?: string; correctionReason?: string; pastedOutput?: string }
  ) => void;
  onRestoreRevision: (stepId: string, revision: number) => void;
  onReconcile: (stepId: string, outcome: 'already_succeeded' | 'not_applied') => void;
  onSimulateFailure: (stepId: string) => void;
  onSimulateTimeout: () => void;
  onSimulateWebhook: () => void;
}

export function CommandCenter({
  state,
  onSelectModule,
  onApplyRecipe,
  onNavigateConnections,
  onSubmitPrompt,
  onSelectStep,
  onQuickRetryStep,
  onApproveWrite,
  onRejectWrite,
  onSelectiveRetry,
  onRestoreRevision,
  onReconcile,
  onSimulateFailure,
  onSimulateTimeout,
  onSimulateWebhook,
}: CommandCenterProps) {
  const [promptInput, setPromptInput] = useState(state.workflow.originalGoal);
  const [viewMode, setViewMode] = useState<'cards' | 'graph'>('cards');
  const [inspectorTab, setInspectorTab] = useState<InspectorTab>('evidence');

  const selectedStep =
    state.workflow.steps.find((s) => s.id === state.selectedStepId) ??
    state.workflow.steps[0];

  const verifiedCount = state.workflow.steps.filter((s) => s.status === 'verified').length;

  const handlePromptSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitPrompt(promptInput);
  };

  const handleRecipeApply = (recipe: TaskRecipe) => {
    setPromptInput(recipe.defaultPrompt);
    onApplyRecipe(recipe);
  };

  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      {/* Left Panel: Connected apps, modules & recipes */}
      <LeftContextPanel
        state={state}
        onSelectModule={onSelectModule}
        onApplyRecipe={handleRecipeApply}
        onNavigateConnections={onNavigateConnections}
      />

      {/* Center Pane: Universal Prompt Bar + Pipeline + Step Cards / Graph */}
      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto p-4 gap-3.5">
        {/* Universal Prompt Command Bar */}
        <form
          onSubmit={handlePromptSubmit}
          className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-3 shadow-sm"
        >
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="universal-prompt"
              className="text-[11px] font-semibold uppercase tracking-wider text-teal-300"
            >
              Universal Prompt Command Bar
            </label>
            <span className="text-[10px] text-slate-400">
              Scoped to: <span className="font-mono-tech text-slate-200">{state.selectedProject.repo}</span> + <span className="font-mono-tech text-slate-200">Linear AUTH-142</span>
            </span>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <textarea
              id="universal-prompt"
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              rows={2}
              placeholder="Describe a developer goal across your connected apps..."
              className="flex-1 resize-none rounded-lg border border-[#1e354c] bg-[#08111b] px-3 py-2 text-xs leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-teal-400/60 focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-teal-400/50 bg-teal-500/20 px-4 py-2 text-xs font-semibold text-teal-100 transition hover:bg-teal-500/30 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              Update Plan
            </button>
          </div>
        </form>

        {/* System Flow Pipeline Ribbon (Strategy Doc p.7) */}
        <PipelineRibbon activeStage={state.workflow.activeStage} />

        {/* View Toggle & Sandbox Demo Simulator Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1e354c] bg-[#0b1623] px-3 py-2">
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#1e354c] bg-[#08111b] p-0.5">
              <button
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-teal-500/15 text-teal-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <LayoutList className="h-3.5 w-3.5" /> Step Cards
              </button>
              <button
                onClick={() => setViewMode('graph')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                  viewMode === 'graph'
                    ? 'bg-teal-500/15 text-teal-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <GitFork className="h-3.5 w-3.5" /> Dependency Graph
              </button>
            </div>

            <span className="hidden items-center gap-1 text-[11px] text-slate-400 sm:inline-flex">
              <CheckCircle2 className="h-3.5 w-3.5 text-teal-400" />
              {verifiedCount}/{state.workflow.steps.length} verified
            </span>
          </div>

          {/* Demo Moment Simulation Controls (clearly labeled sandbox!) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-amber-300/90">
              <Zap className="h-3 w-3" /> Demo:
            </span>
            <button
              onClick={() => {
                onSimulateFailure('step-3');
                setInspectorTab('edit');
              }}
              className="rounded-md border border-rose-500/35 bg-rose-500/10 px-2 py-1 text-[10px] font-medium text-rose-200 hover:bg-rose-500/20 cursor-pointer"
              title="Simulate a failed draft on Step 3 while leaving Steps 1 & 2 intact"
            >
              <span className="inline-flex items-center gap-1">
                <AlertOctagon className="h-3 w-3" /> Fail Step 3
              </span>
            </button>
            <button
              onClick={() => {
                onSimulateTimeout();
                setInspectorTab('evidence');
              }}
              className="rounded-md border border-fuchsia-500/35 bg-fuchsia-500/10 px-2 py-1 text-[10px] font-medium text-fuchsia-200 hover:bg-fuchsia-500/20 cursor-pointer"
              title="Simulate network timeout on Step 5 requiring destination reconciliation"
            >
              <span className="inline-flex items-center gap-1">
                <Clock3 className="h-3 w-3" /> Timeout Step 5
              </span>
            </button>
            <button
              onClick={onSimulateWebhook}
              className="rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-1 text-[10px] font-medium text-sky-200 hover:bg-sky-500/20 cursor-pointer"
              title="Simulate a GitHub push webhook triggering incremental analysis"
            >
              <span className="inline-flex items-center gap-1">
                <Webhook className="h-3 w-3" /> Push Webhook
              </span>
            </button>
          </div>
        </div>

        {/* Workflow Steps or Dependency Graph */}
        {viewMode === 'graph' ? (
          <DependencyGraph
            steps={state.workflow.steps}
            selectedStepId={selectedStep.id}
            onSelectStep={(id) => {
              onSelectStep(id);
              setInspectorTab('evidence');
            }}
          />
        ) : (
          <div className="space-y-2.5 pb-4">
            {state.workflow.steps.map((step) => (
              <StepCard
                key={step.id}
                step={step}
                selected={step.id === selectedStep.id}
                onSelect={() => onSelectStep(step.id)}
                onInspect={() => {
                  onSelectStep(step.id);
                  setInspectorTab('evidence');
                }}
                onEdit={() => {
                  onSelectStep(step.id);
                  setInspectorTab('edit');
                }}
                onRetry={() => onQuickRetryStep(step.id)}
                onReviewAction={() => {
                  onSelectStep(step.id);
                  setInspectorTab('evidence');
                }}
                onApprove={() => onApproveWrite(step.id)}
                onRestore={() => {
                  const prevRev = step.revisions
                    .filter((r) => r.revision !== step.currentRevision)
                    .sort((a, b) => b.revision - a.revision)[0];
                  if (prevRev) onRestoreRevision(step.id, prevRev.revision);
                }}
                onOpenReconcile={() => {
                  onSelectStep(step.id);
                  setInspectorTab('evidence');
                }}
              />
            ))}
          </div>
        )}
      </main>

      {/* Right Panel: Evidence, Preview, Approval, Edit/Retry, Permissions/Cost */}
      <RightInspector
        state={state}
        step={selectedStep}
        activeTab={inspectorTab}
        onTabChange={setInspectorTab}
        onApproveWrite={onApproveWrite}
        onRejectWrite={onRejectWrite}
        onSelectiveRetry={onSelectiveRetry}
        onRestoreRevision={onRestoreRevision}
        onReconcile={onReconcile}
      />
    </div>
  );
}
