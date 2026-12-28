import { useState } from 'react';
import { Download, FileJson, FileText, CheckCircle2, ScrollText } from 'lucide-react';
import type { ActivityEvent, WorkspaceState } from '../../types/workspace';
import { generateJsonExport, generateMarkdownExport } from '../../utils/exportUtils';
import { MockBadge } from '../common/MockBadge';

interface ActivityAndExportProps {
  state: WorkspaceState;
  onDownloadMarkdown: () => void;
  onDownloadJson: () => void;
}

export function ActivityAndExport({
  state,
  onDownloadMarkdown,
  onDownloadJson,
}: ActivityAndExportProps) {
  const [filter, setFilter] = useState<'all' | ActivityEvent['category']>('all');
  const [previewMode, setPreviewMode] = useState<'markdown' | 'json'>('markdown');

  const events =
    filter === 'all'
      ? state.activityLog
      : state.activityLog.filter((e) => e.category === filter);

  const receipts = state.workflow.steps
    .map((s) => s.receipt)
    .filter((r): r is NonNullable<typeof r> => Boolean(r));

  const exportPreview =
    previewMode === 'markdown'
      ? generateMarkdownExport(state)
      : generateJsonExport(state);

  return (
    <div className="h-full overflow-y-auto p-5">
      <div className="mx-auto max-w-6xl space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold text-white">Activity Log, Receipts & Export</h1>
              <MockBadge label="Persisted Locally" />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Persistent audit trail and Markdown/JSON export including source versions, accepted revisions, and action receipts (Acceptance Test #7).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onDownloadMarkdown}
              className="inline-flex items-center gap-1.5 rounded-lg border border-teal-400/45 bg-teal-500/15 px-3 py-2 text-xs font-semibold text-teal-100 hover:bg-teal-500/25 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" /> Export Markdown (.md)
            </button>
            <button
              onClick={onDownloadJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#1e354c] bg-[#0f1f30] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-teal-400/50 cursor-pointer"
            >
              <FileJson className="h-3.5 w-3.5 text-teal-400" /> Export JSON (.json)
            </button>
          </div>
        </div>

        {/* Receipt Ledger */}
        <section className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4">
          <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <CheckCircle2 className="h-4 w-4 text-teal-400" /> Verified Action Receipts ({receipts.length})
          </h2>
          {receipts.length === 0 ? (
            <p className="text-xs text-slate-400">No receipts recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#1e354c] text-[10px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-2 pr-3">Action ID</th>
                    <th className="py-2 pr-3">App / Operation</th>
                    <th className="py-2 pr-3">Target</th>
                    <th className="py-2 pr-3">Object ID</th>
                    <th className="py-2 pr-3">Idempotency Key</th>
                    <th className="py-2">Readback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e354c]/60 font-mono-tech text-[11px]">
                  {receipts.map((r) => (
                    <tr key={r.actionId} className="text-slate-200">
                      <td className="py-2 pr-3 text-teal-300">{r.actionId}</td>
                      <td className="py-2 pr-3">{r.app} · {r.operation}</td>
                      <td className="py-2 pr-3">{r.targetRecordId}</td>
                      <td className="py-2 pr-3">{r.objectId}</td>
                      <td className="py-2 pr-3 text-slate-400">{r.idempotencyKey}</td>
                      <td className="py-2 text-teal-300">{r.readbackVerified ? 'verified' : 'pending'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Split: Audit Log & Live Export Preview */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4 lg:col-span-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <ScrollText className="h-4 w-4 text-teal-400" /> Audit Log ({events.length})
              </h2>
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value as 'all' | ActivityEvent['category'])}
                className="rounded border border-[#1e354c] bg-[#08111b] px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
              >
                <option value="all">All events</option>
                <option value="workflow">Workflow</option>
                <option value="context">Context</option>
                <option value="approval">Approval</option>
                <option value="retry">Retry</option>
                <option value="reconcile">Reconcile</option>
                <option value="restore">Restore</option>
                <option value="webhook">Webhook</option>
                <option value="security">Security</option>
                <option value="export">Export</option>
              </select>
            </div>

            <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {events.map((evt) => (
                <div
                  key={evt.id}
                  className="rounded-lg border border-[#1e354c] bg-[#08111b] p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-100">{evt.title}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[9px] uppercase font-semibold ${
                        evt.severity === 'success'
                          ? 'bg-teal-500/15 text-teal-300'
                          : evt.severity === 'warning'
                          ? 'bg-amber-500/15 text-amber-300'
                          : evt.severity === 'error'
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {evt.category}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-400">{evt.detail}</p>
                  <div className="mt-1 font-mono-tech text-[10px] text-slate-500">
                    {new Date(evt.timestamp).toLocaleString()} · actor: {evt.actor}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4 lg:col-span-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Live Export Preview
              </h2>
              <div className="inline-flex rounded-lg border border-[#1e354c] bg-[#08111b] p-0.5">
                <button
                  onClick={() => setPreviewMode('markdown')}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] cursor-pointer ${
                    previewMode === 'markdown' ? 'bg-teal-500/15 text-teal-200' : 'text-slate-400'
                  }`}
                >
                  <FileText className="h-3 w-3" /> Markdown
                </button>
                <button
                  onClick={() => setPreviewMode('json')}
                  className={`inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] cursor-pointer ${
                    previewMode === 'json' ? 'bg-teal-500/15 text-teal-200' : 'text-slate-400'
                  }`}
                >
                  <FileJson className="h-3 w-3" /> JSON
                </button>
              </div>
            </div>

            <pre className="max-h-[420px] overflow-auto rounded-lg border border-[#1e354c] bg-[#08111b] p-3 font-mono-tech text-[10px] leading-relaxed text-slate-300">
              {exportPreview}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
