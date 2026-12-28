// Local DEMO plan generator used ONLY while backend APIs are not connected.
// Does NOT contact GitHub, Linear, or any AI provider.
// Does NOT fabricate real AI token usage or billing amounts.

import type {
  AIModeId,
  IntegrationAppId,
  IssueTaskOption,
  ProjectOption,
  RecipeId,
  WorkflowPlan,
  WorkflowStep,
} from '../types/domain';

interface DemoPlanInput {
  prompt: string;
  project: ProjectOption;
  issue?: IssueTaskOption;
  aiMode: AIModeId;
  recipeId?: RecipeId;
  selectedApps: Array<Exclude<IntegrationAppId, 'workspace'>>;
}

export function getDownstreamIds(steps: WorkflowStep[], stepId: string): string[] {
  const visited = new Set<string>();
  const queue = [stepId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const s of steps) {
      if (s.dependencyIds.includes(current) && !visited.has(s.id)) {
        visited.add(s.id);
        queue.push(s.id);
      }
    }
  }
  return Array.from(visited);
}

export function buildDemoWorkflowPlan(input: DemoPlanInput): WorkflowPlan {
  const ts = new Date().toISOString();
  const planId = `demo_plan_${Math.random().toString(36).slice(2, 8)}`;
  const useGitHub = input.selectedApps.includes('github');
  const useTracker = input.selectedApps.includes('issue_tracker');
  const issueRef = input.issue ? `${input.issue.key}` : 'No issue selected';
  const trimmedPrompt = input.prompt.trim();

  const steps: WorkflowStep[] = [
    {
      id: 'step-1',
      order: 1,
      title: useTracker ? `Read issue ${issueRef}` : 'Capture prompt requirements',
      description: useTracker
        ? 'Planned read-only fetch of issue title, description, and acceptance criteria.'
        : 'Structure user goal into editable acceptance criteria without external calls.',
      app: useTracker ? 'issue_tracker' : 'workspace',
      operationType: useTracker ? 'issues.read' : 'prompt.structure',
      operationCategory: 'read',
      targetRecord: useTracker ? `${input.project.trackerProject} / ${issueRef}` : 'Current workspace',
      requiredPermissions: useTracker ? ['issues:read (not connected)'] : ['local_workspace'],
      parameters: {
        project: input.project.name,
        issueKey: issueRef,
        readOnly: true,
        demoMode: true,
      },
      dependencyIds: [],
      status: 'draft',
      approvalState: 'not_required',
      instruction: useTracker
        ? `Fetch ${issueRef} metadata and acceptance criteria using read-only scope.`
        : `Break down goal: "${trimmedPrompt.slice(0, 120)}"`,
      resultSummary: 'DEMO draft step — external app was not contacted.',
      resultDetail:
        'This step is part of a local DEMO plan generated in the browser. Connect the FastAPI backend and authorize the issue tracker to run real read-only fetches.',
      sourceEvidence: [
        {
          id: 'ev-demo-1',
          label: 'DEMO prompt input',
          app: 'workspace',
          recordId: planId,
          note: 'Generated locally without external API calls.',
          isDemo: true,
        },
      ],
      revision: 1,
      attempt: 0,
      previousRevisions: [],
      isDemo: true,
    },
    {
      id: 'step-2',
      order: 2,
      title: useGitHub
        ? `Inspect repository ${input.project.repository}`
        : 'Review local project context',
      description: useGitHub
        ? 'Planned read-only inspection of repository structure, recent commits, and relevant files.'
        : 'Use saved project summary notes while GitHub is not connected.',
      app: useGitHub ? 'github' : 'workspace',
      operationType: useGitHub ? 'github.repo.inspect' : 'context.read_local',
      operationCategory: 'read',
      targetRecord: `${input.project.repository}@${input.project.lastCommitRef}`,
      requiredPermissions: useGitHub
        ? ['contents:read (not connected)', 'metadata:read (not connected)']
        : ['local_workspace'],
      parameters: {
        repository: input.project.repository,
        branch: input.project.defaultBranch,
        ref: input.project.lastCommitRef,
        readOnly: true,
      },
      dependencyIds: [],
      status: 'pending',
      approvalState: 'not_required',
      instruction: `Inspect files related to "${trimmedPrompt.slice(0, 90)}" on branch ${input.project.defaultBranch}.`,
      resultSummary: 'Pending — waiting for backend connector or manual input.',
      resultDetail:
        'No GitHub API call was performed. In the backend-connected release, this step reads authorized files via GitHub App short-lived installation tokens.',
      sourceEvidence: [],
      revision: 1,
      attempt: 0,
      previousRevisions: [],
      isDemo: true,
    },
    {
      id: 'step-3',
      order: 3,
      title: 'Draft analysis & proposed changes',
      description:
        'Synthesize requirements and repository context into a source-backed plan with test suggestions.',
      app: 'workspace',
      operationType: 'assistant.draft_plan',
      operationCategory: 'draft',
      targetRecord: `${input.project.name} · ${issueRef}`,
      requiredPermissions:
        input.aiMode === 'no_ai'
          ? ['deterministic_template']
          : input.aiMode === 'manual_chatbot'
          ? ['manual_copy_paste']
          : ['ai_provider_configured (unavailable)'],
      parameters: {
        aiMode: input.aiMode,
        citeSources: true,
        autoExecuteWrites: false,
      },
      dependencyIds: ['step-1', 'step-2'],
      status: 'draft',
      approvalState: 'not_required',
      instruction: `Address goal: "${trimmedPrompt}"`,
      resultSummary: 'Draft ready for editing — no AI provider was called.',
      resultDetail:
        input.aiMode === 'manual_chatbot'
          ? 'Manual AI mode selected: copy a focused prompt into your own assistant and paste the response back into this step.'
          : 'No live AI call was made in this DEMO prototype. Usage and cost remain unavailable until a real provider reports them.',
      sourceEvidence: [],
      revision: 1,
      attempt: 0,
      previousRevisions: [],
      isDemo: true,
    },
    {
      id: 'step-4',
      order: 4,
      title: useTracker ? `Prepare update for ${issueRef}` : 'Prepare delivery summary',
      description:
        'Draft an external update preview. Requires explicit user approval before any write occurs.',
      app: useTracker ? 'issue_tracker' : 'workspace',
      operationType: useTracker ? 'issues.comment.post' : 'summary.export',
      operationCategory: useTracker ? 'external_write' : 'draft',
      targetRecord: useTracker ? `${input.project.trackerProject} / ${issueRef}` : 'Markdown export',
      requiredPermissions: useTracker
        ? ['comments:create (approval required, not connected)']
        : ['local_export'],
      parameters: {
        dryRunPreview: true,
        requiresExplicitApproval: true,
        idempotent: true,
      },
      dependencyIds: ['step-3'],
      status: useTracker ? 'waiting_approval' : 'needs_review',
      approvalState: useTracker ? 'pending_review' : 'not_required',
      instruction: useTracker
        ? `Prepare a concise comment for ${issueRef}. Do NOT send until approved.`
        : 'Format findings and suggested tests into a shareable summary.',
      resultSummary: useTracker
        ? 'Waiting Approval — preview must be reviewed before any external write.'
        : 'Needs Review — verify drafted summary before export.',
      resultDetail:
        'DEMO write safeguard active: generating a plan never automatically executes external writes. Review exact target record, permissions, and payload before approving.',
      sourceEvidence: [],
      revision: 1,
      attempt: 0,
      previousRevisions: [],
      isDemo: true,
    },
  ];

  return {
    id: planId,
    title:
      input.recipeId === 'bug_investigation'
        ? `Bug Investigation · ${issueRef}`
        : input.recipeId === 'new_feature_planning'
        ? `Feature Plan · ${input.project.name}`
        : input.recipeId === 'pull_request_review'
        ? `PR Review · ${input.project.name}`
        : input.recipeId === 'documentation_update'
        ? `Docs Update · ${input.project.name}`
        : `Custom Plan · ${input.project.name}`,
    prompt: trimmedPrompt,
    projectId: input.project.id,
    issueId: input.issue?.id,
    recipeId: input.recipeId,
    aiMode: input.aiMode,
    selectedApps: input.selectedApps,
    createdAt: ts,
    updatedAt: ts,
    steps,
    budgetAvailable: false,
    isDemo: true,
  };
}
