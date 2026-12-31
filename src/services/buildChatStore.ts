// Conversation history store across all projects.
// Saves locally in localStorage AND syncs to Supabase Postgres when signed in.

import { isSupabaseConfigured, supabase } from './supabaseClient';
import type { BuilderProviderId, ChatImageAttachment } from './aiProviders';

export interface BuildChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  providerId?: BuilderProviderId | null;
  modelName?: string | null;
  attachedFiles: string[];
  images?: ChatImageAttachment[];
  createdAt: string;
}

export interface BuildConversation {
  id: string;
  projectId: string | null;
  projectLabel: string;
  title: string;
  providerId: BuilderProviderId;
  modelName: string;
  createdAt: string;
  updatedAt: string;
  messages: BuildChatMessage[];
  synced?: boolean;
}

const STORAGE_KEY = 'reposathi_build_chats_v1';

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function loadLocalConversations(): BuildConversation[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BuildConversation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalConversations(list: BuildConversation[]): void {
  try {
    // Strip heavy base64 image dataURLs before writing to localStorage so storage quota stays healthy.
    const slim = list.map((c) => ({
      ...c,
      messages: c.messages.map(({ images: _images, ...rest }) => rest),
    }));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
  } catch {
    // Ignore storage errors
  }
}

export function createConversationObject(opts: {
  projectId: string | null;
  projectLabel: string;
  providerId: BuilderProviderId;
  modelName: string;
  title?: string;
}): BuildConversation {
  const now = new Date().toISOString();
  return {
    id: makeUuid(),
    projectId: opts.projectId,
    projectLabel: opts.projectLabel || 'Local workspace',
    title: opts.title?.trim() || 'New build chat',
    providerId: opts.providerId,
    modelName: opts.modelName,
    createdAt: now,
    updatedAt: now,
    messages: [],
    synced: false,
  };
}

export function makeMessageObject(opts: {
  role: 'user' | 'assistant' | 'system';
  content: string;
  providerId?: BuilderProviderId | null;
  modelName?: string | null;
  attachedFiles?: string[];
  images?: ChatImageAttachment[];
}): BuildChatMessage {
  return {
    id: makeUuid(),
    role: opts.role,
    content: opts.content,
    providerId: opts.providerId ?? null,
    modelName: opts.modelName ?? null,
    attachedFiles: opts.attachedFiles ?? [],
    ...(opts.images && opts.images.length > 0 ? { images: opts.images } : {}),
    createdAt: new Date().toISOString(),
  };
}

export async function fetchRemoteConversations(): Promise<BuildConversation[]> {
  if (!isSupabaseConfigured) return [];
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return [];

  const { data, error } = await supabase
    .from('build_conversations')
    .select('*, build_messages(*)')
    .order('updated_at', { ascending: false });

  if (error || !data) return [];

  return data.map((row) => {
    const msgs = Array.isArray(row.build_messages)
      ? [...row.build_messages]
          .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at))
          .map((m) => ({
            id: m.id as string,
            role: m.role as 'user' | 'assistant' | 'system',
            content: m.content as string,
            providerId: (m.provider_id as BuilderProviderId | null) ?? null,
            modelName: (m.model_name as string | null) ?? null,
            attachedFiles: Array.isArray(m.attached_files) ? (m.attached_files as string[]) : [],
            createdAt: m.created_at as string,
          }))
      : [];
    return {
      id: row.id as string,
      projectId: (row.project_id as string | null) ?? null,
      projectLabel: (row.project_label as string) || 'Local workspace',
      title: (row.title as string) || 'New build chat',
      providerId: (row.provider_id as BuilderProviderId) || 'local_ollama',
      modelName: (row.model_name as string) || 'deepseek-r1:7b',
      createdAt: row.created_at as string,
      updatedAt: row.updated_at as string,
      messages: msgs,
      synced: true,
    };
  });
}

export async function upsertRemoteConversation(conv: BuildConversation): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return;
  await supabase.from('build_conversations').upsert(
    {
      id: conv.id,
      user_id: userRes.user.id,
      project_id: conv.projectId,
      project_label: conv.projectLabel,
      title: conv.title,
      provider_id: conv.providerId,
      model_name: conv.modelName,
      updated_at: conv.updatedAt,
    },
    { onConflict: 'id' }
  );
}

export async function insertRemoteMessage(
  conversationId: string,
  msg: BuildChatMessage
): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return;
  await supabase.from('build_messages').upsert(
    {
      id: msg.id,
      conversation_id: conversationId,
      user_id: userRes.user.id,
      role: msg.role,
      content: msg.content,
      provider_id: msg.providerId ?? null,
      model_name: msg.modelName ?? null,
      attached_files: msg.attachedFiles,
      created_at: msg.createdAt,
    },
    { onConflict: 'id' }
  );
}

export async function deleteRemoteConversation(conversationId: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { data: userRes } = await supabase.auth.getUser();
  if (!userRes.user) return;
  await supabase.from('build_conversations').delete().eq('id', conversationId);
}
