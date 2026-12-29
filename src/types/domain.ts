// Core typed domain contracts for RepoSathi frontend & future FastAPI backend

export type ThemeMode = 'dark' | 'light';

export type RouteKey =
  | 'overview'
  | 'projects'
  | 'project-assistant'
  | 'command-center'
  | 'workflows'
  | 'connections'
  | 'activity'
  | 'settings';

// Exact 9 workflow step states requested
export type WorkflowStepStatus =
  | 'draft'
  | 'pending'
  | 'running'
  | 'needs_review'
  | 'waiting_approval'
  | 'verified'
  | 'failed'
  | 'blocked'
  | 'stale';

export type StepActionId =
  | 'edit'
  | 'inspect_result'
  | 'retry_step'
  | 'review_action'
  | 'approve'
  | 'restore_previous';

export type ApprovalState =
  | 'not_required'
  | 'pending_review'
  | 'approved'
  | 'rejected';

export type IntegrationAppId = 'github' | 'issue_tracker' | 'workspace';

export type IntegrationConnectionStatus =
  | 'not_connected'
  | 'connected'
  | 'error';

export type AIModeId =
  | 'no_ai'
  | 'manual_chatbot'
  | 'supported_api'
  | 'local_ollama';

export type RecipeId =
  | 'bug_investigation'
  | 'new_feature_planning'
  | 'pull_request_review'
  | 'documentation_update';

export interface WorkspaceOption {
  id: string;
  name: string;
  slug: string;
  roleLabel: string;
  isDemo: true;
}

export interface ProjectOption {
  id: string;
  workspaceId: string;
  name: string;
  repository: string;
  defaultBranch: string;
  lastCommitRef: string;
  trackerProject: string;
  language: string;
  contextSummary: string;
  isDemo: true;
}

export interface IssueTaskOption {
  id: string;
  projectId: string;
  key: string;
  title: string;
  type: 'bug' | 'feature' | 'review' | 'docs';
  statusLabel: string;
  summary: string;
  isDemo: true;
}

export interface AppConnectionSummary {
  id: Exclude<IntegrationAppId, 'workspace'>;
  name: string;
  providerLabel: string;
  status: IntegrationConnectionStatus;
  permissionSummary: string;
  scopes: string[];
  note: string;
  isDemo: true;
}

export interface TaskRecipeDefinition {
  id: RecipeId;
  title: string;
  description: string;
  defaultPrompt: string;
  defaultApps: Array<Exclude<IntegrationAppId, 'workspace'>>;
  requiresWriteApproval: boolean;
}

export interface SourceReference {
  id: string;
  label: string;
  app: IntegrationAppId;
  recordId: string;
  refVersion?: string;
  note: string;
  isDemo: true;
}

export interface UsageInfo {
  inputTokens?: number;
  outputTokens?: number;
  estimatedCostUsd?: number;
  budgetCapUsd?: number;
  isEstimated: boolean;
  sourceLabel: string;
}

export interface StepRevisionRecord {
  revision: number;
  savedAt: string;
  instruction: string;
  resultSummary: string;
  resultDetail: string;
  status: WorkflowStepStatus;
  note?: string;
}

export interface ActionReceipt {
  actionId: string;
  app: IntegrationAppId;
  operation: string;
  targetRecord: string;
  objectId: string;
  idempotencyKey: string;
  executedAt: string;
  readbackVerified: boolean;
  note: string;
}

export interface WorkflowStep {
  id: string;
  order: number;
  title: string;
  description: string;
  app: IntegrationAppId;
  operationType: string;
  operationCategory: 'read' | 'draft' | 'external_write';
  targetRecord: string;
  requiredPermissions: string[];
  parameters: Record<string, string | number | boolean>;
  dependencyIds: string[];
  status: WorkflowStepStatus;
  approvalState: ApprovalState;
  instruction: string;
  resultSummary: string;
  resultDetail: string;
  sourceEvidence: SourceReference[];
  usage?: UsageInfo; // Undefined when unavailable — never fabricate
  errorMessage?: string;
  staleReason?: string;
  revision: number;
  attempt: number;
  previousRevisions: StepRevisionRecord[];
  hasCompletedExternalWrite?: boolean;
  idempotencyKey?: string;
  uncertainOutcome?: boolean;
  uncertainReason?: string;
  receipt?: ActionReceipt;
  isDemo: true;
}

export interface WorkflowPlan {
  id: string;
  title: string;
  prompt: string;
  projectId: string;
  issueId?: string;
  recipeId?: RecipeId;
  aiMode: AIModeId;
  selectedApps: Array<Exclude<IntegrationAppId, 'workspace'>>;
  createdAt: string;
  updatedAt: string;
  steps: WorkflowStep[];
  budgetAvailable: boolean;
  budgetSummary?: {
    capUsd?: number;
    spentUsd?: number;
  };
  isDemo: true;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  read: boolean;
  kind: 'info' | 'warning' | 'demo';
}

export interface UserProfile {
  name: string;
  handle: string;
  email: string;
  initials: string;
  isDemo: true;
}

/**
 * Determine strictly valid actions for the current workflow step state.
 * Never allow blindly repeating a completed external write.
 */
export function getValidStepActions(step: WorkflowStep): StepActionId[] {
  const actions: StepActionId[] = [];
  const hasPrev = step.previousRevisions.length > 0;
  const isCompletedExternalWrite =
    step.operationCategory === 'external_write' &&
    step.status === 'verified' &&
    Boolean(step.hasCompletedExternalWrite);

  switch (step.status) {
    case 'draft':
      actions.push('edit', 'inspect_result');
      if (hasPrev) actions.push('restore_previous');
      break;
    case 'pending':
      actions.push('edit');
      if (step.approvalState === 'pending_review') actions.push('review_action');
      break;
    case 'running':
      actions.push('inspect_result');
      break;
    case 'needs_review':
      actions.push('inspect_result', 'edit', 'review_action', 'retry_step');
      if (hasPrev) actions.push('restore_previous');
      break;
    case 'waiting_approval':
      actions.push('review_action', 'approve', 'edit', 'inspect_result');
      if (hasPrev) actions.push('restore_previous');
      break;
    case 'verified':
      actions.push('inspect_result');
      if (!isCompletedExternalWrite) {
        actions.push('edit', 'retry_step');
      }
      if (hasPrev && !isCompletedExternalWrite) {
        actions.push('restore_previous');
      }
      break;
    case 'failed':
      actions.push('edit', 'retry_step', 'inspect_result');
      if (hasPrev) actions.push('restore_previous');
      break;
    case 'blocked':
      actions.push('review_action', 'edit', 'inspect_result');
      if (hasPrev) actions.push('restore_previous');
      break;
    case 'stale':
      actions.push('review_action', 'edit', 'retry_step', 'inspect_result');
      if (hasPrev) actions.push('restore_previous');
      break;
  }

  return actions;
}
