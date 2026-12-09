import { useEffect, useId, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { getAvatarThumbnailUrl } from '../../api/endpoints';
import { formatRelativeTime } from '../../lib/formatters';
import { useChatStore } from '../../stores/chatStore';
import { useToastStore } from '../../stores/toastStore';
import { useUiStore } from '../../stores/uiStore';
import type { ChatMessage } from '../../types/api';
import { ReasoningBlock } from './ReasoningBlock';
import { StreamingMarkdown } from './StreamingMarkdown';

export interface MessageCardProps {
  message: ChatMessage;
  index: number;
  isLastAssistant?: boolean;
  isStreaming?: boolean;
  characterAvatar?: string;
}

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

function formatFullDateTitle(dateInput?: string): string | undefined {
  if (!dateInput) {
    return undefined;
  }
  const parsed = Date.parse(dateInput);
  if (!Number.isFinite(parsed)) {
    return dateInput;
  }
  return new Date(parsed).toLocaleString();
}

async function copyMessageText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand when clipboard permission is unavailable.
    }
  }

  if (typeof document === 'undefined') {
    return false;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  textarea.style.pointerEvents = 'none';
  document.body.appendChild(textarea);
  textarea.select();
  let success = false;
  try {
    success = document.execCommand('copy');
  } catch {
    success = false;
  } finally {
    document.body.removeChild(textarea);
  }
  return success;
}

/**
 * Low-noise chat message card with on-demand 4-action toolbar, inline editor,
 * reasoning accordion, and ergonomic swipe controls.
 */
