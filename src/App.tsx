import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell, type ActiveRepoContext } from './components/shell/AppShell';
import { HomePage } from './pages/HomePage';
import {
  DEMO_PROJECTS,
  SANDBOX_RECENT_FILES,
} from './data/demoWorkspaceData';
import { authApi, type BackendProject } from './services/authApi';
import { buildDemoWorkflowPlan } from './services/demoPlanGenerator';
import {
  appendLocalAudit,
  loadLocalWorkflow,
  saveLocalWorkflow,
} from './services/localWorkspaceStore';
import type { AIModeId, WorkflowPlan } from './types/domain';

const ProjectsPage = lazy(() =>
  import('./pages/ProjectsPage').then((m) => ({ default: m.ProjectsPage }))
);
const WorkflowsPage = lazy(() =>
  import('./pages/WorkflowsPage').then((m) => ({ default: m.WorkflowsPage }))
);
const IntegrationsPage = lazy(() =>
  import('./pages/IntegrationsPage').then((m) => ({ default: m.IntegrationsPage }))
);
const AIModelsPage = lazy(() =>
  import('./pages/AIModelsPage').then((m) => ({ default: m.AIModelsPage }))
);
const LoginPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.LoginPage }))
);
const SignupPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.SignupPage }))
);
const AuthCallbackPage = lazy(() =>
  import('./pages/AuthPage').then((m) => ({ default: m.AuthCallbackPage }))
);

function AppRoutes() {
  const { user, backendOnline } = useAuth();
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [branchOverride, setBranchOverride] = useState<string | null>(null);
  const [aiMode, setAiMode] = useState<AIModeId>('local_ollama');
  const [ollamaOnline, setOllamaOnline] = useState<boolean | null>(null);
  const [workflow, setWorkflow] = useState<WorkflowPlan>(() => loadLocalWorkflow());
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  const refreshProjects = useCallback(async () => {
    if (!user || !backendOnline) {
      setProjects([]);
      return;
    }
    try {
      const res = await authApi.listProjects();
      setProjects(res.projects);
      setSelectedProjectId((prev) => prev ?? res.projects[0]?.id ?? null);
    } catch {
      // Ignore
    }
  }, [user, backendOnline]);

  useEffect(() => {
    void refreshProjects();
  }, [refreshProjects]);

  useEffect(() => {
    saveLocalWorkflow(workflow);
  }, [workflow]);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  const activeLiveProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? projects[0] ?? null,
    [projects, selectedProjectId]
  );

  const repoContext: ActiveRepoContext = activeLiveProject
    ? {
        projectId: activeLiveProject.id,
        displayName: activeLiveProject.name,
        fullName: activeLiveProject.full_name,
        branch: branchOverride ?? activeLiveProject.default_branch,
        commitRef: 'HEAD',
        branches: Array.from(new Set([activeLiveProject.default_branch, 'develop'])),
        recentFiles: SANDBOX_RECENT_FILES,
        isLive: true,
      }
    : {
        projectId: null,
        displayName: DEMO_PROJECTS[0].name,
        fullName: DEMO_PROJECTS[0].repository,
        branch: branchOverride ?? DEMO_PROJECTS[0].defaultBranch,
        commitRef: DEMO_PROJECTS[0].lastCommitRef,
        branches: ['main', 'develop'],
        recentFiles: SANDBOX_RECENT_FILES,
        isLive: false,
      };

  const handleRunPrompt = (promptText: string, attachedFiles: string[]) => {
    const plan = buildDemoWorkflowPlan({
      prompt: promptText,
      project: {
        ...DEMO_PROJECTS[0],
        name: repoContext.displayName,
        repository: repoContext.fullName,
        defaultBranch: repoContext.branch,
        lastCommitRef: repoContext.commitRef,
      },
      aiMode,
      selectedApps: ['github', 'issue_tracker'],
    });
    if (attachedFiles.length > 0) {
      plan.title = `${promptText.slice(0, 36)}${promptText.length > 36 ? '…' : ''}`;
    } else {
      plan.title = promptText.slice(0, 42) + (promptText.length > 42 ? '…' : '');
    }
    setWorkflow(plan);
    appendLocalAudit({
      eventType: 'plan',
      application: 'Workspace',
      title: `Created workflow: ${plan.title}`,
      detail: `${plan.steps.length} editable steps generated.`,
      status: 'pending',
      workflowId: plan.id,
    });
    if (user && backendOnline) {
      void authApi
        .createWorkflow({
          title: plan.title,
          prompt: plan.prompt,
          project_id: repoContext.projectId,
          ai_mode: aiMode,
          status: 'needs_review',
          steps: plan.steps,
        })
        .catch(() => {});
    }
    showToast('Workflow created.');
  };

  return (
    <>
      <Suspense
        fallback={
          <div className="flex h-screen items-center justify-center text-xs text-slate-500">
            Loading...
          </div>
        }
      >
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />
          <Route path="/auth/callback" element={<AuthCallbackPage />} />

          <Route
            element={
              <AppShell
                repoContext={repoContext}
                projects={projects}
                onSelectProject={(id) => {
                  setSelectedProjectId(id);
                  setBranchOverride(null);
                }}
                onSelectBranch={setBranchOverride}
                ollamaOnline={ollamaOnline}
              />
            }
          >
            <Route
              index
              element={
                <HomePage
                  repoContext={repoContext}
                  aiMode={aiMode}
                  onChangeAIMode={setAiMode}
                  onRunPrompt={handleRunPrompt}
                />
              }
            />
            <Route
              path="/projects"
              element={
                <ProjectsPage
                  onProjectsChanged={() => void refreshProjects()}
                  onSelectProject={setSelectedProjectId}
                  onToast={showToast}
                />
              }
            />
            <Route
              path="/workflows"
              element={
                <WorkflowsPage
                  workflow={workflow}
                  onUpdateWorkflow={setWorkflow}
                  onToast={showToast}
                />
              }
            />
            <Route path="/integrations" element={<IntegrationsPage onToast={showToast} />} />
            <Route
              path="/ai-models"
              element={
                <AIModelsPage
                  aiMode={aiMode}
                  onChangeAIMode={setAiMode}
                  ollamaOnline={ollamaOnline}
                  onOllamaStatus={setOllamaOnline}
                />
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>

      {toast && (
        <div role="status" className="pointer-events-none fixed right-5 bottom-5 z-50 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-900 shadow-lg">
          {toast}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
