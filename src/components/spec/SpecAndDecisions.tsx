import { BookMarked, AlertTriangle, CheckCircle2, Milestone } from 'lucide-react';
import { ROADMAP_STAGES, SPEC_DIFFERENCES } from '../../data/seedData';

const NAMING_OPTIONS = [
  { name: 'Nexora', concept: 'Next-generation developer workspace.' },
  { name: 'Orqbit', concept: 'Orchestration + orbit: all your tools connected. (Discussion favorite)' },
  { name: 'Synvex', concept: 'Synchronized AI-powered workflows.' },
  { name: 'DevNexus', concept: 'Central hub for developer tools.' },
  { name: 'AxionFlow', concept: 'Intelligent automation and execution.' },
  { name: 'Vyntra', concept: 'Short, futuristic and brandable.' },
];

export function SpecAndDecisions() {
  return (
    <div className="h-full overflow-y-auto p-5">
      <div className="mx-auto max-w-6xl space-y-6">
        <div>
          <div className="flex items-center gap-2">
            <BookMarked className="h-5 w-5 text-teal-400" />
            <h1 className="text-lg font-semibold text-white">
              Source Documents Cross-Reference & Open Decisions
            </h1>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Traceability matrix comparing{' '}
            <span className="font-mono-tech text-slate-200">docs/RepoSathi_Product_Research_and_Strategy.pdf</span>{' '}
            (23 Dec 2026) and{' '}
            <span className="font-mono-tech text-slate-200">docs/RepoSathi_Discussion_28_December_2026.pdf</span>{' '}
            (28 Dec 2026). Original PDFs remain untouched.
          </p>
        </div>

        {/* Cross-reference Differences */}
        <section className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4">
          <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <AlertTriangle className="h-4 w-4 text-amber-400" /> Differences & Unresolved Decisions
          </h2>
          <div className="space-y-3">
            {SPEC_DIFFERENCES.map((item) => (
              <div
                key={item.topic}
                className="rounded-lg border border-[#1e354c] bg-[#08111b] p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-white">{item.topic}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      item.status === 'unresolved'
                        ? 'bg-amber-500/15 text-amber-300'
                        : item.status === 'divergent'
                        ? 'bg-orange-500/15 text-orange-300'
                        : 'bg-teal-500/15 text-teal-300'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-2 text-[11px]">
                  <div className="rounded border border-[#1e354c]/70 bg-[#0d1a28] p-2.5">
                    <div className="mb-1 font-semibold text-slate-400">Strategy Brief (23 Dec)</div>
                    <p className="text-slate-300">{item.strategyDoc}</p>
                  </div>
                  <div className="rounded border border-[#1e354c]/70 bg-[#0d1a28] p-2.5">
                    <div className="mb-1 font-semibold text-slate-400">Discussion Recap (28 Dec)</div>
                    <p className="text-slate-300">{item.discussionDoc}</p>
                  </div>
                </div>
                <div className="mt-2 text-[11px] text-teal-200/90">
                  <strong>Handled in this prototype:</strong> {item.resolutionInBuild}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Naming Brainstorm Note */}
        <section className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Naming Brainstorm (No Final Name Selected)
            </h2>
            <span className="text-[11px] text-slate-400">
              Proposed tagline: <em className="text-teal-300">“One prompt. Every tool.”</em>
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {NAMING_OPTIONS.map((opt) => (
              <div
                key={opt.name}
                className={`rounded-lg border p-2.5 text-xs ${
                  opt.name === 'Orqbit'
                    ? 'border-teal-400/40 bg-teal-500/10'
                    : 'border-[#1e354c] bg-[#08111b]'
                }`}
              >
                <div className="font-semibold text-white">{opt.name}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">{opt.concept}</div>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-[10px] text-slate-500">
            Domains, trademarks, and existing uses must be verified before adopting a final brand name.
          </p>
        </section>

        {/* MVP vs Not-for-MVP */}
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-teal-400/30 bg-[#0d1a28] p-4">
            <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-teal-300">
              <CheckCircle2 className="h-4 w-4" /> In MVP Scope (Strategy Doc p.11)
            </h2>
            <ul className="space-y-1.5 text-xs text-slate-300">
              <li>• Two genuine connections: GitHub + independent tracker (e.g. Linear).</li>
              <li>• Connection dashboard, scopes, read-only default.</li>
              <li>• Prompt-to-plan workspace for bug investigation → drafted update.</li>
              <li>• Typed validated calls, source links, write preview & approval.</li>
              <li>• Edit, selective retry, restore last output, resume, reconcile.</li>
              <li>• Manual AI mode + static recipes + one API adapter.</li>
              <li>• Persistent audit log & Markdown/JSON export.</li>
            </ul>
          </div>
          <div className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Explicitly Excluded from MVP
            </h2>
            <ul className="space-y-1.5 text-xs text-slate-400">
              <li>• Universal app support or broad connector marketplace.</li>
              <li>• Fully autonomous deployments or arbitrary desktop control.</li>
              <li>• Managing other products&apos; billing or consumer quota bypass.</li>
              <li>• Private enterprise SSO/compliance integrations.</li>
              <li>• Voice / audio dictation mode (future phase only).</li>
            </ul>
          </div>
        </section>

        {/* Development Roadmap */}
        <section className="rounded-xl border border-[#1e354c] bg-[#0d1a28] p-4">
          <h2 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <Milestone className="h-4 w-4 text-teal-400" /> Development Roadmap (Strategy Doc p.14)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#1e354c] text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-2 pr-3">Stage</th>
                  <th className="py-2 pr-3">Deliverable</th>
                  <th className="py-2 pr-3">Gate to advance</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e354c]/60">
                {ROADMAP_STAGES.map((row) => (
                  <tr key={row.stage}>
                    <td className="py-2.5 pr-3 font-medium text-white whitespace-nowrap">{row.stage}</td>
                    <td className="py-2.5 pr-3 text-slate-300">{row.deliverable}</td>
                    <td className="py-2.5 pr-3 text-slate-400">{row.gate}</td>
                    <td className="py-2.5 whitespace-nowrap">
                      <span className="rounded border border-[#1e354c] bg-[#08111b] px-2 py-0.5 text-[10px] text-teal-300">
                        {row.state}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
