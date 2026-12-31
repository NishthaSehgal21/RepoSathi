import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell, type ActiveRepoContext } from './components/shell/AppShell';
import { HomePage } from './pages/HomePage';
import { authApi, type BackendProject } from './services/authApi';
import { listOllamaModels, loadAISettings } from './services/aiProviders';
import type { LocalFileEntry } from './services/localFolderBridge';
import {
  loadLocalWorkflow,
  purgeLegacySiteData,
  saveLocalWorkflow,
} from './services/localWorkspaceStore';
import type { AIModeId, WorkflowPlan } from './types/domain';

export interface ActiveLocalProject {
  name: string;
  handle: FileSystemDirectoryHandle;
  entries: LocalFileEntry[];
  lastRefreshedAt: number;
}

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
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
  const { user, loading, backendOnline } = useAuth();
  const [projects, setProjects] = useState<BackendProject[]>([]);
  const [localProject, setLocalProject] = useState<ActiveLocalProject | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [activeCommitRef, setActiveCommitRef] = useState<string>('');
  const [pendingPrompt, setPendingPrompt] = useState<string>('');
  const [branchOverride, setBranchOverride] = useState<string | null>(null);
  const [aiMode, setAiMode] = useState<AIModeId>('local_ollama');
  const [ollamaOnline, setOllamaOnline] = useState<boolean | null>(null);
  const [workflow, setWorkflow] = useState<WorkflowPlan | null>(() => {
    purgeLegacySiteData();
    return loadLocalWorkflow();
  });
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 3000);
  }, []);

  // Probe local Ollama once on startup so sidebar reflects real live status.
  useEffect(() => {
    let alive = true;
    const settings = loadAISettings();
    listOllamaModels(settings.ollamaBaseUrl)
      .then(() => {
        if (alive) setOllamaOnline(true);
      })
      .catch(() => {
        if (alive) setOllamaOnline(false);
      });
    return () => {
      alive = false;
    };
  }, []);

  const refreshProjects = useCallback(async () => {
    if (!user || !backendOnline) {
      setProjects([]);
      setSelectedProjectId(null);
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

  useEffect(() => {
    if (!activeLiveProject || !user || !backendOnline) {
      setActiveCommitRef('');
      return;
    }
    let alive = true;
    authApi
      .getProjectSnapshot(activeLiveProject.id)
      .then((snap) => {
        if (alive) setActiveCommitRef(snap?.latest_commit_sha ?? '');
      })
      .catch(() => {
        if (alive) setActiveCommitRef('');
      });
    return () => {
      alive = false;
    };
  }, [activeLiveProject?.id, user, backendOnline]);

  const repoContext: ActiveRepoContext = activeLiveProject
    ? {
        projectId: activeLiveProject.id,
        displayName: activeLiveProject.name,
        fullName: activeLiveProject.full_name,
        branch: branchOverride ?? activeLiveProject.default_branch,
        commitRef: activeCommitRef,
        branches: [activeLiveProject.default_branch],
        recentFiles: [],
        isLive: true,
      }
    : localProject
      ? {
          projectId: null,
          displayName: localProject.name,
          fullName: localProject.name,
          branch: '',
          commitRef: '',
          branches: [],
          recentFiles: localProject.entries
            .filter((e) => e.kind === 'file')
            .slice(0, 8)
            .map((e) => e.path),
          isLive: false,
        }
      : {
          projectId: null,
          displayName: 'No project',
          fullName: '',
          branch: '',
          commitRef: '',
          branches: [],
          recentFiles: [],
          isLive: false,
        };

  if (loading) {
    return (
      <div
        className="flex h-screen items-center justify-center text-xs text-slate-500"
        style={{ backgroundColor: 'var(--rs-bg-canvas)' }}
      >
        Loading...
      </div>
    );
  }

  return (
    <>
      <Suspense
        fallback={
          <div
            className="flex h-screen items-center justify-center text-xs text-slate-500"
            style={{ backgroundColor: 'var(--rs-bg-canvas)' }}
          >
            Loading...
          </div>
        }
      >
        {!user ? (
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        ) : (
          <Routes>
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/signup" element={<Navigate to="/" replace />} />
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
                  onOllamaStatus={setOllamaOnline}
                />
              }
            >
              <Route
                index
                element={
                  <HomePage
                    repoContext={repoContext}
                    projects={projects}
                    localProject={localProject}
                    onLocalProjectChange={setLocalProject}
                    initialPrompt={pendingPrompt}
                    onClearInitialPrompt={() => setPendingPrompt('')}
                    onToast={showToast}
                  />
                }
              />
              <Route
                path="/projects"
                element={
                  <ProjectsPage
                    localProject={localProject}
                    onLocalProjectChange={setLocalProject}
                    onProjectsChanged={() => void refreshProjects()}
                    onSelectProject={setSelectedProjectId}
                    onAskProject={(projectId, promptText) => {
                      if (projectId) setSelectedProjectId(projectId);
                      if (promptText) setPendingPrompt(promptText);
                    }}
                    ollamaOnline={ollamaOnline}
                    onToast={showToast}
                  />
                }
              />
              <Route
                path="/workflows"
                element={
                  <WorkflowsPage
                    workflow={workflow}
                    repoContext={repoContext}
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
        )}
      </Suspense>

      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed right-5 bottom-5 z-50 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-900 shadow-lg"
        >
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
