import { useId, useMemo, useState } from 'react';
import { MessageSquarePlus, Search, Star } from 'lucide-react';
import { getAvatarThumbnailUrl } from '../../api/endpoints';
import { formatRelativeTime } from '../../lib/formatters';
import { useChatStore } from '../../stores/chatStore';
import { useUiStore } from '../../stores/uiStore';
import type { CharacterSummary } from '../../types/api';

function isFavoriteCharacter(character: CharacterSummary): boolean {
  return character.fav === true || character.fav === 'true';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function CharacterAvatar({
  character,
}: {
  character: CharacterSummary;
}) {
  const [imageError, setImageError] = useState(false);

  if (!character.avatar || imageError) {
    return (
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--st-border-strong)] bg-[var(--st-bg-elevated)] text-[length:var(--st-text-xs)] font-semibold text-[var(--st-text-primary)]"
      >
        {getInitials(character.name)}
      </span>
    );
  }

  return (
    <img
      src={getAvatarThumbnailUrl(character.avatar)}
      alt=""
      loading="lazy"
      onError={() => setImageError(true)}
      className="h-10 w-10 shrink-0 rounded-full border border-[var(--st-border-subtle)] bg-[var(--st-bg-canvas)] object-cover"
    />
  );
}

/**
 * Right workspace panel for searching characters, filtering favorites,
 * and switching or creating historical chats for the active character.
 */
