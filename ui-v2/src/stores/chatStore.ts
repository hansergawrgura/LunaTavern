/**
 * Workspace chat state, message mutations, and RAF-throttled SSE streaming store.
 */

import { create } from 'zustand';
import {
  fetchCharacterChat,
  fetchCharacterChatList,
  fetchCharacters,
  fetchRecentChats,
  saveCharacterChat,
} from '../api/endpoints';
import { streamChatCompletion } from '../api/streaming';
import type {
  CharacterSummary,
  ChatMessage,
  ChatMetadataHeader,
  RecentChatSummary,
} from '../types/api';
import { useSettingsStore } from './settingsStore';
import { useToastStore } from './toastStore';

export type ChatStatus = 'idle' | 'loading' | 'streaming' | 'error';

export interface CharacterChatSummary {
  file_name: string;
  mes?: string;
  last_mes?: string;
  chat_items?: number;
}

interface ChatStoreState {
  characters: CharacterSummary[];
  recentChats: RecentChatSummary[];
  characterChats: CharacterChatSummary[];
  activeCharacter: CharacterSummary | null;
  activeChatFile: string | null;
  chatHeader: ChatMetadataHeader | null;
  messages: ChatMessage[];
  status: ChatStatus;
  errorMessage: string | null;
  loadWorkspaceData: () => Promise<void>;
  selectCharacter: (character: CharacterSummary) => Promise<void>;
  openChatFile: (avatarUrl: string, fileName: string) => Promise<void>;
  startNewChat: () => Promise<void>;
  sendMessage: (content: string) => Promise<void>;
  continueGeneration: () => Promise<void>;
  impersonateUser: () => Promise<void>;
  regenerateMessage: (index: number) => Promise<void>;
  switchSwipe: (
    index: number,
    direction: 'prev' | 'next' | number,
  ) => Promise<void>;
  editMessage: (index: number, nextContent: string) => Promise<void>;
  deleteMessage: (index: number) => Promise<void>;
  stopStreaming: () => void;
  closeActiveChat: () => void;
}

let activeAbortController: AbortController | null = null;
let scheduledRafId: number | null = null;
let scheduledTimeoutId: ReturnType<typeof setTimeout> | null = null;

function scheduleUiFrame(callback: () => void): void {
  if (
    typeof window !== 'undefined' &&
    typeof window.requestAnimationFrame === 'function'
  ) {
    scheduledRafId = window.requestAnimationFrame(() => {
      scheduledRafId = null;
      callback();
    });
    return;
  }
  scheduledTimeoutId = setTimeout(() => {
    scheduledTimeoutId = null;
    callback();
  }, 16);
}

function cancelUiFrame(): void {
  if (
    scheduledRafId !== null &&
    typeof window !== 'undefined' &&
    typeof window.cancelAnimationFrame === 'function'
  ) {
    window.cancelAnimationFrame(scheduledRafId);
    scheduledRafId = null;
  }
  if (scheduledTimeoutId !== null) {
    clearTimeout(scheduledTimeoutId);
    scheduledTimeoutId = null;
  }
}

function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === 'AbortError';
}

