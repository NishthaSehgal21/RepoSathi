import type {
  AIModeId,
  AppConnectionSummary,
  IssueTaskOption,
  NotificationItem,
  ProjectOption,
  TaskRecipeDefinition,
  UserProfile,
  WorkflowPlan,
  WorkspaceOption,
} from '../types/domain';

export const DEMO_USER: UserProfile = {
  name: 'Demo Developer',
  handle: '@demo-dev',
  email: 'demo@reposathi.local',
  initials: 'DD',
  isDemo: true,
};

export const DEMO_WORKSPACES: WorkspaceOption[] = [
  {
    id: 'ws-personal',
    name: 'Personal Sandbox',
    slug: 'personal-sandbox',
    roleLabel: 'Owner (DEMO)',
    isDemo: true,
  },
  {
    id: 'ws-hackathon',
    name: 'Hackathon Team',
    slug: 'hackathon-team',
    roleLabel: 'Maintainer (DEMO)',
    isDemo: true,
  },
];

export const DEMO_PROJECTS: ProjectOption[] = [
  {
    id: 'proj-auth',
    workspaceId: 'ws-personal',
    name: 'Auth Service',
    repository: 'demo-org/auth-service',
    defaultBranch: 'main',
    lastCommitRef: 'a91f4c2',
    trackerProject: 'AUTH',
    language: 'TypeScript',
    contextSummary:
      'Handles OAuth callbacks, session cookies, and login redirects. Sample repository context only — GitHub is not connected.',
    isDemo: true,
  },
  {
    id: 'proj-docs',
    workspaceId: 'ws-personal',
    name: 'Docs Portal',
    repository: 'demo-org/docs-portal',
    defaultBranch: 'main',
    lastCommitRef: 'c04b7e1',
    trackerProject: 'DOCS',
    language: 'MDX / TypeScript',
    contextSummary:
      'Developer guides and API reference site. Sample repository context only — GitHub is not connected.',
    isDemo: true,
  },
  {
    id: 'proj-cli',
    workspaceId: 'ws-hackathon',
    name: 'RepoSathi CLI Helper',
    repository: 'demo-team/cli-helper',
    defaultBranch: 'develop',
    lastCommitRef: '77e2d90',
    trackerProject: 'CLI',
    language: 'Python',
    contextSummary:
      'Prototype CLI companion experiments. Sample repository context only — GitHub is not connected.',
    isDemo: true,
  },
];

export const DEMO_ISSUES: IssueTaskOption[] = [
  {
    id: 'iss-auth-142',
    projectId: 'proj-auth',
    key: 'AUTH-142',
    title: 'Login redirect loop after OAuth callback on staging',
    type: 'bug',
    statusLabel: 'Triage (DEMO)',
    summary: 'Session cookie appears dropped across cross-subdomain callback redirect.',
    isDemo: true,
  },
  {
    id: 'iss-auth-158',
    projectId: 'proj-auth',
    key: 'AUTH-158',
    title: 'Add unit tests for redirectGuard allowlist rules',
    type: 'feature',
    statusLabel: 'Planned (DEMO)',
    summary: 'Ensure post-login redirect validation rejects untrusted hosts.',
    isDemo: true,
  },
  {
    id: 'iss-docs-29',
    projectId: 'proj-docs',
    key: 'DOCS-29',
    title: 'Document reverse-proxy cookie headers in setup guide',
    type: 'docs',
    statusLabel: 'Backlog (DEMO)',
    summary: 'Add note explaining Secure and SameSite behavior behind HTTPS proxies.',
    isDemo: true,
  },
  {
    id: 'iss-cli-11',
    projectId: 'proj-cli',
    key: 'CLI-11',
    title: 'Review PR #14 local Ollama health-check wrapper',
    type: 'review',
    statusLabel: 'In Review (DEMO)',
    summary: 'Verify endpoint timeout handling and read-only default behavior.',
    isDemo: true,
  },
];

