import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Copy,
  Info,
  Loader2,
  Sparkles,
  X,
} from 'lucide-react';
import { DEMO_PROJECTS, TASK_RECIPES } from '../../data/demoWorkspaceData';

interface GeneratePromptModalProps {
  open: boolean;
  onClose: () => void;
  onToast?: (message: string) => void;
}

const EXAMPLE_PROMPTS = [
  'Investigate login redirect loops after OAuth callback and suggest focused regression tests.',
  'Audit changed authentication files against README documentation and propose an update preview.',
  'Review module dependencies for the selected repository and highlight high-impact entry files.',
  'Break down a new rate-limiting requirement into an editable implementation and test checklist.',
];

export function GeneratePromptModal({
  open,
  onClose,
  onToast,
}: GeneratePromptModalProps) {
  const navigate = useNavigate();
  const [taskInput, setTaskInput] = useState('');
  const [repoId, setRepoId] = useState(DEMO_PROJECTS[0].id);
  const [generating, setGenerating] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const selectedRepo =
    DEMO_PROJECTS.find((p) => p.id === repoId) ?? DEMO_PROJECTS[0];

  const handleGenerate = () => {
    const trimmed = taskInput.trim();
    if (!trimmed) {
      setError('Describe your task or select an example prompt first.');
      return;
    }
    setError(null);
    setGenerating(true);
    setGeneratedPrompt(null);

    // Honest client-side structured prompt composer (does NOT claim live AI API execution)
    window.setTimeout(() => {
      const composed = [
        `Repository context: ${selectedRepo.repository} (branch: ${selectedRepo.defaultBranch})`,
        `Goal: ${trimmed}`,
        ``,
        `Instructions:`,
        `1. Inspect relevant modules and cite exact file paths before proposing edits.`,
        `2. Identify affected dependencies, missing tests, and documentation gaps.`,
        `3. Prepare an editable step-by-step plan and preview any external write for explicit approval.`,
        `4. Do NOT execute external actions or commits automatically.`,
      ].join('\n');
      setGeneratedPrompt(composed);
      setGenerating(false);
    }, 320);
  };

  const handleCopy = async () => {
    if (!generatedPrompt) return;
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setCopied(true);
      onToast?.('Prompt copied to clipboard.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onToast?.('Unable to copy automatically; please select and copy manually.');
    }
  };

  const handleContinue = () => {
    const finalPrompt = generatedPrompt ?? taskInput.trim();
    onClose();
    navigate('/command-center', {
      state: { prefillPrompt: finalPrompt },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-[3px]"
      style={{ backgroundColor: 'var(--rs-backdrop)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Generate structured prompt"
        onClick={(e) => e.stopPropagation()}
        className="rs-modal-in flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border"
        style={{
          backgroundColor: 'var(--rs-bg-panel)',
          borderColor: 'var(--rs-gold-border)',
          boxShadow: 'var(--rs-shadow-popover)',
        }}
      >
        {/* Modal Header */}
        <div
          className="flex shrink-0 items-center justify-between gap-3 border-b px-6 py-4"
          style={{
            background: 'var(--rs-hero-bg)',
            borderColor: 'var(--rs-border-default)',
          }}
        >
          <div>
            <span
              className="text-[10px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--rs-gold)' }}
            >
              Prompt Composer
            </span>
            <h2
              className="font-display mt-0.5 text-2xl leading-none"
              style={{ color: 'var(--rs-text-primary)' }}
            >
              Generate Prompt
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Generate Prompt dialog"
            className="rs-focus-ring rs-icon-btn flex h-8 w-8 items-center justify-center rounded-xl border cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {/* Repository Selector */}
          <div>
            <label
              htmlFor="gp-repo"
              className="mb-1.5 block text-xs font-medium"
              style={{ color: 'var(--rs-text-secondary)' }}
            >
              Target repository (frontend project list · DEMO)
            </label>
            <select
              id="gp-repo"
              value={repoId}
              onChange={(e) => setRepoId(e.target.value)}
              className="rs-input h-10 w-full rounded-xl border px-3 text-xs font-medium cursor-pointer"
            >
              {DEMO_PROJECTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.repository} ({p.language})
                </option>
              ))}
            </select>
          </div>

          {/* Large Task Input */}
          <div>
            <label
              htmlFor="gp-task"
              className="mb-1.5 block text-xs font-medium"
              style={{ color: 'var(--rs-text-secondary)' }}
            >
              Describe your engineering task
            </label>
            <textarea
              id="gp-task"
              rows={4}
              value={taskInput}
              onChange={(e) => {
                setTaskInput(e.target.value);
                if (error && e.target.value.trim()) setError(null);
              }}
              placeholder="Explain what you want to investigate, review, plan, or document..."
              className="rs-input min-h-[108px] w-full resize-y rounded-xl border p-3.5 text-sm leading-relaxed"
            />
          </div>

          {/* Quick Recipe Suggestions */}
          <div>
            <span
              className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em]"
              style={{ color: 'var(--rs-text-muted)' }}
            >
              Recipe suggestions
            </span>
            <div className="flex flex-wrap gap-1.5">
              {TASK_RECIPES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    setTaskInput(r.defaultPrompt);
                    setError(null);
                  }}
                  className="rs-focus-ring rs-btn-secondary rounded-full border px-3 py-1 text-[11px] font-medium cursor-pointer"
                >
                  {r.title}
                </button>
              ))}
            </div>
          </div>

          {/* Example Task Prompts */}
          <div>
            <span
              className="mb-1.5 block text-[10px] font-semibold uppercase tracking-[0.12em]"
              style={{ color: 'var(--rs-text-muted)' }}
            >
              Example prompts
            </span>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {EXAMPLE_PROMPTS.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => {
                    setTaskInput(ex);
                    setError(null);
                  }}
                  className="rs-focus-ring rs-card-interactive rounded-xl border p-2.5 text-left text-[11px] leading-snug cursor-pointer"
                  style={{
                    backgroundColor: 'var(--rs-bg-raised)',
                    borderColor: 'var(--rs-border-subtle)',
                    color: 'var(--rs-text-secondary)',
                  }}
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border px-3 py-2 text-xs"
              style={{
                backgroundColor: 'var(--rs-st-failed-bg)',
                borderColor: 'var(--rs-st-failed-bd)',
                color: 'var(--rs-st-failed-fg)',
              }}
            >
              {error}
            </div>
          )}

          {/* Honest Structured Prompt Preview */}
          {generatedPrompt && (
            <div
              className="rs-reveal space-y-2 rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--rs-bg-raised)',
                borderColor: 'var(--rs-accent-border)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-xs font-semibold"
                  style={{ color: 'var(--rs-accent)' }}
                >
                  Structured Prompt Preview (Local Template)
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="rs-focus-ring rs-btn-secondary inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-medium cursor-pointer"
                >
                  {copied ? <Check className="h-3 w-3" style={{ color: 'var(--rs-success)' }} /> : <Copy className="h-3 w-3" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre
                className="font-mono-code max-h-48 overflow-auto whitespace-pre-wrap rounded-xl border p-3 text-[11px] leading-relaxed"
                style={{
                  backgroundColor: 'var(--rs-bg-input)',
                  borderColor: 'var(--rs-border-subtle)',
                  color: 'var(--rs-text-primary)',
                }}
              >
                {generatedPrompt}
              </pre>
            </div>
          )}

          <div
            className="flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[11px]"
            style={{
              backgroundColor: 'var(--rs-gold-soft)',
              borderColor: 'var(--rs-gold-border)',
              color: 'var(--rs-text-secondary)',
            }}
          >
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--rs-gold)' }} />
            <span>
              Structured client-side prompt composer — no live AI model API is called yet. Ready to connect to a backend generation endpoint once authorised.
            </span>
          </div>
        </div>

        {/* Footer Actions */}
        <div
          className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t px-6 py-4"
          style={{
            backgroundColor: 'var(--rs-bg-raised)',
            borderColor: 'var(--rs-border-default)',
          }}
        >
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="rs-focus-ring rs-btn-primary inline-flex h-9 items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold disabled:opacity-60 cursor-pointer"
          >
            {generating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Composing...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Generate Prompt
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleContinue}
            disabled={!generatedPrompt && !taskInput.trim()}
            className="rs-focus-ring rs-btn-accent-soft inline-flex h-9 items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold disabled:opacity-45 cursor-pointer"
          >
            Continue to Command Center
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