function createTimestampChatFileName(characterName: string): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} @${pad(now.getHours())}h ${pad(now.getMinutes())}m ${pad(now.getSeconds())}s`;
  const safeName = characterName.trim() || 'Chat';
  return `${safeName} - ${stamp}`;
}

function buildCompletionMessages(
  character: CharacterSummary,
  messages: ChatMessage[],
  extraSystemInstruction?: string,
): Array<{ role: 'system' | 'user' | 'assistant'; content: string }> {
  const { generation } = useSettingsStore.getState();
  const result: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> =
    [];

  const systemParts: string[] = [];
  if (character.description) {
    systemParts.push(character.description);
  }
  if (character.personality) {
    systemParts.push(`Personality: ${character.personality}`);
  }
  if (character.scenario) {
    systemParts.push(`Scenario: ${character.scenario}`);
  }
  if (systemParts.length > 0) {
    result.push({ role: 'system', content: systemParts.join('\n\n') });
  }

  const history = messages.map((msg) => ({
    role: (msg.is_system
      ? 'system'
      : msg.is_user
        ? 'user'
        : 'assistant') as 'system' | 'user' | 'assistant',
    content: msg.mes,
  }));

  if (generation.authorsNote.trim()) {
    const depth = Math.max(0, Math.min(history.length, generation.authorsNoteDepth));
    const insertIndex = history.length - depth;
    history.splice(insertIndex, 0, {
      role: 'system',
      content: generation.authorsNote.trim(),
    });
  }

  result.push(...history);

  if (extraSystemInstruction) {
    result.push({ role: 'system', content: extraSystemInstruction });
  }

  return result;
}

async function persistChatSnapshot(
  avatarUrl: string | undefined,
  fileName: string | null,
  header: ChatMetadataHeader | null,
  messages: ChatMessage[],
): Promise<void> {
  if (!avatarUrl || !fileName) {
    return;
  }
  try {
    await saveCharacterChat(avatarUrl, fileName, header, messages);
  } catch {
    useToastStore.getState().pushToast({
      message: 'Failed to save chat history',
      variant: 'error',
    });
  }
}

export const useChatStore = create<ChatStoreState>((set, get) => {
  const runStreamIntoMessage = async (params: {
    targetIndex: number;
    promptMessages: Array<{
      role: 'system' | 'user' | 'assistant';
      content: string;
    }>;
    prefixText?: string;
    prefixReasoning?: string;
  }): Promise<void> => {
    const { activeCharacter, activeChatFile, chatHeader } = get();
    if (!activeCharacter) {
      return;
    }

    if (activeAbortController) {
      activeAbortController.abort();
      activeAbortController = null;
    }
    cancelUiFrame();

    const controller = new AbortController();
    activeAbortController = controller;

    const settingsState = useSettingsStore.getState();
    const prefixText = params.prefixText ?? '';
    const prefixReasoning = params.prefixReasoning ?? '';

    let latestText = prefixText;
    let latestReasoning = prefixReasoning;
    let framePending = false;

    const flushMessageUpdate = (markFinished: boolean) => {
      framePending = false;
      set((state) => {
        const current = state.messages[params.targetIndex];
        if (!current) {
          return state;
        }
        const nextMessages = [...state.messages];
        const swipeId = current.swipe_id ?? 0;
        const nextSwipes = current.swipes ? [...current.swipes] : undefined;
        if (nextSwipes && swipeId >= 0 && swipeId < nextSwipes.length) {
          nextSwipes[swipeId] = latestText;
        }
        const nextExtra = latestReasoning
          ? { ...current.extra, reasoning: latestReasoning }
          : current.extra;

        nextMessages[params.targetIndex] = {
          ...current,
          mes: latestText,
          swipes: nextSwipes,
          extra: nextExtra,
          gen_finished: markFinished
            ? new Date().toISOString()
            : current.gen_finished,
        };
        return { messages: nextMessages };
      });
    };

    set({ status: 'streaming', errorMessage: null });

    try {
      const finalChunk = await streamChatCompletion({
        messages: params.promptMessages,
        generation: settingsState.generation,
        model: settingsState.activeModel || undefined,
        chatCompletionSource: settingsState.mainApi || 'openai',
        signal: controller.signal,
        onChunk: (update) => {
          latestText = prefixText + update.text;
          latestReasoning = prefixReasoning + update.reasoning;
          if (!framePending && !update.done) {
            framePending = true;
            scheduleUiFrame(() => flushMessageUpdate(false));
          }
        },
      });

      cancelUiFrame();
      latestText = prefixText + finalChunk.text;
      latestReasoning = prefixReasoning + finalChunk.reasoning;
      flushMessageUpdate(true);

      if (activeAbortController === controller) {
        activeAbortController = null;
      }

      set({ status: 'idle' });
      await persistChatSnapshot(
        activeCharacter.avatar,
        activeChatFile,
        chatHeader,
        get().messages,
      );
    } catch (error) {
      cancelUiFrame();
      if (activeAbortController === controller) {
        activeAbortController = null;
      }

      if (isAbortError(error)) {
        flushMessageUpdate(true);
        set({ status: 'idle' });
        await persistChatSnapshot(
          activeCharacter.avatar,
          activeChatFile,
          chatHeader,
          get().messages,
        );
        return;
      }

      const message =
        error instanceof Error ? error.message : 'Generation failed';
      set({ status: 'error', errorMessage: message });
      useToastStore.getState().pushToast({
        message,
        variant: 'error',
      });
    }
  };

  return {
    characters: [],
    recentChats: [],
    characterChats: [],
    activeCharacter: null,
    activeChatFile: null,
    chatHeader: null,
    messages: [],
    status: 'idle',
    errorMessage: null,

    loadWorkspaceData: async () => {
      const [charactersResult, recentResult] = await Promise.allSettled([
        fetchCharacters(),
        fetchRecentChats(12),
      ]);

      set((state) => ({
        characters:
          charactersResult.status === 'fulfilled'
            ? charactersResult.value
            : state.characters,
        recentChats:
          recentResult.status === 'fulfilled'
            ? recentResult.value
            : state.recentChats,
      }));

      if (
        charactersResult.status === 'rejected' &&
        recentResult.status === 'rejected'
      ) {
        useToastStore.getState().pushToast({
          message: 'Failed to load workspace characters and recent chats',
          variant: 'warning',
        });
      }
    },

    selectCharacter: async (character) => {
      get().stopStreaming();
      set({
        activeCharacter: character,
        status: 'loading',
        errorMessage: null,
      });

      try {
        const chatList = await fetchCharacterChatList(character.avatar);
        set({ characterChats: chatList });

        const preferredFile =
          character.chat &&
          chatList.some(
            (item) =>
              item.file_name === character.chat ||
              item.file_name.replace(/\.jsonl$/i, '') ===
                character.chat?.replace(/\.jsonl$/i, ''),
          )
            ? character.chat
            : chatList[0]?.file_name;

        if (preferredFile) {
          await get().openChatFile(character.avatar, preferredFile);
          return;
        }

        await get().startNewChat();
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Failed to load character chats';
        set({ status: 'error', errorMessage: message });
        useToastStore.getState().pushToast({ message, variant: 'error' });
      }
    },

    openChatFile: async (avatarUrl, fileName) => {
      get().stopStreaming();

      const matchedCharacter =
        get().characters.find((c) => c.avatar === avatarUrl) ??
        (get().activeCharacter?.avatar === avatarUrl
          ? get().activeCharacter
          : null);

      set({
        status: 'loading',
        errorMessage: null,
        activeCharacter: matchedCharacter,
      });

      try {
        const [{ header, messages }, chatList] = await Promise.all([
          fetchCharacterChat(avatarUrl, fileName),
          fetchCharacterChatList(avatarUrl).catch(() => get().characterChats),
        ]);

        const resolvedCharacter: CharacterSummary = matchedCharacter ?? {
          name:
            header?.character_name ??
            avatarUrl.replace(/\.png$/i, ''),
          avatar: avatarUrl,
        };

        set({
          activeCharacter: resolvedCharacter,
          activeChatFile: fileName,
          chatHeader: header,
          messages,
          characterChats: chatList,
          status: 'idle',
        });
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Failed to open chat file';
        set({ status: 'error', errorMessage: message });
        useToastStore.getState().pushToast({ message, variant: 'error' });
      }
    },

    startNewChat: async () => {
      const { activeCharacter } = get();
      if (!activeCharacter) {
        return;
      }

      get().stopStreaming();

      const fileName = createTimestampChatFileName(activeCharacter.name);
      const header: ChatMetadataHeader = {
        user_name: 'User',
        character_name: activeCharacter.name,
        create_date: new Date().toISOString(),
        chat_metadata: {},
      };

      const initialMessages: ChatMessage[] = activeCharacter.first_mes
        ? [
            {
              name: activeCharacter.name,
              is_user: false,
              send_date: new Date().toISOString(),
              mes: activeCharacter.first_mes,
              swipes: [activeCharacter.first_mes],
              swipe_id: 0,
              extra: {},
            },
          ]
        : [];

      set({
        activeChatFile: fileName,
        chatHeader: header,
        messages: initialMessages,
        status: 'idle',
        errorMessage: null,
      });

      await persistChatSnapshot(
        activeCharacter.avatar,
        fileName,
        header,
        initialMessages,
      );
    },

    sendMessage: async (content) => {
      const trimmed = content.trim();
      const { activeCharacter } = get();
      if (!trimmed || !activeCharacter) {
        return;
      }

      get().stopStreaming();

      let { activeChatFile, chatHeader } = get();
      if (!activeChatFile) {
        activeChatFile = createTimestampChatFileName(activeCharacter.name);
        chatHeader = {
          user_name: 'User',
          character_name: activeCharacter.name,
          create_date: new Date().toISOString(),
          chat_metadata: {},
        };
      }

      const now = new Date().toISOString();
      const userMessage: ChatMessage = {
        name: chatHeader?.user_name || 'User',
        is_user: true,
        send_date: now,
        mes: trimmed,
        extra: {},
      };

      const assistantPlaceholder: ChatMessage = {
        name: activeCharacter.name,
        is_user: false,
        send_date: now,
        gen_started: now,
        mes: '',
        swipes: [''],
        swipe_id: 0,
        extra: {},
      };

      const historyWithUser = [...get().messages, userMessage];
      const targetIndex = historyWithUser.length;
      const nextMessages = [...historyWithUser, assistantPlaceholder];

      set({
        activeChatFile,
        chatHeader,
        messages: nextMessages,
      });

      const promptMessages = buildCompletionMessages(
        activeCharacter,
        historyWithUser,
      );

      await runStreamIntoMessage({
        targetIndex,
        promptMessages,
      });
    },

    continueGeneration: async () => {
      const { activeCharacter, messages } = get();
      if (!activeCharacter || messages.length === 0) {
        return;
      }

      get().stopStreaming();

      const lastIndex = messages.length - 1;
      const lastMessage = messages[lastIndex];

      if (lastMessage.is_user) {
        const placeholder: ChatMessage = {
          name: activeCharacter.name,
          is_user: false,
          send_date: new Date().toISOString(),
          gen_started: new Date().toISOString(),
          mes: '',
          swipes: [''],
          swipe_id: 0,
          extra: {},
        };
        const nextMessages = [...messages, placeholder];
        set({ messages: nextMessages });

        await runStreamIntoMessage({
          targetIndex: nextMessages.length - 1,
          promptMessages: buildCompletionMessages(activeCharacter, messages),
        });
        return;
      }

      const promptMessages = buildCompletionMessages(activeCharacter, messages);
      await runStreamIntoMessage({
        targetIndex: lastIndex,
        promptMessages,
        prefixText: lastMessage.mes,
        prefixReasoning: lastMessage.extra?.reasoning ?? '',
      });
    },

    impersonateUser: async () => {
      const { activeCharacter, chatHeader, messages } = get();
      if (!activeCharacter) {
        return;
      }

      get().stopStreaming();

      const userName = chatHeader?.user_name || 'User';
      const placeholder: ChatMessage = {
        name: userName,
        is_user: true,
        send_date: new Date().toISOString(),
        gen_started: new Date().toISOString(),
        mes: '',
        extra: {},
      };

      const nextMessages = [...messages, placeholder];
      const targetIndex = nextMessages.length - 1;
      set({ messages: nextMessages });

      const promptMessages = buildCompletionMessages(
        activeCharacter,
        messages,
        `Write the next in-character reply from ${userName}'s perspective only.`,
      );

      await runStreamIntoMessage({
        targetIndex,
        promptMessages,
      });
    },

    regenerateMessage: async (index) => {
      const { activeCharacter, messages } = get();
      if (!activeCharacter || index < 0 || index >= messages.length) {
        return;
      }

      const target = messages[index];
      if (target.is_user) {
        return;
      }

      get().stopStreaming();

      const existingSwipes =
        target.swipes && target.swipes.length > 0
          ? [...target.swipes]
          : [target.mes];
      const nextSwipes = [...existingSwipes, ''];
      const nextSwipeId = nextSwipes.length - 1;

      const updatedMessages = [...messages];
      updatedMessages[index] = {
        ...target,
        mes: '',
        swipes: nextSwipes,
        swipe_id: nextSwipeId,
        gen_started: new Date().toISOString(),
        extra: { ...target.extra, reasoning: undefined },
      };

      set({ messages: updatedMessages });

      const promptMessages = buildCompletionMessages(
        activeCharacter,
        updatedMessages.slice(0, index),
      );

      await runStreamIntoMessage({
        targetIndex: index,
        promptMessages,
      });
    },

    switchSwipe: async (index, direction) => {
      const { activeCharacter, activeChatFile, chatHeader, messages } = get();
      const target = messages[index];
      if (!target || !target.swipes || target.swipes.length === 0) {
        return;
      }

      const currentId = target.swipe_id ?? 0;
      let nextId = currentId;
      if (typeof direction === 'number') {
        nextId = Math.max(0, Math.min(target.swipes.length - 1, direction));
      } else if (direction === 'prev') {
        nextId = Math.max(0, currentId - 1);
      } else {
        nextId = Math.min(target.swipes.length - 1, currentId + 1);
      }

      if (nextId === currentId) {
        return;
      }

      const nextMessages = [...messages];
      const swipeMeta = target.swipe_info?.[nextId];
      nextMessages[index] = {
        ...target,
        swipe_id: nextId,
        mes: target.swipes[nextId] ?? '',
        extra: swipeMeta?.extra ?? target.extra,
      };

      set({ messages: nextMessages });
      await persistChatSnapshot(
        activeCharacter?.avatar,
        activeChatFile,
        chatHeader,
        nextMessages,
      );
    },

    editMessage: async (index, nextContent) => {
      const { activeCharacter, activeChatFile, chatHeader, messages } = get();
      const target = messages[index];
      if (!target) {
        return;
      }

      const nextSwipes = target.swipes ? [...target.swipes] : undefined;
      const swipeId = target.swipe_id ?? 0;
      if (nextSwipes && swipeId >= 0 && swipeId < nextSwipes.length) {
        nextSwipes[swipeId] = nextContent;
      }

      const nextMessages = [...messages];
      nextMessages[index] = {
        ...target,
        mes: nextContent,
        swipes: nextSwipes,
      };

      set({ messages: nextMessages });
      await persistChatSnapshot(
        activeCharacter?.avatar,
        activeChatFile,
        chatHeader,
        nextMessages,
      );
    },

    deleteMessage: async (index) => {
      const { activeCharacter, activeChatFile, chatHeader, messages } = get();
      if (index < 0 || index >= messages.length) {
        return;
      }

      const nextMessages = messages.filter((_, idx) => idx !== index);
      set({ messages: nextMessages });
      await persistChatSnapshot(
        activeCharacter?.avatar,
        activeChatFile,
        chatHeader,
        nextMessages,
      );
    },

    stopStreaming: () => {
      if (activeAbortController) {
        activeAbortController.abort();
        activeAbortController = null;
      }
      cancelUiFrame();
      if (get().status === 'streaming') {
        set({ status: 'idle' });
      }
    },

    closeActiveChat: () => {
      get().stopStreaming();
      set({
        activeCharacter: null,
        activeChatFile: null,
        chatHeader: null,
        messages: [],
        characterChats: [],
        status: 'idle',
        errorMessage: null,
      });
    },
  };
});
