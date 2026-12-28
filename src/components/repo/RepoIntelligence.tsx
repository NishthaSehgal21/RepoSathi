import { useState } from 'react';
import {
  ArrowRight,
  FileCode2,
  GitBranch,
  GitCommitHorizontal,
  AlertCircle,
  BookOpen,
  Webhook,
  CheckCircle2,
  ShieldCheck,
  Globe,
} from 'lucide-react';
import type { WorkspaceState } from '../../types/workspace';
import { MockBadge } from '../common/MockBadge';

interface RepoIntelligenceProps {
  state: WorkspaceState;
  onSimulateWebhook: () => void;
}

export function RepoIntelligence({
  state,
  onSimulateWebhook,
}: RepoIntelligenceProps) {
  const [selectedPath, setSelectedPath] = useState(
    state.repoFiles[1]?.path ?? state.repoFiles[0]?.path
  );

  const selectedFile =
    state.repoFiles.find((f) => f.path === selectedPath) ?? state.repoFiles[0];
  const latestCommit = state.commits[0];
  const missingTestsCount = state.repoFiles.filter((f) => f.status === 'missing_tests').length;
  const missingDocsCount = state.repoFiles.filter((f) => f.status === 'missing_docs').length;

  return (
    <div className="h-full overflow-y-auto p-5">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold text-white">
                AI Project Assistant — Repository Intelligence
              </h1>
              <MockBadge label="Simulated Repo" />
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Understands repository structure, file relationships, missing test/doc evidence,
              and incremental push webhook updates (Discussion Doc p.1–2, Strategy Doc p.5).
            </p>
          </div>
          <button
            onClick={onSimulateWebhook}
            className="inline-flex items-center gap-1.5 rounded-lg border border-teal-400/45 bg-teal-500/15 px-3 py-2 text-xs font-semibold text-teal-100 transition hover:bg-teal-500/25 cursor-pointer"
          >
            <Webhook className="h-4 w-4" />
            Simulate GitHub Push Webhook
          </button>
        </div>

        {/* Incremental Webhook Flow Ribbon (Discussion Doc p.1) */}
        <div className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-200">
              Incremental Analysis Flow (efficiency principle: focus on changed files only)
            </span>
            <span className="font-mono-tech text-[11px] text-teal-300">
              HEAD: {state.selectedProject.repo}@{state.selectedProject.commitSha}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {[
              { label: 'Code push', sub: `Commit ${latestCommit?.shortSha ?? 'n/a'}` },
              { label: 'GitHub webhook', sub: 'Push event received (mock)' },
              { label: 'Code analysis', sub: `${latestCommit?.changedFiles.length ?? 0} changed file(s) scanned` },
              { label: 'Updated context', sub: `${latestCommit?.unchangedFilesPreserved ?? 0} unchanged kept cached` },
            ].map((node, i, arr) => (
              <div key={node.label} className="flex items-center gap-2">
                <div className="rounded-lg border border-teal-400/30 bg-[#08111b] px-3 py-2">
                  <div className="font-semibold text-teal-200">{node.label}</div>
                  <div className="text-[10px] text-slate-400">{node.sub}</div>
                </div>
                {i < arr.length - 1 && <ArrowRight className="h-4 w-4 text-teal-400/60" />}
              </div>
            ))}
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-3.5">
            <div className="text-[11px] text-slate-400">Indexed Mock Files</div>
            <div className="mt-1 font-mono-tech text-xl font-semibold text-white">
              {state.repoFiles.length}
            </div>
          </div>
          <div className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-3.5">
            <div className="text-[11px] text-slate-400">Missing Test Evidence</div>
            <div className="mt-1 font-mono-tech text-xl font-semibold text-amber-300">
              {missingTestsCount}
            </div>
          </div>
          <div className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-3.5">
            <div className="text-[11px] text-slate-400">Missing / Stale Docs</div>
            <div className="mt-1 font-mono-tech text-xl font-semibold text-orange-300">
              {missingDocsCount}
            </div>
          </div>
          <div className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-3.5">
            <div className="text-[11px] text-slate-400">Webhook Commits Logged</div>
            <div className="mt-1 font-mono-tech text-xl font-semibold text-teal-300">
              {state.commits.length}
            </div>
          </div>
        </div>

        {/* Interactive File Tree & Relationship Detail */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4 lg:col-span-6">
            <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <FileCode2 className="h-4 w-4 text-teal-400" /> Repository Structure (Mock Tree)
            </h2>
            <div className="space-y-1.5">
              {state.repoFiles.map((file) => {
                const active = file.path === selectedFile.path;
                return (
                  <button
                    key={file.path}
                    onClick={() => setSelectedPath(file.path)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition cursor-pointer ${
                      active
                        ? 'border-teal-400/50 bg-teal-500/10'
                        : 'border-[#1e354c] bg-[#08111b] hover:border-slate-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono-tech text-xs text-slate-100">
                        {file.path}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {file.category} · SHA {file.lastCommitSha}
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        file.status === 'changed_incremental'
                          ? 'bg-sky-500/15 text-sky-300'
                          : file.status === 'missing_tests'
                          ? 'bg-amber-500/15 text-amber-300'
                          : file.status === 'missing_docs'
                          ? 'bg-orange-500/15 text-orange-300'
                          : 'bg-teal-500/15 text-teal-300'
                      }`}
                    >
                      {file.status === 'changed_incremental'
                        ? 'Incremental'
                        : file.status === 'missing_tests'
                        ? 'Needs test'
                        : file.status === 'missing_docs'
                        ? 'Needs docs'
                        : 'Analyzed'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-4 lg:col-span-6">
            {/* Selected File Intelligence */}
            <div className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-mono-tech text-sm font-semibold text-white">
                  {selectedFile.path}
                </h3>
                <span className="font-mono-tech text-[10px] text-teal-300">
                  {selectedFile.linesCount} lines · {selectedFile.lastCommitSha}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {selectedFile.summary}
              </p>

              <div className="mt-3">
                <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Related Files / Dependencies
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedFile.relatedPaths.map((rel) => (
                    <button
                      key={rel}
                      onClick={() => setSelectedPath(rel)}
                      className="rounded border border-[#1e354c] bg-[#08111b] px-2 py-1 font-mono-tech text-[10px] text-teal-300 hover:border-teal-400/50 cursor-pointer"
                    >
                      {rel}
                    </button>
                  ))}
                </div>
              </div>

              {selectedFile.status === 'missing_tests' && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
                  <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>Missing test evidence flagged for cross-subdomain OAuth callback behavior.</span>
                </div>
              )}
              {selectedFile.status === 'missing_docs' && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-orange-400/30 bg-orange-500/10 p-2.5 text-[11px] text-orange-200">
                  <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>Documentation gap: README.md does not cover reverse-proxy cookie headers.</span>
                </div>
              )}
            </div>

            {/* Recent Push Events */}
            <div className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4">
              <h3 className="mb-2.5 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
                <GitCommitHorizontal className="h-4 w-4 text-teal-400" /> Recent Push Events
              </h3>
              <div className="space-y-2.5">
                {state.commits.slice(0, 4).map((c) => (
                  <div
                    key={c.sha}
                    className="rounded-lg border border-[#1e354c] bg-[#08111b] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech text-[11px] font-semibold text-teal-300">
                        {c.shortSha}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                        <CheckCircle2 className="h-3 w-3 text-teal-400" />
                        {c.unchangedFilesPreserved} cached
                      </span>
                    </div>
                    <div className="mt-1 font-medium text-slate-100">{c.message}</div>
                    <p className="mt-1 text-[11px] text-slate-400">{c.impactSummary}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* GitHub Connection Methods Reference (Discussion Doc p.1–2) */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-teal-400/35 bg-[#0d1a28] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldCheck className="h-4 w-4 text-teal-400" />
                Option B: GitHub App (Recommended)
              </span>
              <span className="rounded bg-teal-500/20 px-2 py-0.5 text-[10px] font-semibold uppercase text-teal-300">
                Recommended
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-300">
              Official GitHub App installation — never asks for developer passwords or cookies.
            </p>
            <ol className="mt-2.5 space-y-1 text-[11px] text-slate-400 list-decimal list-inside">
              <li>Start GitHub App installation from workspace.</li>
              <li>Authorize selected repositories & required read-only permissions.</li>
              <li>Store installation ID server-side; mint short-lived tokens.</li>
              <li>Receive push webhooks for incremental code analysis.</li>
            </ol>
          </div>

          <div className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                <Globe className="h-4 w-4 text-slate-400" />
                Option A: Public GitHub URL
              </span>
              <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium uppercase text-slate-400">
                Public only
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-300">
              Paste a public repo or profile URL to inspect via GitHub REST APIs:
            </p>
            <div className="mt-2.5 space-y-1.5 font-mono-tech text-[10px] text-slate-300">
              <div className="flex items-center gap-2 rounded bg-[#08111b] px-2.5 py-1.5">
                <GitBranch className="h-3 w-3 text-teal-400" />
                GET /users/{'{username}'}/repos
              </div>
              <div className="flex items-center gap-2 rounded bg-[#08111b] px-2.5 py-1.5">
                <GitBranch className="h-3 w-3 text-teal-400" />
                GET /repos/{'{owner}'}/{'{repo}'}/contents
              </div>
              <div className="flex items-center gap-2 rounded bg-[#08111b] px-2.5 py-1.5">
                <GitBranch className="h-3 w-3 text-teal-400" />
                GET /repos/{'{owner}'}/{'{repo}'}/commits
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
