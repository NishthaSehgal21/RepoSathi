// Domain types grounded directly in:
// - docs/RepoSathi_Product_Research_and_Strategy.pdf (23 Dec 2026)
// - docs/RepoSathi_Discussion_28_December_2026.pdf (28 Dec 2026)

export type NavSection =
  | 'command'
  | 'repo'
  | 'connections'
  | 'activity'
  | 'spec';

export type AssistantModule = 'automation' | 'project';

// Exact 7 step states from Strategy Doc p.7
export type StepStatus =
  | 'pending'
  | 'running'
  | 'review'
  | 'verified'
  | 'failed'
  | 'stale'
  | 'blocked';

// Exact 6 pipeline stages from Strategy Doc p.7
export type PipelineStage =
  | 'prompt'
  | 'context'
  | 'plan'
  | 'check'
  | 'execute'
  | 'verify';

// Exact 5 AI compatibility modes from Strategy Doc p.8
export type AIModeId =
  | 'no_ai'
  | 'manual_chatbot'
  | 'supported_api'
  | 'local_ollama'
  | 'official_plan';

export type PermissionRisk = 'read' | 'draft' | 'write_approval_required';

export type AppConnectorId =
  | 'github'
  | 'linear'
  | 'docs'
  | 'ci'
  | 'slack'
  | 'deploy';

export type GitHubConnectMethod = 'github_app' | 'public_url';

export interface SourceEvidence {
  id: string;
  app: AppConnectorId;
  label: string;
  recordId: string;
  uri: string;
  version: string; // commit SHA or issue revision
  timestamp: string;
  summary: string;
  isMock: true;
  untrustedContent: boolean;
}

export interface ExternalReceipt {
  actionId: string;
  app: AppConnectorId;
  operation: string;
  targetRecordId: string;
  objectId: string;
  idempotencyKey: string;
  executedAt: string;
  readbackVerified: boolean;
  readbackSummary: string;
}

export interface StepRevision {
  revision: number;
  createdAt: string;
  providerLabel: string;
  promptUsed: string;
  outputSummary: string;
  outputDetail: string;
  correctionReason?: string;
  userEdited: boolean;
  tokensInput: number;
  tokensOutput: number;
  statusAtSave: StepStatus;
}

export interface WritePreviewPayload {
  targetApp: AppConnectorId;
  targetRecordId: string;
  targetTitle: string;
  targetUrl: string;
  operation: string;
  body: string;
  consequences: string[];
  idempotencyKey: string;
  requiresApproval: boolean;
  approvedAt?: string;
  rejectedAt?: string;
}

export interface WorkflowStep {
  id: string;
  workflowId: string;
  order: number;
  stage: PipelineStage;
  title: string;
  purpose: string;
  app: AppConnectorId | 'workspace';
  typedOperation: string;
  targetRecordId: string;
  sourceVersion?: string; // commit SHA or ticket revision
  validatedParams: Record<string, string | number | boolean>;
  dependencyIds: string[];
  risk: PermissionRisk;
  status: StepStatus;
  attempt: number;
  providerMode: AIModeId;
  providerModel: string;
  promptVersion: string;
  instruction: string;
  resultSummary: string;
  resultDetail: string;
  evidence: SourceEvidence[];
  revisions: StepRevision[];
  currentRevision: number;
  receipt?: ExternalReceipt;
  idempotencyKey?: string;
  writePreview?: WritePreviewPayload;
  uncertainOutcome?: boolean;
  uncertainReason?: string;
  error?: string;
  staleReason?: string;
  userEditNote?: string;
  verificationTimestamp?: string;
  tokensEstimatedInput: number;
  tokensEstimatedOutput: number;
  tokensActualInput?: number;
  tokensActualOutput?: number;
  isMockOutput: true;
}

export interface WorkflowRun {
  id: string;
  title: string;
  recipeId: string;
  originalGoal: string;
  projectKey: string;
  activeStage: PipelineStage;
  providerMode: AIModeId;
  allowedApps: AppConnectorId[];
  createdAt: string;
  updatedAt: string;
  steps: WorkflowStep[];
  budgetTokensLimit: number;
  isMock: true;
}

export interface AppConnection {
  id: AppConnectorId;
  name: string;
  category: string;
  mvpStatus: 'mvp_active_mock' | 'planned_future';
  connected: boolean;
  accountIdentity: string;
  projectScope: string;
  permissionMode: 'read_only' | 'read_and_approved_write';
  scopes: string[];
  capabilitySummary: string;
  githubMethod?: GitHubConnectMethod;
  installationId?: string;
  webhookStatus?: 'active_mock' | 'not_configured';
  lastSyncedAt?: string;
  note: string;
}

export interface TaskRecipe {
  id: string;
  name: string;
  description: string;
  module: AssistantModule;
  defaultPrompt: string;
  requiresWriteApproval: boolean;
  staticSafe: boolean; // works with no AI account
  status: 'mvp_demo' | 'template';
}

export interface RepoFileNode {
  path: string;
  type: 'file' | 'dir';
  category: 'auth' | 'api' | 'test' | 'config' | 'docs' | 'ui';
  summary: string;
  relatedPaths: string[];
  status: 'analyzed' | 'changed_incremental' | 'missing_tests' | 'missing_docs';
  lastCommitSha: string;
  linesCount?: number;
}

export interface SimulatedCommit {
  sha: string;
  shortSha: string;
  message: string;
  author: string;
  timestamp: string;
  changedFiles: string[];
  unchangedFilesPreserved: number;
  webhookStage: 'push_received' | 'analyzed_incremental';
  impactSummary: string;
}

export interface ActivityEvent {
  id: string;
  timestamp: string;
  category:
    | 'workflow'
    | 'context'
    | 'approval'
    | 'retry'
    | 'reconcile'
    | 'restore'
    | 'edit'
    | 'webhook'
    | 'connection'
    | 'export'
    | 'security';
  actor: 'user' | 'system' | 'sandbox_connector';
  title: string;
  detail: string;
  stepId?: string;
  app?: AppConnectorId | 'workspace';
  receiptId?: string;
  severity: 'info' | 'success' | 'warning' | 'error';
}

export interface BudgetSettings {
  perJobTokenLimit: number;
  monthlyBudgetUsd: number;
  estimatedUsedUsdMock: number;
  manualModePreferred: boolean;
}

export interface OllamaSetupState {
  status: 'unchecked' | 'service_missing' | 'ready' | 'downloading' | 'model_ready';
  selectedModel: string;
  downloadProgress: number;
  isSimulation: true;
  note: string;
}

export interface WorkspaceState {
  version: 1;
  activeSection: NavSection;
  activeModule: AssistantModule;
  aiMode: AIModeId;
  selectedProject: {
    name: string;
    repo: string;
    branch: string;
    commitSha: string;
    issueTrackerProject: string;
    isSandboxMock: true;
  };
  connections: AppConnection[];
  workflow: WorkflowRun;
  selectedStepId: string;
  repoFiles: RepoFileNode[];
  commits: SimulatedCommit[];
  activityLog: ActivityEvent[];
  budget: BudgetSettings;
  ollama: OllamaSetupState;
}
