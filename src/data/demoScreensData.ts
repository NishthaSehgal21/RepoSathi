// Clearly labeled DEMO datasets for the 7 additional RepoSathi screens.
// No real GitHub, Linear, AI provider, billing, or OAuth data is fabricated.

import type { WorkflowStepStatus } from '../types/domain';

export type ProjectBoardGroup = 'active' | 'needs_analysis' | 'recently_updated';

export interface DemoProjectBoardMeta {
  projectId: string;
  owner: string;
  visibility: 'Private (DEMO)' | 'Public (DEMO)';
  analysisState: 'not_analyzed' | 'sample_indexed' | 'needs_review';
  group: ProjectBoardGroup;
  updatedLabel: string;
  updatedSortScore: number;
  connectionNote: string;
}

export const DEMO_PROJECT_BOARD_META: DemoProjectBoardMeta[] = [
  {
    projectId: 'proj-auth',
    owner: 'demo-org',
    visibility: 'Private (DEMO)',
    analysisState: 'sample_indexed',
    group: 'active',
    updatedLabel: '2h ago (DEMO)',
    updatedSortScore: 3,
    connectionNote: 'GitHub not connected',
  },
  {
    projectId: 'proj-docs',
    owner: 'demo-org',
    visibility: 'Public (DEMO)',
    analysisState: 'needs_review',
    group: 'recently_updated',
    updatedLabel: '1d ago (DEMO)',
    updatedSortScore: 2,
    connectionNote: 'GitHub not connected',
  },
  {
    projectId: 'proj-cli',
    owner: 'demo-team',
    visibility: 'Public (DEMO)',
    analysisState: 'not_analyzed',
    group: 'needs_analysis',
    updatedLabel: '3d ago (DEMO)',
    updatedSortScore: 1,
    connectionNote: 'GitHub not connected',
  },
];

// Clearly labeled DEMO trend series for Overview visualization
export const DEMO_ACTIVITY_TREND = [
  { label: 'Mon', plans: 2, reviews: 1 },
  { label: 'Tue', plans: 4, reviews: 2 },
  { label: 'Wed', plans: 3, reviews: 3 },
  { label: 'Thu', plans: 6, reviews: 4 },
  { label: 'Fri', plans: 5, reviews: 3 },
  { label: 'Sat', plans: 2, reviews: 2 },
  { label: 'Sun', plans: 4, reviews: 3 },
];

export const DEMO_LANGUAGE_DISTRIBUTION = [
  { language: 'TypeScript', share: 54 },
  { language: 'MDX / Docs', share: 24 },
  { language: 'Python', share: 22 },
];

// Sample Codebase Explorer Tree for AI Project Assistant (clearly labeled DEMO)
export interface RepoTreeNode {
  id: string;
  name: string;
  path: string;
  kind: 'folder' | 'file';
  children?: RepoTreeNode[];
  language?: string;
  summary?: string;
  sampleCode?: string;
  symbols?: string[];
  dependencies?: string[];
  routes?: string[];
  docsRef?: string;
}

