import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Download,
  Lock,
  RefreshCw,
  RotateCcw,
  Trash2,
  Workflow,
  XCircle,
} from 'lucide-react';
import { DEMO_PROJECTS } from '../data/demoWorkspaceData';
import { getDownstreamIds } from '../services/demoPlanGenerator';
import {
  appendLocalAudit,
  buildManualStepPrompt,
  downloadTextFile,
  exportWorkflowJson,
  exportWorkflowMarkdown,
  loadLocalAudit,
  resetLocalWorkflow,
} from '../services/localWorkspaceStore';
import { authApi } from '../services/authApi';
import { useAuth } from '../context/AuthContext';
import type { WorkflowPlan, WorkflowStepStatus } from '../types/domain';

interface WorkflowsPageProps {
  workflow: WorkflowPlan;
  onUpdateWorkflow: (plan: WorkflowPlan) => void;
  onToast: (msg: string) => void;
}

function StatusPill({ status }: { status: WorkflowStepStatus }) {
  if (status === 'verified') {
    return (
      <span
        className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
        style={{ backgroundColor: 'var(--rs-blue-soft)', color: 'var(--rs-blue-ink)' }}
      >
        <Check className="h-3 w-3" strokeWidth={2.5} /> Completed
      </span>
    );
  }
  if (status === 'failed' || status === 'blocked') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-medium text-red-700">
        <XCircle className="h-3 w-3" /> {status === 'failed' ? 'Failed' : 'Blocked'}
      </span>
    );
  }
  if (status === 'stale') {
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
        <AlertTriangle className="h-3 w-3" /> Stale
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#edf0f5] px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
      <Clock className="h-3 w-3" /> {status === 'waiting_approval' ? 'Approval required' : 'Needs review'}
    </span>
  );
}

