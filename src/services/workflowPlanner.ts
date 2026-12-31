import type {
  AIModeId,
  IntegrationAppId,
  RecipeId,
  WorkflowPlan,
  WorkflowStep,
} from '../types/domain';
import type { ActiveRepoContext } from '../components/shell/AppShell';

interface WorkflowPlanInput {
  prompt: string;
  repo: ActiveRepoContext;
  aiMode: AIModeId;
  recipeId?: RecipeId;
  selectedApps: Array<Exclude<IntegrationAppId, 'workspace'>>;
  attachedFiles?: string[];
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

export function buildWorkflowPlan(input: WorkflowPlanInput): WorkflowPlan {
  const ts = new Date().toISOString();
  const planId = `wf_${Math.random().toString(36).slice(2, 10)}`;
  const useGitHub = input.selectedApps.includes('github') && input.repo.isLive;
  const trimmedPrompt = input.prompt.trim();
  const repoLabel = input.repo.isLive ? input.repo.fullName : 'No repository connected';
  const branchLabel = input.repo.branch || 'default';
  const filesNote =
    input.attachedFiles && input.attachedFiles.length > 0
      ? `Attached files: ${input.attachedFiles.join(', ')}.`
      : 'No files attached.';

  const steps: WorkflowStep[] = [
    {
      id: 'step-1',
      order: 1,
      title: 'Capture task requirements',
      description: 'Structure the goal into clear, editable acceptance criteria.',
      app: 'workspace',
      operationType: 'prompt.structure',
      operationCategory: 'read',
      targetRecord: input.repo.isLive ? repoLabel : 'Workspace',
      requiredPermissions: ['local_workspace'],
      parameters: {
        readOnly: true,
        ...(input.repo.isLive ? { repository: repoLabel, branch: branchLabel } : {}),
      },
      dependencyIds: [],
      status: 'needs_review',
      approvalState: 'not_required',
      instruction: `Break down goal: "${trimmedPrompt.slice(0, 200)}"`,
      resultSummary: 'Draft created from prompt. Review or edit before continuing.',
      resultDetail: `${trimmedPrompt}\n\n${filesNote}`,
      sourceEvidence: [],
      revision: 1,
      attempt: 0,
      previousRevisions: [],
    },
    {
      id: 'step-2',
      order: 2,
      title: useGitHub ? `Inspect ${repoLabel}` : 'Gather repository context',
      description: useGitHub
        ? 'Read-only inspection of repository tree, imports, and target files.'
        : 'Connect and import a repository in Projects to inspect real source files.',
      app: useGitHub ? 'github' : 'workspace',
      operationType: useGitHub ? 'github.repo.inspect' : 'context.pending_repo',
      operationCategory: 'read',
      targetRecord: useGitHub ? `${repoLabel}@${branchLabel}` : 'No repository connected',
      requiredPermissions: useGitHub ? ['contents:read'] : ['local_workspace'],
      parameters: useGitHub
        ? { repository: repoLabel, branch: branchLabel, readOnly: true }
        : { readOnly: true },
      dependencyIds: ['step-1'],
      status: 'pending',
      approvalState: 'not_required',
      instruction: useGitHub
        ? `Inspect files relevant to "${trimmedPrompt.slice(0, 120)}" on branch ${branchLabel}.`
        : 'Import a GitHub repository in Projects or paste relevant context manually.',
      resultSummary: useGitHub
        ? 'Pending inspection — run in Projects Explorer or paste context.'
        : 'No repository connected yet.',
      resultDetail: useGitHub
        ? `Target repository: ${repoLabel} (branch: ${branchLabel}).`
        : 'Import a public GitHub repository under Projects to attach live source context.',
      sourceEvidence: [],
      revision: 1,
      attempt: 0,
      previousRevisions: [],
    },
    {
      id: 'step-3',
      order: 3,
      title: 'Draft analysis & plan',
      description: 'Synthesize requirements and context into a reviewable result.',
      app: 'workspace',
      operationType: 'assistant.draft_plan',
      operationCategory: 'draft',
      targetRecord: input.repo.isLive ? repoLabel : 'Workspace',
      requiredPermissions:
        input.aiMode === 'no_ai'
          ? ['deterministic_template']
          : input.aiMode === 'manual_chatbot'
            ? ['manual_copy_paste']
            : ['local_ollama'],
      parameters: {
        aiMode: input.aiMode,
        autoExecuteWrites: false,
      },
      dependencyIds: ['step-1', 'step-2'],
      status: 'draft',
      approvalState: 'not_required',
      instruction: `Address goal: "${trimmedPrompt}"`,
      resultSummary:
        input.aiMode === 'manual_chatbot'
          ? 'Copy the focused prompt and paste the model response here.'
          : 'No AI call executed automatically. Run locally or paste output.',
      resultDetail: 'Awaiting local model output or pasted response.',
      sourceEvidence: [],
      revision: 1,
      attempt: 0,
      previousRevisions: [],
    },
    {
      id: 'step-4',
      order: 4,
      title: 'Prepare review summary',
      description: 'Review and export final findings. No external writes occur without approval.',
      app: 'workspace',
      operationType: 'summary.export',
      operationCategory: 'draft',
      targetRecord: 'Markdown / JSON export',
      requiredPermissions: ['local_export'],
      parameters: {
        requiresExplicitApproval: true,
      },
      dependencyIds: ['step-3'],
      status: 'waiting_approval',
      approvalState: 'pending_review',
      instruction: 'Verify drafted findings and tests before exporting or sharing.',
      resultSummary: 'Awaiting review before completion.',
      resultDetail: 'Export available once steps above are reviewed.',
      sourceEvidence: [],
      revision: 1,
      attempt: 0,
      previousRevisions: [],
    },
  ];

  return {
    id: planId,
    title: trimmedPrompt.slice(0, 48) + (trimmedPrompt.length > 48 ? '…' : ''),
    prompt: trimmedPrompt,
    projectId: input.repo.projectId ?? '',
    recipeId: input.recipeId,
    aiMode: input.aiMode,
    selectedApps: useGitHub ? ['github'] : [],
    createdAt: ts,
    updatedAt: ts,
    steps,
    budgetAvailable: false,
  };
}