export const DEMO_REPO_TREE: RepoTreeNode[] = [
  {
    id: 'dir-src',
    name: 'src',
    path: 'src',
    kind: 'folder',
    children: [
      {
        id: 'dir-auth',
        name: 'auth',
        path: 'src/auth',
        kind: 'folder',
        children: [
          {
            id: 'file-cookie',
            name: 'cookieConfig.ts',
            path: 'src/auth/cookieConfig.ts',
            kind: 'file',
            language: 'TypeScript',
            summary:
              'DEMO sample file defining session cookie attributes (SameSite, Secure, HttpOnly). GitHub is not connected.',
            sampleCode: `// DEMO sample snippet — NOT fetched from a live GitHub repo
export interface SessionCookieOptions {
  httpOnly: boolean;
  secure: boolean;
  sameSite: 'strict' | 'lax' | 'none';
  path: string;
}

export function buildSessionCookieOptions(isProd: boolean): SessionCookieOptions {
  return {
    httpOnly: true,
    secure: isProd,
    // Changed from 'lax' to 'strict' in sample commit a91f4c2
    sameSite: 'strict',
    path: '/',
  };
}`,
            symbols: ['SessionCookieOptions (interface)', 'buildSessionCookieOptions (function)'],
            dependencies: ['No external imports'],
            routes: ['Used by POST /api/login', 'Used by GET /api/auth/callback'],
            docsRef: 'README.md → Reverse-proxy cookie headers (needs update)',
          },
          {
            id: 'file-session',
            name: 'sessionHandler.ts',
            path: 'src/auth/sessionHandler.ts',
            kind: 'file',
            language: 'TypeScript',
            summary:
              'DEMO sample file coordinating session cookie read/write during OAuth callback redirects.',
            sampleCode: `// DEMO sample snippet — NOT fetched from a live GitHub repo
import { buildSessionCookieOptions } from './cookieConfig';

export function attachSessionCookie(res: { cookie: Function }, token: string, isProd: boolean) {
  const options = buildSessionCookieOptions(isProd);
  res.cookie('rs_session', token, options);
}`,
            symbols: ['attachSessionCookie (function)'],
            dependencies: ['./cookieConfig.ts'],
            routes: ['GET /api/auth/callback'],
            docsRef: 'AUTH-142 acceptance criteria (DEMO)',
          },
          {
            id: 'file-redirect',
            name: 'redirectGuard.ts',
            path: 'src/auth/redirectGuard.ts',
            kind: 'file',
            language: 'TypeScript',
            summary:
              'DEMO sample allowlist guard validating post-login redirect destinations.',
            sampleCode: `// DEMO sample snippet — NOT fetched from a live GitHub repo
const ALLOWED_PREFIXES = ['/overview', '/command-center', '/projects'];

export function isSafeRedirect(target: string): boolean {
  return ALLOWED_PREFIXES.some((prefix) => target.startsWith(prefix));
}`,
            symbols: ['ALLOWED_PREFIXES (const)', 'isSafeRedirect (function)'],
            dependencies: ['No external imports'],
            routes: ['POST /api/login'],
            docsRef: 'AUTH-158 planned unit test coverage (DEMO)',
          },
        ],
      },
      {
        id: 'dir-routes',
        name: 'routes',
        path: 'src/routes',
        kind: 'folder',
        children: [
          {
            id: 'file-login',
            name: 'login.ts',
            path: 'src/routes/login.ts',
            kind: 'file',
            language: 'TypeScript',
            summary:
              'DEMO sample login route coordinating session creation and redirect safety checks.',
            sampleCode: `// DEMO sample snippet — NOT fetched from a live GitHub repo
import { attachSessionCookie } from '../auth/sessionHandler';
import { isSafeRedirect } from '../auth/redirectGuard';

export async function handleLoginCallback(token: string, nextPath: string) {
  const destination = isSafeRedirect(nextPath) ? nextPath : '/command-center';
  return { tokenAttached: Boolean(token), destination, attachSessionCookie };
}`,
            symbols: ['handleLoginCallback (async function)'],
            dependencies: ['../auth/sessionHandler.ts', '../auth/redirectGuard.ts'],
            routes: ['POST /api/login', 'GET /api/auth/callback'],
            docsRef: 'AUTH-142 triage note (DEMO)',
          },
        ],
      },
    ],
  },
  {
    id: 'dir-tests',
    name: 'tests',
    path: 'tests',
    kind: 'folder',
    children: [
      {
        id: 'file-login-test',
        name: 'login.test.ts',
        path: 'tests/auth/login.test.ts',
        kind: 'file',
        language: 'TypeScript',
        summary:
          'DEMO sample test file covering happy-path login. Missing cross-subdomain OAuth callback test.',
        sampleCode: `// DEMO sample snippet — NOT fetched from a live GitHub repo
describe('login cookie flow (DEMO)', () => {
  it('attaches session cookie for standard sign-in', () => {
    // Missing: cross-subdomain OAuth callback assertion
  });
});`,
        symbols: ['login cookie flow (suite)'],
        dependencies: ['src/auth/sessionHandler.ts'],
        routes: ['N/A (test suite)'],
        docsRef: 'AUTH-142 regression test task (DEMO)',
      },
    ],
  },
  {
    id: 'file-readme',
    name: 'README.md',
    path: 'README.md',
    kind: 'file',
    language: 'Markdown',
    summary:
      'DEMO sample repository overview. Reverse-proxy cookie header section flagged for update.',
    sampleCode: `# Auth Service (DEMO Sample)

> This is a local placeholder README for UI preview. GitHub is not connected.

## Local Development
- Configure session secrets server-side (never committed to git).
- Run test suite before opening a pull request.`,
    symbols: ['Local Development (section)'],
    dependencies: ['Links to src/auth/cookieConfig.ts'],
    routes: ['Documentation'],
    docsRef: 'DOCS-29 backlog item (DEMO)',
  },
];

export interface DemoAssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: string[];
  isSample: true;
}

