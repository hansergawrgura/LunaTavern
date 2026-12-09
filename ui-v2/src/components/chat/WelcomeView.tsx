import { useState } from 'react';
import {
  ArrowUpRight,
  Cpu,
  MessageSquare,
  SlidersHorizontal,
  Sparkles,
  Users,
} from 'lucide-react';
import { getAvatarThumbnailUrl } from '../../api/endpoints';
import { formatRelativeTime } from '../../lib/formatters';
import { useChatStore } from '../../stores/chatStore';
import { useSettingsStore } from '../../stores/settingsStore';
import { useToastStore } from '../../stores/toastStore';
import { useUiStore } from '../../stores/uiStore';
import type { CharacterSummary, RecentChatSummary } from '../../types/api';

function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    return '?';
  }
  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

function AvatarThumb({
  avatar,
  name,
  sizeClass = 'h-10 w-10',
}: {
  avatar?: string;
  name: string;
  sizeClass?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (avatar && !failed) {
    return (
      <img
        src={getAvatarThumbnailUrl(avatar)}
        alt={name}
        onError={() => setFailed(true)}
        className={`${sizeClass} shrink-0 rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)] object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} inline-flex shrink-0 items-center justify-center rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-elevated)] text-[length:var(--st-text-xs)] font-semibold text-[var(--st-text-secondary)]`}
    >
      {getInitials(name)}
    </span>
  );
}

function resolveChatTitle(chat: RecentChatSummary): string {
  if (chat.group) {
    return chat.group;
  }
  if (chat.avatar) {
    return chat.avatar.replace(/\.png$/i, '');
  }
  return chat.file_name.replace(/\.jsonl$/i, '');
}

/**
 * Welcome view shown when no active chat is open.
 * Displays API connection status, non-nested recent chat cards, and character quick-start grid.
 */
export function WelcomeView() {
  const mainApi = useSettingsStore((state) => state.mainApi);
  const activeModel = useSettingsStore((state) => state.activeModel);
  const serverVersion = useSettingsStore((state) => state.serverVersion);

  const recentChats = useChatStore((state) => state.recentChats);
  const characters = useChatStore((state) => state.characters);
  const openChatFile = useChatStore((state) => state.openChatFile);
  const selectCharacter = useChatStore((state) => state.selectCharacter);

  const openLeftTab = useUiStore((state) => state.openLeftTab);
  const openRightTab = useUiStore((state) => state.openRightTab);
  const pushToast = useToastStore((state) => state.pushToast);

  const visibleRecentChats = recentChats.slice(0, 6);
  const visibleCharacters = characters.slice(0, 8);

  const handleOpenRecentChat = (chat: RecentChatSummary) => {
    if (!chat.avatar) {
      pushToast({
        message: 'Group chats are planned for Phase 2',
        variant: 'info',
      });
      return;
    }
    void openChatFile(chat.avatar, chat.file_name);
  };

  const handleSelectCharacterFromRecent = (chat: RecentChatSummary) => {
    if (!chat.avatar) {
      openRightTab('characters');
      return;
    }
    const matched: CharacterSummary | undefined = characters.find(
      (item) => item.avatar === chat.avatar,
    );
    if (matched) {
      void selectCharacter(matched);
      return;
    }
    void openChatFile(chat.avatar, chat.file_name);
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
      <div className="mx-auto flex w-full max-w-[var(--st-chat-max-w)] flex-col gap-8">
        <section className="rounded-[var(--st-radius-xl)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--st-border-subtle)] bg-[var(--st-bg-elevated)] px-3 py-1 text-[length:var(--st-text-xs)] font-medium text-[var(--st-text-secondary)]">
                <Sparkles className="h-3.5 w-3.5 text-[var(--st-accent)]" aria-hidden="true" />
                <span>SillyTavern v2</span>
                {serverVersion?.pkgVersion ? (
                  <span className="font-[family-name:var(--st-font-mono)] text-[var(--st-text-muted)]">
                    v{serverVersion.pkgVersion}
                  </span>
                ) : null}
              </div>
              <h1 className="mt-3 text-[length:var(--st-text-xl)] font-semibold text-[var(--st-text-primary)]">
                Welcome back
              </h1>
              <p className="mt-1 text-[length:var(--st-text-sm)] text-[var(--st-text-secondary)]">
                Resume a recent conversation or pick a character to start chatting.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex min-h-[36px] items-center gap-2 rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-app)] px-3 py-1.5 text-[length:var(--st-text-xs)] text-[var(--st-text-secondary)]"
                aria-label="Active API and model status"
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full bg-[var(--st-status-success)]"
                  aria-hidden="true"
                />
                <Cpu className="h-3.5 w-3.5 shrink-0 text-[var(--st-text-muted)]" aria-hidden="true" />
                <span className="font-medium text-[var(--st-text-primary)]">
                  {mainApi || 'openai'}
                </span>
                <span className="text-[var(--st-text-muted)]">/</span>
                <span className="max-w-[14rem] truncate font-[family-name:var(--st-font-mono)] text-[var(--st-text-secondary)]">
                  {activeModel || 'Default model'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => openLeftTab('generation')}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-elevated)] px-3 py-1.5 text-[length:var(--st-text-xs)] font-medium text-[var(--st-text-primary)] transition-colors duration-[var(--st-duration-fast)] hover:border-[var(--st-border-strong)] hover:text-[var(--st-accent)]"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Generation settings</span>
              </button>
            </div>
          </div>
        </section>

        <section aria-labelledby="st-welcome-recent-heading">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2
              id="st-welcome-recent-heading"
              className="flex items-center gap-2 text-[length:var(--st-text-sm)] font-semibold uppercase tracking-wider text-[var(--st-text-muted)]"
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              <span>Recent Chats</span>
            </h2>
            {recentChats.length > 0 ? (
              <button
                type="button"
                onClick={() => openRightTab('chats')}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-[var(--st-radius-sm)] px-2 py-1 text-[length:var(--st-text-xs)] font-medium text-[var(--st-text-secondary)] transition-colors hover:bg-[var(--st-bg-panel)] hover:text-[var(--st-text-primary)]"
              >
                <span>View all</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {visibleRecentChats.length === 0 ? (
            <div className="rounded-[var(--st-radius-lg)] border border-dashed border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)] p-6 text-center text-[length:var(--st-text-sm)] text-[var(--st-text-muted)]">
              No recent conversations found yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {visibleRecentChats.map((chat) => {
                const title = resolveChatTitle(chat);
                const relTime = formatRelativeTime(chat.last_mes);
                return (
                  <div
                    key={`${chat.avatar ?? chat.group ?? 'chat'}-${chat.file_name}`}
                    className="group relative flex items-stretch overflow-hidden rounded-[var(--st-radius-lg)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)] transition-colors duration-[var(--st-duration-fast)] hover:border-[var(--st-border-strong)] hover:bg-[var(--st-bg-elevated)]"
                  >
                    <button
                      type="button"
                      onClick={() => handleOpenRecentChat(chat)}
                      className="flex min-w-0 flex-1 items-start gap-3 p-3.5 text-left"
                    >
                      <AvatarThumb avatar={chat.avatar} name={title} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[length:var(--st-text-sm)] font-semibold text-[var(--st-text-primary)]">
                            {title}
                          </span>
                          {relTime ? (
                            <span className="shrink-0 text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
                              {relTime}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 line-clamp-2 text-[length:var(--st-text-xs)] text-[var(--st-text-secondary)]">
                          {chat.mes || chat.file_name}
                        </p>
                        <div className="mt-1.5 text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
                          {chat.chat_items} messages
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      aria-label={`Open character ${title}`}
                      title={`Open ${title}`}
                      onClick={() => handleSelectCharacterFromRecent(chat)}
                      className="mr-2 inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center self-center rounded-[var(--st-radius-md)] text-[var(--st-text-muted)] transition-colors hover:bg-[var(--st-bg-app)] hover:text-[var(--st-accent)] sm:min-h-[36px] sm:min-w-[36px]"
                    >
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section aria-labelledby="st-welcome-characters-heading">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2
              id="st-welcome-characters-heading"
              className="flex items-center gap-2 text-[length:var(--st-text-sm)] font-semibold uppercase tracking-wider text-[var(--st-text-muted)]"
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              <span>Characters</span>
            </h2>
            {characters.length > 8 ? (
              <button
                type="button"
                onClick={() => openRightTab('characters')}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-[var(--st-radius-sm)] px-2 py-1 text-[length:var(--st-text-xs)] font-medium text-[var(--st-text-secondary)] transition-colors hover:bg-[var(--st-bg-panel)] hover:text-[var(--st-text-primary)]"
              >
                <span>Browse all ({characters.length})</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>

          {visibleCharacters.length === 0 ? (
            <div className="rounded-[var(--st-radius-lg)] border border-dashed border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)] p-6 text-center text-[length:var(--st-text-sm)] text-[var(--st-text-muted)]">
              No characters available yet.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {visibleCharacters.map((character) => (
                <button
                  key={character.avatar}
                  type="button"
                  onClick={() => void selectCharacter(character)}
                  className="flex flex-col items-start gap-2.5 rounded-[var(--st-radius-lg)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)] p-3.5 text-left transition-colors duration-[var(--st-duration-fast)] hover:border-[var(--st-border-strong)] hover:bg-[var(--st-bg-elevated)]"
                >
                  <AvatarThumb
                    avatar={character.avatar}
                    name={character.name}
                    sizeClass="h-12 w-12"
                  />
                  <div className="w-full min-w-0">
                    <div className="truncate text-[length:var(--st-text-sm)] font-semibold text-[var(--st-text-primary)]">
                      {character.name}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
                      {character.description || character.first_mes || 'Start a new chat'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