export function RightWorkspace() {
  const searchInputId = useId();
  const [searchQuery, setSearchQuery] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const viewport = useUiStore((state) => state.viewport);
  const setRightOpen = useUiStore((state) => state.setRightOpen);

  const characters = useChatStore((state) => state.characters);
  const characterChats = useChatStore((state) => state.characterChats);
  const activeCharacter = useChatStore((state) => state.activeCharacter);
  const activeChatFile = useChatStore((state) => state.activeChatFile);
  const selectCharacter = useChatStore((state) => state.selectCharacter);
  const openChatFile = useChatStore((state) => state.openChatFile);
  const startNewChat = useChatStore((state) => state.startNewChat);

  const filteredCharacters = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return characters.filter((character) => {
      if (favoritesOnly && !isFavoriteCharacter(character)) {
        return false;
      }
      if (!query) {
        return true;
      }
      const tagsText = character.tags?.join(' ') ?? '';
      return (
        character.name.toLowerCase().includes(query) ||
        tagsText.toLowerCase().includes(query)
      );
    });
  }, [characters, favoritesOnly, searchQuery]);

  const handleSelectCharacter = (character: CharacterSummary) => {
    void selectCharacter(character);
    if (viewport !== 'desktop') {
      setRightOpen(false);
    }
  };

  const handleOpenChat = (avatar: string, fileName: string) => {
    void openChatFile(avatar, fileName);
    if (viewport !== 'desktop') {
      setRightOpen(false);
    }
  };

  const handleNewChat = () => {
    void startNewChat();
    if (viewport !== 'desktop') {
      setRightOpen(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="space-y-2 border-b border-[var(--st-border-subtle)] p-3">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={searchInputId}
            className="text-[length:var(--st-text-xs)] font-semibold uppercase tracking-wide text-[var(--st-text-secondary)]"
          >
            Characters
          </label>
          <button
            type="button"
            aria-pressed={favoritesOnly}
            onClick={() => setFavoritesOnly((prev) => !prev)}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--st-radius-sm)] border px-2.5 text-[length:var(--st-text-xs)] font-medium transition-colors duration-[var(--st-duration-fast)] sm:min-h-[32px] ${
              favoritesOnly
                ? 'border-[var(--st-accent)] bg-[var(--st-accent)] text-white'
                : 'border-[var(--st-border-subtle)] bg-[var(--st-bg-canvas)] text-[var(--st-text-secondary)] hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]'
            }`}
          >
            <Star
              className="h-3.5 w-3.5"
              aria-hidden="true"
              fill={favoritesOnly ? 'currentColor' : 'none'}
            />
            <span>Favorites</span>
          </button>
        </div>

        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-2.5 h-4 w-4 text-[var(--st-text-muted)]"
            aria-hidden="true"
          />
          <input
            id={searchInputId}
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Filter characters..."
            className="min-h-[44px] w-full rounded-[var(--st-radius-sm)] border border-[var(--st-border-strong)] bg-[var(--st-bg-canvas)] py-1.5 pr-3 pl-8 text-[length:var(--st-text-sm)] text-[var(--st-text-primary)] placeholder:text-[var(--st-text-muted)] sm:min-h-[36px]"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {filteredCharacters.length === 0 ? (
          <p className="px-2 py-6 text-center text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
            No matching characters found.
          </p>
        ) : (
          <ul className="space-y-1" aria-label="Character list">
            {filteredCharacters.map((character) => {
              const isActive = activeCharacter?.avatar === character.avatar;
              const isFav = isFavoriteCharacter(character);

              return (
                <li key={character.avatar}>
                  <button
                    type="button"
                    aria-current={isActive ? 'true' : undefined}
                    onClick={() => handleSelectCharacter(character)}
                    className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-[var(--st-radius-md)] border px-2.5 py-2 text-left transition-colors duration-[var(--st-duration-fast)] ${
                      isActive
                        ? 'border-[var(--st-accent)] bg-[var(--st-bg-elevated)] text-[var(--st-text-primary)]'
                        : 'border-transparent text-[var(--st-text-secondary)] hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]'
                    }`}
                  >
                    <CharacterAvatar character={character} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate text-[length:var(--st-text-sm)] font-medium text-[var(--st-text-primary)]">
                          {character.name}
                        </span>
                        {isFav ? (
                          <Star
                            className="h-3.5 w-3.5 shrink-0 text-[var(--st-status-warning)]"
                            fill="currentColor"
                            aria-label="Favorite"
                          />
                        ) : null}
                      </div>
                      {character.tags && character.tags.length > 0 ? (
                        <p className="truncate text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
                          {character.tags.slice(0, 3).join(', ')}
                        </p>
                      ) : null}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <section
        aria-label="Character chat history"
        className="max-h-[42%] shrink-0 overflow-y-auto border-t border-[var(--st-border-subtle)] bg-[var(--st-bg-canvas)] p-3"
      >
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2 className="truncate text-[length:var(--st-text-xs)] font-semibold uppercase tracking-wide text-[var(--st-text-secondary)]">
            {activeCharacter ? `${activeCharacter.name} Chats` : 'Chat History'}
          </h2>
          {activeCharacter ? (
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-[var(--st-radius-sm)] bg-[var(--st-accent)] px-2.5 text-[length:var(--st-text-xs)] font-medium text-white transition-colors duration-[var(--st-duration-fast)] hover:bg-[var(--st-accent-hover)] sm:min-h-[32px]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>+ New Chat</span>
            </button>
          ) : null}
        </div>

        {!activeCharacter ? (
          <p className="text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
            Select a character above to browse or start chats.
          </p>
        ) : characterChats.length === 0 ? (
          <p className="text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
            No saved chats yet. Start a new conversation!
          </p>
        ) : (
          <ul className="space-y-1">
            {characterChats.map((chat) => {
              const isSelectedChat = activeChatFile === chat.file_name;
              const relativeTime = formatRelativeTime(chat.last_mes);
              const displayName = chat.file_name.replace(/\.jsonl$/i, '');

              return (
                <li key={chat.file_name}>
                  <button
                    type="button"
                    aria-current={isSelectedChat ? 'true' : undefined}
                    onClick={() =>
                      handleOpenChat(activeCharacter.avatar, chat.file_name)
                    }
                    className={`flex min-h-[44px] w-full flex-col justify-center rounded-[var(--st-radius-sm)] border px-2.5 py-1.5 text-left transition-colors duration-[var(--st-duration-fast)] ${
                      isSelectedChat
                        ? 'border-[var(--st-accent)] bg-[var(--st-bg-elevated)] text-[var(--st-text-primary)]'
                        : 'border-transparent text-[var(--st-text-secondary)] hover:bg-[var(--st-bg-panel)] hover:text-[var(--st-text-primary)]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="truncate text-[length:var(--st-text-xs)] font-medium text-[var(--st-text-primary)]">
                        {displayName}
                      </span>
                      {relativeTime ? (
                        <span className="shrink-0 text-[10px] text-[var(--st-text-muted)]">
                          {relativeTime}
                        </span>
                      ) : null}
                    </div>
                    {chat.mes ? (
                      <p className="mt-0.5 line-clamp-1 text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
                        {chat.mes}
                      </p>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