export const INITIAL_ASSISTANT_MESSAGES: DemoAssistantMessage[] = [
  {
    id: 'msg-1',
    role: 'user',
    content: 'Explain how session cookies flow during login in this sample repo.',
    isSample: true,
  },
  {
    id: 'msg-2',
    role: 'assistant',
    content:
      'SAMPLE DEMO RESPONSE (not generated by a live AI model): In the demo repository, handleLoginCallback in src/routes/login.ts calls attachSessionCookie, which reads options from buildSessionCookieOptions in src/auth/cookieConfig.ts. Because sameSite is set to "strict", a cross-subdomain OAuth redirect can drop the cookie.',
    citations: [
      'src/auth/cookieConfig.ts',
      'src/auth/sessionHandler.ts',
      'src/routes/login.ts',
    ],
    isSample: true,
  },
];

export interface DemoWorkflowGalleryItem {
  id: string;
  title: string;
  description: string;
  projectId: string;
  projectName: string;
  status: WorkflowStepStatus;
  totalSteps: number;
  verifiedSteps: number;
  updatedLabel: string;
  stepStatuses: WorkflowStepStatus[];
  isActiveInCommandCenter?: boolean;
  isDemo: true;
}

export const DEMO_WORKFLOW_GALLERY: DemoWorkflowGalleryItem[] = [
  {
    id: 'demo_wf_auth_142',
    title: 'Bug Investigation · AUTH-142',
    description:
      'Read issue context, inspect auth files, recover failed draft, and review approval-gated tracker update.',
    projectId: 'proj-auth',
    projectName: 'Auth Service',
    status: 'failed',
    totalSteps: 5,
    verifiedSteps: 2,
    updatedLabel: '20m ago (DEMO)',
    stepStatuses: ['verified', 'verified', 'failed', 'stale', 'waiting_approval'],
    isActiveInCommandCenter: true,
    isDemo: true,
  },
  {
    id: 'demo_wf_auth_158',
    title: 'New Feature Plan · AUTH-158',
    description:
      'Draft unit-test checklist for redirectGuard allowlist rules without modifying code.',
    projectId: 'proj-auth',
    projectName: 'Auth Service',
    status: 'needs_review',
    totalSteps: 4,
    verifiedSteps: 2,
    updatedLabel: '1d ago (DEMO)',
    stepStatuses: ['verified', 'verified', 'needs_review', 'pending'],
    isDemo: true,
  },
  {
    id: 'demo_wf_docs_29',
    title: 'Documentation Update · DOCS-29',
    description:
      'Compare cookie configuration notes against setup guide and prepare an editable doc preview.',
    projectId: 'proj-docs',
    projectName: 'Docs Portal',
    status: 'draft',
    totalSteps: 3,
    verifiedSteps: 0,
    updatedLabel: '2d ago (DEMO)',
    stepStatuses: ['draft', 'pending', 'pending'],
    isDemo: true,
  },
  {
    id: 'demo_wf_cli_11',
    title: 'Pull Request Review · CLI-11',
    description:
      'Inspect Ollama health-check wrapper changes and prepare review summary for approval.',
    projectId: 'proj-cli',
    projectName: 'RepoSathi CLI Helper',
    status: 'blocked',
    totalSteps: 4,
    verifiedSteps: 1,
    updatedLabel: '3d ago (DEMO)',
    stepStatuses: ['verified', 'running', 'blocked', 'waiting_approval'],
    isDemo: true,
  },
];

export type IntegrationCategory =
  | 'Source Control'
  | 'Issue Tracking'
  | 'Communication'
  | 'Developer Tools';

export interface DemoIntegrationItem {
  id: string;
  name: string;
  category: IntegrationCategory;
  description: string;
  status: 'not_connected' | 'planned';
  permissionSummary: string;
  scopes: string[];
  setupNote: string;
  isMvpScope: boolean;
}

