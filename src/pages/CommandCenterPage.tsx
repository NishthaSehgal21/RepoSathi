import { useMemo, useState } from 'react';
import {
  DEMO_CONNECTIONS,
  DEMO_ISSUES,
  DEMO_PROJECTS,
  DEMO_WORKSPACES,
  INITIAL_DEMO_WORKFLOW,
} from '../data/demoWorkspaceData';
import {
  buildDemoWorkflowPlan,
  getDownstreamIds,
} from '../services/demoPlanGenerator';
import type {
  AIModeId,
  IntegrationAppId,
  RecipeId,
  TaskRecipeDefinition,
  WorkflowPlan,
  WorkflowStepStatus,
} from '../types/domain';
import { ProjectContextPanel } from '../components/command-center/ProjectContextPanel';
import { PromptWorkspacePanel } from '../components/command-center/PromptWorkspacePanel';
import { InspectorReviewPanel } from '../components/command-center/InspectorReviewPanel';

interface CommandCenterPageProps {
  activeWorkspaceId: string;
  onChangeWorkspace: (id: string) => void;
  onToast: (message: string) => void;
}

type MobilePane = 'context' | 'prompt' | 'inspector';

export function CommandCenterPage({
  activeWorkspaceId,
  onChangeWorkspace,
  onToast,
}: CommandCenterPageProps) {
  const workspaceProjects = useMemo(() => {
    const filtered = DEMO_PROJECTS.filter((p) => p.workspaceId === activeWorkspaceId);
    return filtered.length > 0 ? filtered : DEMO_PROJECTS;
  }, [activeWorkspaceId]);

  const [activeProjectId, setActiveProjectId] = useState<string>(DEMO_PROJECTS[0].id);
  const activeProject =
    workspaceProjects.find((p) => p.id === activeProjectId) ?? workspaceProjects[0];

  const projectIssues = useMemo(
    () => DEMO_ISSUES.filter((i) => i.projectId === activeProject.id),
    [activeProject.id]
  );

  const [activeIssueId, setActiveIssueId] = useState<string>(DEMO_ISSUES[0].id);
  const [prompt, setPrompt] = useState<string>(INITIAL_DEMO_WORKFLOW.prompt);
  const [selectedApps, setSelectedApps] = useState<
    Array<Exclude<IntegrationAppId, 'workspace'>>
  >(['github', 'issue_tracker']);
  const [aiMode, setAiMode] = useState<AIModeId>('manual_chatbot');
  const [activeRecipeId, setActiveRecipeId] = useState<RecipeId | undefined>('bug_investigation');
  const [isGenerating, setIsGenerating] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [workflow, setWorkflow] = useState<WorkflowPlan | null>(INITIAL_DEMO_WORKFLOW);
  const [selectedStepId, setSelectedStepId] = useState<string | null>('step-3');
  const [statusFilter, setStatusFilter] = useState<'all' | WorkflowStepStatus>('all');
  const [mobilePane, setMobilePane] = useState<MobilePane>('prompt');

  const handleChangeProject = (projectId: string) => {
    setActiveProjectId(projectId);
    const nextIssues = DEMO_ISSUES.filter((i) => i.projectId === projectId);
    setActiveIssueId(nextIssues[0]?.id ?? '');
    onToast('Switched active project (DEMO data).');
  };

  const handleToggleApp = (app: Exclude<IntegrationAppId, 'workspace'>) => {
    setSelectedApps((prev) =>
      prev.includes(app) ? prev.filter((a) => a !== app) : [...prev, app]
    );
  };

  const handleSelectRecipe = (recipe: TaskRecipeDefinition) => {
    setActiveRecipeId(recipe.id);
    setPrompt(recipe.defaultPrompt);
    setSelectedApps(recipe.defaultApps);
    setPlanError(null);
    onToast(`Loaded recipe: ${recipe.title}`);
  };

  const handleGeneratePlan = () => {
    if (!prompt.trim()) {
      setPlanError('Enter a prompt or pick a task recipe before generating a plan.');
      return;
    }
    setPlanError(null);
    setIsGenerating(true);

    // Local simulated planning delay — NO external services are called
    window.setTimeout(() => {
      const issue = projectIssues.find((i) => i.id === activeIssueId);
      const nextPlan = buildDemoWorkflowPlan({
        prompt,
        project: activeProject,
        issue,
        aiMode,
        recipeId: activeRecipeId,
        selectedApps,
      });
      setWorkflow(nextPlan);
      setSelectedStepId(nextPlan.steps[0]?.id ?? null);
      setStatusFilter('all');
      setIsGenerating(false);
      onToast('Generated DEMO plan locally — no external actions were executed.');
    }, 350);
  };

  const handleSaveEdit = (stepId: string, instruction: string, reason: string) => {
    if (!workflow) return;
    const downstreamIds = getDownstreamIds(workflow.steps, stepId);

    setWorkflow({
      ...workflow,
      updatedAt: new Date().toISOString(),
      steps: workflow.steps.map((s) => {
        if (s.id === stepId) {
          return {
            ...s,
            previousRevisions: [
              ...s.previousRevisions,
              {
                revision: s.revision,
                savedAt: new Date().toISOString(),
                instruction: s.instruction,
                resultSummary: s.resultSummary,
                resultDetail: s.resultDetail,
                status: s.status,
                note: reason || 'Edited in DEMO inspector',
              },
            ],
            revision: s.revision + 1,
            instruction: instruction.trim() || s.instruction,
            status: s.operationCategory === 'external_write' ? 'waiting_approval' : 'needs_review',
            errorMessage: undefined,
            resultSummary: `DEMO v${s.revision + 1}: Updated instruction saved locally — ready for review or retry.`,
          };
        }
        if (downstreamIds.includes(s.id) && s.status !== 'pending') {
          return {
            ...s,
            status: 'stale',
            staleReason: `Upstream Step ${workflow.steps.find((x) => x.id === stepId)?.order ?? ''} was edited. Review before continuing.`,
          };
        }
        return s;
      }),
    });
    onToast('Saved step edit locally (unrelated verified steps preserved).');
  };

  const handleRetryStep = (stepId: string) => {
    if (!workflow) return;
    const target = workflow.steps.find((s) => s.id === stepId);
    if (!target) return;

    // Safeguard: never blindly repeat a completed external write
    if (
      target.operationCategory === 'external_write' &&
      target.status === 'verified' &&
      target.hasCompletedExternalWrite
    ) {
      onToast('Blocked blind repeat: this external write is already verified.');
      return;
    }

    const downstreamIds = getDownstreamIds(workflow.steps, stepId);

    // Show brief running state then transition only this step to needs_review (DEMO)
    setWorkflow({
      ...workflow,
      steps: workflow.steps.map((s) =>
        s.id === stepId ? { ...s, status: 'running', errorMessage: undefined } : s
      ),
    });

    window.setTimeout(() => {
      setWorkflow((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          steps: prev.steps.map((s) => {
            if (s.id === stepId) {
              return {
                ...s,
                previousRevisions: [
                  ...s.previousRevisions,
                  {
                    revision: s.revision,
                    savedAt: new Date().toISOString(),
                    instruction: s.instruction,
                    resultSummary: s.resultSummary,
                    resultDetail: s.resultDetail,
                    status: target.status,
                    note: 'Saved before selective retry',
                  },
                ],
                revision: s.revision + 1,
                attempt: s.attempt + 1,
                status: s.operationCategory === 'external_write' ? 'waiting_approval' : 'needs_review',
                errorMessage: undefined,
                staleReason: undefined,
                resultSummary: `DEMO retry v${s.revision + 1}: Step recovered locally. Upstream completed steps were preserved.`,
              };
            }
            if (downstreamIds.includes(s.id) && s.status !== 'pending' && s.status !== 'waiting_approval') {
              return {
                ...s,
                status: 'stale',
                staleReason: `Upstream Step ${target.order} was retried. Verify this dependent step.`,
              };
            }
            return s;
          }),
        };
      });
      onToast(`Simulated selective retry on Step ${target.order} (DEMO).`);
    }, 400);
  };

  const handleApproveStep = (stepId: string) => {
    if (!workflow) return;
    setWorkflow({
      ...workflow,
      updatedAt: new Date().toISOString(),
      steps: workflow.steps.map((s) =>
        s.id === stepId
          ? {
              ...s,
              status: 'verified',
              approvalState: 'approved',
              attempt: s.attempt + 1,
              hasCompletedExternalWrite: s.operationCategory === 'external_write',
              resultSummary:
                s.operationCategory === 'external_write'
                  ? 'DEMO approved locally (external write locked; no real API call made).'
                  : 'DEMO approved and verified locally.',
            }
          : s
      ),
    });
    onToast('Approved locally in DEMO mode — no external app was contacted.');
  };

  const handleRestorePrevious = (stepId: string) => {
    if (!workflow) return;
    const target = workflow.steps.find((s) => s.id === stepId);
    if (!target || target.previousRevisions.length === 0) return;

    const prevRev = target.previousRevisions[target.previousRevisions.length - 1];
    setWorkflow({
      ...workflow,
      updatedAt: new Date().toISOString(),
      steps: workflow.steps.map((s) =>
        s.id === stepId
          ? {
              ...s,
              revision: prevRev.revision,
              instruction: prevRev.instruction,
              resultSummary: prevRev.resultSummary,
              resultDetail: prevRev.resultDetail,
              status: prevRev.status,
              errorMessage: undefined,
              staleReason: undefined,
              previousRevisions: s.previousRevisions.slice(0, -1),
            }
          : s
      ),
    });
    onToast(`Restored Step ${target.order} to revision v${prevRev.revision} (DEMO).`);
  };

  const selectedStep =
    workflow?.steps.find((s) => s.id === selectedStepId) ?? null;

  const downstreamIds =
    workflow && selectedStep ? getDownstreamIds(workflow.steps, selectedStep.id) : [];
  const preservedCount = workflow
    ? Math.max(0, workflow.steps.length - 1 - downstreamIds.length)
    : 0;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* Responsive Mobile/Tablet Pane Switcher */}
      <div
        className="flex shrink-0 border-b px-3 py-2 xl:hidden"
        style={{
          backgroundColor: 'var(--rs-bg-panel)',
          borderColor: 'var(--rs-border-subtle)',
        }}
      >
        <div
          role="tablist"
          aria-label="Command Center panels"
          className="grid w-full grid-cols-3 gap-1 rounded-lg border p-0.5"
          style={{
            backgroundColor: 'var(--rs-bg-input)',
            borderColor: 'var(--rs-border-default)',
          }}
        >
          {(
            [
              { id: 'context', label: 'Context' },
              { id: 'prompt', label: 'Prompt & Plan' },
              { id: 'inspector', label: 'Inspector' },
            ] as const
          ).map((tab) => {
            const active = mobilePane === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setMobilePane(tab.id)}
                className="rs-focus-ring h-8 rounded-md border px-2 text-xs font-medium transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--rs-accent-soft)' : 'transparent',
                  borderColor: active ? 'var(--rs-accent-border)' : 'transparent',
                  color: active ? 'var(--rs-text-primary)' : 'var(--rs-text-secondary)',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Three-Panel Desktop Layout */}
      <div className="grid min-h-0 flex-1 grid-cols-1 xl:grid-cols-[276px_minmax(0,1fr)_364px]">
        {/* LEFT PANEL — Project Context */}
        <div
          className={`min-h-0 border-r ${
            mobilePane === 'context' ? 'block' : 'hidden'
          } xl:block`}
          style={{ borderColor: 'var(--rs-border-subtle)' }}
        >
          <ProjectContextPanel
            workspaces={DEMO_WORKSPACES}
            activeWorkspaceId={activeWorkspaceId}
            onChangeWorkspace={(id) => {
              onChangeWorkspace(id);
              const nextProj = DEMO_PROJECTS.find((p) => p.workspaceId === id) ?? DEMO_PROJECTS[0];
              handleChangeProject(nextProj.id);
            }}
            projects={workspaceProjects}
            activeProject={activeProject}
            onChangeProject={handleChangeProject}
            connections={DEMO_CONNECTIONS}
          />
        </div>

        {/* CENTER PANEL — Universal Prompt Workspace */}
        <div
          className={`min-h-0 ${
            mobilePane === 'prompt' ? 'block' : 'hidden'
          } xl:block`}
        >
          <PromptWorkspacePanel
            prompt={prompt}
            onChangePrompt={setPrompt}
            onClearPrompt={() => {
              setPrompt('');
              setActiveRecipeId(undefined);
              setPlanError(null);
            }}
            projects={workspaceProjects}
            activeProjectId={activeProject.id}
            onChangeProject={handleChangeProject}
            issues={projectIssues}
            activeIssueId={activeIssueId}
            onChangeIssue={setActiveIssueId}
            selectedApps={selectedApps}
            onToggleApp={handleToggleApp}
            aiMode={aiMode}
            onChangeAIMode={setAiMode}
            onSelectRecipe={handleSelectRecipe}
            activeRecipeId={activeRecipeId}
            onGeneratePlan={handleGeneratePlan}
            isGenerating={isGenerating}
            planError={planError}
            workflow={workflow}
            selectedStepId={selectedStepId}
            onSelectStep={(id) => {
              setSelectedStepId(id);
              setMobilePane('inspector');
            }}
            onRetryStep={handleRetryStep}
            statusFilter={statusFilter}
            onChangeStatusFilter={setStatusFilter}
          />
        </div>

        {/* RIGHT PANEL — Inspector & Review */}
        <div
          className={`min-h-0 border-l ${
            mobilePane === 'inspector' ? 'block' : 'hidden'
          } xl:block`}
          style={{ borderColor: 'var(--rs-border-subtle)' }}
        >
          <InspectorReviewPanel
            step={selectedStep}
            downstreamCount={downstreamIds.length}
            preservedCount={preservedCount}
            onSaveEdit={handleSaveEdit}
            onRetryStep={handleRetryStep}
            onApproveStep={handleApproveStep}
            onRestorePrevious={handleRestorePrevious}
          />
        </div>
      </div>
    </div>
  );
}
