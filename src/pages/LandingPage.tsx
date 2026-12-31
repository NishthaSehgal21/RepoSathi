import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Code2, Minus, Plus } from 'lucide-react';
import {
  AsciiDepthMatrix,
  ExplodedArchView,
  MosaicDivider,
  OrbitalTypeStage,
} from '../components/landing/LandingVisuals';
import { CodeBlockText } from '../components/ui/CodeBlockText';

const LEDGER_ROWS = [
  { task: 'SHARE REPO CONTEXT', instead: 'MANUAL COPY-PASTE', result: '@REPO IN 1 CLICK' },
  { task: 'RUN TWO TASKS AT ONCE', instead: '2 SEPARATE TABS', result: 'DUAL AI PARALLEL' },
  { task: 'OFFLINE CODING AI', instead: 'PAID API ONLY', result: 'LOCAL OLLAMA FREE' },
  { task: 'DEBUG UI SCREENSHOTS', instead: 'DESCRIBE IN TEXT', result: 'CTRL+V PHOTO' },
  { task: 'API KEY STORAGE', instead: 'UPLOADED TO SERVER', result: 'BROWSER ONLY' },
  { task: 'PUSH TO GITHUB', instead: 'AUTO-OVERWRITE RISK', result: 'MANUAL / CONFIRMED' },
];

const CHAPTERS = [
  {
    code: '001 / @ REPO MENTIONS',
    title: 'Stop copy-pasting files into chat.',
    body: 'Type @ or click @ Repo to attach any imported GitHub repository or opened local folder. RepoSathi loads the real file tree and priority source files automatically — skipping .env files, secrets, binaries, and lockfiles.',
  },
  {
    code: '002 / DUAL AI PARALLEL',
    title: 'Two AIs. Two tasks. One shared chat.',
    body: 'Turn on Dual AI to pair any two models — for example, Local Ollama writing code while Gemini or NVIDIA reviews security and writes tests. Both share the same attached repo files and screenshots and run in parallel.',
  },
  {
    code: '003 / LOCAL + CLOUD MODELS',
    title: 'Free offline Ollama alongside cloud APIs.',
    body: 'Local Ollama is always built in and controlled with an On/Off toggle. Add OpenAI, NVIDIA, Gemini (including AQ.* keys and gemini-4-hydrogen), DeepSeek, OpenRouter, or Groq using your own keys stored strictly in your browser.',
  },
  {
    code: '004 / PHOTO & SCREENSHOT INPUT',
    title: 'Drop or paste UI screenshots straight in.',
    body: 'Click Photo, press Ctrl+V, or drag-and-drop screenshots directly into the composer. Images are resized cleanly before sending to vision-capable models such as NVIDIA VL, OpenAI, or Gemini.',
  },
  {
    code: '005 / PROJECTS & IDE EXPLORER',
    title: 'Inspect, edit, and commit with full clarity.',
    body: 'Browse imported GitHub repositories or local folders in an Explorer tree with multi-tab code viewing, syntax highlighting, line numbers, minimap, and inline file AI questions.',
  },
  {
    code: '006 / MANUAL CONTROL & PRIVACY',
    title: 'Your keys stay local. You control every push.',
    body: 'API keys never enter Supabase Postgres. GitHub write tokens live only in your current tab. Use the Workbench local runner bridge with one-click Git command chips to commit and push on your own terms.',
  },
];

