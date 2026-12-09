import { useEffect, useMemo, useRef, useState } from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ArrowDown } from 'lucide-react';
import { useChatStore } from '../../stores/chatStore';
import { MessageCard } from './MessageCard';

const NEAR_BOTTOM_THRESHOLD_PX = 96;

/**
 * Virtualized conversation timeline powered by `@tanstack/react-virtual`.
 * Respects user scrollback during streaming and exposes a floating "Jump to latest" pill.
 */
export function ChatTimeline() {
  const messages = useChatStore((state) => state.messages);
  const activeCharacter = useChatStore((state) => state.activeCharacter);
  const activeChatFile = useChatStore((state) => state.activeChatFile);
  const status = useChatStore((state) => state.status);

  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const isNearBottomRef = useRef(true);
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);

  const rowVirtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => scrollContainerRef.current,
    estimateSize: () => 180,
    overscan: 6,
  });

  const lastAssistantIndex = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      const msg = messages[i];
      if (!msg.is_user && !msg.is_system) {
        return i;
      }
    }
    return -1;
  }, [messages]);

  const lastMessage = messages[messages.length - 1];
  const lastMessageMes = lastMessage?.mes ?? '';
  const lastMessageReasoning = lastMessage?.extra?.reasoning ?? '';

  const handleScroll = () => {
    const container = scrollContainerRef.current;
    if (!container) {
      return;
    }
    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    const nearBottom = distanceFromBottom <= NEAR_BOTTOM_THRESHOLD_PX;
    isNearBottomRef.current = nearBottom;
    setShowJumpToLatest(!nearBottom && messages.length > 0);
  };

  const scrollToLatest = (behavior: ScrollBehavior = 'auto') => {
    const container = scrollContainerRef.current;
    if (!container || messages.length === 0) {
      return;
    }
    isNearBottomRef.current = true;
    setShowJumpToLatest(false);
    rowVirtualizer.scrollToIndex(messages.length - 1, {
      align: 'end',
      behavior: behavior === 'smooth' ? 'smooth' : 'auto',
    });
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({ top: container.scrollHeight, behavior });
    } else {
      container.scrollTop = container.scrollHeight;
    }
  };

  // Reset scroll tracking when switching chats.
  useEffect(() => {
    isNearBottomRef.current = true;
    setShowJumpToLatest(false);
    if (messages.length > 0) {
      scrollToLatest('auto');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChatFile]);

  // Follow new messages and streaming updates only when user is already near bottom.
  useEffect(() => {
    if (!isNearBottomRef.current || messages.length === 0) {
      return;
    }
    const container = scrollContainerRef.current;
    if (!container) {
      return;
    }
    container.scrollTop = container.scrollHeight;
  }, [messages.length, lastMessageMes, lastMessageReasoning]);

  const virtualItems = rowVirtualizer.getVirtualItems();

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-3 py-4 sm:px-6"
        role="log"
        aria-label="Chat messages"
        aria-live="off"
      >
        {messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-[var(--st-chat-max-w)] flex-col items-center justify-center py-12 text-center">
            <p className="text-[length:var(--st-text-base)] font-medium text-[var(--st-text-secondary)]">
              {activeCharacter
                ? `Start a conversation with ${activeCharacter.name}`
                : 'No messages in this chat yet'}
            </p>
            <p className="mt-1 text-[length:var(--st-text-sm)] text-[var(--st-text-muted)]">
              Type a message below to begin.
            </p>
          </div>
        ) : (
          <div
            className="mx-auto w-full max-w-[var(--st-chat-max-w)]"
            style={{
              height: `${rowVirtualizer.getTotalSize()}px`,
              position: 'relative',
            }}
          >
            {virtualItems.map((virtualRow) => {
              const message = messages[virtualRow.index];
              if (!message) {
                return null;
              }
              const isStreamingMessage =
                status === 'streaming' &&
                virtualRow.index === messages.length - 1;

              return (
                <div
                  key={virtualRow.key}
                  data-index={virtualRow.index}
                  ref={rowVirtualizer.measureElement}
                  className="st-msg-item absolute top-0 left-0 w-full pb-3"
                  style={{
                    transform: `translateY(${virtualRow.start}px)`,
                  }}
                >
                  <MessageCard
                    message={message}
                    index={virtualRow.index}
                    isLastAssistant={virtualRow.index === lastAssistantIndex}
                    isStreaming={isStreamingMessage}
                    characterAvatar={activeCharacter?.avatar}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showJumpToLatest ? (
        <div className="pointer-events-none absolute inset-x-0 bottom-3 z-[var(--st-z-sticky)] flex justify-center">
          <button
            type="button"
            onClick={() => scrollToLatest('smooth')}
            className="pointer-events-auto inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--st-border-strong)] bg-[var(--st-bg-elevated)] px-3.5 py-1.5 text-[length:var(--st-text-xs)] font-medium text-[var(--st-text-primary)] shadow-lg transition-colors duration-[var(--st-duration-fast)] hover:border-[var(--st-accent)] hover:text-[var(--st-accent)]"
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Jump to latest</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
