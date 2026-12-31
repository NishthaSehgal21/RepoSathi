import type { AIModeId, TaskRecipeDefinition } from '../types/domain';

export const AI_MODES: Array<{
  id: AIModeId;
  label: string;
  shortLabel: string;
  note: string;
}> = [
  {
    id: 'local_ollama',
    label: 'DeepSeek · Local (Ollama)',
    shortLabel: 'DeepSeek · Local',
    note: 'Run deepseek-r1:7b locally via Ollama at localhost:11434 with zero API token charges.',
  },
  {
    id: 'manual_chatbot',
    label: 'Manual chatbot (copy / paste)',
    shortLabel: 'Manual · Copy/Paste',
    note: 'Copy focused prompts to your own assistant and paste structured results back.',
  },
  {
    id: 'no_ai',
    label: 'No AI (deterministic recipes)',
    shortLabel: 'No AI',
    note: 'Static templates and manual step editing. Zero model calls.',
  },
  {
    id: 'supported_api',
    label: 'Supported API (BYOK)',
    shortLabel: 'API · BYOK',
    note: 'Server-configured provider API key with explicit budget limits (coming soon).',
  },
];

export const TASK_RECIPES: TaskRecipeDefinition[] = [
  {
    id: 'bug_investigation',
    title: 'Investigate an issue',
    description: 'Read issue context, inspect relevant files, propose tests, and draft an update.',
    defaultPrompt:
      'Investigate the reported issue in the current repository, cite relevant files, suggest focused regression tests, and draft a status update without posting until approved.',
    defaultApps: ['github'],
    requiresWriteApproval: true,
  },
  {
    id: 'pull_request_review',
    title: 'Review changes',
    description: 'Inspect recent changes and draft concise review findings.',
    defaultPrompt:
      'Review recent changes in the current repository, check for regressions or missing tests, and summarize findings.',
    defaultApps: ['github'],
    requiresWriteApproval: false,
  },
  {
    id: 'new_feature_planning',
    title: 'Explain repository',
    description: 'Summarize architecture, key entrypoints, and module dependencies.',
    defaultPrompt:
      'Explain the structure of the current repository, highlight main modules and entrypoints, and note any missing tests or documentation.',
    defaultApps: ['github'],
    requiresWriteApproval: false,
  },
  {
    id: 'documentation_update',
    title: 'Documentation update',
    description: 'Compare code against README/docs and draft edits.',
    defaultPrompt:
      'Compare recent changes against repository documentation and draft concise updates for review.',
    defaultApps: ['github'],
    requiresWriteApproval: true,
  },
];
