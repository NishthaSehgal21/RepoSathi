# RepoSathi

> **Build with context.** Understand your code. Automate your workflow.

RepoSathi is a developer control workspace built with **React + TypeScript + Vite + Tailwind CSS** and backed by **Supabase** (Auth, Postgres with Row Level Security, and Edge Functions).

## Navigation

| Section | Purpose |
|---|---|
| **Home** (`/`) | Unified prompt bar with repository context, quick actions, current repository summary, recent workflows, and connected tools. |
| **Projects** (`/projects`) | Import and sync public GitHub repositories and explore live file trees & import dependencies. |
| **Workflows** (`/workflows`) | Editable multi-step plans with selective retry, manual AI prompt copy/paste, timeout reconciliation, write approvals, and `.md`/`.json` export. |
| **Integrations** (`/integrations`) | GitHub OAuth connection via Supabase Auth, planned Linear connector, and local Ollama runtime link. |
| **AI Models** (`/ai-models`) | Select `DeepSeek · Local` (Ollama `deepseek-r1:7b`), manual copy/paste mode, static recipes, or BYOK API mode. |

## Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7, Lucide React
- **Backend:** Supabase Auth (PKCE), Supabase Postgres (11 tables, 36 strict RLS policies, `private.handle_new_user()` trigger), Supabase Edge Functions (`github-sync`, `github-intelligence`)

## Getting Started

```bash
npm install
cp .env.example .env.local
# Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (publishable key only)
npm run dev
```

Build for production:

```bash
npm run build
```

> Never put `sb_secret_...` or `service_role` keys in `VITE_` variables.