export const DEMO_INTEGRATIONS: DemoIntegrationItem[] = [
  {
    id: 'github',
    name: 'GitHub',
    category: 'Source Control',
    description:
      'Official GitHub App integration (recommended) or public repository URL inspection for code context and push webhooks.',
    status: 'not_connected',
    permissionSummary: 'Read-only default; write permissions requested later only for approved PRs.',
    scopes: ['metadata:read', 'contents:read', 'pull_requests:read', 'checks:read'],
    setupNote: 'Requires FastAPI backend OAuth / GitHub App installation flow. Not connected.',
    isMvpScope: true,
  },
  {
    id: 'issue_tracker',
    name: 'Issue Tracker (Linear)',
    category: 'Issue Tracking',
    description:
      'Independent issue tracker candidate for reading bug reports, acceptance criteria, and drafting approval-gated updates.',
    status: 'not_connected',
    permissionSummary: 'Read-only default; explicit user approval required before posting comments.',
    scopes: ['issues:read', 'comments:create (approval gated)'],
    setupNote: 'Second MVP connector candidate. No OAuth token or external connection exists.',
    isMvpScope: true,
  },
  {
    id: 'docs_kb',
    name: 'Documentation',
    category: 'Developer Tools',
    description:
      'Connect project docs or runbooks to cross-reference architecture notes and detect outdated setup guides.',
    status: 'planned',
    permissionSummary: 'Read-only planned',
    scopes: ['docs:read (planned)'],
    setupNote: 'Explicitly planned post-MVP. Not implemented yet.',
    isMvpScope: false,
  },
  {
    id: 'cicd',
    name: 'CI / CD Pipelines',
    category: 'Developer Tools',
    description:
      'Inspect failing checks and test run summaries alongside relevant repository files.',
    status: 'planned',
    permissionSummary: 'Read-only planned',
    scopes: ['checks:read (planned)'],
    setupNote: 'Planned post-MVP. Autonomous deployments are excluded from MVP.',
    isMvpScope: false,
  },
  {
    id: 'slack',
    name: 'Slack',
    category: 'Communication',
    description:
      'Share approved status summaries and handoff notes to team channels with receipt tracking.',
    status: 'planned',
    permissionSummary: 'Approval-gated write planned',
    scopes: ['chat:write (planned)'],
    setupNote: 'Planned post-MVP. Not available for connection yet.',
    isMvpScope: false,
  },
];

export interface DemoActivityRecord {
  id: string;
  title: string;
  description: string;
  eventType: 'plan' | 'retry' | 'approval' | 'review' | 'system';
  project: string;
  workflow: string;
  application: string;
  dateGroup: string;
  timestamp: string;
  status: WorkflowStepStatus;
  evidenceRef?: string;
  detailNote: string;
  isDemo: true;
}

export const DEMO_ACTIVITY_EVENTS: DemoActivityRecord[] = [
  {
    id: 'act-1',
    title: 'Draft step flagged for selective retry',
    description: 'Simulated draft error recorded on Step 3 while Steps 1 and 2 stayed verified.',
    eventType: 'retry',
    project: 'Auth Service',
    workflow: 'Bug Investigation · AUTH-142',
    application: 'Workspace',
    dateGroup: 'Today (DEMO)',
    timestamp: '14:38',
    status: 'failed',
    evidenceRef: 'step-3#v1 preserved',
    detailNote:
      'DEMO local event illustrating selective retry safeguard: prior revision v1 stays available for restore.',
    isDemo: true,
  },
  {
    id: 'act-2',
    title: 'Downstream comment marked stale',
    description: 'Step 4 requires review after upstream Step 3 changed state.',
    eventType: 'review',
    project: 'Auth Service',
    workflow: 'Bug Investigation · AUTH-142',
    application: 'Issue Tracker',
    dateGroup: 'Today (DEMO)',
    timestamp: '14:38',
    status: 'stale',
    evidenceRef: 'AUTH-142 preview',
    detailNote: 'No external comment was posted. Approval remains gated.',
    isDemo: true,
  },
  {
    id: 'act-3',
    title: 'Approval gate active for tracker write',
    description: 'Step 5 paused awaiting explicit user confirmation.',
    eventType: 'approval',
    project: 'Auth Service',
    workflow: 'Bug Investigation · AUTH-142',
    application: 'Issue Tracker',
    dateGroup: 'Today (DEMO)',
    timestamp: '14:35',
    status: 'waiting_approval',
    evidenceRef: 'issues.comment.post',
    detailNote: 'Prototype never executes external writes automatically.',
    isDemo: true,
  },
  {
    id: 'act-4',
    title: 'Sample repository context loaded',
    description: 'Loaded local DEMO metadata for demo-org/auth-service@a91f4c2.',
    eventType: 'plan',
    project: 'Auth Service',
    workflow: 'Bug Investigation · AUTH-142',
    application: 'GitHub',
    dateGroup: 'Yesterday (DEMO)',
    timestamp: '18:12',
    status: 'verified',
    evidenceRef: 'src/auth/cookieConfig.ts',
    detailNote: 'GitHub was NOT contacted; this is a local DEMO record.',
    isDemo: true,
  },
  {
    id: 'act-5',
    title: 'Documentation update draft created',
    description: 'Prepared sample plan comparing reverse-proxy cookie docs.',
    eventType: 'plan',
    project: 'Docs Portal',
    workflow: 'Documentation Update · DOCS-29',
    application: 'Workspace',
    dateGroup: 'Yesterday (DEMO)',
    timestamp: '11:40',
    status: 'draft',
    evidenceRef: 'DOCS-29',
    detailNote: 'Local DEMO draft awaiting backend repository integration.',
    isDemo: true,
  },
];
