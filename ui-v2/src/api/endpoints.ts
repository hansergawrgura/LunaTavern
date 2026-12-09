/**
 * Typed REST endpoint wrappers for SillyTavern backend APIs.
 */

import { apiFetch } from './client';
import type {
  CharacterSummary,
  ChatMessage,
  ChatMetadataHeader,
  RecentChatSummary,
  ServerVersion,
  SettingsPayload,
} from '../types/api';

function stripJsonlExtension(fileName: string): string {
  return fileName.replace(/\.jsonl$/i, '');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isChatMetadataHeader(item: unknown): item is ChatMetadataHeader {
  if (!isRecord(item)) {
    return false;
  }
  if ('mes' in item) {
    return false;
  }
  return (
    'chat_metadata' in item ||
    'user_name' in item ||
    'character_name' in item
  );
}

/**
 * Fetches server version metadata from `GET /version`.
 */
export async function fetchVersion(): Promise<ServerVersion> {
  return apiFetch<ServerVersion>('/version', { method: 'GET' });
}

/**
 * Fetches user settings and presets from `POST /api/settings/get`.
 * Normalizes `settings` when the backend serializes it as a JSON string.
 */
export async function fetchSettings(): Promise<SettingsPayload> {
  const raw = await apiFetch<Record<string, unknown>>('/api/settings/get', {
    method: 'POST',
    body: JSON.stringify({}),
  });

  let parsedSettings: Record<string, unknown> = {};
  if (typeof raw?.settings === 'string') {
    try {
      const parsed = JSON.parse(raw.settings) as unknown;
      if (isRecord(parsed)) {
        parsedSettings = parsed;
      }
    } catch {
      parsedSettings = {};
    }
  } else if (isRecord(raw?.settings)) {
    parsedSettings = raw.settings;
  }

  return {
    ...raw,
    settings: parsedSettings,
    power_user: isRecord(raw?.power_user)
      ? raw.power_user
      : isRecord(parsedSettings.power_user)
        ? parsedSettings.power_user
        : undefined,
    oai_settings: isRecord(raw?.oai_settings)
      ? raw.oai_settings
      : isRecord(parsedSettings.oai_settings)
        ? parsedSettings.oai_settings
        : undefined,
  };
}

/**
 * Persists user settings via `POST /api/settings/save`.
 */
export async function saveSettings(
  settings: Record<string, unknown>,
): Promise<void> {
  await apiFetch<void>('/api/settings/save', {
    method: 'POST',
    body: JSON.stringify(settings),
    skipJson: true,
  });
}

/**
 * Lists all available characters from `POST /api/characters/all`.
 */
export async function fetchCharacters(): Promise<CharacterSummary[]> {
  const data = await apiFetch<unknown>('/api/characters/all', {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return Array.isArray(data) ? (data as CharacterSummary[]) : [];
}

/**
 * Builds the thumbnail URL for a character avatar filename.
 */
export function getAvatarThumbnailUrl(avatar: string): string {
  return `/thumbnail?type=avatar&file=${encodeURIComponent(avatar)}`;
}

/**
 * Fetches recent chats across characters and groups from `POST /api/chats/recent`.
 */
export async function fetchRecentChats(
  max?: number,
): Promise<RecentChatSummary[]> {
  const payload = max !== undefined ? { max } : {};
  const data = await apiFetch<unknown>('/api/chats/recent', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return Array.isArray(data) ? (data as RecentChatSummary[]) : [];
}

/**
 * Lists saved chat files for a character from `POST /api/characters/chats`.
 */
export async function fetchCharacterChatList(
  avatarUrl: string,
): Promise<
  Array<{ file_name: string; mes?: string; last_mes?: string; chat_items?: number }>
> {
  const data = await apiFetch<unknown>('/api/characters/chats', {
    method: 'POST',
    body: JSON.stringify({ avatar_url: avatarUrl }),
  });
  return Array.isArray(data)
    ? (data as Array<{
        file_name: string;
        mes?: string;
        last_mes?: string;
        chat_items?: number;
      }>)
    : [];
}

/**
 * Loads a character chat transcript from `POST /api/chats/get` and separates
 * the optional leading metadata header from the message list.
 */
export async function fetchCharacterChat(
  avatarUrl: string,
  fileName: string,
): Promise<{ header: ChatMetadataHeader | null; messages: ChatMessage[] }> {
  const data = await apiFetch<unknown>('/api/chats/get', {
    method: 'POST',
    body: JSON.stringify({
      avatar_url: avatarUrl,
      file_name: stripJsonlExtension(fileName),
    }),
  });

  if (!Array.isArray(data) || data.length === 0) {
    return { header: null, messages: [] };
  }

  if (isChatMetadataHeader(data[0])) {
    return {
      header: data[0],
      messages: data.slice(1) as ChatMessage[],
    };
  }

  return {
    header: null,
    messages: data as ChatMessage[],
  };
}

/**
 * Saves a character chat transcript via `POST /api/chats/save`.
 */
export async function saveCharacterChat(
  avatarUrl: string,
  fileName: string,
  header: ChatMetadataHeader | null,
  messages: ChatMessage[],
): Promise<void> {
  await apiFetch<void>('/api/chats/save', {
    method: 'POST',
    body: JSON.stringify({
      avatar_url: avatarUrl,
      file_name: stripJsonlExtension(fileName),
      chat: header ? [header, ...messages] : messages,
    }),
    skipJson: true,
  });
}
