import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Copy, ExternalLink, Loader2, RefreshCw, X } from 'lucide-react';
import { listOllamaModels, loadAISettings, saveAISettings } from '../../services/aiProviders';
import { OllamaMark } from './BrandIcons';

interface LocalAISetupModalProps {
  open: boolean;
  onClose: () => void;
  ollamaOnline: boolean | null;
  onOllamaStatus: (online: boolean) => void;
}

const MODEL_TAG = 'qwen2.5-coder:7b';
const OLLAMA_DOWNLOAD_URL = 'https://ollama.com/download';
const MODEL_LIBRARY_URL = 'https://ollama.com/library/qwen2.5-coder:7b';

function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-[#262626] bg-[#070707] px-3 py-2 text-[#f5f5f5]">
      <code className="min-w-0 flex-1 overflow-x-auto whitespace-pre font-mono-code text-[11.5px]">
        {command}
      </code>
      <button
        type="button"
        onClick={() => void handleCopy()}
        className="inline-flex h-7 shrink-0 items-center gap-1 rounded border border-[#333333] bg-[#1c1c1c] px-2 text-[11px] font-medium text-[#e5e5e5] hover:bg-[#2a2a2a] cursor-pointer"
      >
        {copied ? <Check className="h-3 w-3 text-[#fafafa]" /> : <Copy className="h-3 w-3" />}
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}

export function LocalAISetupModal({
  open,
  onClose,
  ollamaOnline,
  onOllamaStatus,
}: LocalAISetupModalProps) {
  const [os, setOs] = useState<'windows' | 'unix'>('windows');
  const [checking, setChecking] = useState(false);
  const [checkMsg, setCheckMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!open) return null;

  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://reposathi.vercel.app';

  const serveCommand =
    os === 'windows'
      ? `$env:OLLAMA_ORIGINS="${origin}"; ollama serve`
      : `OLLAMA_ORIGINS="${origin}" ollama serve`;

  const pullCommand = `ollama pull ${MODEL_TAG}`;

  const handleCheck = async () => {
    setChecking(true);
    setCheckMsg(null);
    try {
      const settings = loadAISettings();
      const baseUrl = settings.ollamaBaseUrl || 'http://127.0.0.1:11434';
      const installed = await listOllamaModels(baseUrl);
      onOllamaStatus(true);
      if (installed.length > 0) {
        if (!settings.ollamaModel || !installed.includes(settings.ollamaModel)) {
          saveAISettings({ ...settings, ollamaModel: installed[0] });
        }
        setCheckMsg({ ok: true, text: `Connected — found: ${installed.join(', ')}` });
      } else {
        setCheckMsg({
          ok: false,
          text: `Ollama is running, but no model is downloaded yet. Run "${pullCommand}".`,
        });
      }
    } catch {
      onOllamaStatus(false);
      setCheckMsg({
        ok: false,
        text: 'Still unreachable on http://127.0.0.1:11434. Make sure step 3 is running in your terminal.',
      });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Setup Local AI"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <OllamaMark className="h-6 w-6 text-slate-900" />
            <div>
              <h2 className="text-[17px] font-bold tracking-[-0.01em] text-slate-900">
                Setup Local AI (Free &amp; Offline)
              </h2>
              <p className="text-[12px] text-slate-500">
                Runs directly on your computer at <span className="font-mono-code">127.0.0.1:11434</span>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close setup modal"
            className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step 1: Download Ollama & same model link */}
        <div className="mt-5 space-y-4 text-[12.5px]">
          <div className="space-y-2">
            <div className="font-semibold text-slate-900">1. Install Ollama &amp; view the model</div>
            <div className="flex flex-wrap gap-2">
              <a
                href={OLLAMA_DOWNLOAD_URL}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[12px] font-semibold text-white cursor-pointer"
                style={{ backgroundColor: 'var(--rs-blue)' }}
              >
                Download Ollama <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={MODEL_LIBRARY_URL}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-[12px] font-semibold text-slate-800 hover:bg-slate-50"
              >
                Model: <span className="font-mono-code">{MODEL_TAG}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="text-[11.5px] text-slate-500">
              Exact same coding model used in RepoSathi (~4.7 GB). Works best on laptops/PCs with 8 GB+ RAM.
            </p>
          </div>

          {/* Step 2: Pull model */}
          <div className="space-y-1.5">
            <div className="font-semibold text-slate-900">2. Download the model</div>
            <CopyCommand command={pullCommand} />
          </div>

          {/* Step 3: Start Ollama with CORS allowed */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">
                3. Start Ollama allowing this site
              </span>
              <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setOs('windows')}
                  className={`rounded px-2 py-0.5 font-medium cursor-pointer ${
                    os === 'windows'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Windows
                </button>
                <button
                  type="button"
                  onClick={() => setOs('unix')}
                  className={`rounded px-2 py-0.5 font-medium cursor-pointer ${
                    os === 'unix'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  macOS / Linux
                </button>
              </div>
            </div>
            <CopyCommand command={serveCommand} />
            <p className="text-[11px] text-slate-500">
              Keep that terminal window open while using Local AI.
            </p>
          </div>

          {/* Step 4: Live check */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              disabled={checking}
              onClick={() => void handleCheck()}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-[12px] font-semibold text-slate-900 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
            >
              {checking ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <RefreshCw className="h-3.5 w-3.5" />
              )}
              Check connection
            </button>
            <span className="inline-flex items-center gap-1.5 text-[12px] text-slate-600">
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor:
                    ollamaOnline === true ? '#16a34a' : ollamaOnline === false ? '#d97706' : '#94a3b8',
                }}
              />
              {ollamaOnline === true
                ? 'Local AI online'
                : ollamaOnline === false
                  ? 'Local AI offline'
                  : 'Not checked yet'}
            </span>
          </div>

          {checkMsg && (
            <div
              className={`rounded-lg border px-3 py-2 text-[11.5px] ${
                checkMsg.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {checkMsg.text}
            </div>
          )}

          {/* Easy fallback for phones / no-install users */}
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-[11.5px] text-slate-600">
            On a phone or don&apos;t want to install Ollama? Turn Local Ollama <strong>Off</strong> and add a free{' '}
            <strong className="text-slate-900">Gemini</strong>,{' '}
            <strong className="text-slate-900">NVIDIA</strong>, or{' '}
            <strong className="text-slate-900">Groq</strong> API key in{' '}
            <Link
              to="/ai-models"
              onClick={onClose}
              className="rs-link"
            >
              AI Models
            </Link>
            .
          </div>
        </div>
      </div>
    </div>
  );
}