export function MessageCard({
  message,
  index,
  isLastAssistant = false,
  isStreaming = false,
  characterAvatar,
}: MessageCardProps) {
  const chatStyle = useUiStore((state) => state.chatStyle);
  const editMessage = useChatStore((state) => state.editMessage);
  const regenerateMessage = useChatStore((state) => state.regenerateMessage);
  const deleteMessage = useChatStore((state) => state.deleteMessage);
  const switchSwipe = useChatStore((state) => state.switchSwipe);
  const pushToast = useToastStore((state) => state.pushToast);

  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(message.mes);
  const [moreOpen, setMoreOpen] = useState(false);
  const [actionsRevealed, setActionsRevealed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);

  const moreMenuRef = useRef<HTMLDivElement>(null);
  const editTextareaId = useId();
  const moreMenuId = useId();
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [characterAvatar]);

  useEffect(() => {
    if (!isEditing) {
      setDraft(message.mes);
    }
  }, [isEditing, message.mes]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!moreOpen) {
      return;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(event.target as Node)
      ) {
        setMoreOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMoreOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [moreOpen]);

  const isUser = Boolean(message.is_user);
  const isSystem = Boolean(message.is_system);
  const isAssistant = !isUser && !isSystem;

  const swipes =
    message.swipes && message.swipes.length > 0 ? message.swipes : [message.mes];
  const rawSwipeId = message.swipe_id ?? 0;
  const swipeIndex = Math.max(0, Math.min(swipes.length - 1, rawSwipeId));
  const totalSwipes = swipes.length;
  const showSwipePill =
    !isEditing && (totalSwipes > 1 || (isAssistant && isLastAssistant));

  const relativeTime = formatRelativeTime(message.send_date);
  const fullDateTitle = formatFullDateTitle(message.send_date);

  const modelLabel =
    typeof message.extra?.model === 'string' && message.extra.model.trim()
      ? message.extra.model.trim()
      : null;
  const tokenCount =
    typeof message.extra?.token_count === 'number' &&
    Number.isFinite(message.extra.token_count)
      ? message.extra.token_count
      : null;
  const reasoning =
    typeof message.extra?.reasoning === 'string'
      ? message.extra.reasoning
      : '';
  const reasoningDurationMs =
    typeof message.extra?.reasoning_duration === 'number'
      ? message.extra.reasoning_duration
      : undefined;

  const showBotAvatar = isAssistant && Boolean(characterAvatar) && !avatarFailed;

  const handleStartEdit = () => {
    setDraft(message.mes);
    setIsEditing(true);
    setMoreOpen(false);
  };

  const handleCancelEdit = () => {
    setDraft(message.mes);
    setIsEditing(false);
  };

  const handleSaveEdit = async () => {
    await editMessage(index, draft);
    setIsEditing(false);
  };

  const handleCopy = async () => {
    const ok = await copyMessageText(message.mes);
    if (!ok) {
      pushToast({
        message: 'Failed to copy message',
        variant: 'error',
        durationMs: 2000,
      });
      return;
    }
    setCopied(true);
    pushToast({
      message: 'Message copied to clipboard',
      variant: 'success',
      durationMs: 1800,
    });
    if (copyTimerRef.current !== null) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 1800);
  };

  const handleRegenerate = () => {
    setMoreOpen(false);
    void regenerateMessage(index);
  };

  const handleDelete = () => {
    setMoreOpen(false);
    void deleteMessage(index);
  };

  const handlePrevSwipe = () => {
    if (swipeIndex <= 0 || isStreaming) {
      return;
    }
    void switchSwipe(index, 'prev');
  };

  const handleNextSwipe = () => {
    if (isStreaming) {
      return;
    }
    if (swipeIndex < totalSwipes - 1) {
      void switchSwipe(index, 'next');
      return;
    }
    if (isAssistant && isLastAssistant) {
      void regenerateMessage(index);
    }
  };

  const containerStyleClass = (() => {
    if (chatStyle === 'document') {
      return `border-b border-[var(--st-border-subtle)] bg-transparent px-2 py-4 ${
        isUser ? 'border-l-2 border-l-[var(--st-accent)] pl-4' : ''
      }`;
    }
    if (chatStyle === 'compact') {
      return `rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)] px-3 py-2.5 ${
        isUser
          ? 'bg-[var(--st-bg-user-msg)]'
          : isSystem
            ? 'bg-[var(--st-bg-app)]'
            : 'bg-[var(--st-bg-bot-msg)]'
      }`;
    }
    return `rounded-[var(--st-radius-lg)] border border-[var(--st-border-subtle)] px-4 py-3.5 ${
      isUser
        ? 'bg-[var(--st-bg-user-msg)]'
        : isSystem
          ? 'bg-[var(--st-bg-app)]'
          : 'bg-[var(--st-bg-bot-msg)]'
    }`;
  })();

  const toolbarVisibleClass =
    actionsRevealed || moreOpen
      ? 'opacity-100 pointer-events-auto'
      : 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto';

  const avatarSizeClass =
    chatStyle === 'compact' ? 'h-7 w-7 text-xs' : 'h-9 w-9 text-xs';

  return (
    <article
      aria-label={`${message.name} message`}
      onClick={(event) => {
        const target = event.target as HTMLElement | null;
        if (target?.closest('button, a, textarea, input')) {
          return;
        }
        setActionsRevealed((prev) => !prev);
      }}
      className={`group relative transition-colors duration-[var(--st-duration-fast)] ${containerStyleClass}`}
    >
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-center gap-2.5">
          {showBotAvatar && characterAvatar ? (
            <img
              src={getAvatarThumbnailUrl(characterAvatar)}
              alt={message.name}
              onError={() => setAvatarFailed(true)}
              className={`${avatarSizeClass} shrink-0 rounded-full border border-[var(--st-border-subtle)] object-cover`}
            />
          ) : (
            <span
              aria-hidden="true"
              className={`${avatarSizeClass} inline-flex shrink-0 items-center justify-center rounded-full border border-[var(--st-border-subtle)] font-semibold ${
                isUser
                  ? 'bg-[var(--st-accent)]/20 text-[var(--st-accent)]'
                  : 'bg-[var(--st-bg-elevated)] text-[var(--st-text-secondary)]'
              }`}
            >
              {getInitials(message.name)}
            </span>
          )}

          <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="truncate text-[length:var(--st-text-sm)] font-semibold text-[var(--st-text-primary)]">
              {message.name}
            </span>

            {relativeTime ? (
              <time
                dateTime={message.send_date}
                title={fullDateTitle}
                className="text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]"
              >
                {relativeTime}
              </time>
            ) : null}

            {modelLabel ? (
              <span className="max-w-[12rem] truncate rounded-[var(--st-radius-xs)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-app)] px-1.5 py-0.5 font-[family-name:var(--st-font-mono)] text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
                {modelLabel}
              </span>
            ) : null}

            {tokenCount !== null ? (
              <span className="rounded-[var(--st-radius-xs)] bg-[var(--st-bg-elevated)] px-1.5 py-0.5 font-[family-name:var(--st-font-mono)] text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
                {tokenCount} tok
              </span>
            ) : null}
          </div>
        </div>

        {!isEditing ? (
          <div
            className={`relative flex shrink-0 items-center gap-1 rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)] p-0.5 shadow-sm transition-opacity duration-[var(--st-duration-fast)] ${toolbarVisibleClass}`}
          >
            {isAssistant ? (
              <button
                type="button"
                aria-label="Regenerate message"
                title="Regenerate"
                disabled={isStreaming}
                onClick={handleRegenerate}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--st-radius-sm)] text-[var(--st-text-secondary)] transition-colors hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}

            <button
              type="button"
              aria-label="Edit message"
              title="Edit"
              disabled={isStreaming}
              onClick={handleStartEdit}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--st-radius-sm)] text-[var(--st-text-secondary)] transition-colors hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-label="Copy message"
              title="Copy"
              onClick={() => void handleCopy()}
              className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--st-radius-sm)] text-[var(--st-text-secondary)] transition-colors hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]"
            >
              {copied ? (
                <Check
                  className="h-3.5 w-3.5 text-[var(--st-status-success)]"
                  aria-hidden="true"
                />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>

            <div ref={moreMenuRef} className="relative">
              <button
                type="button"
                aria-label="More actions"
                aria-expanded={moreOpen}
                aria-controls={moreMenuId}
                aria-haspopup="menu"
                onClick={() => setMoreOpen((prev) => !prev)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--st-radius-sm)] text-[var(--st-text-secondary)] transition-colors hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)]"
              >
                <MoreHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              {moreOpen ? (
                <div
                  id={moreMenuId}
                  role="menu"
                  className="absolute right-0 top-full z-[var(--st-z-popover)] mt-1 w-48 rounded-[var(--st-radius-md)] border border-[var(--st-border-strong)] bg-[var(--st-bg-elevated)] p-1.5 shadow-lg"
                >
                  {totalSwipes > 1 ? (
                    <div className="mb-1 border-b border-[var(--st-border-subtle)] px-2.5 py-1.5 text-[length:var(--st-text-xs)] text-[var(--st-text-muted)]">
                      Swipe {swipeIndex + 1} of {totalSwipes}
                    </div>
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    disabled={isStreaming}
                    onClick={handleDelete}
                    className="flex min-h-[36px] w-full items-center gap-2 rounded-[var(--st-radius-sm)] px-2.5 py-1.5 text-left text-[length:var(--st-text-sm)] text-[var(--st-status-danger)] transition-colors hover:bg-[var(--st-bg-panel)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Delete message</span>
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}
      </header>

      <div className={chatStyle === 'compact' ? 'mt-1.5 pl-9' : 'mt-2.5 pl-11'}>
        {reasoning ? (
          <ReasoningBlock
            reasoning={reasoning}
            durationMs={reasoningDurationMs}
            isStreaming={isStreaming && !message.mes}
          />
        ) : null}

        {isEditing ? (
          <div className="space-y-2">
            <label htmlFor={editTextareaId} className="sr-only">
              Edit message content
            </label>
            <textarea
              id={editTextareaId}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault();
                  handleCancelEdit();
                } else if (
                  event.key === 'Enter' &&
                  (event.metaKey || event.ctrlKey)
                ) {
                  event.preventDefault();
                  void handleSaveEdit();
                }
              }}
              rows={Math.max(3, Math.min(12, draft.split('\n').length + 1))}
              className="w-full resize-y rounded-[var(--st-radius-md)] border border-[var(--st-border-strong)] bg-[var(--st-bg-app)] p-3 text-[length:var(--st-text-base)] text-[var(--st-text-primary)]"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleCancelEdit}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--st-radius-md)] border border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)] px-3 py-1.5 text-[length:var(--st-text-sm)] font-medium text-[var(--st-text-secondary)] transition-colors hover:border-[var(--st-border-strong)] hover:text-[var(--st-text-primary)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Cancel</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSaveEdit()}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[var(--st-radius-md)] bg-[var(--st-accent)] px-3 py-1.5 text-[length:var(--st-text-sm)] font-medium text-white transition-colors hover:bg-[var(--st-accent-hover)]"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Save</span>
              </button>
            </div>
          </div>
        ) : (
          <StreamingMarkdown content={message.mes} isStreaming={isStreaming} />
        )}

        {showSwipePill ? (
          <div className="mt-2.5 flex items-center justify-end">
            <div className="inline-flex items-center overflow-hidden rounded-full border border-[var(--st-border-subtle)] bg-[var(--st-bg-panel)] text-[length:var(--st-text-xs)] text-[var(--st-text-secondary)]">
              <button
                type="button"
                aria-label="Previous swipe"
                disabled={swipeIndex <= 0 || isStreaming}
                onClick={handlePrevSwipe}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center transition-colors hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)] disabled:cursor-not-allowed disabled:opacity-35 sm:min-h-[36px] sm:min-w-[36px]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="px-2 font-[family-name:var(--st-font-mono)] tabular-nums text-[var(--st-text-muted)]">
                {swipeIndex + 1} / {totalSwipes}
              </span>
              <button
                type="button"
                aria-label="Next swipe"
                disabled={
                  isStreaming || (swipeIndex >= totalSwipes - 1 && !isLastAssistant)
                }
                onClick={handleNextSwipe}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center transition-colors hover:bg-[var(--st-bg-elevated)] hover:text-[var(--st-text-primary)] disabled:cursor-not-allowed disabled:opacity-35 sm:min-h-[36px] sm:min-w-[36px]"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </article>
  );
}