// Honestly NOT connected until real backend OAuth/GitHub App integration exists
export const DEMO_CONNECTIONS: AppConnectionSummary[] = [
  {
    id: 'github',
    name: 'GitHub',
    providerLabel: 'GitHub App (recommended) or Public URL',
    status: 'not_connected',
    permissionSummary: 'Read-only default (not authorized yet)',
    scopes: ['metadata:read', 'contents:read', 'pull_requests:read'],
    note: 'Not connected in this frontend prototype. No GitHub API requests are sent.',
    isDemo: true,
  },
  {
    id: 'issue_tracker',
    name: 'Issue Tracker',
    providerLabel: 'Linear / compatible tracker (TBD)',
    status: 'not_connected',
    permissionSummary: 'Read-only default; approval required for writes',
    scopes: ['issues:read', 'comments:create (gated)'],
    note: 'Not connected in this frontend prototype. No external issue tracker is contacted.',
    isDemo: true,
  },
];

export const AI_MODES: Array<{
  id: AIModeId;
  label: string;
  note: string;
}> = [
  {
    id: 'no_ai',
    label: 'No AI account (static recipes)',
    note: 'Deterministic templates and manual editing. Zero AI tokens.',
  },
  {
    id: 'manual_chatbot',
    label: 'Manual chatbot (copy / paste)',
    note: 'Copy a focused prompt to your own assistant and paste results back.',
  },
  {
    id: 'supported_api',
    label: 'Supported API (not configured)',
    note: 'Requires backend API key integration. No calls made in DEMO.',
  },
  {
    id: 'local_ollama',
    label: 'Local Ollama (preview only)',
    note: 'Planned local model flow (e.g. deepseek-r1:7b). Not active in browser.',
  },
];

// Exact 4 reusable task recipes specified in Phase 3
export const TASK_RECIPES: TaskRecipeDefinition[] = [
  {
    id: 'bug_investigation',
    title: 'Bug Investigation',
    description: 'Read issue context, inspect related repo files, propose tests, and draft an approval-gated update.',
    defaultPrompt:
      'Check the selected bug in the issue tracker, inspect the repository for the likely cause, suggest focused tests, and draft a status update. Do not post anything until I approve it.',
    defaultApps: ['github', 'issue_tracker'],
    requiresWriteApproval: true,
  },
  {
    id: 'new_feature_planning',
    title: 'New Feature Planning',
    description: 'Map requirements to affected modules and create an editable implementation and test checklist.',
    defaultPrompt:
      'Review the selected feature requirement, identify impacted repository modules, and draft an editable step-by-step implementation and testing plan.',
    defaultApps: ['github', 'issue_tracker'],
    requiresWriteApproval: false,
  },
  {
    id: 'pull_request_review',
    title: 'Pull Request Review',
    description: 'Focus on changed files and related modules to draft concise, source-referenced review notes.',
    defaultPrompt:
      'Inspect changed files in the selected repository, compare against acceptance criteria, and draft review findings without posting any comments automatically.',
    defaultApps: ['github'],
    requiresWriteApproval: true,
  },
  {
    id: 'documentation_update',
    title: 'Documentation Update',
    description: 'Compare recent code changes against documentation and prepare an editable doc update preview.',
    defaultPrompt:
      'Find outdated documentation related to recent authentication changes and draft a concise update preview for my review.',
    defaultApps: ['github'],
    requiresWriteApproval: true,
  },
];

export const INITIAL_DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Prototype running in DEMO mode',
    detail: 'GitHub, Linear, and live AI providers are not connected yet. All steps use local sample data.',
    timestamp: 'Just now',
    read: false,
    kind: 'demo',
  },
  {
    id: 'notif-2',
    title: 'Approval safeguard enabled',
    detail: 'Generating a plan never executes external writes automatically.',
    timestamp: 'Today',
    read: false,
    kind: 'info',
  },
];

