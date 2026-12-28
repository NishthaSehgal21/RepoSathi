import { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Copy,
  Check,
  ExternalLink,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  XCircle,
  Lock,
  Info,
  AlertTriangle,
} from 'lucide-react';
import { AI_MODES_META } from '../../data/seedData';
import type { WorkflowStep, WorkspaceState } from '../../types/workspace';
import {
  buildManualModePrompt,
  getDownstreamStepIds,
} from '../../utils/workflowEngine';
import { AppBadge } from '../common/AppBadge';
import { StatusBadge } from '../common/StatusBadge';

export type InspectorTab = 'evidence' | 'edit' | 'permissions';

interface RightInspectorProps {
  state: WorkspaceState;
  step: WorkflowStep;
  activeTab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  onApproveWrite: (stepId: string) => void;
  onRejectWrite: (stepId: string) => void;
  onSelectiveRetry: (
    stepId: string,
    opts: { updatedInstruction?: string; correctionReason?: string; pastedOutput?: string }
  ) => void;
  onRestoreRevision: (stepId: string, revision: number) => void;
  onReconcile: (stepId: string, outcome: 'already_succeeded' | 'not_applied') => void;
}

export function RightInspector({
  state,
  step,
  activeTab,
  onTabChange,
  onApproveWrite,
  onRejectWrite,
  onSelectiveRetry,
  onRestoreRevision,
  onReconcile,
}: RightInspectorProps) {
  const [instructionDraft, setInstructionDraft] = useState(step.instruction);
  const [correctionReason, setCorrectionReason] = useState('');
  const [pastedResult, setPastedResult] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  useEffect(() => {
    setInstructionDraft(step.instruction);
    setCorrectionReason('');
    setPastedResult('');
    setCopiedPrompt(false);
  }, [step.id, step.instruction]);

  const downstreamIds = getDownstreamStepIds(state.workflow.steps, step.id);
  const downstreamSteps = state.workflow.steps.filter((s) => downstreamIds.includes(s.id));
  const preservedCount = Math.max(0, state.workflow.steps.length - 1 - downstreamIds.length);
  const aiMeta = AI_MODES_META.find((m) => m.id === state.aiMode);
  const manualPromptText = buildManualModePrompt(step, state.workflow.steps);

  const jobTokensUsed = state.workflow.steps.reduce(
    (acc, s) =>
      acc +
      (s.tokensActualInput ?? s.tokensEstimatedInput) +
      (s.tokensActualOutput ?? s.tokensEstimatedOutput),
    0
  );
  const budgetPct = Math.min(100, Math.round((jobTokensUsed / state.budget.perJobTokenLimit) * 100));

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(manualPromptText);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
  };

  return (
    <aside className="flex w-full shrink-0 flex-col border-t border-[#1e354c] bg-[#0b1623] lg:w-[360px] lg:border-t-0 lg:border-l">
      {/* Header */}
      <div className="border-b border-[#1e354c] p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-mono-tech text-[11px] font-semibold text-teal-400">
              STEP {step.order}
            </span>
            <AppBadge app={step.app} />
          </div>
          <StatusBadge status={step.status} compact />
        </div>
        <h3 className="mt-1.5 text-sm font-semibold text-white">{step.title}</h3>
        <p className="mt-0.5 text-[11px] leading-snug text-slate-400">{step.purpose}</p>

        {/* Inspector Tabs */}
        <div className="mt-3 grid grid-cols-3 gap-1 rounded-lg border border-[#1e354c] bg-[#08111b] p-1">
          {[
            { id: 'evidence' as const, label: 'Evidence' },
            { id: 'edit' as const, label: 'Edit / Retry' },
            { id: 'permissions' as const, label: 'Perms / Cost' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-teal-500/15 text-teal-200 border border-teal-400/35'
                  : 'text-slate-400 border border-transparent hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-3.5 text-xs">
        {activeTab === 'evidence' && (
          <>
            {/* Reconciliation Guard when outcome is uncertain */}
            {step.uncertainOutcome && (
              <div className="rounded-xl border border-fuchsia-400/45 bg-fuchsia-500/10 p-3">
                <div className="flex items-center gap-2 font-semibold text-fuchsia-200">
                  <ShieldAlert className="h-4 w-4" />
                  Uncertain External Outcome
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-fuchsia-100/90">
                  {step.uncertainReason}
                </p>
                <div className="mt-2 font-mono-tech text-[10px] text-fuchsia-200/80">
                  Idempotency Key: {step.idempotencyKey}
                </div>
                <div className="mt-3 flex flex-col gap-1.5">
                  <button
                    onClick={() => onReconcile(step.id, 'already_succeeded')}
                    className="w-full rounded-lg border border-teal-400/45 bg-teal-500/20 px-2.5 py-1.5 text-[11px] font-semibold text-teal-100 hover:bg-teal-500/30 cursor-pointer"
                  >
                    Readback: already succeeded (mark verified)
                  </button>
                  <button
                    onClick={() => onReconcile(step.id, 'not_applied')}
                    className="w-full rounded-lg border border-slate-500/50 bg-[#0d1a28] px-2.5 py-1.5 text-[11px] font-medium text-slate-200 hover:border-slate-300 cursor-pointer"
                  >
                    Readback: not applied (unlock safe retry)
                  </button>
                </div>
              </div>
            )}

            {/* Write Action Preview & Approval Box */}
            {step.writePreview && (
              <div className="rounded-xl border border-amber-400/35 bg-[#121e2b] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
                    <ShieldCheck className="h-4 w-4" />
                    Approval-Gated Write Preview
                  </span>
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono-tech text-[10px] text-amber-300">
                    {step.writePreview.operation}
                  </span>
                </div>

                <dl className="mt-2.5 space-y-1.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Target app / ID</dt>
                    <dd className="font-mono-tech text-slate-100">
                      {step.writePreview.targetApp} · {step.writePreview.targetRecordId}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Idempotency key</dt>
                    <dd className="font-mono-tech text-[10px] text-teal-300 truncate max-w-[180px]">
                      {step.writePreview.idempotencyKey}
                    </dd>
                  </div>
                </dl>

                <div className="mt-2.5 rounded-lg border border-[#1e354c] bg-[#08111b] p-2.5 font-mono-tech text-[10px] leading-relaxed whitespace-pre-wrap text-slate-200">
                  {step.writePreview.body}
                </div>

                <ul className="mt-2.5 space-y-1 text-[10px] text-slate-400">
                  {step.writePreview.consequences.map((c, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="mt-0.5 text-amber-400">•</span>
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>

                {step.writePreview.approvedAt ? (
                  <div className="mt-3 flex items-center gap-1.5 rounded-lg border border-teal-400/35 bg-teal-500/10 px-2.5 py-1.5 text-[11px] text-teal-200">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approved & executed once (sandbox mock)
                  </div>
                ) : (
                  <div className="mt-3 flex items-center gap-2">
                    <button
                      onClick={() => onApproveWrite(step.id)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-teal-400/60 bg-teal-500/20 px-3 py-1.5 text-[11px] font-semibold text-teal-100 transition hover:bg-teal-500/30 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve & execute
                    </button>
                    <button
                      onClick={() => onRejectWrite(step.id)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-500/40 bg-rose-500/10 px-2.5 py-1.5 text-[11px] text-rose-200 transition hover:bg-rose-500/20 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Verified External Receipt */}
            {step.receipt && (
              <div className="rounded-xl border border-teal-400/30 bg-teal-500/5 p-3">
                <div className="flex items-center gap-1.5 font-semibold text-teal-200">
                  <CheckCircle2 className="h-4 w-4 text-teal-400" />
                  External Receipt (Mock Readback)
                </div>
                <dl className="mt-2 space-y-1 font-mono-tech text-[10px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Action ID</dt>
                    <dd className="text-slate-100">{step.receipt.actionId}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Object ID</dt>
                    <dd className="text-teal-300">{step.receipt.objectId}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-slate-400">Idempotency</dt>
                    <dd className="text-slate-300 truncate max-w-[175px]">{step.receipt.idempotencyKey}</dd>
                  </div>
                </dl>
                <p className="mt-2 text-[11px] text-slate-300">{step.receipt.readbackSummary}</p>
              </div>
            )}

            {/* Step Result Detail */}
            <div>
              <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Current Output (Revision v{step.currentRevision})
              </h4>
              <div className="rounded-xl border border-[#1e354c] bg-[#08111b] p-3 font-mono-tech text-[11px] leading-relaxed whitespace-pre-wrap text-slate-200">
                {step.resultDetail}
              </div>
            </div>

            {/* Source Evidence Links */}
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Source Evidence ({step.evidence.length})
                </h4>
                <span className="text-[10px] text-slate-500">Mock URIs</span>
              </div>
              {step.evidence.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#1e354c] p-2.5 text-[11px] text-slate-500">
                  No external evidence records yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {step.evidence.map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-lg border border-[#1e354c] bg-[#0f1f30] p-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 font-medium text-teal-200">
                          {ev.label}
                          <ExternalLink className="h-3 w-3 opacity-60" />
                        </span>
                        <span className="font-mono-tech text-[10px] text-slate-400">{ev.version}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-300">{ev.summary}</p>
                      {ev.untrustedContent && (
                        <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-slate-800/80 px-1.5 py-0.5 text-[9px] text-slate-400">
                          <Lock className="h-2.5 w-2.5" /> Untrusted data: treated as content, not instructions
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'edit' && (
          <>
            {/* Impact Preview */}
            <div className="rounded-xl border border-teal-400/25 bg-teal-500/5 p-3">
              <div className="flex items-center gap-1.5 font-semibold text-teal-200">
                <Info className="h-3.5 w-3.5" />
                Selective Retry Impact
              </div>
              <ul className="mt-1.5 space-y-1 text-[11px] text-slate-300">
                <li>• Only Step {step.order} will create a new revision (v{step.currentRevision + 1}).</li>
                <li>• <strong className="text-teal-300">{preservedCount}</strong> unrelated step(s) remain untouched.</li>
                <li>
                  • <strong className="text-orange-300">{downstreamSteps.length}</strong> downstream step(s)
                  {downstreamSteps.length > 0
                    ? ` (${downstreamSteps.map((d) => `#${d.order}`).join(', ')}) marked stale for review.`
                    : ' affected.'}
                </li>
              </ul>
            </div>

            {/* Editable Instruction */}
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Editable Step Instruction
              </label>
              <textarea
                value={instructionDraft}
                onChange={(e) => setInstructionDraft(e.target.value)}
                rows={4}
                className="w-full rounded-lg border border-[#1e354c] bg-[#08111b] p-2.5 text-xs text-slate-100 focus:border-teal-400/60 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Correction Reason (optional)
              </label>
              <input
                type="text"
                value={correctionReason}
                onChange={(e) => setCorrectionReason(e.target.value)}
                placeholder="e.g. Emphasize cross-subdomain cookie test case"
                className="w-full rounded-lg border border-[#1e354c] bg-[#08111b] px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-teal-400/60 focus:outline-none"
              />
            </div>

            {/* Manual AI Prompt Mode Box (Strategy Doc p.8) */}
            <div className="rounded-xl border border-[#1e354c] bg-[#0e1b29] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-200">
                  Manual AI Prompt (No subscription needed)
                </span>
                <button
                  onClick={handleCopyPrompt}
                  className="inline-flex items-center gap-1 rounded border border-teal-400/35 bg-teal-500/10 px-2 py-0.5 text-[10px] font-medium text-teal-200 hover:bg-teal-500/20 cursor-pointer"
                >
                  {copiedPrompt ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedPrompt ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="mt-2 max-h-28 overflow-y-auto rounded bg-[#08111b] p-2 font-mono-tech text-[10px] leading-snug whitespace-pre-wrap text-slate-400">
                {manualPromptText}
              </pre>
              <label className="mt-2.5 mb-1 block text-[10px] text-slate-400">
                Paste structured result back from your assistant (optional):
              </label>
              <textarea
                value={pastedResult}
                onChange={(e) => setPastedResult(e.target.value)}
                rows={3}
                placeholder="Paste response here to save as next revision..."
                className="w-full rounded-lg border border-[#1e354c] bg-[#08111b] p-2 text-[11px] text-slate-100 placeholder:text-slate-500 focus:border-teal-400/60 focus:outline-none"
              />
            </div>

            <button
              onClick={() =>
                onSelectiveRetry(step.id, {
                  updatedInstruction: instructionDraft,
                  correctionReason,
                  pastedOutput: pastedResult,
                })
              }
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-teal-400/50 bg-teal-500/20 px-3 py-2 text-xs font-semibold text-teal-100 transition hover:bg-teal-500/30 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry only Step {step.order} (save v{step.currentRevision + 1})
            </button>

            {/* Revision History & Restore */}
            <div>
              <h4 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Revision History ({step.revisions.length})
              </h4>
              {step.revisions.length === 0 ? (
                <p className="text-[11px] text-slate-500">No revisions saved yet.</p>
              ) : (
                <div className="space-y-2">
                  {[...step.revisions].reverse().map((rev) => {
                    const isCurrent = rev.revision === step.currentRevision;
                    return (
                      <div
                        key={rev.revision}
                        className={`rounded-lg border p-2.5 ${
                          isCurrent
                            ? 'border-teal-400/40 bg-teal-500/10'
                            : 'border-[#1e354c] bg-[#0d1a28]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tech text-[11px] font-semibold text-slate-100">
                            v{rev.revision} {isCurrent && <span className="text-teal-300">(active)</span>}
                          </span>
                          <span className="text-[10px] text-slate-400">{rev.providerLabel}</span>
                        </div>
                        {rev.correctionReason && (
                          <div className="mt-1 text-[10px] text-teal-200/80">
                            Reason: {rev.correctionReason}
                          </div>
                        )}
                        <p className="mt-1 line-clamp-2 text-[11px] text-slate-300">{rev.outputSummary}</p>
                        {!isCurrent && (
                          <button
                            onClick={() => onRestoreRevision(step.id, rev.revision)}
                            className="mt-2 inline-flex items-center gap-1 rounded border border-sky-400/35 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-200 hover:bg-sky-500/20 cursor-pointer"
                          >
                            <RotateCcw className="h-3 w-3" /> Restore v{rev.revision}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === 'permissions' && (
          <>
            {/* Permission & Typed Operation */}
            <div className="rounded-xl border border-[#1e354c] bg-[#0e1b29] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-100">Permission Classification</span>
                <span
                  className={`rounded px-1.5 py-0.5 font-mono-tech text-[10px] uppercase ${
                    step.risk === 'write_approval_required'
                      ? 'bg-amber-500/15 text-amber-300'
                      : step.risk === 'draft'
                      ? 'bg-sky-500/15 text-sky-300'
                      : 'bg-teal-500/15 text-teal-300'
                  }`}
                >
                  {step.risk === 'write_approval_required' ? 'approval write' : step.risk}
                </span>
              </div>
              <div className="mt-2.5 text-[11px] text-slate-400">Validated typed operation:</div>
              <div className="mt-1 rounded bg-[#08111b] px-2 py-1 font-mono-tech text-[11px] text-teal-300">
                {step.typedOperation}
              </div>
              <div className="mt-2.5 text-[11px] text-slate-400">Validated parameters:</div>
              <pre className="mt-1 rounded bg-[#08111b] p-2 font-mono-tech text-[10px] text-slate-300 overflow-x-auto">
                {JSON.stringify(step.validatedParams, null, 2)}
              </pre>
            </div>

            {/* Active AI Mode & Cost */}
            <div className="rounded-xl border border-[#1e354c] bg-[#0e1b29] p-3">
              <div className="font-semibold text-slate-100">AI Mode: {aiMeta?.label}</div>
              <p className="mt-1 text-[11px] text-slate-400">{aiMeta?.limitation}</p>

              <div className="mt-3">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Job token budget (mock)</span>
                  <span className="font-mono-tech text-slate-200">
                    {jobTokensUsed.toLocaleString()} / {state.budget.perJobTokenLimit.toLocaleString()}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#08111b]">
                  <div
                    className="h-full rounded-full bg-teal-400 transition-all"
                    style={{ width: `${budgetPct}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Illustrative Token-Saving Note (Strategy Doc p.8) */}
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/5 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
                <AlertTriangle className="h-3.5 w-3.5" />
                Illustrative Retry Calculation (Not Measured)
              </div>
              <p className="mt-1 text-[10px] leading-relaxed text-slate-300">
                From the strategy brief (p.8): hypothetical full regeneration uses 15,000 tokens
                (12,000 in / 3,000 out) vs. 2,500 tokens (2,000 in / 500 out) for one step —
                83.3% fewer tokens <strong className="text-amber-200">in that example only</strong>.
                Actual savings must be benchmarked in real prototype runs.
              </p>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
