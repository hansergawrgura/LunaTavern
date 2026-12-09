/**
 * Shared TypeScript contracts for SillyTavern backend REST and SSE payloads.
 */

export interface ServerVersion {
  pkgVersion: string;
  gitBranch?: string;
  gitRevision?: string;
}

export interface CharacterSummary {
  name: string;
  avatar: string;
  description?: string;
  personality?: string;
  scenario?: string;
  first_mes?: string;
  mes_example?: string;
  creator_notes?: string;
  tags?: string[];
  fav?: boolean | string;
  chat?: string;
  create_date?: string;
  date_last_chat?: number;
}

export interface RecentChatSummary {
  file_name: string;
  mes: string;
  last_mes: string;
  chat_items: number;
  avatar?: string;
  group?: string;
}

export interface ChatSwipeInfo {
  send_date?: string;
  gen_started?: string;
  gen_finished?: string;
  extra?: ChatMessageExtra;
}

export interface ChatMessageExtra {
  api?: string;
  model?: string;
  reasoning?: string;
  reasoning_duration?: number;
  token_count?: number;
  [key: string]: unknown;
}

export interface ChatMessage {
  name: string;
  is_user: boolean;
  is_system?: boolean;
  send_date?: string;
  mes: string;
  swipes?: string[];
  swipe_id?: number;
  swipe_info?: ChatSwipeInfo[];
  extra?: ChatMessageExtra;
  gen_started?: string;
  gen_finished?: string;
}

export interface ChatMetadataHeader {
  user_name?: string;
  character_name?: string;
  create_date?: string;
  chat_metadata?: Record<string, unknown>;
}

export interface GenerationParams {
  temperature: number;
  topP: number;
  maxContext: number;
  maxTokens: number;
  streaming: boolean;
  authorsNote: string;
  authorsNoteDepth: number;
}

export interface SettingsPayload {
  settings: Record<string, unknown>;
  power_user?: Record<string, unknown>;
  oai_settings?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface SettingRegistryItem {
  id: string;
  label: string;
  description: string;
  category: 'generation' | 'appearance';
  tab: 'generation' | 'appearance';
  keywords: string[];
  controlType: 'slider' | 'switch' | 'segmented' | 'textarea';
}
