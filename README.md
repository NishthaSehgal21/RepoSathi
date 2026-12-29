# RepoSathi

<p align="center">
  <strong>An AI-oriented developer workspace for understanding and organizing software projects.</strong>
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="Status" src="https://img.shields.io/badge/Status-In_Development-9B86C8" />
</p>

RepoSathi is a unified workspace concept that brings repository context, project overviews, workflow planning, and developer-focused analytics into one interface. The project is being developed around a review-first experience: information should be visible and understandable before a user approves an action.

> **Project status:** This public repository currently contains the frontend application. Some workspace and Command Center content is demo data, and the Command Center is explicitly marked **DEMO** in the interface. The FastAPI backend source is not included in this repository at this time.

## Contents

- [Highlights](#highlights)
- [Application areas](#application-areas)
- [Design direction](#design-direction)
- [Technology stack](#technology-stack)
- [Getting started](#getting-started)
- [Available scripts](#available-scripts)
- [Backend connection](#backend-connection)
- [Project structure](#project-structure)
- [Current scope and limitations](#current-scope-and-limitations)
- [Roadmap](#roadmap)
- [Author](#author)

## Highlights

- **Unified developer workspace:** A consistent shell for navigating project-related areas.
- **Repository context panel:** A structured interface for browsing workspace, project, branch, and file context.
- **Command Center:** A three-panel workspace with a repository explorer, central command area, and contextual inspector.
- **Review-oriented workflow UI:** Workflow stages and status information are presented to support deliberate review and approval.
- **Analytics interface:** Dedicated visualizations and summary views for developer and repository activity.
- **Project workspace pages:** Separate areas for overview, projects, project assistance, workflows, connections, activity, and settings.
- **Authentication screens:** Frontend routes for sign-up, login, email verification, password recovery, callback handling, and onboarding.
- **Theme support:** Lavender Lumina light theme with a complementary dark theme.
- **Responsive interactions:** Collapsible panels, adaptive layouts, motion details, and reusable interface components.

## Application areas

| Area | Purpose |
|---|---|
| Overview | A central workspace landing page and project summary. |
| Analytics | Visual summaries and charts for project activity. |
| Projects | A dedicated view for project and repository context. |
| Project Assistant | An interface for project-focused assistance. |
| Command Center | A multi-panel workspace for repository context, command composition, workflow stages, and impact review. |
| Workflows | A dedicated area for workflow status and organization. |
| Connections | A place for viewing and managing connected services. |
| Activity | An activity-oriented view. |
| Settings | Application preferences, including theme-related settings. |

Authentication-related routes include `/login`, `/signup`, `/forgot-password`, `/verify-email`, `/auth/callback`, and `/onboarding`.

## Design direction

RepoSathi uses the **Lavender Lumina** visual identity:

- Light lavender surfaces and layered panels.
- Antique-gold accents for emphasis and important states.
- A coordinated dark theme.
- Subtle depth, crafted decorative details, and purposeful motion.
- Clear visual hierarchy across navigation, workspaces, and review panels.

The interface is intended to feel polished and expressive while keeping project information readable and interactions predictable.

## Technology stack

| Layer | Technology |
|---|---|
| UI | React 19 |
| Language | TypeScript 7 |
| Build tool and dev server | Vite 8 |
| Styling | Tailwind CSS 4 and project CSS |
| Routing | React Router 7 |
| Icons | Lucide React |

## Getting started

### Prerequisites

- Node.js (an actively supported LTS release is recommended)
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/NishthaSehgal21/RepoSathi.git
cd RepoSathi
```

### 2. Install dependencies

```bash
npm install
```

### 3. Start the development server

```bash
npm run dev
```

Vite will print the local development URL in the terminal. Open that URL in your browser.

### 4. Create a production build

```bash
npm run build
```

### 5. Preview the production build locally

```bash
npm run preview
```

## Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Starts the Vite development server. |
| `npm run build` | Runs the TypeScript project check and creates a production build. |
| `npm run typecheck` | Runs the TypeScript compiler without emitting files. |
| `npm run preview` | Serves the production build locally for preview. |

## Backend connection

The frontend includes an API client in `src/services/authApi.ts` for communicating with a RepoSathi FastAPI backend.

By default, the client uses:

```text
http://localhost:8000/api/v1
```

To point the frontend to a different backend, create a `.env.local` file in the project root and set:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Replace the value with the base URL of the backend you are running. Restart the Vite development server after changing environment variables.

**Important:** The backend application is not part of this public repository snapshot. Authentication and other API-dependent functionality require a separately running backend that implements the expected API routes. A frontend environment variable only configures the API address; it does not start or provide the backend.

Do not put private credentials, API keys, or server-side secrets in `VITE_` environment variables. Vite exposes variables with that prefix to browser-side code.

## Project structure

```text
RepoSathi/
├── docs/                         # Project documentation and design references
├── src/
│   ├── components/
│   │   ├── analytics/            # Analytics visual components
│   │   ├── command-center/       # Command Center panels and workflow UI
│   │   ├── craft/                # Decorative visual components
│   │   ├── lumina/               # Lavender Lumina visual elements
│   │   ├── motion/               # Motion and cursor interactions
│   │   ├── overview/              # Overview-specific components
│   │   ├── shell/                 # Application shell and navigation
│   │   └── ui/                    # Shared UI components
│   ├── context/                   # React application context
│   ├── pages/                     # Application and authentication pages
│   ├── services/                  # API client and service integrations
│   ├── App.tsx                    # Application routes and composition
│   └── index.css                  # Global styles and design tokens
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.json
└── vite.config.ts
```

## Current scope and limitations

- This repository is the **frontend** portion of RepoSathi; the backend source is maintained separately and is not currently published here.
- Demo workspace and project data are used in parts of the current interface.
- The Command Center currently identifies its workflow experience as **DEMO**. Its interface should not be interpreted as proof that real repository operations or autonomous execution are enabled.
- Live authentication, email verification, password recovery, GitHub connection, and backend-backed data require a compatible backend and its environment configuration.
- No public deployment URL is specified in this README. The application can be run locally using the steps above.

## Roadmap

The following are development directions, not claims that every item is already implemented:

- Publish and document the matching backend with clear setup instructions.
- Connect repository and workspace views to live backend data.
- Expand live repository analytics and dependency intelligence.
- Continue refining review, approval, and workflow interactions.
- Add verified application screenshots and deployment information.

## Author

**Nishtha Sehgal**

- GitHub: [@NishthaSehgal21](https://github.com/NishthaSehgal21)
- Repository: [RepoSathi](https://github.com/NishthaSehgal21/RepoSathi)

---

<p align="center">
  Built with a focus on clarity, thoughtful workflows, and a crafted developer experience.
</p>
