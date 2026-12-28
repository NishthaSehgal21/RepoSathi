import {
  Bot,
  FolderGit2,
  GitBranch,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  BookOpen,
  Workflow,
  Rocket,
  MessageSquare,
} from 'lucide-react';
import { TASK_RECIPES } from '../../data/seedData';
import type {
  AssistantModule,
  TaskRecipe,
  WorkspaceState,
} from '../../types/workspace';

interface LeftContextPanelProps {
  state: WorkspaceState;
  onSelectModule: (module: AssistantModule) => void;
  onApplyRecipe: (recipe: TaskRecipe) => void;
  onNavigateConnections: () => void;
}

const APP_ICONS = {
  github: GitBranch,
  linear: Layers,
  docs: BookOpen,
  ci: Workflow,
  slack: MessageSquare,
  deploy: Rocket,
};

export function LeftContextPanel({
  state,
  onSelectModule,
  onApplyRecipe,
  onNavigateConnections,
}: LeftContextPanelProps) {
  const mvpApps = state.connections.filter((c) => c.mvpStatus === 'mvp_active_mock');
  const plannedApps = state.connections.filter((c) => c.mvpStatus === 'planned_future');

  return (
    <aside className="flex w-full shrink-0 flex-col gap-4 overflow-y-auto border-b border-[#1e354c] bg-[#0b1623] p-3.5 lg:w-[270px] lg:border-r lg:border-b-0">
      {/* Two connected modules inside one platform (Discussion Doc p.1) */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Platform Modules
          </h2>
          <span className="text-[10px] text-teal-400">1 platform · 2</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#1e354c] bg-[#08111b] p-1">
          <button
            onClick={() => onSelectModule('automation')}
            className={`flex flex-col items-start gap-1 rounded-md px-2 py-2 text-left transition cursor-pointer ${
              state.activeModule === 'automation'
                ? 'bg-teal-500/15 text-teal-200 border border-teal-400/35'
                : 'text-slate-400 border border-transparent hover:text-slate-200 hover:bg-[#0f1f30]'
            }`}
          >
            <Bot className="h-3.5 w-3.5 text-teal-400" />
            <span className="text-[11px] font-medium leading-tight">AI Automation</span>
          </button>
          <button
            onClick={() => onSelectModule('project')}
            className={`flex flex-col items-start gap-1 rounded-md px-2 py-2 text-left transition cursor-pointer ${
              state.activeModule === 'project'
                ? 'bg-teal-500/15 text-teal-200 border border-teal-400/35'
                : 'text-slate-400 border border-transparent hover:text-slate-200 hover:bg-[#0f1f30]'
            }`}
          >
            <FolderGit2 className="h-3.5 w-3.5 text-teal-400" />
            <span className="text-[11px] font-medium leading-tight">AI Project</span>
          </button>
        </div>
        <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
          {state.activeModule === 'automation'
            ? 'Cross-app orchestration: read issues/code and run approved prompt-driven steps.'
            : 'Repository intelligence: structure, relationships, missing tests/docs & push diffs.'}
        </p>
      </div>

      {/* Connected MVP Applications */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Connected Apps (MVP)
          </h2>
          <button
            onClick={onNavigateConnections}
            className="text-[11px] text-teal-400 hover:text-teal-300 cursor-pointer"
          >
            Manage
          </button>
        </div>
        <div className="space-y-2">
          {mvpApps.map((app) => {
            const Icon = APP_ICONS[app.id];
            return (
              <div
                key={app.id}
                className="rounded-lg border border-[#1e354c] bg-[#0f1f30] p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-teal-500/10 text-teal-300 border border-teal-400/25">
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-100">{app.name}</div>
                      <div className="truncate font-mono-tech text-[10px] text-slate-400">
                        {app.projectScope}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      app.connected ? 'bg-teal-400' : 'bg-slate-600'
                    }`}
                    title={app.connected ? 'Connected (mock sandbox)' : 'Disconnected'}
                  />
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-400">
                  {app.permissionMode === 'read_only' ? (
                    <>
                      <Lock className="h-3 w-3 text-teal-400" />
                      <span>Read-only default</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-3 w-3 text-amber-400" />
                      <span>Read + approved write</span>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Planned Future Integrations (honestly separated per Strategy Doc p.11) */}
      <div>
        <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Future / Not in MVP
        </h2>
        <div className="flex flex-wrap gap-1.5">
          {plannedApps.map((app) => (
            <span
              key={app.id}
              title={app.note}
              className="rounded-md border border-dashed border-[#1e354c] bg-[#0a1521] px-2 py-1 text-[10px] text-slate-500"
            >
              {app.name}
            </span>
          ))}
        </div>
      </div>

      {/* Reusable Task Recipes (Strategy Doc p.6 & p.8 static recipes) */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Task Recipes
          </h2>
          <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
            <Sparkles className="h-2.5 w-2.5 text-teal-400" /> No-AI safe
          </span>
        </div>
        <div className="space-y-1.5">
          {TASK_RECIPES.map((recipe) => {
            const isActive = state.workflow.recipeId === recipe.id;
            return (
              <button
                key={recipe.id}
                onClick={() => onApplyRecipe(recipe)}
                className={`w-full rounded-lg border px-2.5 py-2 text-left transition cursor-pointer ${
                  isActive
                    ? 'border-teal-400/40 bg-teal-500/10 text-teal-100'
                    : 'border-[#1e354c] bg-[#0d1a28] text-slate-300 hover:border-slate-600 hover:bg-[#122234]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium">{recipe.name}</span>
                  {recipe.status === 'mvp_demo' && (
                    <span className="rounded bg-teal-500/20 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-teal-300">
                      PoC
                    </span>
                  )}
                </div>
                <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-400">
                  {recipe.description}
                </p>
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
