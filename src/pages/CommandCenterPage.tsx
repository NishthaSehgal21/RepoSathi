import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  ChevronRight,
  FolderGit2,
  GitBranch,
  PanelLeft,
  PanelRight,
  ShieldCheck,
} from 'lucide-react';
import {
  AI_MODES,
  DEMO_CONNECTIONS,
  DEMO_ISSUES,
  DEMO_PROJECTS,
  DEMO_WORKSPACES,
  INITIAL_DEMO_WORKFLOW,
} from '../data/demoWorkspaceData';
import type { CommandStageId } from '../components/command-center/StagePipelineBar';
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
import {
  InspectorReviewPanel,
  PLAN_REVIEW_CHECKLIST_ITEMS,
  type PlanApprovalState,
} from '../components/command-center/InspectorReviewPanel';

interface CommandCenterPageProps {
  activeWorkspaceId: string;
  onChangeWorkspace: (id: string) => void;
  onToast: (message: string) => void;
}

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

  const [activeBranch, setActiveBranch] = useState<string>(activeProject.defaultBranch);
  const [selectedFilePaths, setSelectedFilePaths] = useState<string[]>([
    'src/auth/cookieConfig.ts',
  ]);

  // Independent collapsible sidebars (desktop) + overlay drawers (tablet/mobile)
  const [activeStage, setActiveStage] = useState<CommandStageId>('execution');
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [leftPanelPx, setLeftPanelPx] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem('reposathi_cc_left_w'));
      if (Number.isFinite(saved) && saved >= 230 && saved <= 440) return saved;
    } catch {
      // Ignore storage errors
    }
    return 292;
  });
  const [rightPanelPx, setRightPanelPx] = useState<number>(() => {
    try {
      const saved = Number(window.localStorage.getItem('reposathi_cc_right_w'));
      if (Number.isFinite(saved) && saved >= 300 && saved <= 560) return saved;
    } catch {
      // Ignore storage errors
    }
    return 372;
  });
  const [resizingSide, setResizingSide] = useState<'left' | 'right' | null>(null);
  const [leftDrawerOpen, setLeftDrawerOpen] = useState(false);
  const [rightDrawerOpen, setRightDrawerOpen] = useState(false);

  const projectIssues = useMemo(
    () => DEMO_ISSUES.filter((i) => i.projectId === activeProject.id),
    [activeProject.id]
  );

  const location = useLocation();
  const [activeIssueId, setActiveIssueId] = useState<string>(DEMO_ISSUES[0].id);
  const [prompt, setPrompt] = useState<string>(INITIAL_DEMO_WORKFLOW.prompt);

  useEffect(() => {
    const state = location.state as { prefillPrompt?: string } | null;
    if (state?.prefillPrompt) {
      setPrompt(state.prefillPrompt);
    }
  }, [location.state]);

  // Keep branch synced when switching projects
  useEffect(() => {
    setActiveBranch(activeProject.defaultBranch);
  }, [activeProject.id, activeProject.defaultBranch]);

  // Close mobile/tablet drawers on Escape
  useEffect(() => {
    if (!leftDrawerOpen && !rightDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLeftDrawerOpen(false);
        setRightDrawerOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [leftDrawerOpen, rightDrawerOpen]);

  const [selectedApps, setSelectedApps] = useState<
    Array<Exclude<IntegrationAppId, 'workspace'>>
  >(['github', 'issue_tracker']);
  const [aiMode, setAiMode] = useState<AIModeId>('manual_chatbot');
  const [activeRecipeId, setActiveRecipeId] = useState<RecipeId | undefined>('bug_investigation');
  const [isGenerating, setIsGenerating] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);
  const [workflow, setWorkflow] = useState<WorkflowPlan | null>(INITIAL_DEMO_WORKFLOW);
  const [planApproval, setPlanApproval] = useState<PlanApprovalState>({
    status: 'pending_review',
  });
  const [reviewChecklist, setReviewChecklist] = useState<boolean[]>(() =>
    PLAN_REVIEW_CHECKLIST_ITEMS.map(() => false)
  );
  const [selectedStepId, setSelectedStepId] = useState<string | null>('step-3');
  const [statusFilter, setStatusFilter] = useState<'all' | WorkflowStepStatus>('all');
  const [lastGeneratedAt, setLastGeneratedAt] = useState<string | null>(null);

  const planSectionRef = useRef<HTMLElement | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const generateTimerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const validProject = workspaceProjects.find((p) => p.id === activeProjectId);
    if (!validProject) {
      const nextProject = workspaceProjects[0];
      setActiveProjectId(nextProject.id);
      const nextIssues = DEMO_ISSUES.filter((i) => i.projectId === nextProject.id);
      setActiveIssueId(nextIssues[0]?.id ?? '');
    }
  }, [activeWorkspaceId, workspaceProjects, activeProjectId]);

  useEffect(() => {
    return () => {
      if (generateTimerRef.current !== null) window.clearTimeout(generateTimerRef.current);
      if (retryTimerRef.current !== null) window.clearTimeout(retryTimerRef.current);
    };
  }, []);

  const handlePromptChange = (value: string) => {
    setPrompt(value);
    if (planError && value.trim()) setPlanError(null);
  };

  const handleChangeProject = (projectId: string) => {
    setActiveProjectId(projectId);
    const nextIssues = DEMO_ISSUES.filter((i) => i.projectId === projectId);
    setActiveIssueId(nextIssues[0]?.id ?? '');
    onToast('Switched active project (DEMO data).');
  };

  const handleToggleFile = (path: string) => {
    setSelectedFilePaths((prev) =>
      prev.includes(path) ? prev.filter((p) => p !== path) : [...prev, path]
    );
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
    const trimmed = prompt.trim();
    if (!trimmed) {
      setPlanError('Enter a prompt or pick a task recipe before generating a plan.');
      return;
    }

    setPlanError(null);
    setIsGenerating(true);
    setActiveStage('plan_generation');

    if (generateTimerRef.current !== null) {
      window.clearTimeout(generateTimerRef.current);
    }

    const snapshot = {
      prompt: trimmed,
      project: activeProject,
      issue: projectIssues.find((i) => i.id === activeIssueId),
      aiMode,
      recipeId: activeRecipeId,
      selectedApps: [...selectedApps],
    };

    generateTimerRef.current = window.setTimeout(() => {
      generateTimerRef.current = null;
      try {
        const nextPlan = buildDemoWorkflowPlan(snapshot);
        setWorkflow(nextPlan);
        setSelectedStepId(nextPlan.steps[0]?.id ?? null);
        setActiveStage('plan_generation');
        setPlanApproval({ status: 'pending_review' });
        setReviewChecklist(PLAN_REVIEW_CHECKLIST_ITEMS.map(() => false));
        setStatusFilter('all');
        setLastGeneratedAt(
          new Date(nextPlan.createdAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
        onToast(`Generated DEMO plan (${nextPlan.steps.length} steps) — no external actions executed.`);
        window.requestAnimationFrame(() => {
          planSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Unable to generate DEMO workflow plan.';
        setPlanError(message);
        onToast('Failed to generate DEMO plan.');
      } finally {
        setIsGenerating(false);
      }
    }, 320);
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
    setPlanApproval({ status: 'pending_review' });
    setReviewChecklist(PLAN_REVIEW_CHECKLIST_ITEMS.map(() => false));
  };

  const handleRetryStep = (stepId: string) => {
    if (!workflow) return;
    const target = workflow.steps.find((s) => s.id === stepId);
    if (!target) return;

    if (
      target.operationCategory === 'external_write' &&
      target.status === 'verified' &&
      target.hasCompletedExternalWrite
    ) {
      onToast('Blocked blind repeat: this external write is already verified.');
      return;
    }

    const downstreamIds = getDownstreamIds(workflow.steps, stepId);
    const originalStatus = target.status;

    setWorkflow({
      ...workflow,
      steps: workflow.steps.map((s) =>
        s.id === stepId ? { ...s, status: 'running', errorMessage: undefined } : s
      ),
    });

    if (retryTimerRef.current !== null) {
      window.clearTimeout(retryTimerRef.current);
    }

    retryTimerRef.current = window.setTimeout(() => {
      retryTimerRef.current = null;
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
                    status: originalStatus,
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
      setPlanApproval({ status: 'pending_review' });
      setReviewChecklist(PLAN_REVIEW_CHECKLIST_ITEMS.map(() => false));
    }, 350);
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
    setPlanApproval({ status: 'pending_review' });
    setReviewChecklist(PLAN_REVIEW_CHECKLIST_ITEMS.map(() => false));
  };

  const handleToggleChecklistItem = (index: number) => {
    setReviewChecklist((prev) => prev.map((v, i) => (i === index ? !v : v)));
  };

  const handleApprovePlan = () => {
    if (!reviewChecklist.every(Boolean)) {
      onToast('Complete all review checklist items before approving.');
      return;
    }
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setPlanApproval({ status: 'approved_local', decidedAt: now });
    onToast('Plan marked Approved Locally (DEMO) — no steps executed, nothing sent to backend.');
  };

  const handleRequestPlanChanges = (note: string) => {
    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setPlanApproval({
      status: 'changes_requested',
      note: note.trim() || undefined,
      decidedAt: now,
    });
    setReviewChecklist(PLAN_REVIEW_CHECKLIST_ITEMS.map(() => false));
    onToast('Changes requested locally (DEMO). Verified steps remain preserved.');
  };

  const selectedStep = workflow?.steps.find((s) => s.id === selectedStepId) ?? null;
  const downstreamIds = workflow && selectedStep ? getDownstreamIds(workflow.steps, selectedStep.id) : [];
  const preservedCount = workflow ? Math.max(0, workflow.steps.length - 1 - downstreamIds.length) : 0;

  const aiModeLabel =
    AI_MODES.find((m) => m.id === aiMode)?.label ?? aiMode;
  const handleSelectStage = (stage: CommandStageId) => {
    setActiveStage(stage);
    if (window.innerWidth < 1280) {
      setRightDrawerOpen(true);
    }
  };

  useEffect(() => {
    try {
      window.localStorage.setItem('reposathi_cc_left_w', String(Math.round(leftPanelPx)));
    } catch {
      // Ignore storage errors
    }
  }, [leftPanelPx]);

  useEffect(() => {
    try {
      window.localStorage.setItem('reposathi_cc_right_w', String(Math.round(rightPanelPx)));
    } catch {
      // Ignore storage errors
    }
  }, [rightPanelPx]);

  useEffect(() => {
    if (!resizingSide) return;
    const prevCursor = document.body.style.cursor;
    const prevSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMove = (e: PointerEvent) => {
      const rect = gridRef.current?.getBoundingClientRect();
      if (!rect) return;
      if (resizingSide === 'left') {
        const clamped = Math.max(230, Math.min(440, e.clientX - rect.left));
        setLeftPanelPx((prev) => (Math.abs(prev - clamped) >= 1 ? clamped : prev));
      } else {
        const clamped = Math.max(300, Math.min(560, rect.right - e.clientX));
        setRightPanelPx((prev) => (Math.abs(prev - clamped) >= 1 ? clamped : prev));
      }
    };
    const onUp = () => setResizingSide(null);

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('blur', onUp);
    return () => {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevSelect;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('blur', onUp);
    };
  }, [resizingSide]);

  const leftWidth = leftCollapsed ? '44px' : `${Math.round(leftPanelPx)}px`;
  const rightWidth = rightCollapsed ? '44px' : `${Math.round(rightPanelPx)}px`;

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {/* Refined Top Command Bar */}
      <div
        className="flex h-11 shrink-0 items-center justify-between gap-3 border-b px-3 sm:px-4"
        style={{
          backgroundColor: 'var(--rs-bg-panel)',
          borderColor: 'var(--rs-border-default)',
        }}
      >
        {/* Left: Breadcrumbs + Mobile Repository Drawer Trigger */}
        <div className="flex min-w-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setLeftDrawerOpen(true)}
            aria-label="Open Repository Explorer"
            className="rs-focus-ring rs-btn-secondary inline-flex h-7 items-center gap-1.5 rounded-lg border px-2 text-[11px] font-medium xl:hidden cursor-pointer"
          >
            <FolderGit2 className="h-3.5 w-3.5" style={{ color: 'var(--rs-accent)' }} />
            <span className="hidden sm:inline">Repo</span>
          </button>

          <button
            type="button"
            onClick={() => setLeftCollapsed((v) => !v)}
            aria-label={leftCollapsed ? 'Expand Repository Explorer' : 'Collapse Repository Explorer'}
            title={leftCollapsed ? 'Expand Repository Explorer' : 'Collapse Repository Explorer'}
            className="rs-focus-ring rs-icon-btn hidden h-7 w-7 items-center justify-center rounded-lg border xl:flex cursor-pointer"
          >
            <PanelLeft className="h-3.5 w-3.5" style={{ color: leftCollapsed ? 'var(--rs-text-muted)' : 'var(--rs-accent)' }} />
          </button>

          <nav aria-label="Command Center breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[11px]">
            <span className="hidden sm:inline" style={{ color: 'var(--rs-text-muted)' }}>RepoSathi</span>
            <ChevronRight className="hidden h-3 w-3 sm:inline" style={{ color: 'var(--rs-text-muted)' }} />
            <span className="font-medium" style={{ color: 'var(--rs-text-secondary)' }}>Command Center</span>
            <ChevronRight className="h-3 w-3" style={{ color: 'var(--rs-text-muted)' }} />
            <span className="truncate font-semibold" style={{ color: 'var(--rs-text-primary)' }}>
              {activeProject.name}
            </span>
          </nav>

          <span
            className="hidden items-center gap-1 rounded-full border px-2 py-0.5 font-mono-code text-[10px] md:inline-flex"
            style={{
              backgroundColor: 'var(--rs-bg-raised)',
              borderColor: 'var(--rs-border-subtle)',
              color: 'var(--rs-accent)',
            }}
          >
            <GitBranch className="h-2.5 w-2.5" />
            {activeBranch}
          </span>
        </div>

        {/* Right: Status Indicator + Mobile Inspector Drawer / Desktop Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          <span
            className="hidden items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-medium sm:inline-flex"
            style={{
              backgroundColor: 'var(--rs-gold-soft)',
              borderColor: 'var(--rs-gold-border)',
              color: 'var(--rs-gold)',
            }}
          >
            <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--rs-gold)' }} />
            Approval-Gated · DEMO
          </span>

          <button
            type="button"
            onClick={() => setRightDrawerOpen(true)}
            aria-label="Open Impact Inspector"
            className="rs-focus-ring rs-btn-secondary inline-flex h-7 items-center gap-1.5 rounded-lg border px-2 text-[11px] font-medium xl:hidden cursor-pointer"
          >
            <ShieldCheck className="h-3.5 w-3.5" style={{ color: 'var(--rs-accent)' }} />
            <span className="hidden sm:inline">Inspector</span>
          </button>

          <button
            type="button"
            onClick={() => setRightCollapsed((v) => !v)}
            aria-label={rightCollapsed ? 'Expand Impact Inspector' : 'Collapse Impact Inspector'}
            title={rightCollapsed ? 'Expand Impact Inspector' : 'Collapse Impact Inspector'}
            className="rs-focus-ring rs-icon-btn hidden h-7 w-7 items-center justify-center rounded-lg border xl:flex cursor-pointer"
          >
            <PanelRight className="h-3.5 w-3.5" style={{ color: rightCollapsed ? 'var(--rs-text-muted)' : 'var(--rs-accent)' }} />
          </button>
        </div>
      </div>

      {/* Desktop Three-Panel Collapsible & Independently Resizable Grid */}
      <div
        ref={gridRef}
        className={`grid min-h-0 flex-1 grid-cols-1 ${
          resizingSide ? '' : 'transition-[grid-template-columns] duration-300 ease-out'
        } xl:grid-cols-[var(--cc-left)_auto_minmax(0,1fr)_auto_var(--cc-right)]`}
        style={
          {
            '--cc-left': leftWidth,
            '--cc-right': rightWidth,
          } as React.CSSProperties
        }
      >
        {/* LEFT SIDEBAR — Repository Explorer (Desktop) */}
        <div
          className="hidden h-full min-h-0 overflow-hidden border-r xl:block"
          style={{ borderColor: 'var(--rs-border-default)' }}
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
            activeBranch={activeBranch}
            onChangeBranch={setActiveBranch}
            selectedFilePaths={selectedFilePaths}
            onToggleFile={handleToggleFile}
            onClearFiles={() => setSelectedFilePaths([])}
            connections={DEMO_CONNECTIONS}
            collapsed={leftCollapsed}
            onToggleCollapse={() => setLeftCollapsed((v) => !v)}
          />
        </div>

        {/* Left Panel Drag-to-Resize Handle */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize Repository Explorer panel"
          aria-valuenow={leftCollapsed ? 44 : Math.round(leftPanelPx)}
          aria-valuemin={230}
          aria-valuemax={440}
          tabIndex={leftCollapsed ? -1 : 0}
          title="Drag to resize · Double-click to reset"
          onPointerDown={() => {
            if (!leftCollapsed) setResizingSide('left');
          }}
          onDoubleClick={() => {
            setLeftCollapsed(false);
            setLeftPanelPx(292);
          }}
          onKeyDown={(e) => {
            if (leftCollapsed) return;
            if (e.key === 'ArrowRight') setLeftPanelPx((w) => Math.min(440, w + 16));
            if (e.key === 'ArrowLeft') setLeftPanelPx((w) => Math.max(230, w - 16));
          }}
          className="rs-focus-ring group relative hidden h-full w-1.5 cursor-col-resize items-center justify-center xl:flex"
          style={{
            pointerEvents: leftCollapsed ? 'none' : 'auto',
          }}
        >
          <span
            className="h-full w-[2px] transition-colors duration-150 group-hover:bg-[var(--rs-gold)]"
            style={{
              backgroundColor: resizingSide === 'left' ? 'var(--rs-gold)' : 'transparent',
            }}
          />
        </div>

        {/* CENTER — Main Command Workspace */}
        <div className="h-full min-h-0 overflow-hidden">
          <PromptWorkspacePanel
            activeStage={activeStage}
            onSelectStage={handleSelectStage}
            prompt={prompt}
            onChangePrompt={handlePromptChange}
            onClearPrompt={() => {
              setPrompt('');
              setActiveRecipeId(undefined);
              setPlanError(null);
            }}
            projects={workspaceProjects}
            activeProjectId={activeProject.id}
            activeBranch={activeBranch}
            selectedFilePaths={selectedFilePaths}
            onRemoveFile={handleToggleFile}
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
              setActiveStage('execution');
              if (window.innerWidth < 1280) {
                setRightDrawerOpen(true);
              }
            }}
            onRetryStep={handleRetryStep}
            statusFilter={statusFilter}
            onChangeStatusFilter={setStatusFilter}
            planSectionRef={planSectionRef}
            lastGeneratedAt={lastGeneratedAt}
          />
        </div>

        {/* Right Panel Drag-to-Resize Handle */}
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize Stage Inspector panel"
          aria-valuenow={rightCollapsed ? 44 : Math.round(rightPanelPx)}
          aria-valuemin={300}
          aria-valuemax={560}
          tabIndex={rightCollapsed ? -1 : 0}
          title="Drag to resize · Double-click to reset"
          onPointerDown={() => {
            if (!rightCollapsed) setResizingSide('right');
          }}
          onDoubleClick={() => {
            setRightCollapsed(false);
            setRightPanelPx(372);
          }}
          onKeyDown={(e) => {
            if (rightCollapsed) return;
            if (e.key === 'ArrowLeft') setRightPanelPx((w) => Math.min(560, w + 16));
            if (e.key === 'ArrowRight') setRightPanelPx((w) => Math.max(300, w - 16));
          }}
          className="rs-focus-ring group relative hidden h-full w-1.5 cursor-col-resize items-center justify-center xl:flex"
          style={{
            pointerEvents: rightCollapsed ? 'none' : 'auto',
          }}
        >
          <span
            className="h-full w-[2px] transition-colors duration-150 group-hover:bg-[var(--rs-gold)]"
            style={{
              backgroundColor: resizingSide === 'right' ? 'var(--rs-gold)' : 'transparent',
            }}
          />
        </div>

        {/* RIGHT SIDEBAR — Impact & Intelligence Inspector (Desktop) */}
        <div
          className="hidden h-full min-h-0 overflow-hidden border-l xl:block"
          style={{ borderColor: 'var(--rs-border-default)' }}
        >
          <InspectorReviewPanel
            activeStage={activeStage}
            onSelectStage={setActiveStage}
            activeProject={activeProject}
            activeBranch={activeBranch}
            aiModeLabel={aiModeLabel}
            selectedApps={selectedApps}
            workflow={workflow}
            planApproval={planApproval}
            reviewChecklist={reviewChecklist}
            onToggleChecklistItem={handleToggleChecklistItem}
            onApprovePlan={handleApprovePlan}
            onRequestPlanChanges={handleRequestPlanChanges}
            step={selectedStep}
            onSelectStep={setSelectedStepId}
            downstreamCount={downstreamIds.length}
            preservedCount={preservedCount}
            selectedFilePaths={selectedFilePaths}
            onRemoveFile={handleToggleFile}
            isGenerating={isGenerating}
            onSaveEdit={handleSaveEdit}
            onRetryStep={handleRetryStep}
            onApproveStep={handleApproveStep}
            onRestorePrevious={handleRestorePrevious}
            collapsed={rightCollapsed}
            onToggleCollapse={() => setRightCollapsed((v) => !v)}
          />
        </div>
      </div>

      {/* Responsive Tablet/Mobile Drawers */}
      {leftDrawerOpen && (
        <div className="fixed inset-0 z-50 flex xl:hidden">
          <div
            className="fixed inset-0 backdrop-blur-[2px]"
            style={{ backgroundColor: 'var(--rs-backdrop)' }}
            onClick={() => setLeftDrawerOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Repository Explorer"
            className="rs-drawer-left relative z-10 h-full w-full max-w-[320px] border-r"
            style={{ borderColor: 'var(--rs-border-default)', boxShadow: 'var(--rs-shadow-popover)' }}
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
              activeBranch={activeBranch}
              onChangeBranch={setActiveBranch}
              selectedFilePaths={selectedFilePaths}
              onToggleFile={handleToggleFile}
              onClearFiles={() => setSelectedFilePaths([])}
              connections={DEMO_CONNECTIONS}
              isDrawer
              onCloseDrawer={() => setLeftDrawerOpen(false)}
            />
          </div>
        </div>
      )}

      {rightDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end xl:hidden">
          <div
            className="fixed inset-0 backdrop-blur-[2px]"
            style={{ backgroundColor: 'var(--rs-backdrop)' }}
            onClick={() => setRightDrawerOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Impact Inspector"
            className="rs-drawer-right relative z-10 h-full w-full max-w-[380px] border-l"
            style={{ borderColor: 'var(--rs-border-default)', boxShadow: 'var(--rs-shadow-popover)' }}
          >
            <InspectorReviewPanel
              activeStage={activeStage}
              onSelectStage={setActiveStage}
              activeProject={activeProject}
              activeBranch={activeBranch}
              aiModeLabel={aiModeLabel}
              selectedApps={selectedApps}
              workflow={workflow}
              planApproval={planApproval}
              reviewChecklist={reviewChecklist}
              onToggleChecklistItem={handleToggleChecklistItem}
              onApprovePlan={handleApprovePlan}
              onRequestPlanChanges={handleRequestPlanChanges}
              step={selectedStep}
              onSelectStep={setSelectedStepId}
              downstreamCount={downstreamIds.length}
              preservedCount={preservedCount}
              selectedFilePaths={selectedFilePaths}
              onRemoveFile={handleToggleFile}
              isGenerating={isGenerating}
              onSaveEdit={handleSaveEdit}
              onRetryStep={handleRetryStep}
              onApproveStep={handleApproveStep}
              onRestorePrevious={handleRestorePrevious}
              isDrawer
              onCloseDrawer={() => setRightDrawerOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
}
