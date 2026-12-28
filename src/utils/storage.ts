import type { WorkspaceState } from '../types/workspace';
import { createInitialWorkspaceState } from '../data/seedData';

const STORAGE_KEY = 'reposathi_workspace_v1';

export function loadWorkspaceState(): WorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialWorkspaceState();
    const parsed = JSON.parse(raw) as WorkspaceState;
    if (!parsed || parsed.version !== 1 || !parsed.workflow?.steps?.length) {
      return createInitialWorkspaceState();
    }
    return parsed;
  } catch {
    return createInitialWorkspaceState();
  }
}

export function saveWorkspaceState(state: WorkspaceState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in sandboxed browsers
  }
}

export function resetWorkspaceState(): WorkspaceState {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return createInitialWorkspaceState();
}
