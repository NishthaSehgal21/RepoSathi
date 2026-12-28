import {
  CheckCircle2,
  Cpu,
  Download,
  Lock,
  PlugZap,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { AI_MODES_META } from '../../data/seedData';
import type {
  AIModeId,
  AppConnectorId,
  WorkspaceState,
} from '../../types/workspace';
import { MockBadge } from '../common/MockBadge';

interface ConnectionsAndAIProps {
  state: WorkspaceState;
  onChangeAIMode: (mode: AIModeId) => void;
  onToggleConnection: (id: AppConnectorId) => void;
  onUpdateBudget: (perJobTokens: number, monthlyUsd: number) => void;
  onOllamaAction: (action: 'check' | 'download' | 'reset') => void;
}

export function ConnectionsAndAI({
  state,
  onChangeAIMode,
  onToggleConnection,
  onUpdateBudget,
  onOllamaAction,
}: ConnectionsAndAIProps) {
  const mvpConnections = state.connections.filter((c) => c.mvpStatus === 'mvp_active_mock');
  const futureConnections = state.connections.filter((c) => c.mvpStatus === 'planned_future');

  return (
    <div className="h-full overflow-y-auto p-5">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold text-white">
              Connections, AI Modes & Budget Controls
            </h1>
            <MockBadge label="No Real OAuth / Keys" />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Account-aware does not mean password management: scoped OAuth / GitHub App authorization,
            read-only defaults, and transparent AI compatibility (Strategy Doc p.6, p.8–11; Discussion Doc p.2).
          </p>
        </div>

        {/* MVP Connected Applications */}
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <PlugZap className="h-4 w-4 text-teal-400" /> Active MVP Connectors (Mock Sandbox)
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {mvpConnections.map((conn) => (
              <div
                key={conn.id}
                className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-white">{conn.name}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          conn.connected
                            ? 'bg-teal-500/15 text-teal-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {conn.connected ? 'Connected (mock)' : 'Disconnected'}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{conn.category}</div>
                  </div>
                  <button
                    onClick={() => onToggleConnection(conn.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                      conn.connected
                        ? 'border-rose-500/35 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20'
                        : 'border-teal-400/40 bg-teal-500/15 text-teal-200 hover:bg-teal-500/25'
                    }`}
                  >
                    {conn.connected ? 'Disconnect' : 'Reconnect'}
                  </button>
                </div>

                <dl className="mt-3 space-y-1.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Account / Identity</dt>
                    <dd className="font-mono-tech text-slate-200">{conn.accountIdentity}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Selected Scope</dt>
                    <dd className="font-mono-tech text-slate-200">{conn.projectScope}</dd>
                  </div>
                  {conn.installationId && (
                    <div className="flex justify-between gap-2">
                      <dt className="text-slate-400">GitHub App Install ID</dt>
                      <dd className="font-mono-tech text-teal-300">{conn.installationId}</dd>
                    </div>
                  )}
                </dl>

                <div className="mt-3 flex flex-wrap gap-1">
                  {conn.scopes.map((sc) => (
                    <span
                      key={sc}
                      className="rounded border border-[#1e354c] bg-[#08111b] px-1.5 py-0.5 font-mono-tech text-[10px] text-slate-300"
                    >
                      {sc}
                    </span>
                  ))}
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
                  {conn.permissionMode === 'read_only' ? (
                    <Lock className="h-3.5 w-3.5 text-teal-400" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
                  )}
                  <span>{conn.note}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Planned / Future Connectors */}
        <section>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Future / Out-of-MVP Integrations
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {futureConnections.map((conn) => (
              <div
                key={conn.id}
                className="rounded-xl border border-dashed border-[#1e354c] bg-[#0a1420] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-300">{conn.name}</span>
                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] uppercase text-slate-400">
                    Later
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] text-slate-500">{conn.note}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Free & Paid AI Compatibility Modes (Strategy Doc p.8) */}
        <section>
          <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <Cpu className="h-4 w-4 text-teal-400" /> AI Compatibility Modes (Strategy Doc p.8)
          </h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {AI_MODES_META.map((mode) => {
              const active = state.aiMode === mode.id;
              return (
                <button
                  key={mode.id}
                  onClick={() => onChangeAIMode(mode.id)}
                  className={`flex flex-col justify-between rounded-xl border p-3.5 text-left transition cursor-pointer ${
                    active
                      ? 'border-teal-400/60 bg-teal-500/10'
                      : 'border-[#1e354c] bg-[#0d1a28] hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white">{mode.label}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase ${
                          mode.availability === 'usable_demo'
                            ? 'bg-teal-500/20 text-teal-300'
                            : mode.availability === 'config_preview'
                            ? 'bg-sky-500/15 text-sky-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {mode.availability === 'usable_demo'
                          ? 'Active in demo'
                          : mode.availability === 'config_preview'
                          ? 'Preview'
                          : 'Later'}
                      </span>
                    </div>
                    <p className="mt-2 text-[11px] leading-relaxed text-slate-300">
                      {mode.description}
                    </p>
                  </div>
                  <p className="mt-3 border-t border-[#1e354c] pt-2 text-[10px] text-slate-400">
                    Limit: {mode.limitation}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Local AI Setup (Ollama) — Discussion Doc p.2 */}
        <section className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-teal-400" />
                <h2 className="text-sm font-semibold text-white">
                  Local AI Setup Preview (Ollama · Discussion Doc p.2)
                </h2>
                <MockBadge label="Simulation Only" />
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Example model: <span className="font-mono-tech text-teal-300">{state.ollama.selectedModel}</span>.
                No real requests are sent to localhost:11434 from this browser prototype.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {state.ollama.status === 'unchecked' && (
                <button
                  onClick={() => onOllamaAction('check')}
                  className="rounded-lg border border-teal-400/45 bg-teal-500/15 px-3 py-1.5 text-xs font-medium text-teal-200 hover:bg-teal-500/25 cursor-pointer"
                >
                  Simulate: Check Ollama
                </button>
              )}
              {state.ollama.status === 'ready' && (
                <button
                  onClick={() => onOllamaAction('download')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-teal-400/45 bg-teal-500/15 px-3 py-1.5 text-xs font-medium text-teal-200 hover:bg-teal-500/25 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Simulate: Download Model
                </button>
              )}
              {state.ollama.status === 'model_ready' && (
                <button
                  onClick={() => onOllamaAction('reset')}
                  className="rounded-lg border border-slate-600 bg-[#08111b] px-3 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
                >
                  Reset simulation
                </button>
              )}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3 font-mono-tech text-[11px]">
            <div className="rounded-lg border border-[#1e354c] bg-[#08111b] p-2.5">
              <div className="text-teal-300">GET /api/tags</div>
              <div className="mt-1 font-sans text-[10px] text-slate-400">List downloaded local models</div>
            </div>
            <div className="rounded-lg border border-[#1e354c] bg-[#08111b] p-2.5">
              <div className="text-teal-300">POST /api/pull</div>
              <div className="mt-1 font-sans text-[10px] text-slate-400">Download selected model with permission</div>
            </div>
            <div className="rounded-lg border border-[#1e354c] bg-[#08111b] p-2.5">
              <div className="text-teal-300">POST /api/chat</div>
              <div className="mt-1 font-sans text-[10px] text-slate-400">Send local prompt requests</div>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2 text-xs">
            {state.ollama.status === 'model_ready' ? (
              <span className="inline-flex items-center gap-1.5 text-teal-300">
                <CheckCircle2 className="h-4 w-4" /> Simulation state: {state.ollama.selectedModel} marked ready locally (100%).
              </span>
            ) : (
              <span className="text-slate-300">
                Simulation state: <strong className="uppercase">{state.ollama.status.replace('_', ' ')}</strong>
              </span>
            )}
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-500/5 p-2.5 text-[11px] text-amber-200/90">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              Security requirement (Discussion Doc p.2): A hosted website should use a secure
              desktop companion rather than expose the local Ollama port publicly.
            </span>
          </div>
        </section>

        {/* Budget & Cost Control Rules (Strategy Doc p.8–9) */}
        <section className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4">
          <h2 className="text-sm font-semibold text-white">Cost & Budget Controls (Mock Settings)</h2>
          <p className="mt-1 text-xs text-slate-400">
            Never silently buy credits or fabricate remaining consumer chatbot quotas.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] text-slate-300">
                Per-job token limit (for future paid API requests)
              </label>
              <input
                type="number"
                min={1000}
                step={1000}
                value={state.budget.perJobTokenLimit}
                onChange={(e) =>
                  onUpdateBudget(Number(e.target.value) || 20000, state.budget.monthlyBudgetUsd)
                }
                className="w-full rounded-lg border border-[#1e354c] bg-[#08111b] px-3 py-2 font-mono-tech text-xs text-slate-100 focus:border-teal-400/60 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] text-slate-300">
                Monthly monetary cap (USD · user-configured)
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={state.budget.monthlyBudgetUsd}
                onChange={(e) =>
                  onUpdateBudget(state.budget.perJobTokenLimit, Number(e.target.value) || 10)
                }
                className="w-full rounded-lg border border-[#1e354c] bg-[#08111b] px-3 py-2 font-mono-tech text-xs text-slate-100 focus:border-teal-400/60 focus:outline-none"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