export function WorkflowsPage({
  workflow,
  onUpdateWorkflow,
  onToast,
}: WorkflowsPageProps) {
  const { user, backendOnline } = useAuth();
  const [selectedStepId, setSelectedStepId] = useState<string>(workflow.steps[0]?.id ?? '');
  const [editInstruction, setEditInstruction] = useState('');
  const [pasteResult, setPasteResult] = useState('');
  const [copied, setCopied] = useState(false);
  const [savedList, setSavedList] = useState<Array<{ id: string; title: string; status: string }>>([]);

  const activeStep = workflow.steps.find((s) => s.id === selectedStepId) ?? workflow.steps[0];

  useEffect(() => {
    setEditInstruction(activeStep?.instruction ?? '');
    setPasteResult('');
  }, [activeStep?.id, activeStep?.instruction]);

  useEffect(() => {
    if (!user || !backendOnline) {
      setSavedList([]);
      return;
    }
    let active = true;
    authApi
      .listWorkflows()
      .then((res) => {
        if (active) setSavedList(res.workflows.map((w) => ({ id: w.id, title: w.title, status: w.status })));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user, backendOnline, workflow.id]);

  const handleRetry = (stepId: string) => {
    const target = workflow.steps.find((s) => s.id === stepId);
    if (!target) return;
    if (target.operationCategory === 'external_write' && target.status === 'verified' && target.hasCompletedExternalWrite) {
      onToast('Duplicate write blocked — step already verified.');
      return;
    }
    if (target.uncertainOutcome) {
      onToast('Reconcile target outcome before retrying.');
      return;
    }
    const downstream = getDownstreamIds(workflow.steps, stepId);
    onUpdateWorkflow({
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
              },
            ],
            revision: s.revision + 1,
            attempt: s.attempt + 1,
            status: s.operationCategory === 'external_write' ? 'waiting_approval' : 'verified',
            errorMessage: undefined,
            staleReason: undefined,
            instruction: editInstruction.trim() || s.instruction,
            resultSummary: `Recovered v${s.revision + 1} — unrelated steps preserved.`,
          };
        }
        if (downstream.includes(s.id) && s.status !== 'pending' && s.status !== 'waiting_approval') {
          return { ...s, status: 'stale', staleReason: `Upstream Step ${target.order} updated.` };
        }
        return s;
      }),
    });
    appendLocalAudit({
      eventType: 'retry',
      application: target.app,
      title: `Retried Step ${target.order}`,
      detail: `Preserved unrelated steps; marked ${downstream.length} downstream stale.`,
      status: 'verified',
      workflowId: workflow.id,
      stepId,
    });
    onToast(`Retried Step ${target.order}. Unrelated steps untouched.`);
  };

  const handleApprove = (stepId: string) => {
    const target = workflow.steps.find((s) => s.id === stepId);
    if (!target) return;
    const isWrite = target.operationCategory === 'external_write';
    const actionId = `act_${Math.random().toString(36).slice(2, 8)}`;
    const objectId = `obj_${Math.random().toString(36).slice(2, 8)}`;
    const ts = new Date().toISOString();
    onUpdateWorkflow({
      ...workflow,
      updatedAt: ts,
      steps: workflow.steps.map((s) =>
        s.id === stepId
          ? {
              ...s,
              status: 'verified',
              approvalState: 'approved',
              attempt: s.attempt + 1,
              hasCompletedExternalWrite: isWrite,
              uncertainOutcome: false,
              resultSummary: isWrite ? `Approved once (receipt ${objectId}).` : 'Verified locally.',
              receipt: isWrite
                ? {
                    actionId,
                    app: s.app,
                    operation: s.operationType,
                    targetRecord: s.targetRecord,
                    objectId,
                    idempotencyKey: s.idempotencyKey ?? `idem_${stepId}_v${s.revision}`,
                    executedAt: ts,
                    readbackVerified: true,
                    note: 'Sandbox readback confirmed.',
                  }
                : s.receipt,
            }
          : s
      ),
    });
    onToast(isWrite ? `Write approved (receipt ${objectId}).` : `Step ${target.order} verified.`);
  };

  const handleApplyPaste = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStep || !pasteResult.trim()) return;
    const downstream = getDownstreamIds(workflow.steps, activeStep.id);
    onUpdateWorkflow({
      ...workflow,
      updatedAt: new Date().toISOString(),
      steps: workflow.steps.map((s) => {
        if (s.id === activeStep.id) {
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
              },
            ],
            revision: s.revision + 1,
            attempt: s.attempt + 1,
            status: 'needs_review',
            resultSummary: pasteResult.trim().split('\n')[0].slice(0, 120),
            resultDetail: pasteResult.trim(),
          };
        }
        if (downstream.includes(s.id) && s.status !== 'pending') {
          return { ...s, status: 'stale', staleReason: `Upstream Step ${activeStep.order} updated.` };
        }
        return s;
      }),
    });
    setPasteResult('');
    onToast(`Applied manual response to Step ${activeStep.order}.`);
  };

  const handleRestore = (stepId: string) => {
    const target = workflow.steps.find((s) => s.id === stepId);
    if (!target || target.previousRevisions.length === 0) return;
    const prev = target.previousRevisions[target.previousRevisions.length - 1];
    onUpdateWorkflow({
      ...workflow,
      updatedAt: new Date().toISOString(),
      steps: workflow.steps.map((s) =>
        s.id === stepId
          ? {
              ...s,
              revision: prev.revision,
              instruction: prev.instruction,
              resultSummary: prev.resultSummary,
              resultDetail: prev.resultDetail,
              status: prev.status,
              errorMessage: undefined,
              staleReason: undefined,
              previousRevisions: s.previousRevisions.slice(0, -1),
            }
          : s
      ),
    });
    onToast(`Restored v${prev.revision}.`);
  };

  const handleSimulateFail = () => {
    if (!activeStep) return;
    const downstream = getDownstreamIds(workflow.steps, activeStep.id);
    onUpdateWorkflow({
      ...workflow,
      updatedAt: new Date().toISOString(),
      steps: workflow.steps.map((s) => {
        if (s.id === activeStep.id) {
          return { ...s, status: 'failed', errorMessage: 'Simulated transient error — retry only this step.' };
        }
        if (downstream.includes(s.id) && s.status !== 'pending') {
          return { ...s, status: 'stale', staleReason: `Upstream Step ${activeStep.order} failed.` };
        }
        return s;
      }),
    });
    onToast(`Simulated failure on Step ${activeStep.order}.`);
  };

  const handleSimulateTimeout = () => {
    const target = workflow.steps.find((s) => s.operationCategory === 'external_write') ?? activeStep;
    if (!target) return;
    setSelectedStepId(target.id);
    onUpdateWorkflow({
      ...workflow,
      updatedAt: new Date().toISOString(),
      steps: workflow.steps.map((s) =>
        s.id === target.id
          ? {
              ...s,
              status: 'blocked',
              uncertainOutcome: true,
              uncertainReason: 'Timeout waiting for target response. Reconcile before retrying to avoid duplicates.',
            }
          : s
      ),
    });
    onToast(`Simulated timeout on Step ${target.order}.`);
  };

  const handleReconcile = (applied: boolean) => {
    if (!activeStep) return;
    onUpdateWorkflow({
      ...workflow,
      updatedAt: new Date().toISOString(),
      steps: workflow.steps.map((s) =>
        s.id === activeStep.id
          ? applied
            ? {
                ...s,
                status: 'verified',
                uncertainOutcome: false,
                uncertainReason: undefined,
                hasCompletedExternalWrite: s.operationCategory === 'external_write',
                resultSummary: 'Reconciled: already applied on destination (no duplicate sent).',
              }
            : {
                ...s,
                status: 'waiting_approval',
                uncertainOutcome: false,
                uncertainReason: undefined,
                resultSummary: 'Reconciled: not applied. Safe to approve once.',
              }
          : s
      ),
    });
    onToast(applied ? 'Marked already applied — duplicate prevented.' : 'Safe to retry once.');
  };

  const handleDeleteSaved = async (id: string) => {
    await authApi.deleteWorkflow(id);
    setSavedList((prev) => prev.filter((w) => w.id !== id));
    onToast('Deleted workflow from Supabase.');
  };

  const manualPrompt = activeStep
    ? buildManualStepPrompt(activeStep, workflow.steps, DEMO_PROJECTS[0])
    : '';

  return (
    <div className="rs-dot-grid min-h-full px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="font-mono-code text-[11.5px] font-semibold tracking-[0.06em]" style={{ color: 'var(--rs-blue)' }}>
              $ SELECTIVE RECOVERY
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] text-slate-900">
              {workflow.title}
            </h1>
            <p className="mt-1 max-w-2xl text-xs text-slate-500">{workflow.prompt}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleSimulateFail} className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
              Simulate fail
            </button>
            <button type="button" onClick={handleSimulateTimeout} className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
              Simulate timeout
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`${workflow.id}.md`, exportWorkflowMarkdown(workflow, DEMO_PROJECTS[0], loadLocalAudit()), 'text/markdown')}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> .md
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`${workflow.id}.json`, exportWorkflowJson(workflow, DEMO_PROJECTS[0], loadLocalAudit()), 'application/json')}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              .json
            </button>
            <button
              type="button"
              onClick={() => {
                onUpdateWorkflow(resetLocalWorkflow());
                onToast('Workflow reset.');
              }}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-500 hover:bg-slate-50 cursor-pointer"
            >
              Reset
            </button>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Steps list */}
          <div className="space-y-2.5 lg:col-span-6">
            {workflow.steps.map((s) => {
              const active = s.id === activeStep?.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedStepId(s.id)}
                  className="rs-focus-ring w-full rounded-xl border bg-white p-4 text-left transition-all cursor-pointer"
                  style={{
                    borderColor: active ? 'var(--rs-blue)' : 'var(--rs-border)',
                    boxShadow: active ? '0 0 0 2px rgba(37, 87, 229, 0.12)' : 'none',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Workflow className="h-4 w-4 shrink-0" style={{ color: 'var(--rs-blue)' }} />
                      <span className="truncate text-[13.5px] font-semibold text-slate-900">
                        {s.order}. {s.title}
                      </span>
                    </span>
                    <StatusPill status={s.status} />
                  </div>
                  <div className="mt-1.5 font-mono-code text-[11px] text-slate-400">
                    {s.operationType} · v{s.revision} · attempt {s.attempt}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-600">{s.resultSummary}</p>
                </button>
              );
            })}
          </div>

          {/* Step Inspector */}
          {activeStep && (
            <div className="h-fit space-y-4 rounded-xl border border-slate-200 bg-white p-5 text-xs lg:col-span-6">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="font-mono-code text-[11px] text-slate-400">
                    Step {activeStep.order} · {activeStep.targetRecord}
                  </div>
                  <h2 className="text-sm font-bold text-slate-900">{activeStep.title}</h2>
                </div>
                <StatusPill status={activeStep.status} />
              </div>

              {activeStep.uncertainOutcome && (
                <div className="space-y-2 rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">
                  <div className="font-semibold">Destination outcome unknown</div>
                  <p className="text-[11px]">{activeStep.uncertainReason}</p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => handleReconcile(true)} className="h-7 rounded border border-red-200 bg-white px-2.5 text-[11px] font-medium cursor-pointer">
                      Mark already applied
                    </button>
                    <button type="button" onClick={() => handleReconcile(false)} className="h-7 rounded bg-red-600 px-2.5 text-[11px] font-medium text-white cursor-pointer">
                      Not applied — allow retry
                    </button>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block font-semibold text-slate-700">Instruction</label>
                <textarea
                  rows={2}
                  value={editInstruction}
                  onChange={(e) => setEditInstruction(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 p-2 text-xs focus:border-[#2557e5] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                {!(activeStep.operationCategory === 'external_write' && activeStep.status === 'verified' && activeStep.hasCompletedExternalWrite) && (
                  <button
                    type="button"
                    onClick={() => handleRetry(activeStep.id)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Retry only this step
                  </button>
                )}
                {activeStep.status !== 'verified' && !activeStep.uncertainOutcome && (
                  <button
                    type="button"
                    onClick={() => handleApprove(activeStep.id)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--rs-blue)' }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </button>
                )}
                {activeStep.previousRevisions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => handleRestore(activeStep.id)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Restore v{activeStep.previousRevisions[activeStep.previousRevisions.length - 1].revision}
                  </button>
                )}
                {activeStep.receipt && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <Lock className="h-3 w-3" /> Verified write locked ({activeStep.receipt.objectId})
                  </span>
                )}
              </div>

              <div className="space-y-1.5 border-t border-slate-100 pt-3">
                <div className="font-semibold text-slate-700">Output</div>
                <pre className="max-h-36 overflow-auto whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-2.5 font-mono-code text-[11px] text-slate-800">
                  {activeStep.resultDetail}
                </pre>
              </div>

              {/* Manual AI copy/paste */}
              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Focused prompt (manual AI mode)</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(manualPrompt).catch(() => {});
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1500);
                    }}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <ClipboardCopy className="h-3 w-3" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <form onSubmit={handleApplyPaste} className="space-y-2">
                  <textarea
                    rows={2}
                    value={pasteResult}
                    onChange={(e) => setPasteResult(e.target.value)}
                    placeholder="Paste response from DeepSeek / ChatGPT / Claude back into this step..."
                    className="w-full rounded-lg border border-slate-200 p-2 text-xs focus:border-[#2557e5] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!pasteResult.trim()}
                    className="h-8 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-45 cursor-pointer"
                  >
                    Save pasted output as v{activeStep.revision + 1}
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Saved in Supabase */}
        {savedList.length > 0 && (
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700">
              Saved in Supabase ({savedList.length})
            </div>
            <div className="divide-y divide-slate-100">
              {savedList.map((w) => (
                <div key={w.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                  <span className="font-medium text-slate-800">{w.title}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-code text-[11px] text-slate-400">{w.status}</span>
                    <button
                      type="button"
                      onClick={() => void handleDeleteSaved(w.id)}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                      aria-label={`Delete ${w.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
