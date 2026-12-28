import {
  AlertCircle,
  GitBranch,
  Layers,
  Lock,
  ShieldAlert,
  ChevronDown,
} from 'lucide-react';
import type {
  AppConnectionSummary,
  ProjectOption,
  WorkspaceOption,
} from '../../types/domain';

interface ProjectContextPanelProps {
  workspaces: WorkspaceOption[];
  activeWorkspaceId: string;
  onChangeWorkspace: (id: string) => void;
  projects: ProjectOption[];
  activeProject: ProjectOption;
  onChangeProject: (id: string) => void;
  connections: AppConnectionSummary[];
}

export function ProjectContextPanel({
  workspaces,
  activeWorkspaceId,
  onChangeWorkspace,
  projects,
  activeProject,
  onChangeProject,
  connections,
}: ProjectContextPanelProps) {
  return (
    <aside
      aria-label="Project Context"
      className="flex h-full flex-col gap-5 overflow-y-auto p-4"
      style={{ backgroundColor: 'var(--rs-bg-panel)' }}
    >
      {/* Workspace Selector */}
      <section>
        <label
          htmlFor="ctx-workspace-select"
          className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--rs-text-muted)' }}
        >
          Workspace
        </label>
        <div className="relative">
          <select
            id="ctx-workspace-select"
            value={activeWorkspaceId}
            onChange={(e) => onChangeWorkspace(e.target.value)}
            className="rs-input h-9 w-full appearance-none rounded-lg border pr-8 pl-3 text-xs font-medium cursor-pointer"
          >
            {workspaces.map((ws) => (
              <option key={ws.id} value={ws.id}>
                {ws.name} (DEMO)
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2"
            style={{ color: 'var(--rs-text-muted)' }}
            aria-hidden="true"
          />
        </div>
      </section>

      {/* Active Project Selector & Repo Metadata */}
      <section>
        <label
          htmlFor="ctx-project-select"
          className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--rs-text-muted)' }}
        >
          Active Project
        </label>
        <div className="relative">
          <select
            id="ctx-project-select"
            value={activeProject.id}
            onChange={(e) => onChangeProject(e.target.value)}
            className="rs-input h-9 w-full appearance-none rounded-lg border pr-8 pl-3 text-xs font-medium cursor-pointer"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (DEMO)
              </option>
            ))}
          </select>
          <ChevronDown
            className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2"
            style={{ color: 'var(--rs-text-muted)' }}
            aria-hidden="true"
          />
        </div>

        <div
          className="mt-2.5 rounded-xl border p-3 text-xs"
          style={{
            backgroundColor: 'var(--rs-bg-raised)',
            borderColor: 'var(--rs-border-subtle)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className="font-mono-code truncate text-[11px] font-semibold"
              style={{ color: 'var(--rs-text-primary)' }}
            >
              {activeProject.repository}
            </span>
            <span
              className="shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider"
              style={{
                backgroundColor: 'var(--rs-demo-bg)',
                borderColor: 'var(--rs-demo-bd)',
                color: 'var(--rs-demo-fg)',
              }}
            >
              DEMO
            </span>
          </div>
          <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2 border-t pt-2.5 text-[11px]" style={{ borderColor: 'var(--rs-border-subtle)' }}>
            <div>
              <dt className="text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>Branch</dt>
              <dd className="font-mono-code mt-0.5" style={{ color: 'var(--rs-text-secondary)' }}>
                {activeProject.defaultBranch}
              </dd>
            </div>
            <div>
              <dt className="text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>Sample Ref</dt>
              <dd className="font-mono-code mt-0.5" style={{ color: 'var(--rs-accent)' }}>
                {activeProject.lastCommitRef}
              </dd>
            </div>
            <div>
              <dt className="text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>Language</dt>
              <dd className="mt-0.5" style={{ color: 'var(--rs-text-secondary)' }}>
                {activeProject.language}
              </dd>
            </div>
            <div>
              <dt className="text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>Tracker Key</dt>
              <dd className="font-mono-code mt-0.5" style={{ color: 'var(--rs-text-secondary)' }}>
                {activeProject.trackerProject}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Relevant Project Context */}
      <section className="border-t pt-4" style={{ borderColor: 'var(--rs-border-subtle)' }}>
        <h3
          className="mb-2 text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--rs-text-muted)' }}
        >
          Project Context
        </h3>
        <p
          className="rounded-xl border p-3 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--rs-bg-input)',
            borderColor: 'var(--rs-border-subtle)',
            color: 'var(--rs-text-secondary)',
          }}
        >
          {activeProject.contextSummary}
        </p>
      </section>

      {/* Connected Applications (strictly honest — Not Connected) */}
      <section className="border-t pt-4" style={{ borderColor: 'var(--rs-border-subtle)' }}>
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <h3
            className="text-[10px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--rs-text-muted)' }}
          >
            Connected Applications
          </h3>
          <span className="text-[10px]" style={{ color: 'var(--rs-text-muted)' }}>
            DEMO
          </span>
        </div>

        <div className="space-y-2.5">
          {connections.map((conn) => {
            const Icon = conn.id === 'github' ? GitBranch : Layers;
            return (
              <div
                key={conn.id}
                className="rounded-xl border p-3"
                style={{
                  backgroundColor: 'var(--rs-bg-raised)',
                  borderColor: 'var(--rs-border-subtle)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
                      style={{
                        backgroundColor: 'var(--rs-bg-input)',
                        borderColor: 'var(--rs-border-default)',
                        color: 'var(--rs-accent)',
                      }}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div
                        className="text-xs font-semibold"
                        style={{ color: 'var(--rs-text-primary)' }}
                      >
                        {conn.name}
                      </div>
                      <div
                        className="truncate text-[10px]"
                        style={{ color: 'var(--rs-text-muted)' }}
                      >
                        {conn.providerLabel}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span
                    className="inline-flex h-5 items-center gap-1 rounded-full border px-2 text-[10px] font-medium"
                    style={{
                      backgroundColor: 'var(--rs-st-pending-bg)',
                      borderColor: 'var(--rs-st-pending-bd)',
                      color: 'var(--rs-st-pending-fg)',
                    }}
                  >
                    <AlertCircle className="h-2.5 w-2.5" aria-hidden="true" />
                    Not connected
                  </span>
                </div>

                <div
                  className="mt-2 flex items-start gap-1.5 text-[11px] leading-snug"
                  style={{ color: 'var(--rs-text-secondary)' }}
                >
                  <Lock className="mt-0.5 h-3 w-3 shrink-0" style={{ color: 'var(--rs-accent)' }} />
                  <span>{conn.permissionSummary}</span>
                </div>
              </div>
            );
          })}
        </div>

        <div
          className="mt-3 flex items-start gap-2 rounded-xl border p-2.5 text-[11px] leading-snug"
          style={{
            backgroundColor: 'var(--rs-demo-bg)',
            borderColor: 'var(--rs-demo-bd)',
            color: 'var(--rs-demo-fg)',
          }}
        >
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            No external account is connected yet. Authorization arrives through the FastAPI backend via OAuth / GitHub App.
          </span>
        </div>
      </section>
    </aside>
  );
}