export const INITIAL_DEMO_WORKFLOW: WorkflowPlan = {
  id: 'demo_wf_auth_142',
  title: 'Bug Investigation · AUTH-142 (DEMO)',
  prompt: TASK_RECIPES[0].defaultPrompt,
  projectId: 'proj-auth',
  issueId: 'iss-auth-142',
  recipeId: 'bug_investigation',
  aiMode: 'manual_chatbot',
  selectedApps: ['github', 'issue_tracker'],
  createdAt: '2026-12-28T14:30:00Z',
  updatedAt: '2026-12-28T14:38:00Z',
  budgetAvailable: false,
  isDemo: true,
  steps: [
    {
      id: 'step-1',
      order: 1,
      title: 'Read issue context',
      description: 'Sample read-only step illustrating retrieved issue requirements and acceptance criteria.',
      app: 'issue_tracker',
      operationType: 'issues.read',
      operationCategory: 'read',
      targetRecord: 'AUTH / AUTH-142 (DEMO)',
      requiredPermissions: ['issues:read'],
      parameters: {
        issueKey: 'AUTH-142',
        includeComments: true,
        readOnly: true,
      },
      dependencyIds: [],
      status: 'verified',
      approvalState: 'not_required',
      instruction: 'Read AUTH-142 title, reproduction notes, and acceptance criteria.',
      resultSummary: 'DEMO: Loaded bug summary for login redirect loop on staging OAuth callback.',
      resultDetail:
        '[DEMO sample — no external tracker was contacted]\n\nIssue: AUTH-142 — Login redirect loop after OAuth callback on staging\nAcceptance Criteria:\n1. Preserve session cookie on staging OAuth callback.\n2. Add regression test coverage.\n3. Draft status update before posting.',
      sourceEvidence: [
        {
          id: 'ev-1',
          label: 'Issue AUTH-142 (DEMO)',
          app: 'issue_tracker',
          recordId: 'AUTH-142',
          refVersion: 'rev_4',
          note: 'Sample record illustrating source-linked evidence.',
          isDemo: true,
        },
      ],
      revision: 1,
      attempt: 1,
      previousRevisions: [],
      isDemo: true,
    },
    {
      id: 'step-2',
      order: 2,
      title: 'Inspect repository files',
      description: 'Sample read-only inspection of auth configuration and recent commit diff.',
      app: 'github',
      operationType: 'github.repo.inspect',
      operationCategory: 'read',
      targetRecord: 'demo-org/auth-service@a91f4c2 (DEMO)',
      requiredPermissions: ['contents:read', 'metadata:read'],
      parameters: {
        repository: 'demo-org/auth-service',
        branch: 'main',
        commitRef: 'a91f4c2',
        pathPrefix: 'src/auth',
      },
      dependencyIds: [],
      status: 'verified',
      approvalState: 'not_required',
      instruction: 'Inspect src/auth files and commit a91f4c2 for cookie or redirect changes.',
      resultSummary: 'DEMO: Located cookieConfig.ts SameSite attribute change in sample commit a91f4c2.',
      resultDetail:
        '[DEMO sample — GitHub was not contacted]\n\nFiles checked:\n- src/auth/cookieConfig.ts (SameSite changed from "lax" to "strict")\n- src/auth/sessionHandler.ts\n- tests/auth/login.test.ts (missing cross-subdomain OAuth callback test)',
      sourceEvidence: [
        {
          id: 'ev-2',
          label: 'src/auth/cookieConfig.ts (DEMO)',
          app: 'github',
          recordId: 'cookieConfig.ts',
          refVersion: 'a91f4c2',
          note: 'Sample file citation showing pinned commit SHA.',
          isDemo: true,
        },
      ],
      revision: 1,
      attempt: 1,
      previousRevisions: [],
      isDemo: true,
    },
    {
      id: 'step-3',
      order: 3,
      title: 'Draft root-cause & test plan',
      description: 'Synthesize findings from Step 1 and Step 2 into an editable investigation note.',
      app: 'workspace',
      operationType: 'assistant.draft_plan',
      operationCategory: 'draft',
      targetRecord: 'AUTH-142 + demo-org/auth-service',
      requiredPermissions: ['manual_copy_paste'],
      parameters: {
        aiMode: 'manual_chatbot',
        citeSources: true,
      },
      dependencyIds: ['step-1', 'step-2'],
      status: 'failed',
      approvalState: 'not_required',
      instruction: 'Explain likely cause citing cookieConfig.ts and propose 3 focused regression tests.',
      resultSummary: 'DEMO error: Draft step failed — previous valid draft preserved. Retry only this step.',
      resultDetail:
        '[DEMO simulated error]\nPrevious valid output (v1) is safely stored in revision history.\nSteps 1 and 2 remain VERIFIED and will NOT be repeated when you retry Step 3.',
      errorMessage:
        'Simulated transient draft error (DEMO). Edit instructions or click "Retry This Step" — completed Steps 1 & 2 stay intact.',
      sourceEvidence: [
        {
          id: 'ev-3',
          label: 'Prior draft v1 (DEMO)',
          app: 'workspace',
          recordId: 'step-3#v1',
          note: 'Preserved in revision history for one-click restore.',
          isDemo: true,
        },
      ],
      revision: 2,
      attempt: 2,
      previousRevisions: [
        {
          revision: 1,
          savedAt: '2026-12-28T14:33:10Z',
          instruction: 'Explain likely cause citing cookieConfig.ts and propose 3 focused regression tests.',
          resultSummary: 'DEMO v1: Likely cause is SameSite="strict" dropping session cookie during OAuth redirect.',
          resultDetail:
            '[DEMO preserved revision v1]\nLikely cause: src/auth/cookieConfig.ts tightened SameSite from "lax" to "strict".\nSuggested tests:\n1. OAuth callback cookie persistence test.\n2. redirectGuard allowlist test.\n3. Reverse-proxy header note in README.',
          status: 'needs_review',
          note: 'Last valid draft before simulated failure',
        },
      ],
      isDemo: true,
    },
    {
      id: 'step-4',
      order: 4,
      title: 'Review prepared status update',
      description: 'Downstream draft comment marked stale because upstream Step 3 needs recovery.',
      app: 'issue_tracker',
      operationType: 'issues.comment.prepare',
      operationCategory: 'draft',
      targetRecord: 'AUTH / AUTH-142 (DEMO)',
      requiredPermissions: ['comments:create (preview only)'],
      parameters: {
        dryRunPreview: true,
        issueKey: 'AUTH-142',
      },
      dependencyIds: ['step-3'],
      status: 'stale',
      approvalState: 'pending_review',
      instruction: 'Draft concise comment summarizing confirmed root cause and tests for AUTH-142.',
      resultSummary: 'Stale — depends on Step 3. Review or refresh after Step 3 succeeds.',
      resultDetail:
        '[DEMO draft comment preview — NOT posted]\n"Investigation update (a91f4c2): cookieConfig.ts SameSite=strict likely drops the session cookie on cross-subdomain OAuth callbacks. Proposed tests pending review."',
      staleReason: 'Upstream Step 3 failed. Verify Step 3 output before approving this comment.',
      sourceEvidence: [],
      revision: 1,
      attempt: 1,
      previousRevisions: [],
      isDemo: true,
    },
    {
      id: 'step-5',
      order: 5,
      title: 'Approve & post tracker comment',
      description: 'Approval-gated external write. Never runs automatically or repeats blindly once verified.',
      app: 'issue_tracker',
      operationType: 'issues.comment.post',
      operationCategory: 'external_write',
      targetRecord: 'AUTH / AUTH-142 (DEMO)',
      requiredPermissions: ['comments:create (approval required)'],
      parameters: {
        issueKey: 'AUTH-142',
        idempotent: true,
        requiresExplicitApproval: true,
      },
      dependencyIds: ['step-4'],
      status: 'waiting_approval',
      approvalState: 'pending_review',
      instruction: 'Wait for explicit approval, then send approved comment once with idempotency protection.',
      resultSummary: 'Waiting Approval — no external write has been executed.',
      resultDetail:
        '[DEMO safeguard]\nIn production, approving this step sends exactly one idempotent write via the FastAPI backend and records a readback receipt.',
      sourceEvidence: [],
      revision: 1,
      attempt: 0,
      previousRevisions: [],
      isDemo: true,
    },
  ],
};
