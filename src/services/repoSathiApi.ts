// Typed API service placeholders for future FastAPI endpoints.
// Kept strictly separate from UI state and demo data.

import type {
  AIModeId,
  AppConnectionSummary,
  IntegrationAppId,
  IssueTaskOption,
  ProjectOption,
  RecipeId,
  WorkflowPlan,
  WorkflowStep,
  WorkspaceOption,
} from '../types/domain';
import { apiRequest } from './apiClient';

export interface GeneratePlanRequest {
  workspaceId: string;
  projectId: string;
  issueId?: string;
  prompt: string;
  aiMode: AIModeId;
  recipeId?: RecipeId;
  selectedApps: Array<Exclude<IntegrationAppId, 'workspace'>>;
}

export interface EditStepRequest {
  instruction: string;
  correctionReason?: string;
}

export interface RetryStepRequest {
  reason?: string;
  preserveUnrelatedSteps: true;
}

export const repoSathiApi = {
  // Workspaces & Projects
  listWorkspaces: () => apiRequest<WorkspaceOption[]>('/workspaces'),
  listProjects: (workspaceId: string) =>
    apiRequest<ProjectOption[]>(`/workspaces/${workspaceId}/projects`),
  listIssues: (projectId: string) =>
    apiRequest<IssueTaskOption[]>(`/projects/${projectId}/issues`),
  listConnections: (workspaceId: string) =>
    apiRequest<AppConnectionSummary[]>(`/workspaces/${workspaceId}/connections`),

  // Command Center & Workflow Engine
  generateWorkflowPlan: (payload: GeneratePlanRequest) =>
    apiRequest<WorkflowPlan>('/workflows/plan', { method: 'POST', body: payload }),
  editWorkflowStep: (workflowId: string, stepId: string, payload: EditStepRequest) =>
    apiRequest<WorkflowStep>(`/workflows/${workflowId}/steps/${stepId}`, {
      method: 'PATCH',
      body: payload,
    }),
  retryWorkflowStep: (workflowId: string, stepId: string, payload: RetryStepRequest) =>
    apiRequest<WorkflowStep>(`/workflows/${workflowId}/steps/${stepId}/retry`, {
      method: 'POST',
      body: payload,
    }),
  approveWorkflowStep: (workflowId: string, stepId: string) =>
    apiRequest<WorkflowStep>(`/workflows/${workflowId}/steps/${stepId}/approve`, {
      method: 'POST',
    }),
  restoreStepRevision: (workflowId: string, stepId: string, revision: number) =>
    apiRequest<WorkflowStep>(`/workflows/${workflowId}/steps/${stepId}/restore`, {
      method: 'POST',
      body: { revision },
    }),

  // Future Modules (placeholders)
  analyzeRepository: (projectId: string) =>
    apiRequest(`/projects/${projectId}/analyze`, { method: 'POST' }),
  listActivity: (workspaceId: string) =>
    apiRequest(`/workspaces/${workspaceId}/activity`),
};