const IDE_FILES: Array<{
  path: string;
  label: string;
  note: string;
  code: string;
}> = [
  {
    path: 'src/pages/HomePage.tsx',
    label: 'DUAL AI + @MENTIONS',
    note: 'Shared repo context across AI 1 and AI 2',
    code: `// HomePage.tsx — Dual AI runs both tasks in parallel
await Promise.allSettled(
  targets.map(async (t) => {
    const reply = await sendBuilderChat({
      providerId: t.resolved.providerId,
      settings: t.resolved.settings,
      messages: [...baseHistory, { role: 'user', content: t.text, images }],
      attachedFiles: fileContexts, // shared @Repo + files
      modelOverride: t.resolved.modelOverride,
    });
    appendMessage('[AI ' + t.lane + '] ' + reply.modelName, reply.content);
  })
);`,
  },
  {
    path: 'src/services/repoContextLoader.ts',
    label: 'SAFE CONTEXT LOADER',
    note: 'Reads real files, skips secrets and binaries',
    code: `// repoContextLoader.ts — Secret & binary safety guards
const IGNORED_SEGMENT_RE =
  /(?:^|\\/)(?:node_modules|\\.git|dist|build|__pycache__)(?:\\/|$)/i;
const SECRET_FILE_RE =
  /(?:^|\\/)(?:\\.env(?:\\.[^/]*)?|.*\\.(?:pem|key|p12)|credentials?\\.[^/]*)$/i;

export function pickPriorityFiles(paths: string[], maxFiles = 8) {
  return paths
    .filter(isTextSourcePath)
    .sort((a, b) => scorePriorityPath(a) - scorePriorityPath(b))
    .slice(0, maxFiles);
}`,
  },
  {
    path: 'src/services/aiProviders.ts',
    label: 'MULTI-PROVIDER CLIENT',
    note: 'Routes Ollama, Gemini Interactions & CORS proxy',
    code: `// aiProviders.ts — Direct Gemini Interactions or allowlisted CORS proxy
if (key.startsWith('AQ.') || /^gemini-4/i.test(model)) {
  return fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ model, input: inputText }),
  });
}
if (AI_PROXY_REQUIRED_HOSTS.has(host)) {
  return sendViaAiProxy(proxyParams);
}`,
  },
  {
    path: 'supabase/functions/ai-proxy/index.ts',
    label: 'STATELESS EDGE PROXY',
    note: 'Auth-gated, SSRF-allowlisted, zero logging',
    code: `// ai-proxy/index.ts — Stateless CORS bridge (never stores keys)
const ALLOWED_HOSTS = new Set([
  'integrate.api.nvidia.com',
  'api.openai.com',
  'api.deepseek.com',
  'openrouter.ai',
  'api.groq.com',
]);
// Requires authenticated Supabase JWT + HTTPS + /chat/completions path`,
  },
];

const CAPABILITIES = [
  {
    index: '01',
    tag: 'LOCAL-FIRST',
    title: 'Offline coding with zero API bills',
    body: 'Ollama runs directly on your hardware at localhost:11434 with an instant On/Off switch in AI Models.',
  },
  {
    index: '02',
    tag: 'DUAL AI',
    title: 'Parallel workflows inside one thread',
    body: 'Assign coding to AI 1 and testing or explanation to AI 2 without re-explaining your repository.',
  },
  {
    index: '03',
    tag: 'MULTIMODAL',
    title: 'Formatted prose, code, and photos',
    body: 'Clean Markdown replies, syntax-colored code blocks with Copy & Apply, plus screenshot paste and drag-drop.',
  },
  {
    index: '04',
    tag: 'CONTROLLED GIT',
    title: 'Real repos, zero surprise pushes',
    body: 'Connect GitHub once via OAuth, inspect real files, or run manual git commands through the local runner bridge.',
  },
];

const FAQS = [
  {
    q: 'Is RepoSathi free to use?',
    a: 'Yes. Using local Ollama on your own computer is free with no API key required. If you want cloud models like NVIDIA, Gemini, OpenAI, Groq, or DeepSeek, you bring your own API key.',
  },
  {
    q: 'Where are my API keys stored?',
    a: 'Your AI API keys are stored strictly in your browser’s localStorage — never uploaded to our Postgres database. When a provider blocks browser CORS (like NVIDIA NIM), requests are forwarded per call through a stateless, authenticated proxy that never logs or saves keys.',
  },
  {
    q: 'How does Dual AI work?',
    a: 'Toggle Dual AI in the top toolbar of the Home workspace. Pick two different models, give each its own task, attach @Repo files or screenshots once, and click Send both to run them in parallel inside the same chat.',
  },
  {
    q: 'Where does my project code live?',
    a: 'Either inside a local folder you open on your PC (edited directly via the browser File System Access API) or on GitHub (read via Projects and committed only when you confirm).',
  },
  {
    q: 'Can I push commits manually from the terminal?',
    a: 'Yes. Open Workbench → Run, start the local bridge with npm run runner, and use the quick-fill Git command chips (git status, git add ., git commit, git push) with your own commit message.',
  },
];

export function LandingPage() {
  const heroWrapRef = useRef<HTMLDivElement>(null);
  const explodeWrapRef = useRef<HTMLDivElement>(null);
  const chapterRefs = useRef<Array<HTMLDivElement | null>>([]);

  const [takeover, setTakeover] = useState(0);
  const [explodeProgress, setExplodeProgress] = useState(0.25);
  const [activeChapter, setActiveChapter] = useState(0);
  const [selectedIdeIdx, setSelectedIdeIdx] = useState(0);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Scroll-camera math driving hero --takeover (0 -> 1) and exploded architecture spread (0 -> 1).
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setTakeover(0);
      setExplodeProgress(1);
      return;
    }

    let rafId = 0;
    const update = () => {
      rafId = 0;
      const vh = window.innerHeight || 800;

      if (heroWrapRef.current) {
        const rect = heroWrapRef.current.getBoundingClientRect();
        const scrollable = Math.max(1, heroWrapRef.current.offsetHeight - vh);
        const progress = Math.max(0, Math.min(1, -rect.top / scrollable));
        setTakeover(progress);
      }

      if (explodeWrapRef.current) {
        const rect = explodeWrapRef.current.getBoundingClientRect();
        const start = vh * 0.92;
        const end = vh * 0.12;
        const p = Math.max(0, Math.min(1, (start - rect.top) / (start - end)));
        setExplodeProgress(p);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Track active scroll-camera chapter for the sticky ASCII depth matrix
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute('data-chapter-idx'));
            if (!Number.isNaN(idx)) setActiveChapter(idx);
          }
        }
      },
      { rootMargin: '-38% 0px -42% 0px', threshold: 0.05 }
    );
    chapterRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const currentChapter = CHAPTERS[activeChapter] ?? CHAPTERS[0];
  const currentIde = IDE_FILES[selectedIdeIdx] ?? IDE_FILES[0];

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#f1eee7] text-[#141414]">
      {/* Floating centered dark navigation pill matching reference video */}
      <header className="pointer-events-none fixed top-4 right-0 left-0 z-50 flex justify-center px-4">
        <nav
          aria-label="Primary"
          className="pointer-events-auto flex h-12 w-full max-w-[760px] items-center justify-between gap-4 rounded-md border border-white/10 bg-[#1a1a1a]/95 px-3 text-[#f1eee7] shadow-[0_12px_32px_rgba(0,0,0,0.28)] backdrop-blur-md"
        >
          <a href="#top" className="flex shrink-0 items-center gap-2 font-mono-code text-[11px] font-semibold tracking-[0.12em] uppercase">
            <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-[#f1eee7] text-[#141414]">
              <Code2 className="h-3.5 w-3.5" strokeWidth={2.4} />
            </span>
            <span className="hidden sm:inline">RepoSathi</span>
          </a>

          <div className="hidden items-center gap-5 font-mono-code text-[10.5px] tracking-[0.12em] text-[#f1eee7]/70 uppercase md:flex">
            <a href="#features" className="transition-colors hover:text-[#f1eee7]">
              Features
            </a>
            <a href="#architecture" className="transition-colors hover:text-[#f1eee7]">
              Architecture
            </a>
            <a href="#capabilities" className="transition-colors hover:text-[#f1eee7]">
              Workspace
            </a>
            <a href="#faq" className="transition-colors hover:text-[#f1eee7]">
              FAQ
            </a>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/login"
              className="hidden rounded-sm px-2.5 py-1.5 font-mono-code text-[10.5px] tracking-[0.1em] text-[#f1eee7]/80 uppercase transition-colors hover:text-[#f1eee7] sm:inline-block"
            >
              Sign in
            </Link>
            <Link
              to="/login"
              className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-[#f1eee7] px-3 font-mono-code text-[10.5px] font-semibold tracking-[0.1em] text-[#141414] uppercase transition-colors hover:bg-white"
            >
              Get started
            </Link>
          </div>
        </nav>
      </header>

      {/* 1. Full-Bleed Scroll-Camera Hero Stage (exact --takeover variable architecture) */}
      <div id="top" ref={heroWrapRef} className="relative h-[165vh] w-full bg-[#f1eee7]">
        <div
          className="group/stage sticky top-0 grid min-h-[100svh] w-full grid-rows-[auto_72vh] overflow-hidden bg-[#f1eee7] lg:h-[100svh] lg:grid-cols-12 lg:grid-rows-1"
          style={{ ['--takeover' as string]: String(takeover) }}
        >
          {/* Left 5-column Content */}
          <div
            className="lp-content-shift relative z-20 flex flex-col justify-center gap-10 px-6 pt-24 pb-10 sm:px-10 lg:col-span-5 lg:gap-12 lg:px-14 lg:pt-20"
            style={{ willChange: 'transform, opacity' }}
          >
            <div className="space-y-5">
              <div className="text-caption-20 text-[#141414]/65">
                Multi-AI Workspace · Local &amp; Cloud
              </div>
              <h1 className="text-headline-20 text-balance text-[44px] text-[#141414] sm:text-[58px] xl:text-[66px]">
                Your repo. Every AI. One workspace.
              </h1>
              <p className="max-w-[44ch] text-[15.5px] leading-[1.6] text-[#141414]/70">
                Mention GitHub or local folders with <span className="font-mono-code text-[13.5px] text-[#141414]">@</span>, run two AIs in parallel inside one chat, paste UI screenshots, and keep your API keys strictly in your browser.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="inline-flex h-11 items-center gap-2 rounded-sm bg-[#141414] px-5 font-mono-code text-[11.5px] font-semibold tracking-[0.12em] text-[#f1eee7] uppercase transition-colors hover:bg-[#2a2a2a]"
              >
                Get started
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/signup"
                className="inline-flex h-11 items-center rounded-sm border border-[#141414]/25 bg-transparent px-5 font-mono-code text-[11.5px] font-semibold tracking-[0.12em] text-[#141414] uppercase transition-colors hover:border-[#141414]"
              >
                Create account
              </Link>
            </div>

            <a
              href="#contrast"
              className="hidden items-center gap-2 font-mono-code text-[10.5px] tracking-[0.14em] text-[#141414]/55 uppercase transition-colors hover:text-[#141414] lg:inline-flex"
            >
              <span>◎ Scroll to dive in</span>
            </a>
          </div>

          {/* Right Low-Key Orbital Visual wiping smoothly into full-bleed scroll takeover via --takeover */}
          <figure className="relative z-10 m-0 h-full w-full overflow-hidden bg-[#232323] lg:static lg:col-span-6 lg:col-start-7 lg:row-start-1">
            <div
              className="lp-takeover-wipe relative h-full w-full overflow-hidden bg-[#181818] lg:absolute lg:inset-0"
              style={{ willChange: 'clip-path' }}
            >
              <div
                className="lp-takeover-shift h-full w-full"
                style={{ willChange: 'transform' }}
              >
                <OrbitalTypeStage />
              </div>
            </div>
          </figure>
        </div>
      </div>

      {/* 2. Warm Stone Editorial Contrast Section (mirrors video 00:02) */}
      <section id="contrast" className="bg-[#f1eee7] px-6 py-24 sm:px-10 lg:px-14 lg:py-28">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-14 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <h2 className="text-headline-20 text-balance text-[36px] text-[#141414] sm:text-[46px]">
              Switching AI tabs breaks your focus. Every single time.
            </h2>
            <p className="mt-4 max-w-[44ch] text-[15px] leading-[1.6] text-[#141414]/65">
              Instead of copying files between browser tabs, pasting half your repo, and losing conversation context, RepoSathi brings your code, models, and runner into one focused surface.
            </p>
            <div className="mt-10 flex items-baseline gap-4">
              <span className="font-sans text-[88px] font-medium leading-none tracking-[-0.05em] text-[#141414] sm:text-[116px]">
                0
              </span>
              <div className="font-mono-code text-[11px] leading-snug tracking-[0.12em] text-[#141414]/65 uppercase">
                Copy-pastes needed
                <br />
                to share repo context
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="overflow-hidden border-t border-[#141414]/20">
              <div className="grid grid-cols-12 border-b border-[#141414]/15 py-2.5 font-mono-code text-[10px] tracking-[0.14em] text-[#141414]/50 uppercase">
                <span className="col-span-5">Workflow</span>
                <span className="col-span-4">Before</span>
                <span className="col-span-3 text-right">RepoSathi</span>
              </div>
              {LEDGER_ROWS.map((row, idx) => (
                <div
                  key={row.task}
                  className={`grid grid-cols-12 items-center border-b border-[#141414]/12 py-3.5 font-mono-code text-[11px] sm:text-[11.5px] ${
                    idx === LEDGER_ROWS.length - 1
                      ? 'bg-[#141414] px-3 text-[#f1eee7]'
                      : 'px-1 text-[#141414]'
                  }`}
                >
                  <span className="col-span-5 font-medium tracking-[0.04em]">{row.task}</span>
                  <span
                    className={`col-span-4 text-[10.5px] ${
                      idx === LEDGER_ROWS.length - 1 ? 'text-[#f1eee7]/55' : 'text-[#141414]/45'
                    }`}
                  >
                    {row.instead}
                  </span>
                  <span
                    className={`col-span-3 text-right font-semibold ${
                      idx === LEDGER_ROWS.length - 1 ? 'text-[#e4e4e7]' : 'text-[#141414]'
                    }`}
                  >
                    {row.result}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <MosaicDivider from="light" to="dark" />

      {/* 3. Low-Key Dark Scroll-Camera Feature Walkthrough (mirrors video 00:06–00:10) */}
      <section id="features" className="bg-[#141414] px-6 py-24 text-[#f1eee7] sm:px-10 lg:px-14 lg:py-32">
        <div className="mx-auto max-w-[1280px]">
          <div className="max-w-[680px]">
            <div className="text-caption-20 text-[#e4e4e7]">How RepoSathi works</div>
            <h2 className="text-headline-20 mt-4 text-balance text-[38px] text-[#f1eee7] sm:text-[52px]">
              Every tool wired. So you can stay inside the code.
            </h2>
          </div>

          <div className="mt-16 grid grid-cols-1 gap-12 lg:grid-cols-12">
            {/* Left scrolling chapters */}
            <div className="space-y-16 lg:col-span-5 lg:space-y-28 lg:pb-20">
              {CHAPTERS.map((ch, idx) => {
                const isActive = idx === activeChapter;
                return (
                  <div
                    key={ch.code}
                    ref={(el) => {
                      chapterRefs.current[idx] = el;
                    }}
                    data-chapter-idx={idx}
                    className="border-l-2 pl-5 transition-colors duration-300"
                    style={{
                      borderLeftColor: isActive ? '#f1eee7' : 'rgba(241,238,231,0.14)',
                    }}
                  >
                    <div
                      className="font-mono-code text-[11px] tracking-[0.14em] uppercase"
                      style={{ color: isActive ? '#e4e4e7' : 'rgba(241,238,231,0.45)' }}
                    >
                      {ch.code}
                    </div>
                    <h3 className="mt-3 text-[24px] font-medium leading-[1.2] tracking-[-0.02em] text-[#f1eee7]">
                      {ch.title}
                    </h3>
                    <p className="mt-3 text-[14.5px] leading-[1.68] text-[#f1eee7]/68">
                      {ch.body}
                    </p>
                  </div>
                );
              })}
            </div>

            {/* Right sticky ASCII depth-of-field matrix */}
            <div className="lg:col-span-7">
              <div className="lg:sticky lg:top-24">
                <AsciiDepthMatrix
                  activeIndex={activeChapter}
                  chapterTag={currentChapter.code}
                  chapterTitle={currentChapter.title}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Exploded View + Interactive Dark IDE Preview (mirrors video 00:12–00:20) */}
      <section
        id="architecture"
        ref={explodeWrapRef}
        className="border-t border-white/10 bg-[#141414] px-6 py-24 text-[#f1eee7] sm:px-10 lg:px-14 lg:py-28"
      >
        <div className="mx-auto max-w-[1280px]">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="text-caption-20 text-[#f1eee7]/55">Exploded View &amp; Live Structure</div>
              <h2 className="text-headline-20 mt-3 text-[34px] text-[#f1eee7] sm:text-[46px]">
                Transparent from UI down to Git.
              </h2>
            </div>
            <Link
              to="/login"
              className="inline-flex h-10 items-center gap-2 rounded-sm border border-white/20 px-4 font-mono-code text-[11px] font-medium tracking-[0.12em] text-[#f1eee7] uppercase transition-colors hover:border-white/50"
            >
              Open workspace <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Scroll-linked 3D Exploded Architecture */}
            <div className="lg:col-span-5">
              <ExplodedArchView progress={explodeProgress} />
            </div>

            {/* Interactive Dark IDE Inspector */}
            <div className="flex flex-col overflow-hidden rounded-2xl border border-[#262626] bg-[#070707] lg:col-span-7">
              <div className="flex h-10 items-center justify-between border-b border-[#262626] bg-[#111111] px-3.5 font-mono-code text-[10.5px] tracking-[0.08em] text-[#a3a3a3]">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="ml-2 uppercase">RepoSathi Architecture</span>
                </div>
                <span className="hidden text-[#e5e5e5] sm:inline">{currentIde.label}</span>
              </div>

              <div className="grid flex-1 grid-cols-1 sm:grid-cols-[200px_minmax(0,1fr)]">
                <div className="border-b border-[#262626] bg-[#0c0c0c] p-2 sm:border-r sm:border-b-0">
                  {IDE_FILES.map((file, idx) => {
                    const active = idx === selectedIdeIdx;
                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => setSelectedIdeIdx(idx)}
                        className={`flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left font-mono-code text-[11px] transition-colors cursor-pointer ${
                          active
                            ? 'bg-white/10 text-[#f1eee7]'
                            : 'text-[#f1eee7]/55 hover:bg-white/5 hover:text-[#f1eee7]/85'
                        }`}
                      >
                        <span className="truncate">{file.path.split('/').pop()}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex min-w-0 flex-col">
                  <div className="border-b border-white/10 px-4 py-2 font-mono-code text-[10.5px] text-[#f1eee7]/50">
                    {currentIde.path} · <span className="text-[#f1eee7]/75">{currentIde.note}</span>
                  </div>
                  <pre className="flex-1 overflow-x-auto bg-[#070707] p-4">
                    <CodeBlockText code={currentIde.code} language="ts" />
                  </pre>
                  <div className="border-t border-[#262626] bg-[#050505] px-4 py-2 font-mono-code text-[10.5px] text-[#a3a3a3]">
                    <span className="text-[#10b981]">$</span> npm run runner · ready for local git commit &amp; push
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <MosaicDivider from="dark" to="light" />

      {/* 5. Warm Stone Capabilities Showcase (mirrors video 00:22–00:28, zero fake testimonials) */}
      <section id="capabilities" className="bg-[#f1eee7] px-6 py-24 text-[#141414] sm:px-10 lg:px-14 lg:py-28">
        <div className="mx-auto max-w-[1280px]">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <div className="text-caption-20 text-[#141414]/55">Built for real projects</div>
              <h2 className="text-headline-20 mt-3 text-balance text-[34px] text-[#141414] sm:text-[46px]">
                Everything in one place. Nothing fabricated.
              </h2>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CAPABILITIES.map((cap) => (
              <div
                key={cap.index}
                className="flex flex-col justify-between rounded-md border border-[#141414]/15 bg-[#f7f4ee] p-6"
              >
                <div>
                  <div className="flex items-center justify-between font-mono-code text-[10.5px] tracking-[0.14em] text-[#141414]/50 uppercase">
                    <span>{cap.index}</span>
                    <span>{cap.tag}</span>
                  </div>
                  <h3 className="mt-6 text-[20px] font-medium leading-[1.2] tracking-[-0.02em] text-[#141414]">
                    {cap.title}
                  </h3>
                  <p className="mt-2.5 text-[13.5px] leading-[1.6] text-[#141414]/65">
                    {cap.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <MosaicDivider from="light" to="dark" />

      {/* 6. Dark FAQ Accordion (mirrors video 00:30) */}
      <section id="faq" className="bg-[#141414] px-6 py-24 text-[#f1eee7] sm:px-10 lg:px-14 lg:py-28">
        <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-headline-20 text-[36px] text-[#f1eee7] sm:text-[44px]">
              Before you start
            </h2>
            <p className="mt-3 text-[14px] leading-relaxed text-[#f1eee7]/55">
              Straight answers on privacy, local AI, GitHub sync, and Dual AI workflows.
            </p>
          </div>

          <div className="divide-y divide-white/12 border-y border-white/12 lg:col-span-8">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 py-5 text-left cursor-pointer"
                  >
                    <div className="flex items-baseline gap-4">
                      <span className="shrink-0 font-mono-code text-[10.5px] tracking-[0.12em] text-[#f1eee7]/45">
                        Q. {String(idx + 1).padStart(3, '0')}
                      </span>
                      <span className="text-[15.5px] font-medium text-[#f1eee7]">{item.q}</span>
                    </div>
                    <span className="shrink-0 text-[#f1eee7]/55">
                      {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                    </span>
                  </button>
                  {isOpen && (
                    <p className="pb-5 pl-0 text-[14px] leading-[1.68] text-[#f1eee7]/68 sm:pl-16">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <MosaicDivider from="dark" to="light" />

      {/* 7. Warm Stone Closing CTA + Editorial Footer (mirrors video 00:32–00:36) */}
      <footer className="bg-[#f1eee7] px-6 pt-16 pb-12 text-[#141414] sm:px-10 lg:px-14">
        <div className="mx-auto max-w-[1280px]">
          <div className="flex flex-col items-start justify-between gap-8 border-b border-[#141414]/15 pb-14 lg:flex-row lg:items-end">
            <div>
              <div className="text-caption-20 text-[#141414]/55">Ready to build</div>
              <h2 className="text-headline-20 mt-3 text-[36px] text-[#141414] sm:text-[52px]">
                Open your repo with real context.
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/login"
                className="inline-flex h-12 items-center gap-2 rounded-sm bg-[#141414] px-6 font-mono-code text-[11.5px] font-semibold tracking-[0.12em] text-[#f1eee7] uppercase transition-colors hover:bg-[#2a2a2a]"
              >
                Get started
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/signup"
                className="inline-flex h-12 items-center rounded-sm border border-[#141414]/25 px-6 font-mono-code text-[11.5px] font-semibold tracking-[0.12em] text-[#141414] uppercase transition-colors hover:border-[#141414]"
              >
                Sign up
              </Link>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-6 font-mono-code text-[10.5px] tracking-[0.12em] text-[#141414]/55 uppercase">
            <span>RepoSathi · Multi-AI Developer Workspace</span>
            <div className="flex flex-wrap items-center gap-5">
              <a href="#features" className="hover:text-[#141414]">
                Features
              </a>
              <a href="#architecture" className="hover:text-[#141414]">
                Architecture
              </a>
              <a href="#faq" className="hover:text-[#141414]">
                FAQ
              </a>
              <Link to="/login" className="hover:text-[#141414]">
                Sign in
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
